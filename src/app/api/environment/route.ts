import { NextRequest, NextResponse } from "next/server";
import { getEnvironmentalData, PRESET_CITIES } from "@/lib/services/environmental";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const location = searchParams.get("location") || PRESET_CITIES[0].name;
    const latParam = Number(searchParams.get("lat"));
    const lngParam = Number(searchParams.get("lng"));

    const preset = PRESET_CITIES.find(
      (c) => c.name.toLowerCase() === location.toLowerCase()
    );

    const lat = Number.isFinite(latParam) && latParam !== 0 ? latParam : preset?.latitude ?? 28.6139;
    const lng = Number.isFinite(lngParam) && lngParam !== 0 ? lngParam : preset?.longitude ?? 77.209;

    const data = await getEnvironmentalData(location, lat, lng);
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to retrieve environmental data", details: String(error) },
      { status: 500 }
    );
  }
}
