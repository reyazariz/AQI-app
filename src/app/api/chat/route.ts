import { NextRequest, NextResponse } from "next/server";
import type { EnvironmentalDataset, HouseholdProfile } from "@/types/aeris";
import { generateIrisAssistantReply } from "@/lib/services/chat";
import { readBoundedJson, getClientIp } from "@/lib/utils/api-security";

// In-memory rate limiting map: ip -> { count, expiresAt }
// Note: In single-instance Node.js deployments this provides local defense against rapid flooding.
// For distributed production architectures, replace with Redis or an edge API gateway rate limiter.
const rateLimitMap = new Map<string, { count: number; expiresAt: number }>();
const MAX_REQUESTS_PER_MINUTE = 30;
const MAX_BODY_BYTES = 128 * 1024; // 128 KB max payload size for assistant requests

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.expiresAt) {
    rateLimitMap.set(ip, { count: 1, expiresAt: now + 60000 });
    return true;
  }

  if (record.count >= MAX_REQUESTS_PER_MINUTE) {
    return false;
  }

  record.count++;
  return true;
}

export async function POST(req: NextRequest) {
  try {
    // 1. IP rate limiting (safe proxy-aware IP extraction)
    const ip = getClientIp(req);
    if (!checkRateLimit(ip)) {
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

    // 3. Strict validation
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

    const env = rawEnv as EnvironmentalDataset;
    const profile = rawProfile as HouseholdProfile;

    if (!env || typeof env !== "object" || !env.current || (env.current.aqi !== null && typeof env.current.aqi !== "number")) {
      return NextResponse.json(
        { error: "Validation error: valid environmental telemetry context is required." },
        { status: 400 }
      );
    }

    if (!profile || typeof profile !== "object") {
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
Location: ${loc}, Current AQI: ${aqi} (${env.current.category || "unknown"}), PM2.5: ${env.current.pm25 ?? "N/A"} µg/m³.
Provide a concise, direct, and actionable answer under 180 words using markdown.`;

        const models = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"];
        
        for (const model of models) {
          try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(serverKey)}`;
            const ctrl = new AbortController();
            const timeoutId = setTimeout(() => ctrl.abort(), 10000); // 10s timeout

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
            clearTimeout(timeoutId);

            if (upstreamRes.ok && upstreamRes.body) {
              return new Response(upstreamRes.body, {
                headers: {
                  "Content-Type": "text/event-stream; charset=utf-8",
                  "Cache-Control": "no-cache, no-transform",
                  "Connection": "keep-alive",
                },
              });
            }
          } catch {
            // try fallback model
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
