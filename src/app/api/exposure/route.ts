import { NextRequest, NextResponse } from "next/server";
import { compareRealRoutes } from "@/lib/services/exposure";
import { readBoundedJson } from "@/lib/utils/api-security";

const MAX_EXPOSURE_BODY_BYTES = 64 * 1024; // 64 KB max

export async function POST(req: NextRequest) {
  try {
    const { data: body, errorResponse } = await readBoundedJson<Record<string, unknown>>(
      req,
      MAX_EXPOSURE_BODY_BYTES
    );
    if (errorResponse) return errorResponse;

    const { origin, destination, baseAqi, mode, centerLat, centerLng } = (body as Record<string, unknown>) ?? {};

    // Validate inputs
    const cleanOrigin = typeof origin === "string" ? origin.slice(0, 100) : "Current Area";
    const cleanDest = typeof destination === "string" ? destination.slice(0, 100) : "City Center";

    const safeAqi = typeof baseAqi === "number" && Number.isFinite(baseAqi) ? Math.max(1, Math.min(600, baseAqi)) : 100;
    const safeLat = typeof centerLat === "number" && Number.isFinite(centerLat) && Math.abs(centerLat) <= 90 ? centerLat : 28.6139;
    const safeLng = typeof centerLng === "number" && Number.isFinite(centerLng) && Math.abs(centerLng) <= 180 ? centerLng : 77.209;

    const validModes = ["walk_cycle", "transit", "car"] as const;
    const safeMode = typeof mode === "string" && (validModes as readonly string[]).includes(mode)
      ? (mode as "walk_cycle" | "transit" | "car")
      : "transit";

    const result = await compareRealRoutes(
      cleanOrigin,
      cleanDest,
      safeLat,
      safeLng,
      safeAqi,
      safeMode
    );

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to compare routes safely." },
      { status: 500 }
    );
  }
}
