import { NextRequest, NextResponse } from "next/server";
import { generateIrisAssistantReply } from "@/lib/services/chat";

// In-memory rate limiting map: ip -> { count, expiresAt }
const rateLimitMap = new Map<string, { count: number; expiresAt: number }>();
const MAX_REQUESTS_PER_MINUTE = 30;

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
    // 1. IP rate limiting
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous-client";
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a minute before querying again." },
        { status: 429 }
      );
    }

    // 2. Payload size & parsing
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request payload." },
        { status: 400 }
      );
    }

    const { message, env, profile, history, apiKey, provider, stream } = body ?? {};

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

    const safeHistory = Array.isArray(history)
      ? history.slice(-10).map((h) => ({
          role: h.role === "assistant" ? ("assistant" as const) : ("user" as const),
          content: String(h.content ?? "").slice(0, 1500),
        }))
      : [];

    const effectiveProvider = provider === "openai" ? "openai" : "gemini";
    // Sanitize user-provided key if provided
    const safeUserKey = typeof apiKey === "string" && apiKey.trim().length > 10 ? apiKey.trim() : undefined;

    // 4. Handle streaming mode if requested by client (server-side proxy for Gemini)
    if (stream && effectiveProvider === "gemini") {
      const serverKey = safeUserKey || process.env.GEMINI_API_KEY;
      if (serverKey) {
        const loc = env.locationName || profile.locationName || "Local Area";
        const aqi = env.current.aqi;
        const systemText = `You are IRIS AI, an intelligent clean-air companion.
Location: ${loc}, Current AQI: ${aqi} (${env.current.category || "unknown"}), PM2.5: ${env.current.pm25 ?? "N/A"} µg/m³.
Provide a concise, direct, and actionable answer under 180 words using markdown.`;

        const models = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-3.8-flash", "gemini-2.0-flash"];
        
        for (const model of models) {
          try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(serverKey)}`;
            const upstreamRes = await fetch(url, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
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

    // 5. Standard complete reply via secure service
    const result = await generateIrisAssistantReply(
      message.slice(0, 1500),
      env,
      profile,
      safeHistory,
      safeUserKey,
      effectiveProvider
    );

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "IRIS Assistant failed to process your request safely." },
      { status: 500 }
    );
  }
}
