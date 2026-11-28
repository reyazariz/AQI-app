import { NextRequest, NextResponse } from "next/server";
import { diagnoseIndoorRoom } from "@/lib/services/indoor-doctor";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { roomInput, outdoorAqi, outdoorHumidityPct } = body ?? {};

    if (!roomInput || typeof roomInput.lengthM !== "number" || typeof roomInput.widthM !== "number") {
      return NextResponse.json(
        { error: "Invalid room dimensions provided." },
        { status: 400 }
      );
    }

    const result = diagnoseIndoorRoom(
      roomInput,
      typeof outdoorAqi === "number" ? outdoorAqi : 120,
      typeof outdoorHumidityPct === "number" ? outdoorHumidityPct : null
    );

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to run indoor air diagnostic", details: String(error) },
      { status: 500 }
    );
  }
}
