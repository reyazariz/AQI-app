import { NextRequest, NextResponse } from "next/server";
import { compareRealRoutes } from "@/lib/services/exposure";

export async function POST(req: NextRequest) {
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON route request." },
        { status: 400 }
      );
    }

    const { origin, destination, baseAqi, mode, centerLat, centerLng } = body ?? {};

    // Validate inputs
    const cleanOrigin = typeof origin === "string" ? origin.slice(0, 100) : "Current Area";
    const cleanDest = typeof destination === "string" ? destination.slice(0, 100) : "City Center";

    const safeAqi = typeof baseAqi === "number" && Number.isFinite(baseAqi) ? Math.max(1, Math.min(600, baseAqi)) : 100;
    const safeLat = typeof centerLat === "number" && Number.isFinite(centerLat) && Math.abs(centerLat) <= 90 ? centerLat : 28.6139;
    const safeLng = typeof centerLng === "number" && Number.isFinite(centerLng) && Math.abs(centerLng) <= 180 ? centerLng : 77.209;

    const validModes = ["walk_cycle", "transit", "car"] as const;
    const safeMode = validModes.includes(mode) ? mode : "transit";

    const result = await compareRealRoutes(
      cleanOrigin,
      cleanDest,
      safeLat,
      safeLng,
      safeAqi,
      safeMode
    );

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compare routes safely." },
      { status: 500 }
    );
  }
}
