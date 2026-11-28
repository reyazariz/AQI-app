import { NextRequest, NextResponse } from "next/server";
import { generateIrisAssistantReply } from "@/lib/services/chat";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, env, profile, history, apiKey, provider } = body ?? {};

    if (!message || typeof message !== "string" || !env || !profile) {
      return NextResponse.json(
        { error: "Invalid request: message, env, and profile are required." },
        { status: 400 }
      );
    }

    const result = await generateIrisAssistantReply(
      message.slice(0, 1500),
      env,
      profile,
      Array.isArray(history) ? history : [],
      typeof apiKey === "string" ? apiKey : undefined,
      provider === "openai" ? "openai" : "gemini"
    );

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Assistant failed to generate a response", details: String(error) },
      { status: 500 }
    );
  }
}
