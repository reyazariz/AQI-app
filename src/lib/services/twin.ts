import type {
  EnvironmentalDataset,
  HouseholdProfile,
  TwinScheduleItem,
} from "@/types/aeris";

export function generateTwinSchedule(
  env: EnvironmentalDataset,
  profile: HouseholdProfile
): TwinScheduleItem[] {
  const { current, hourly24h } = env;
  const aqi = current.aqi;
  const isPolluted = aqi > 100;
  const sourceLabel = `${current.sourceName} (${current.isDemoData ? "Demo" : "Live"})`;

  // Find lowest AQI hour in the 24h window for ventilation suggestion
  const bestHour = hourly24h.reduce(
    (best, pt) => (pt.aqi < best.aqi ? pt : best),
    hourly24h[0] ?? { time: "14:00", aqi }
  );

  return [
    {
      id: "twin-morning",
      timeBlock: "morning",
      timeRange: `${profile.morningRoutineTime} – 11:00`,
      title: isPolluted
        ? "Indoor Morning Routine & Filtered Commute Prep"
        : "Outdoor Morning Activity Window",
      action: isPolluted
        ? "Replace outdoor jogging/walks with indoor mobility or stretching; keep windows closed during morning inversion."
        : "Good window for a morning walk or outdoor stretch before midday traffic builds.",
      reason: isPolluted
        ? `Morning thermal inversions often trap pollutants near ground level (current AQI ${aqi}).`
        : `Current AQI is ${aqi}, which supports normal morning outdoor activity.`,
      expectedBenefit: isPolluted
        ? "Avoids peak morning particulate inhalation."
        : "Captures cleaner morning air for daily exercise.",
      effort: "Low",
      dataSourceOrAssumption: sourceLabel,
      status: "pending",
    },
    {
      id: "twin-afternoon",
      timeBlock: "afternoon",
      timeRange: "12:00 – 16:30",
      title:
        profile.transportPreference === "car"
          ? "Low-Exposure Transit & Errand Consolidation"
          : "Midday Commute & Ventilation Check",
      action:
        bestHour.aqi <= 100
          ? `Outdoor AQI dips near ${bestHour.aqi} around ${bestHour.time}. Use this brief window for essential errands or short ventilation.`
          : `AQI remains elevated (~${aqi}). Choose enclosed transit with cabin recirculation on, and avoid high-traffic arterial roads when walking.`,
      reason:
        "Afternoon atmospheric mixing sometimes lowers surface concentrations compared to early morning or late evening.",
      expectedBenefit:
        "Optimizes travel and errand timing around lower-concentration hours.",
      effort: "Medium",
      dataSourceOrAssumption: `24h hourly curve + ${profile.transportPreference} preference`,
      status: "pending",
    },
    {
      id: "twin-evening",
      timeBlock: "evening",
      timeRange: `${profile.returnTime} – 21:00`,
      title: "Evening Cooking & Return-Home Air Reset",
      action: isPolluted
        ? "Do NOT open exterior windows for evening cooling. Run kitchen exhaust while cooking and use HEPA filtration if available."
        : "Run kitchen exhaust while cooking and briefly cross-ventilate after dinner if outdoor AQI remains below 100.",
      reason:
        "Evening traffic peaks combined with cooling temperatures can trap pollutants outdoors while cooking adds indoor PM2.5.",
      expectedBenefit:
        "Prevents outdoor smog ingress while controlling indoor cooking particulates.",
      effort: "Low",
      dataSourceOrAssumption: `Home type: ${profile.homeType}, Ventilation: ${profile.ventilationType}`,
      status: "pending",
    },
    {
      id: "twin-night",
      timeBlock: "night",
      timeRange: "21:30 – 06:30",
      title: "Overnight Bedroom Air Quality Optimization",
      action: profile.hasPurifier
        ? "Run bedroom air purifier on quiet/sleep mode with doors closed; keep humidity between 40–55%."
        : "Keep bedroom windows closed if outdoor AQI > 100, damp-wipe bedside surfaces, and avoid burning candles or coils.",
      reason:
        "You spend 7–8 hours breathing continuously in the bedroom; minimizing dust resuspension and outdoor infiltration supports cleaner overnight air.",
      expectedBenefit:
        "Maintains steadier overnight indoor air quality for all " +
        profile.familySize +
        " household members.",
      effort: "Low",
      dataSourceOrAssumption: `Purifier available: ${profile.hasPurifier ? "Yes" : "No"}`,
      status: "pending",
    },
  ];
}
