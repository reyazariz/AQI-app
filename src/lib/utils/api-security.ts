import type { NextRequest } from "next/server";
import type {
  AQICategory,
  EnvironmentalDataset,
  HouseholdProfile,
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

/**
 * Validates and sanitizes untrusted EnvironmentalDataset objects received at runtime.
 * Ensures numbers are within physical ranges, strings are bounded, and missing values are preserved as null.
 */
export function validateAndSanitizeEnv(raw: unknown): EnvironmentalDataset | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  const currentRaw = obj.current;
  if (!currentRaw || typeof currentRaw !== "object") return null;
  const cur = currentRaw as Record<string, unknown>;

  const sanitizeNum = (v: unknown, min: number, max: number): number | null => {
    if (v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= min && n <= max ? n : null;
  };

  const aqi = sanitizeNum(cur.aqi, 0, 1000);
  const pm25 = sanitizeNum(cur.pm25, 0, 2000);
  const pm10 = sanitizeNum(cur.pm10, 0, 3000);
  const no2 = sanitizeNum(cur.no2, 0, 2000);
  const o3 = sanitizeNum(cur.o3, 0, 2000);
  const co = sanitizeNum(cur.co, 0, 500);
  const temperatureC = sanitizeNum(cur.temperatureC, -80, 70);
  const humidityPct = sanitizeNum(cur.humidityPct, 0, 100);
  const windSpeedKmh = sanitizeNum(cur.windSpeedKmh, 0, 400);

  const validCategories = new Set([
    "Good",
    "Moderate",
    "Unhealthy for Sensitive Groups",
    "Unhealthy",
    "Very Unhealthy",
    "Hazardous",
    "Unavailable",
  ]);
  const category = validCategories.has(String(cur.category))
    ? (cur.category as AQICategory)
    : "Unavailable";

  const trend = ["rising", "falling", "stable"].includes(String(cur.trend))
    ? (cur.trend as "rising" | "falling" | "stable")
    : "stable";

  const locationName = typeof obj.locationName === "string" ? obj.locationName.slice(0, 150) : "Unknown Location";
  const latitude = typeof obj.latitude === "number" && Number.isFinite(obj.latitude) ? Math.max(-90, Math.min(90, obj.latitude)) : 0;
  const longitude = typeof obj.longitude === "number" && Number.isFinite(obj.longitude) ? Math.max(-180, Math.min(180, obj.longitude)) : 0;

  return {
    locationName,
    latitude,
    longitude,
    current: {
      aqi,
      category,
      pm25,
      pm10,
      no2,
      o3,
      co,
      temperatureC,
      humidityPct,
      windSpeedKmh,
      trend,
      recordedAt: typeof cur.recordedAt === "string" ? cur.recordedAt.slice(0, 50) : new Date().toISOString(),
      sourceName: typeof cur.sourceName === "string" ? cur.sourceName.slice(0, 100) : "Open-Meteo",
      isDemoData: Boolean(cur.isDemoData),
    },
    hourly24h: Array.isArray(obj.hourly24h)
      ? obj.hourly24h.slice(0, 48).map((p) => {
          const pt = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
          return {
            time: typeof pt.time === "string" ? pt.time.slice(0, 30) : "",
            aqi: sanitizeNum(pt.aqi, 0, 1000),
            pm25: sanitizeNum(pt.pm25, 0, 2000),
            pm10: sanitizeNum(pt.pm10, 0, 3000),
            isForecast: Boolean(pt.isForecast),
          };
        })
      : [],
    daily7d: Array.isArray(obj.daily7d)
      ? obj.daily7d.slice(0, 14).map((p) => {
          const pt = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
          return {
            day: typeof pt.day === "string" ? pt.day.slice(0, 20) : "",
            aqi: sanitizeNum(pt.aqi, 0, 1000),
            pm25: sanitizeNum(pt.pm25, 0, 2000),
            pm10: sanitizeNum(pt.pm10, 0, 3000),
            isForecast: Boolean(pt.isForecast),
          };
        })
      : [],
    forecastAvailable: Boolean(obj.forecastAvailable),
    forecastNote: typeof obj.forecastNote === "string" ? obj.forecastNote.slice(0, 300) : "",
  };
}

/**
 * Validates and sanitizes untrusted HouseholdProfile objects received at runtime.
 */
export function validateAndSanitizeProfile(raw: unknown): HouseholdProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;

  const validHomeTypes = new Set(["apartment", "independent_house", "townhouse", "studio"]);
  const validVentilation = new Set(["cross_ventilation", "exhaust_only", "sealed_ac", "natural_windows"]);
  const validTransport = new Set(["car", "public_transit", "carpool", "cycling_walk", "mixed"]);

  const familySizeRaw = Number(p.familySize);
  const familySize = Number.isFinite(familySizeRaw) ? Math.max(1, Math.min(30, Math.floor(familySizeRaw))) : 2;

  return {
    id: typeof p.id === "string" ? p.id.slice(0, 50) : "default",
    name: typeof p.name === "string" ? p.name.slice(0, 100) : "Household",
    locationName: typeof p.locationName === "string" ? p.locationName.slice(0, 150) : "Local Area",
    latitude: typeof p.latitude === "number" && Number.isFinite(p.latitude) ? Math.max(-90, Math.min(90, p.latitude)) : 0,
    longitude: typeof p.longitude === "number" && Number.isFinite(p.longitude) ? Math.max(-180, Math.min(180, p.longitude)) : 0,
    familySize,
    hasSensitiveMembers: Boolean(p.hasSensitiveMembers),
    homeType: validHomeTypes.has(String(p.homeType))
      ? (p.homeType as import("@/types/aeris").HouseholdProfile["homeType"])
      : "apartment",
    hasPurifier: Boolean(p.hasPurifier),
    ventilationType: validVentilation.has(String(p.ventilationType))
      ? (p.ventilationType as import("@/types/aeris").HouseholdProfile["ventilationType"])
      : "cross_ventilation",
    transportPreference: validTransport.has(String(p.transportPreference))
      ? (p.transportPreference as import("@/types/aeris").HouseholdProfile["transportPreference"])
      : "mixed",
    morningRoutineTime: typeof p.morningRoutineTime === "string" ? p.morningRoutineTime.slice(0, 10) : "07:00",
    commuteTime: typeof p.commuteTime === "string" ? p.commuteTime.slice(0, 10) : "08:30",
    returnTime: typeof p.returnTime === "string" ? p.returnTime.slice(0, 10) : "18:30",
    lifestyleNotes: typeof p.lifestyleNotes === "string" ? p.lifestyleNotes.slice(0, 500) : "",
    onboarded: Boolean(p.onboarded),
  };
}

/**
 * Wraps an upstream ReadableStream with an activity/idle timeout and client cancellation propagation.
 * Ensures streams do not hang indefinitely and cleans up all active timers.
 */
export function createManagedStream(
  upstreamStream: ReadableStream<Uint8Array>,
  abortController: AbortController,
  clientSignal?: AbortSignal,
  idleTimeoutMs: number = 15000
): ReadableStream<Uint8Array> {
  const reader = upstreamStream.getReader();
  let timer: ReturnType<typeof setTimeout> | null = null;

  const resetTimer = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      abortController.abort(new Error("Stream idle timeout exceeded"));
    }, idleTimeoutMs);
  };

  const cleanup = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  if (clientSignal) {
    if (clientSignal.aborted) {
      abortController.abort();
    } else {
      clientSignal.addEventListener(
        "abort",
        () => {
          cleanup();
          abortController.abort();
          reader.cancel().catch(() => {});
        },
        { once: true }
      );
    }
  }

  return new ReadableStream<Uint8Array>({
    start(controller) {
      resetTimer();

      function pump(): void {
        reader
          .read()
          .then(({ done, value }) => {
            cleanup();
            if (done) {
              controller.close();
              return;
            }
            controller.enqueue(value);
            resetTimer();
            pump();
          })
          .catch((err) => {
            cleanup();
            controller.error(err);
          });
      }

      pump();
    },
    cancel(reason) {
      cleanup();
      abortController.abort(reason);
      return reader.cancel(reason);
    },
  });
}
