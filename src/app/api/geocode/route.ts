import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q");
  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");

  try {
    // Reverse geocode from GPS coordinates
    if (lat && lng) {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`,
        {
          headers: { "User-Agent": "IRIS-AI-CleanAirPlatform/1.0" },
          next: { revalidate: 3600 },
        }
      );
      if (res.ok) {
        const data = await res.json();
        const addr = data.address ?? {};
        const name =
          addr.suburb ||
          addr.neighbourhood ||
          addr.city ||
          addr.town ||
          addr.state_district ||
          addr.state ||
          `Location (${Number(lat).toFixed(2)}, ${Number(lng).toFixed(2)})`;
        return NextResponse.json({
          name,
          latitude: Number(lat),
          longitude: Number(lng),
          country: addr.country ?? "",
        });
      }
      return NextResponse.json({
        name: `My Location (${Number(lat).toFixed(2)}, ${Number(lng).toFixed(2)})`,
        latitude: Number(lat),
        longitude: Number(lng),
        country: "",
      });
    }

    // Forward search by city/place name
    if (query && query.trim().length >= 2) {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=5&language=en&format=json`,
        { next: { revalidate: 3600 } }
      );
      if (res.ok) {
        const data = await res.json();
        const results = (data.results ?? []).map(
          (r: {
            name: string;
            latitude: number;
            longitude: number;
            country?: string;
            admin1?: string;
          }) => ({
            name: r.admin1 ? `${r.name}, ${r.admin1}` : r.name,
            latitude: r.latitude,
            longitude: r.longitude,
            country: r.country ?? "",
          })
        );
        return NextResponse.json({ results });
      }
    }

    return NextResponse.json({ results: [] });
  } catch (error) {
    return NextResponse.json(
      { error: "Geocoding failed", details: String(error) },
      { status: 500 }
    );
  }
}
