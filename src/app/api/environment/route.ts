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

    const hasLat = searchParams.has("lat") && searchParams.get("lat")?.trim() !== "";
    const hasLng = searchParams.has("lng") && searchParams.get("lng")?.trim() !== "";

    // Require latitude and longitude to be supplied together
    if (hasLat !== hasLng) {
      return NextResponse.json(
        { error: "Validation error: latitude and longitude must be supplied together." },
        { status: 400 }
      );
    }

    const preset = PRESET_CITIES.find(
      (c) => c.name.toLowerCase() === location.toLowerCase()
    );

    let lat: number;
    let lng: number;

    if (hasLat && hasLng) {
      const latVal = Number(searchParams.get("lat"));
      const lngVal = Number(searchParams.get("lng"));

      if (!Number.isFinite(latVal) || latVal < -90 || latVal > 90) {
        return NextResponse.json(
          { error: "Validation error: latitude must be a finite number between -90 and 90." },
          { status: 400 }
        );
      }

      if (!Number.isFinite(lngVal) || lngVal < -180 || lngVal > 180) {
        return NextResponse.json(
          { error: "Validation error: longitude must be a finite number between -180 and 180." },
          { status: 400 }
        );
      }

      lat = latVal;
      lng = lngVal;
    } else {
      // When both are absent: use preset coordinates
      lat = preset?.latitude ?? 28.6139;
      lng = preset?.longitude ?? 77.209;
    }

    const data = await getEnvironmentalData(location, lat, lng);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve environmental telemetry safely." },
      { status: 500 }
    );
  }
}
