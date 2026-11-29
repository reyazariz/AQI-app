import type { NextRequest } from "next/server";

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
 * Extracts client IP safely:
 * Only uses proxy-provided headers (x-forwarded-for, x-real-ip) if TRUST_PROXY is explicitly enabled.
 * When TRUST_PROXY is NOT enabled, proxy headers are completely ignored, preventing spoofed header bypass.
 */
export function getClientIp(
  req: NextRequest | { headers: { get: (name: string) => string | null }; ip?: string }
): string {
  const trustProxy = process.env.TRUST_PROXY === "true";

  if (trustProxy) {
    const forwarded = req.headers.get("x-forwarded-for");
    if (forwarded) {
      const clientIp = forwarded.split(",")[0].trim();
      if (clientIp) return clientIp;
    }
    const realIp = req.headers.get("x-real-ip");
    if (realIp && realIp.trim()) {
      return realIp.trim();
    }
  }

  // When not behind a trusted proxy, never trust client-supplied headers.
  // Use direct socket remote address if available from NextRequest / runtime.
  if ("ip" in req && typeof req.ip === "string" && req.ip.trim()) {
    return req.ip.trim();
  }

  return "direct-client";
}
