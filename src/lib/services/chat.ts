import type { EnvironmentalDataset, HouseholdProfile } from "@/types/aeris";
import { getInstantLocalAnswer } from "./instant-answers";

interface AssistantReply {
  reply: string;
  sources: string[];
  usedLlm?: boolean;
}

export async function generateIrisAssistantReply(
  userMessage: string,
  env: EnvironmentalDataset,
  profile: HouseholdProfile,
  history: { role: "user" | "assistant"; content: string }[],
  userApiKey?: string,
  provider: "gemini" | "openai" = "gemini"
): Promise<AssistantReply> {
  // ── Instant Knowledge Interception (0ms latency, 100% accurate) ───────────
  const instantAnswer = getInstantLocalAnswer(userMessage, env, profile);
  if (instantAnswer) {
    return {
      reply: instantAnswer.reply,
      sources: [instantAnswer.source],
      usedLlm: false,
    };
  }
  // Prioritize user-supplied key, then server env variable
  const geminiKey = userApiKey?.trim() || process.env.GEMINI_API_KEY || "";
  const openaiKey = userApiKey?.trim() || process.env.OPENAI_API_KEY || "";
  const effectiveKey = provider === "openai" ? openaiKey : geminiKey;

  const sourceLine = `${env.current.sourceName} (${
    env.current.isDemoData ? "Demo fallback" : "Live"
  }, recorded ${new Date(env.current.recordedAt).toLocaleString()})`;

  const systemContext = `You are IRIS Assistant, the AI clean-air intelligence assistant for IRIS AI.
Current verified environmental context for ${env.locationName}:
- AQI: ${env.current.aqi} (${env.current.category})
- PM2.5: ${env.current.pm25 ?? "unavailable"} µg/m³
- PM10: ${env.current.pm10 ?? "unavailable"} µg/m³
- NO2: ${env.current.no2 ?? "unavailable"} µg/m³
- Temperature: ${env.current.temperatureC ?? "unavailable"} °C, Humidity: ${env.current.humidityPct ?? "unavailable"}%, Wind: ${env.current.windSpeedKmh ?? "unavailable"} km/h
- Trend: ${env.current.trend}
- Data Source & Timestamp: ${sourceLine}

Household Profile:
- Family size: ${profile.familySize}, Sensitive members: ${profile.hasSensitiveMembers ? "Yes" : "No"}
- Home type: ${profile.homeType}, Purifier: ${profile.hasPurifier ? "Yes" : "No"}, Ventilation: ${profile.ventilationType}
- Transport preference: ${profile.transportPreference}, Commute: ${profile.commuteTime} to ${profile.returnTime}

STRICT SAFETY & ACCURACY RULES:
1. Never invent or fabricate AQI readings or street-level measurements.
2. Always cite the data source and timestamp when referencing current readings.
3. Clearly distinguish general public-health guidance from measured local data.
4. Never promise medical protection or diagnose health conditions.
5. Never claim houseplants replace air filtration.
6. Never recommend opening windows when outdoor AQI > 100.
Respond concisely, in a friendly and informative tone. Use markdown formatting.`;

  // --- Gemini (with retry + model fallback chain) ---
  if (effectiveKey && provider === "gemini") {
    const contents = [
      ...history.slice(-10).map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      { role: "user", parts: [{ text: userMessage }] },
    ];

    const requestBody = {
      systemInstruction: { parts: [{ text: systemContext }] },
      contents,
      generationConfig: { temperature: 0.45, maxOutputTokens: 700, topP: 0.9 },
      safetySettings: [
        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
      ],
    };

    // Model fallback chain — fastest Flash models first, thinking budget disabled for speed
    const MODELS = [
      { id: "gemini-2.5-flash",        label: "Gemini 2.5 Flash" },
      { id: "gemini-2.5-flash-lite",   label: "Gemini 2.5 Flash Lite" },
      { id: "gemini-3.8-flash",        label: "Gemini 3.8 Flash" },
      { id: "gemini-2.0-flash",        label: "Gemini 2.0 Flash" },
      { id: "gemini-1.5-flash",        label: "Gemini 1.5 Flash" },
    ];

    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const requestStartTime = Date.now();
    console.log(`[IRIS Backend] Chat request started at ${new Date(requestStartTime).toISOString()}`);

    for (const model of MODELS) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model.id}:generateContent?key=${encodeURIComponent(effectiveKey)}`;

      let lastStatus = 0;
      let lastBody = "";

      // Fail-fast: at most 2 attempts per model with short delay
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const callStart = Date.now();
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...requestBody,
              generationConfig: {
                ...requestBody.generationConfig,
                thinkingConfig: { thinkingBudget: 0 },
              },
            }),
          });

          lastStatus = res.status;
          const rawBody = await res.text();
          lastBody = rawBody;
          const callDuration = Date.now() - callStart;

          if (res.ok) {
            let data: Record<string, unknown>;
            try { data = JSON.parse(rawBody); } catch { data = {}; }
            const text: string | undefined =
              (data as { candidates?: { content?: { parts?: { text?: string }[] } }[] })
                ?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text && text.trim()) {
              const totalDuration = Date.now() - requestStartTime;
              console.log(`[IRIS Backend] ${model.label} success: callDuration=${callDuration}ms, totalDuration=${totalDuration}ms`);
              return { reply: text.trim(), sources: [sourceLine, model.label], usedLlm: true };
            }
            const finishReason =
              (data as { candidates?: { finishReason?: string }[] })
                ?.candidates?.[0]?.finishReason;
            if (finishReason && finishReason !== "STOP") {
              return {
                reply: `IRIS response was filtered (${finishReason}). Please rephrase your question.`,
                sources: [sourceLine],
                usedLlm: false,
              };
            }
            break;
          }

          // 503 / 429 — short wait and fail-fast retry
          if (res.status === 503 || res.status === 429) {
            console.warn(`[IRIS Backend] ${model.id} returned ${res.status}. Attempt ${attempt + 1}/2. Wait 800ms...`);
            if (attempt === 0) {
              await sleep(800);
              continue;
            }
            break; // Move to next model immediately after 1 retry
          }

          // 404 — model not found, skip immediately
          if (res.status === 404) break;

          // Other 4xx — auth/key error, fail fast without loop
          return {
            reply: `⚠️ Gemini API error (${res.status}): ${rawBody.slice(0, 300)}\n\nCheck your API key and ensure the **Generative Language API** is enabled in Google Cloud Console.`,
            sources: [],
            usedLlm: false,
          };

        } catch (e) {
          lastBody = String(e);
          if (attempt === 1) break;
          await sleep(600);
        }
      }

      console.warn(`[IRIS Backend] Model ${model.id} failed (${lastStatus}), trying fallback model…`);
    }

    // All models exhausted
    return {
      reply: `⚠️ IRIS could not reach Gemini right now — all models are temporarily overloaded or unavailable.\n\n**What to try:**\n1. Wait 15–30 seconds and send your message again.\n2. Check [Google AI Studio status](https://status.cloud.google.com/).\n3. Verify your key has the **Generative Language API** enabled.\n\n*In the meantime, IRIS built-in mode can answer questions about AQI, ventilation, routes and indoor air. Just ask!*`,
      sources: [],
      usedLlm: false,
    };
  }

  // --- OpenAI ---
  if (effectiveKey && provider === "openai") {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${effectiveKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemContext },
            ...history.slice(-10),
            { role: "user", content: userMessage },
          ],
          temperature: 0.45,
          max_tokens: 600,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text: string | undefined =
          data?.choices?.[0]?.message?.content;
        if (text && text.trim()) {
          return {
            reply: text.trim(),
            sources: [sourceLine, "OpenAI GPT-4o mini"],
            usedLlm: true,
          };
        }
      } else {
        const errText = await res.text();
        return {
          reply: `⚠️ OpenAI API error (${res.status}): ${errText.slice(0, 200)}`,
          sources: [],
          usedLlm: false,
        };
      }
    } catch (e) {
      return {
        reply: `⚠️ Failed to reach OpenAI API: ${String(e).slice(0, 200)}`,
        sources: [],
        usedLlm: false,
      };
    }
  }

  // ── Context-aware built-in fallback (no API key) ──────────────────────────
  const q = userMessage.toLowerCase();
  const aqi = env.current.aqi;
  const isHigh = aqi !== null && aqi > 100;
  const aqiDisplay = aqi !== null ? String(aqi) : "Unavailable";
  const pm25Str =
    env.current.pm25 != null ? `${env.current.pm25} µg/m³` : "unavailable";

  let reply = "";

  if (
    q.includes("walk") ||
    q.includes("run") ||
    q.includes("exercise") ||
    q.includes("jog") ||
    q.includes("outdoor")
  ) {
    reply = isHigh
      ? `**Outdoor exercise not recommended right now.**\n\nAQI in ${env.locationName} is **${aqiDisplay} (${env.current.category})** with PM2.5 at **${pm25Str}**.\n\n- Shift your workout indoors (stretching, yoga, or stationary cycling)\n- Heavy breathing outdoors increases inhaled fine particulate load\n\n*${sourceLine}*`
      : `**Conditions are favorable for outdoor activity.**\n\nAQI is **${aqiDisplay} (${env.current.category})** with PM2.5 at **${pm25Str}**.\n\n- Prefer parks and green-buffered streets away from main roads\n- Avoid early-morning rush hour near arterial roads\n\n*${sourceLine}*`;
  } else if (q.includes("window") || q.includes("ventilat")) {
    reply = isHigh
      ? `**Keep windows closed.** AQI in ${env.locationName} is **${aqiDisplay}**, so opening windows draws outdoor smog indoors.\n\n${profile.hasPurifier ? "✅ Run your HEPA purifier on auto/sleep mode." : "🔒 Seal door/window gaps and damp-wipe surfaces."}\n\n*${sourceLine}*`
      : `**A 15–20 minute cross-ventilation is appropriate.** AQI is **${aqiDisplay} (${env.current.category})**—outdoor air is relatively clean now.\n\n*${sourceLine}*`;
  } else if (
    q.includes("travel") ||
    q.includes("commute") ||
    q.includes("route") ||
    q.includes("drive")
  ) {
    const validHours = env.hourly24h.filter((pt) => pt.aqi !== null);
    const bestHour = validHours.length > 0
      ? validHours.reduce((best, pt) => ((pt.aqi as number) < (best.aqi as number) ? pt : best), validHours[0])
      : { time: "14:00", aqi: aqi ?? 50 };
    reply = `**Best travel window:** around **${bestHour.time}** when modeled AQI drops to ~**${bestHour.aqi ?? "moderate"}** (currently **${aqiDisplay}**).\n\n- Use the **Exposure Map** to compare real road routes\n- Prefer enclosed transit with air conditioning over walking along arterials\n- No route is pollution-free\n\n*${sourceLine}*`;
  } else if (
    q.includes("pm2.5") ||
    q.includes("pm 2.5") ||
    q.includes("particulate") ||
    q.includes("dangerous")
  ) {
    reply = `**What is PM2.5?**\n\nPM2.5 = airborne particles ≤2.5 micrometers—about 30× thinner than a human hair. Because of their tiny size, they bypass the nose and throat and reach deep lung tissue.\n\n**${env.locationName} current PM2.5:** **${pm25Str}** (AQI **${aqiDisplay}**)\n\nWHO 24-hour guideline: 15 µg/m³.\n\n*${sourceLine}*`;
  } else if (
    q.includes("emission") ||
    q.includes("carbon") ||
    q.includes("reduce") ||
    q.includes("footprint")
  ) {
    reply = `**Top actions for your ${profile.familySize}-person household (${profile.transportPreference} transport):**\n\n1. 🚗 Carpool or combine trips to cut vehicle kilometers\n2. 🚫 Eliminate engine idling at school/work drop-offs\n3. 🍳 Use kitchen exhaust hood every time you cook\n4. 🔌 Switch off standby appliances\n\nUse the **What-If Simulator** to quantify exact CO₂ and PM2.5 reductions.`;
  } else if (q.includes("indoor") || q.includes("home") || q.includes("room")) {
    reply = `**Indoor air tips for your ${profile.homeType.replace("_", " ")} (AQI outside: ${aqi})**\n\n${
      isHigh
        ? "- 🪟 Keep exterior windows closed\n- 🌬️ Run kitchen exhaust during cooking"
        : "- 🌬️ Cross-ventilate for 20 min while outdoor air is clean"
    }\n- ${
      profile.hasPurifier
        ? "✅ Run HEPA purifier in occupied rooms"
        : "💡 Consider a True HEPA (H13) purifier—use **Indoor Air Doctor** for CADR sizing"
    }\n- Damp-wipe horizontal surfaces weekly to reduce settled PM10\n\n*${sourceLine}*`;
  } else if (q.includes("aqi") || q.includes("air quality") || q.includes("today")) {
    reply = `**Current conditions in ${env.locationName}:**\n\n| Parameter | Value |\n|-----------|-------|\n| AQI | **${aqi} — ${env.current.category}** |\n| PM2.5 | ${pm25Str} |\n| PM10 | ${env.current.pm10 != null ? env.current.pm10 + " µg/m³" : "N/A"} |\n| Temperature | ${env.current.temperatureC ?? "N/A"} °C |\n| Humidity | ${env.current.humidityPct ?? "N/A"}% |\n| Wind | ${env.current.windSpeedKmh ?? "N/A"} km/h |\n| Trend | ${env.current.trend} |\n\n*${sourceLine}*`;
  } else {
    reply = `**IRIS Assistant — Built-in Mode**\n\nI don't have a live AI key connected yet, but I can answer questions about:\n- 🌿 Morning walks & outdoor exercise\n- 🪟 Window ventilation timing\n- 🚗 Best travel windows & routes\n- 🏠 Indoor air quality & purifier sizing\n- 🌍 Family emissions & CO₂ reduction\n- 📊 PM2.5 & AQI explanations\n\n**Connect your Gemini or OpenAI key** (tap the 🔑 icon above) for open-ended AI conversation.\n\n*Current AQI in ${env.locationName}: **${aqi} — ${env.current.category}***`;
  }

  return {
    reply,
    sources: [sourceLine],
    usedLlm: false,
  };
}
