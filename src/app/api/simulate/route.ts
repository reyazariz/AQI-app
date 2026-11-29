import { NextRequest, NextResponse } from "next/server";
import { runWhatIfSimulation, sanitizeSimulationParams } from "@/lib/services/simulator";
import { readBoundedJson } from "@/lib/utils/api-security";

const MAX_SIM_BODY_BYTES = 32 * 1024; // 32 KB max

export async function POST(req: NextRequest) {
  try {
    const { data: params, errorResponse } = await readBoundedJson<Record<string, unknown>>(
      req,
      MAX_SIM_BODY_BYTES
    );
    if (errorResponse) return errorResponse;

    if (!params || typeof params !== "object") {
      return NextResponse.json(
        { error: "Simulation parameters object is required." },
        { status: 400 }
      );
    }

    const sanitized = sanitizeSimulationParams(params);
    const result = runWhatIfSimulation(sanitized);

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to run simulation safely." },
      { status: 500 }
    );
  }
}
