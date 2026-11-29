import { NextRequest, NextResponse } from "next/server";
import {
  diagnoseIndoorRoom,
  analyzeRoomPhotoWithAi,
  sanitizeRoomInput,
} from "@/lib/services/indoor-doctor";

const MAX_INDOOR_BODY_BYTES = 7 * 1024 * 1024; // 7MB max for base64 photo payloads

export async function POST(req: NextRequest) {
  try {
    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > MAX_INDOOR_BODY_BYTES) {
      return NextResponse.json(
        { error: "Payload Too Large: Room diagnostic payload exceeds maximum 7MB limit." },
        { status: 413 }
      );
    }

    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request payload." },
        { status: 400 }
      );
    }

    const { roomInput, outdoorAqi, outdoorHumidityPct } = body ?? {};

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

    // If an image was uploaded, trigger genuine server-side AI Vision inspection using GEMINI_API_KEY exclusively
    if (sanitized.photoDataUrl) {
      const photoResult = await analyzeRoomPhotoWithAi(
        sanitized.photoDataUrl,
        sanitized.roomType
      );
      result.visualObservations = photoResult.observations;
      (result as unknown as Record<string, unknown>).photoAnalysisMeta = {
        isAiGenerated: photoResult.isAiGenerated,
        note: photoResult.note,
        modelUsed: photoResult.modelUsed,
      };
    }

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to run indoor air diagnostic safely." },
      { status: 500 }
    );
  }
}
