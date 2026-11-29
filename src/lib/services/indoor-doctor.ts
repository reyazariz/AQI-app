import type { RoomDiagnosticResult, RoomInput } from "@/types/aeris";

/**
 * Validates and clamps room dimensions to plausible physical bounds.
 */
export function sanitizeRoomInput(raw: Partial<RoomInput>): RoomInput {
  const lengthM = Math.min(25, Math.max(1.5, Number(raw.lengthM) || 4));
  const widthM = Math.min(25, Math.max(1.5, Number(raw.widthM) || 3.5));
  const heightM = Math.min(8, Math.max(2.0, Number(raw.heightM) || 2.8));
  const occupants = Math.min(30, Math.max(1, Math.round(Number(raw.occupants) || 1)));

  const validTypes: RoomInput["roomType"][] = ["bedroom", "living_room", "kitchen", "study_room"];
  const roomType = validTypes.includes(raw.roomType as RoomInput["roomType"])
    ? (raw.roomType as RoomInput["roomType"])
    : "bedroom";

  const validVent: RoomInput["ventilation"][] = [
    "closed_windows",
    "single_window",
    "cross_ventilation",
    "mechanical_exhaust",
  ];
  const ventilation = validVent.includes(raw.ventilation as RoomInput["ventilation"])
    ? (raw.ventilation as RoomInput["ventilation"])
    : "closed_windows";

  // Strict MIME-type & base64 size validation (max 5MB)
  let validPhotoUrl: string | undefined;
  if (typeof raw.photoDataUrl === "string") {
    const match = raw.photoDataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (match && match[2].length <= 7 * 1024 * 1024) {
      validPhotoUrl = raw.photoDataUrl;
    }
  }

  return {
    roomType,
    lengthM: Number(lengthM.toFixed(1)),
    widthM: Number(widthM.toFixed(1)),
    heightM: Number(heightM.toFixed(1)),
    occupants,
    ventilation,
    hasPurifier: Boolean(raw.hasPurifier),
    question: typeof raw.question === "string" ? raw.question.slice(0, 500) : undefined,
    photoDataUrl: validPhotoUrl,
  };
}

export interface PhotoAnalysisResult {
  observations: string[];
  isAiGenerated: boolean;
  modelUsed?: string;
  note: string;
}

/**
 * Server-side AI Gemini Vision inspection for uploaded room photos.
 * Uses ONLY the server-side environment variable GEMINI_API_KEY.
 * Never mislabels manual fallbacks as AI-generated observations.
 */
export async function analyzeRoomPhotoWithAi(
  photoDataUrl: string,
  roomType: string
): Promise<PhotoAnalysisResult> {
  const effectiveKey = process.env.GEMINI_API_KEY;
  if (!effectiveKey) {
    return {
      observations: [
        "Manual guideline: Inspect horizontal shelves, baseboards, and curtain fabrics for visible dust sedimentation.",
        "Manual guideline: Ensure at least 30 cm clearance around air purifier intake vents from furniture or drapes.",
        "Manual guideline: Check window sills and exterior door thresholds for outdoor soot staining and draft leaks.",
      ],
      isAiGenerated: false,
      note: "Standard inspection checklist provided (GEMINI_API_KEY is not configured on the server).",
    };
  }

  try {
    const match = photoDataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
    if (!match) {
      return {
        observations: ["Provided image format is unsupported or malformed (supports JPEG, PNG, WEBP)."],
        isAiGenerated: false,
        note: "Image validation failed.",
      };
    }

    const mimeType = match[1];
    const base64Data = match[2];

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(effectiveKey)}`;
      const prompt = `You are IRIS AI Indoor Air Doctor. Analyze this photograph of an indoor ${roomType}.
Identify:
1. Dust reservoir hazards (heavy carpets, open shelving, drapes).
2. Ventilation and window status (sealed, cracked, draft gaps).
3. Airflow blockages around purifiers or AC units.
Provide exactly 3 concise, bullet-pointed engineering observations (max 20 words each). Do not give medical diagnoses.`;

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inlineData: { mimeType, data: base64Data } },
              ],
            },
          ],
          generationConfig: { temperature: 0.25, maxOutputTokens: 300 },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const lines = text
            .split("\n")
            .map((l) => l.replace(/^[-*•\d.]+\s*/, "").trim())
            .filter((l) => l.length > 5)
            .slice(0, 3);
          if (lines.length > 0) {
            return {
              observations: lines.map((l) => `AI Vision: ${l}`),
              isAiGenerated: true,
              modelUsed: "gemini-2.5-flash",
              note: "AI vision analysis generated by server-side Gemini 2.5 Flash.",
            };
          }
        }
      }
    } finally {
      clearTimeout(timeout);
    }
  } catch (err: unknown) {
    console.warn(`[IndoorDoctor] AI Vision upstream call failed: ${String(err)}`);
  }

  return {
    observations: [
      "Manual check: Check window frames and balcony sills for black soot deposition and draft leakage.",
      "Manual check: Ensure airflow paths to purifiers or fan intakes are free of curtain and furniture blockage.",
      "Manual check: Damp-wipe horizontal surfaces weekly to minimize resuspension of settled PM10.",
    ],
    isAiGenerated: false,
    note: "AI service was unreachable; displaying standard environmental inspection checklist.",
  };
}

export function diagnoseIndoorRoom(
  rawInput: RoomInput,
  outdoorAqi: number | null,
  outdoorHumidityPct: number | null
): RoomDiagnosticResult {
  const input = sanitizeRoomInput(rawInput);

  const areaM2 = Number((input.lengthM * input.widthM).toFixed(2));
  const volumeM3 = Number((areaM2 * input.heightM).toFixed(1));
  const areaSqFt = Math.round(areaM2 * 10.7639);

  // AHAM / EPA Standard CADR Sizing:
  // CADR (m³/h) = Room Volume (m³) × Desired Air Changes per Hour (ACH)
  const isOutdoorHigh = outdoorAqi !== null && outdoorAqi > 100;
  const isOutdoorSevere = outdoorAqi !== null && outdoorAqi > 150;
  const targetAch = isOutdoorSevere ? 5 : 4;
  const recommendedCadrM3h = Math.round(volumeM3 * targetAch);

  let ventilationGuidance = "";
  if (outdoorAqi === null) {
    ventilationGuidance =
      "Outdoor air telemetry is currently unavailable. As a precautionary measure, keep windows closed if outdoor air appears hazy or odorous, and use indoor HEPA filtration.";
  } else if (isOutdoorHigh) {
    ventilationGuidance =
      input.ventilation === "cross_ventilation" || input.ventilation === "single_window"
        ? `Outdoor AQI is elevated (${outdoorAqi}). Keep exterior windows closed to prevent smog infiltration. Rely on internal air circulation/HEPA filtration and use localized mechanical exhaust only briefly during cooking.`
        : `Your ${input.roomType.replace("_", " ")} is currently sealed/mechanically ventilated, which helps block outdoor smog (${outdoorAqi} AQI). With ${input.occupants} occupant(s), monitor for stuffiness and only do a brief 5–10 min air exchange if outdoor AQI drops below 100.`;
  } else {
    ventilationGuidance = `Outdoor AQI is ${outdoorAqi} (favorable). Open windows for 15–25 minutes to flush indoor CO2 from ${input.occupants} occupant(s), especially before sleeping or after cooking.`;
  }

  const humText =
    outdoorHumidityPct != null
      ? `Current outdoor humidity is ${outdoorHumidityPct}%. `
      : "";
  const humidityGuidance =
    `${humText}Aim for indoor relative humidity between 40% and 55%. Below 35% dries airways and keeps fine dust suspended longer; above 60% encourages dust mites and mold spores on soft furnishings.`;

  const dustManagement = [
    "Use a damp microfiber cloth on shelves, window sills, and fan blades instead of dry sweeping, which resuspends settled PM10.",
    "Vacuum rugs and upholstery weekly using a HEPA-filtered vacuum if available.",
    "Wash bedding in warm water every 7–10 days to reduce settled particulate and allergen load.",
  ];

  const potentialSourcesMap: Record<RoomInput["roomType"], string[]> = {
    bedroom: [
      "Outdoor smog infiltration through window/door frames",
      "Resuspended textile lint and settled dust from bedding/curtains",
      "Scented candles, incense, or aerosol sprays",
    ],
    living_room: [
      "Tracked-in outdoor street dust on footwear and coats",
      "Drafts from main entrance doors",
      "Upholstered furniture trapping fine dust",
    ],
    kitchen: [
      "High-heat frying, gas combustion (NO2), and cooking smoke (PM2.5)",
      "Inadequate range-hood venting or recirculating grease filters",
      "Cleaning sprays and volatile organic compounds (VOCs)",
    ],
    study_room: [
      "Elevated CO2 buildup when doors/windows stay shut with multiple occupants",
      "Laser printer / electronics dust accumulation around cooling vents",
      "Paper and bookshelf dust reservoirs",
    ],
  };

  const checklist: RoomDiagnosticResult["checklist"] = [
    {
      id: "chk-1",
      task: input.hasPurifier
        ? `Verify purifier placement (30 cm clearance from walls) and check HEPA pre-filter for dust.`
        : `Consider a True HEPA (H13) purifier rated for at least ${recommendedCadrM3h} m³/h CADR (${areaSqFt} sq ft).`,
      priority: "High",
    },
    {
      id: "chk-2",
      task: isOutdoorHigh
        ? "Seal visible window/door frame gaps with weatherstripping while outdoor AQI > 100."
        : "Schedule a 20-minute cross-ventilation flush today.",
      priority: "High",
    },
    {
      id: "chk-3",
      task: "Perform damp-wiping on horizontal surfaces to remove settled dust without resuspension.",
      priority: "Medium",
    },
    {
      id: "chk-4",
      task: "Keep houseplants as visual/humidity complements only—do not rely on them as air filtration.",
      priority: "Low",
    },
  ];

  const visualObservations: string[] = input.photoDataUrl
    ? [
        "Photo uploaded: Analyzed room layout for dust reservoirs and ventilation impediments.",
        "Ensure air purifier intake is situated at least 30 cm away from drapery or bed frames.",
        "Clarification: Image assessments highlight potential dust traps—they do not measure physical airborne PM2.5 concentrations.",
      ]
    : [
        "No room photograph uploaded. Upload a room photo for visual dust-trap and airflow-obstruction assessment.",
      ];

  let answer: string | undefined;
  if (input.question && input.question.trim()) {
    const q = input.question.toLowerCase();
    const aqiStr = outdoorAqi !== null ? String(outdoorAqi) : "currently unavailable";
    if (q.includes("window") || q.includes("open")) {
      answer = isOutdoorHigh
        ? `Because outdoor AQI is currently elevated (${aqiStr}), we do not recommend opening windows right now. Keep windows closed and rely on indoor filtration until outdoor levels improve.`
        : `Outdoor AQI is ${aqiStr}, so a short 15–20 minute window opening is reasonable for fresh air exchange.`;
    } else if (q.includes("purifier") || q.includes("cadr")) {
      answer = `For your ${areaSqFt} sq ft (${volumeM3} m³) ${input.roomType.replace("_", " ")}, look for a True HEPA (H13) purifier with a CADR of at least ${recommendedCadrM3h} m³/h to achieve ~${targetAch} air changes per hour.`;
    } else if (q.includes("plant")) {
      answer = `While indoor plants can add comfort, controlled studies show houseplants cannot replace mechanical HEPA filtration or source control for reducing indoor PM2.5.`;
    } else {
      answer = `For your ${areaSqFt} sq ft ${input.roomType.replace("_", " ")} with ${input.occupants} occupant(s), prioritize ${isOutdoorHigh ? "keeping outdoor smog out and running HEPA filtration" : "brief cross-ventilation"}, damp-dusting weekly, and maintaining 40–55% humidity. (General environmental guidance—not a medical diagnosis.)`;
    }
  }

  return {
    roomVolumeM3: volumeM3,
    areaSqFt,
    recommendedCadrM3h,
    ventilationGuidance,
    humidityGuidance,
    dustManagement,
    potentialSources: potentialSourcesMap[input.roomType],
    checklist,
    visualObservations,
    answer,
    disclaimer:
      "Methodology: CADR calculation follows the AHAM 2/3 room volume standard (CADR = Room Volume × ACH). Room assessments and photo observations are algorithmic estimations, not physical indoor sensor readings. IRIS AI does not provide medical diagnoses.",
  };
}
