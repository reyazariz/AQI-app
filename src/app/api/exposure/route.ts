import { NextRequest, NextResponse } from "next/server";
import { compareRealRoutes } from "@/lib/services/exposure";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { origin, destination, baseAqi, mode, centerLat, centerLng } = body ?? {};

    if (typeof baseAqi !== "number") {
      return NextResponse.json(
        { error: "baseAqi is required for route exposure estimation." },
        { status: 400 }
      );
    }

    const result = await compareRealRoutes(
      String(origin ?? "Current Area"),
      String(destination ?? "City Center"),
      typeof centerLat === "number" ? centerLat : 28.6139,
      typeof centerLng === "number" ? centerLng : 77.209,
      baseAqi,
      mode === "walk_cycle" || mode === "transit" || mode === "car" ? mode : "transit"
    );

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compare routes", details: String(error) },
      { status: 500 }
    );
  }
}
