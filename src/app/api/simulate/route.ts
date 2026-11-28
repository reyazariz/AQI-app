import { NextRequest, NextResponse } from "next/server";
import { runWhatIfSimulation } from "@/lib/services/simulator";

export async function POST(req: NextRequest) {
  try {
    const params = await req.json();
    if (!params || typeof params.householdsCount !== "number") {
      return NextResponse.json(
        { error: "Invalid simulation parameters." },
        { status: 400 }
      );
    }
    const result = runWhatIfSimulation(params);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to run simulation", details: String(error) },
      { status: 500 }
    );
  }
}
