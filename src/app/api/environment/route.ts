import { NextRequest, NextResponse } from "next/server";
import { getEnvironmentalData, PRESET_CITIES } from "@/lib/services/environmental";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawLocation = searchParams.get("location");
    
    // Validate and bound location name
    if (rawLocation && rawLocation.length > 100) {
      return NextResponse.json(
        { error: "Validation error: location name exceeds maximum limit of 100 characters." },
        { status: 400 }
      );
    }
    const location = (rawLocation?.trim() || PRESET_CITIES[0].name).slice(0, 100);

    // Validate coordinate ranges strictly (-90 <= lat <= 90, -180 <= lng <= 180)
    if (searchParams.has("lat")) {
      const latVal = Number(searchParams.get("lat"));
      if (!Number.isFinite(latVal) || latVal < -90 || latVal > 90) {
        return NextResponse.json(
          { error: "Validation error: latitude must be a finite number between -90 and 90." },
          { status: 400 }
        );
      }
    }

    if (searchParams.has("lng")) {
      const lngVal = Number(searchParams.get("lng"));
      if (!Number.isFinite(lngVal) || lngVal < -180 || lngVal > 180) {
        return NextResponse.json(
          { error: "Validation error: longitude must be a finite number between -180 and 180." },
          { status: 400 }
        );
      }
    }

    const latParam = Number(searchParams.get("lat"));
    const lngParam = Number(searchParams.get("lng"));

    const preset = PRESET_CITIES.find(
      (c) => c.name.toLowerCase() === location.toLowerCase()
    );

    const lat = Number.isFinite(latParam) && latParam >= -90 && latParam <= 90 ? latParam : preset?.latitude ?? 28.6139;
    const lng = Number.isFinite(lngParam) && lngParam >= -180 && lngParam <= 180 ? lngParam : preset?.longitude ?? 77.209;

    const data = await getEnvironmentalData(location, lat, lng);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve environmental telemetry safely." },
      { status: 500 }
    );
  }
}
