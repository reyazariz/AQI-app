import type { RoomDiagnosticResult, RoomInput } from "@/types/aeris";

export function diagnoseIndoorRoom(
  input: RoomInput,
  outdoorAqi: number,
  outdoorHumidityPct: number | null
): RoomDiagnosticResult {
  const areaM2 = Math.max(4, input.lengthM * input.widthM);
  const volumeM3 = Number((areaM2 * input.heightM).toFixed(1));
  const areaSqFt = Math.round(areaM2 * 10.764);

  // Target 4.5 Air Changes per Hour (ACH) for polluted winter smog conditions
  const targetAch = outdoorAqi > 150 ? 5 : 4;
  const recommendedCadrM3h = Math.round(volumeM3 * targetAch);

  const isOutdoorHigh = outdoorAqi > 100;

  let ventilationGuidance = "";
  if (isOutdoorHigh) {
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
        "Visual inspection note (AI-assisted): Check horizontal surfaces, curtain folds, and AC/window ledges visible in the room for settled dust accumulation.",
        "Visual inspection note: Ensure any air purifier or fan intake is not blocked by curtains, bedframes, or desks.",
        "Reminder: Visual photo checks identify potential dust traps and airflow obstructions—they do NOT measure airborne PM2.5 or gas concentrations.",
      ]
    : [
        "No room photograph uploaded yet. Upload a room photo for visual dust-trap and airflow-obstruction observations.",
      ];

  let answer: string | undefined;
  if (input.question && input.question.trim()) {
    const q = input.question.toLowerCase();
    if (q.includes("window") || q.includes("open")) {
      answer = isOutdoorHigh
        ? `Because outdoor AQI is currently ${outdoorAqi}, we do not recommend opening windows right now. Keep windows closed and rely on indoor filtration until outdoor levels improve.`
        : `Outdoor AQI is ${outdoorAqi}, so a short 15–20 minute window opening is reasonable for fresh air exchange.`;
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
      "Distinction: Room sizing & visual observations are engineering/AI estimates, not confirmed indoor sensor measurements. AERIS AI does not diagnose health conditions.",
  };
}
