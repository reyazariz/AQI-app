import type { NextRequest } from "next/server";
import type {
  AQICategory,
  EnvironmentalDataset,
  HouseholdProfile,
  PollutantReading,
} from "@/types/aeris";

/**
 * Robust request body reader with strict byte length enforcement.
 * Protects against chunked transfer-encoding or missing/spoofed Content-Length headers.
 */
export async function readBoundedJson<T = unknown>(
  req: NextRequest | { headers: { get: (name: string) => string | null }; body: ReadableStream<Uint8Array> | null },
  maxBytes: number
): Promise<{ data?: T; errorResponse?: Response }> {
  // 1. Fast path check: Content-Length header
  const headerLen = Number(req.headers.get("content-length") || 0);
  if (headerLen > maxBytes) {
    return {
      errorResponse: Response.json(
        { error: `Payload Too Large: Exceeds ${Math.round(maxBytes / 1024)} KB limit.` },
        { status: 413 }
      ),
    };
  }

  // 2. Stream reader bounded check (handles missing/spoofed Content-Length & chunked streams)
  if (!req.body) {
    return {
      errorResponse: Response.json(
        { error: "Invalid request: Missing request body." },
        { status: 400 }
      ),
    };
  }

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          reader.cancel("Payload exceeded byte threshold");
          return {
            errorResponse: Response.json(
              { error: `Payload Too Large: Body exceeded maximum allowed limit (${Math.round(maxBytes / 1024)} KB).` },
              { status: 413 }
            ),
          };
        }
        chunks.push(value);
      }
    }
  } catch {
    return {
      errorResponse: Response.json(
        { error: "Failed to read request body safely." },
        { status: 400 }
      ),
    };
  }

  // Combine chunks into string
  const totalBuffer = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    totalBuffer.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const rawText = new TextDecoder("utf-8").decode(totalBuffer);
  try {
    const data = JSON.parse(rawText) as T;
    return { data };
  } catch {
    return {
      errorResponse: Response.json(
        { error: "Invalid JSON request payload." },
        { status: 400 }
      ),
    };
  }
}

/**
 * Safely extracts client IP address:
 * - Only trusts proxy headers (x-forwarded-for, x-real-ip) when TRUST_PROXY is explicitly enabled.
 * - Parses and validates IPv4 or IPv6 format to reject malformed or injected values.
 * - Returns null when client IP cannot be verified with certainty.
 * - NEVER returns a shared static fallback string (e.g. "direct-client") to prevent
 *   unrelated clients from being collapsed into a single rate-limiting bucket.
 */
export function getClientIp(
  req: NextRequest | { headers: { get: (name: string) => string | null }; ip?: string }
): string | null {
  const trustProxy = process.env.TRUST_PROXY === "true";

  if (trustProxy) {
    const forwarded = req.headers.get("x-forwarded-for");
    if (forwarded) {
      const clientIp = forwarded.split(",")[0].trim();
      if (isValidIp(clientIp)) return clientIp;
    }
    const realIp = req.headers.get("x-real-ip");
    if (realIp && isValidIp(realIp.trim())) {
      return realIp.trim();
    }
  }

  // When not behind a trusted proxy, never trust client-supplied headers.
  // Use direct socket remote address if available from NextRequest / runtime.
  if ("ip" in req && typeof req.ip === "string" && isValidIp(req.ip.trim())) {
    return req.ip.trim();
  }

  return null;
}

export function isValidIp(ip: string): boolean {
  if (!ip || ip.length > 45) return false;
  // Basic IPv4 pattern
  const ipv4 = /^(\d{1,3}\.){3}\d{1,3}$/;
  if (ipv4.test(ip)) {
    return ip.split(".").every((part) => {
      const n = Number(part);
      return n >= 0 && n <= 255;
    });
  }
  // Basic IPv6 pattern
  const ipv6 = /^[0-9a-fA-F:]+$/;
  return ipv6.test(ip) && ip.includes(":");
}

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  maxEntries?: number;
}

/**
 * Production-compatible bounded in-memory rate limiter with FIFO eviction and periodic TTL pruning.
 * Protects server memory from unbounded growth under distributed scanning.
 */
export class BoundedRateLimiter {
  private map = new Map<string, { count: number; expiresAt: number }>();
  private windowMs: number;
  private maxRequests: number;
  private maxEntries: number;
  private lastPrune: number = Date.now();

  constructor(options: RateLimitOptions) {
    this.windowMs = options.windowMs;
    this.maxRequests = options.maxRequests;
    this.maxEntries = options.maxEntries ?? 10000;
  }

  /**
   * Checks rate limit for a key.
   * If key is null or empty, allows request without penalizing other unidentifiable visitors.
   */
  check(key: string | null | undefined): { allowed: boolean; remaining: number; resetTime: number } {
    if (!key) {
      return { allowed: true, remaining: this.maxRequests, resetTime: Date.now() + this.windowMs };
    }

    const now = Date.now();
    this.pruneIfNeeded(now);

    const record = this.map.get(key);
    if (!record || now > record.expiresAt) {
      const resetTime = now + this.windowMs;
      this.map.set(key, { count: 1, expiresAt: resetTime });
      return { allowed: true, remaining: this.maxRequests - 1, resetTime };
    }

    if (record.count >= this.maxRequests) {
      return { allowed: false, remaining: 0, resetTime: record.expiresAt };
    }

    record.count++;
    return {
      allowed: true,
      remaining: this.maxRequests - record.count,
      resetTime: record.expiresAt,
    };
  }

  private pruneIfNeeded(now: number) {
    if (now - this.lastPrune < 30000 && this.map.size < this.maxEntries) {
      return;
    }
    this.lastPrune = now;

    // 1. Evict expired entries
    for (const [key, record] of this.map.entries()) {
      if (now > record.expiresAt) {
        this.map.delete(key);
      }
    }

    // 2. Bound memory: if still above threshold, evict oldest entries
    if (this.map.size >= this.maxEntries) {
      const targetSize = Math.floor(this.maxEntries * 0.75);
      for (const key of this.map.keys()) {
        this.map.delete(key);
        if (this.map.size <= targetSize) break;
      }
    }
  }

  clear() {
    this.map.clear();
  }

  size(): number {
    return this.map.size;
  }
}
