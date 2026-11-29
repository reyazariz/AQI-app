import { NextRequest, NextResponse } from "next/server";
import {
  diagnoseIndoorRoom,
  analyzeRoomPhotoWithAi,
  sanitizeRoomInput,
} from "@/lib/services/indoor-doctor";

export async function POST(req: NextRequest) {
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request payload." },
        { status: 400 }
      );
    }

    const { roomInput, outdoorAqi, outdoorHumidityPct, apiKey } = body ?? {};

    if (!roomInput || typeof roomInput !== "object") {
      return NextResponse.json(
        { error: "Invalid request: roomInput object is required." },
        { status: 400 }
      );
    }

    const sanitized = sanitizeRoomInput(roomInput);
    const safeAqi = typeof outdoorAqi === "number" && Number.isFinite(outdoorAqi) ? outdoorAqi : 120;
    const safeHum = typeof outdoorHumidityPct === "number" && Number.isFinite(outdoorHumidityPct) ? outdoorHumidityPct : null;

    const result = diagnoseIndoorRoom(sanitized, safeAqi, safeHum);

    // If an image was uploaded, trigger genuine server-side AI Vision inspection
    if (sanitized.photoDataUrl) {
      const aiObservations = await analyzeRoomPhotoWithAi(
        sanitized.photoDataUrl,
        sanitized.roomType,
        typeof apiKey === "string" ? apiKey : undefined
      );
      result.visualObservations = aiObservations;
    }

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to run indoor air diagnostic safely." },
      { status: 500 }
    );
  }
}
