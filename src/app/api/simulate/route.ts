import { NextRequest, NextResponse } from "next/server";
import { runWhatIfSimulation, sanitizeSimulationParams } from "@/lib/services/simulator";

export async function POST(req: NextRequest) {
  try {
    let params;
    try {
      params = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON simulation request." },
        { status: 400 }
      );
    }

    if (!params || typeof params !== "object") {
      return NextResponse.json(
        { error: "Simulation parameters object is required." },
        { status: 400 }
      );
    }

    const sanitized = sanitizeSimulationParams(params);
    const result = runWhatIfSimulation(sanitized);

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to run simulation safely." },
      { status: 500 }
    );
  }
}
