import { NextRequest, NextResponse } from "next/server";
import { generateIrisAssistantReply } from "@/lib/services/chat";
import {
  readBoundedJson,
  getClientIp,
  BoundedRateLimiter,
  validateAndSanitizeEnv,
  validateAndSanitizeProfile,
  createManagedStream,
} from "@/lib/utils/api-security";

// Bounded rate limiter: 30 requests per minute per IP, up to 10,000 tracked keys with FIFO pruning
const chatRateLimiter = new BoundedRateLimiter({
  windowMs: 60000,
  maxRequests: 30,
  maxEntries: 10000,
});
const MAX_BODY_BYTES = 128 * 1024; // 128 KB max payload size for assistant requests

export async function POST(req: NextRequest) {
  try {
    // 1. IP rate limiting (safe proxy-aware IP extraction and bounded storage)
    const ip = getClientIp(req);
    const { allowed } = chatRateLimiter.check(ip);
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a minute before querying again." },
        { status: 429 }
      );
    }

    // 2. Enforce strict request body size limit (protecting chunked / missing Content-Length)
    const { data: body, errorResponse } = await readBoundedJson<Record<string, unknown>>(
      req,
      MAX_BODY_BYTES
    );
    if (errorResponse) return errorResponse;

    const { message, env: rawEnv, profile: rawProfile, history: rawHistory, stream } = (body as Record<string, unknown>) ?? {};

    // 3. Strict validation & sanitization
    if (!message || typeof message !== "string" || !message.trim()) {
      return NextResponse.json(
        { error: "Validation error: message must be a non-empty string." },
        { status: 400 }
      );
    }

    if (message.length > 2000) {
      return NextResponse.json(
        { error: "Validation error: message exceeds maximum length of 2000 characters." },
        { status: 400 }
      );
    }

    const env = validateAndSanitizeEnv(rawEnv);
    if (!env) {
      return NextResponse.json(
        { error: "Validation error: valid environmental telemetry context is required." },
        { status: 400 }
      );
    }

    const profile = validateAndSanitizeProfile(rawProfile);
    if (!profile) {
      return NextResponse.json(
        { error: "Validation error: valid household profile context is required." },
        { status: 400 }
      );
    }

    const safeHistory = Array.isArray(rawHistory)
      ? (rawHistory as Array<{ role?: unknown; content?: unknown }>).slice(-10).map((h) => ({
          role: h.role === "assistant" ? ("assistant" as const) : ("user" as const),
          content: String(h.content ?? "").slice(0, 1500),
        }))
      : [];

    // 4. Handle streaming mode if requested by client (server-side proxy for Gemini)
    if (stream) {
      const serverKey = process.env.GEMINI_API_KEY;
      if (serverKey) {
        const loc = env.locationName || profile.locationName || "Local Area";
        const aqi = env.current.aqi;
        const systemText = `You are IRIS AI, an intelligent clean-air companion.
Location: ${loc}, Current AQI: ${aqi ?? "Unavailable"} (${env.current.category || "unknown"}), PM2.5: ${env.current.pm25 ?? "N/A"} µg/m³.
Provide a concise, direct, and actionable answer under 180 words using markdown.`;

        const models = ["gemini-2.0-flash", "gemini-1.5-flash"];
        
        for (const model of models) {
          const ctrl = new AbortController();
          const connectTimeout = setTimeout(() => ctrl.abort(new Error("Initial connection timeout")), 10000);
          try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(serverKey)}`;

            const upstreamRes = await fetch(url, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              signal: ctrl.signal,
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemText }] },
                contents: [
                  ...safeHistory.map((m) => ({
                    role: m.role === "assistant" ? "model" : "user",
                    parts: [{ text: m.content }],
                  })),
                  { role: "user", parts: [{ text: message.slice(0, 1500) }] },
                ],
                generationConfig: { temperature: 0.5, maxOutputTokens: 600, thinkingConfig: { thinkingBudget: 0 } },
              }),
            });

            clearTimeout(connectTimeout);

            if (upstreamRes.ok && upstreamRes.body) {
              const managedStream = createManagedStream(upstreamRes.body, ctrl, req.signal, 15000);
              return new Response(managedStream, {
                headers: {
                  "Content-Type": "text/event-stream; charset=utf-8",
                  "Cache-Control": "no-cache, no-transform",
                  "Connection": "keep-alive",
                },
              });
            }
          } catch {
            clearTimeout(connectTimeout);
            // try next supported model
          }
        }
      }
    }

    // 5. Standard complete reply via secure service using server environment credentials
    const result = await generateIrisAssistantReply(
      message.slice(0, 1500),
      env,
      profile,
      safeHistory
    );

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "IRIS Assistant failed to process your request safely." },
      { status: 500 }
    );
  }
}
