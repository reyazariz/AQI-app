import type {
  EnvironmentalDataset,
  HouseholdProfile,
  RecommendationItem,
} from "@/types/aeris";

export function buildEnvironmentalSummary(
  env: EnvironmentalDataset,
  profile: HouseholdProfile
): string {
  const { current, locationName } = env;
  const aqi = current.aqi;

  if (aqi === null || aqi === undefined) {
    return `Environmental telemetry for ${locationName} is currently unavailable from regional atmospheric models. Recommendations are based on baseline household hygiene and indoor filtration.`;
  }

  const pm25Text =
    current.pm25 != null ? `PM2.5 is ${current.pm25} µg/m³` : "PM2.5 is unavailable";
  const windText =
    current.windSpeedKmh != null
      ? current.windSpeedKmh < 8
        ? "Low wind speeds are limiting pollutant dispersion."
        : "Moderate wind speeds are aiding partial dispersion."
      : "";

  const sensitiveNote = profile.hasSensitiveMembers
    ? " Because your household includes sensitive family members, prioritize indoor air filtration and minimize prolonged outdoor exertion."
    : "";

  if (aqi <= 50) {
    return `Air quality in ${locationName} is currently Good (AQI ${aqi}, ${pm25Text}). Outdoor activities and natural ventilation are generally favorable today. ${windText}${sensitiveNote}`;
  }
  if (aqi <= 100) {
    return `Air quality in ${locationName} is Moderate (AQI ${aqi}, ${pm25Text}). Most routines can continue normally, though unusually sensitive individuals should monitor symptoms during vigorous outdoor exercise. ${windText}${sensitiveNote}`;
  }
  if (aqi <= 150) {
    return `Air quality in ${locationName} is Unhealthy for Sensitive Groups (AQI ${aqi}, ${pm25Text}). Reduce prolonged or heavy outdoor exertion, especially for children and older adults. ${windText}${sensitiveNote}`;
  }
  return `Air quality in ${locationName} is currently ${current.category} (AQI ${aqi}, ${pm25Text}). Outdoor physical activity should be reduced; consider indoor exercise, keep windows closed, and avoid unnecessary outdoor exposure. ${windText}${sensitiveNote}`;
}

export function generateRecommendations(
  env: EnvironmentalDataset,
  profile: HouseholdProfile
): RecommendationItem[] {
  const { current } = env;
  const aqi = current.aqi;
  const isHighPollution = aqi !== null && aqi > 100;
  const isSevere = aqi !== null && aqi > 200;
  const sourceTag = `${current.sourceName} (${new Date(current.recordedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})`;

  const aqiLabel = aqi !== null ? `AQI ${aqi}` : "AQI Unavailable";

  return [
    {
      id: "rec-health",
      category: "health_outdoor",
      title: isHighPollution
        ? "Shift vigorous exercise indoors"
        : "Favorable window for outdoor movement",
      action: isHighPollution
        ? "Avoid unnecessary outdoor exercise during this high-pollution period and move workouts indoors."
        : "Schedule brisk walking or light outdoor exercise during mid-morning or afternoon.",
      reason: isHighPollution
        ? `Elevated AQI (${aqiLabel}) and higher breathing rates during exercise increase inhaled particulate exposure.`
        : `Current atmospheric levels (${aqiLabel}) support normal outdoor activity.`,
      alternative: isHighPollution
        ? "Low-impact indoor stretching, yoga, or home stationary cycling."
        : undefined,
      expectedBenefit: isHighPollution
        ? "Potentially lower inhaled PM2.5 exposure during peak respiratory demand."
        : "Supports physical activity while ambient air remains within lower risk bands.",
      effort: "Low",
      timeWindow: isHighPollution ? "Next 6–8 hours" : "10:00 – 16:00",
      dataSourceOrAssumption: sourceTag,
    },
    {
      id: "rec-transport",
      category: "transportation",
      title:
        profile.transportPreference === "car"
          ? "Combine errands or carpool today"
          : "Maintain low-emission transit routine",
      action:
        profile.transportPreference === "car"
          ? "Batch trips into a single journey or carpool for your commute; avoid engine idling at drop-offs."
          : "Continue using public transit or shared mobility and travel outside peak traffic congestion where possible.",
      reason:
        "Tailpipe emissions and brake/tire wear contribute directly to roadside NO2 and fine particulate hotspots.",
      expectedBenefit:
        "Reduces personal traffic-corridor exposure and lowers local exhaust emissions.",
      effort: "Medium",
      timeWindow: `${profile.commuteTime} & ${profile.returnTime}`,
      dataSourceOrAssumption: `Household transport profile (${profile.transportPreference}) + ${sourceTag}`,
    },
    {
      id: "rec-home",
      category: "home_environment",
      title: isHighPollution
        ? "Keep exterior windows closed & run filtration"
        : "Scheduled cross-ventilation",
      action: isHighPollution
        ? profile.hasPurifier
          ? "Keep exterior windows sealed and run your HEPA air purifier on medium/auto mode in occupied rooms."
          : "Keep exterior windows closed during high-AQI hours, seal obvious door gaps, and damp-dust hard surfaces."
        : "Open opposite windows for 20–30 minutes to flush indoor CO2 and cooking vapors.",
      reason: isHighPollution
        ? `Opening windows when outdoor AQI is ${current.aqi} allows outdoor PM2.5 to infiltrate indoor spaces.`
        : "Refreshing indoor air when outdoor AQI is low helps reduce indoor CO2 and VOC buildup.",
      expectedBenefit: isHighPollution
        ? "Helps limit indoor particulate infiltration during elevated outdoor smog."
        : "Improves indoor air freshness without introducing high outdoor particulates.",
      effort: "Low",
      timeWindow: isHighPollution ? "All day while AQI > 100" : "13:00 – 15:00",
      dataSourceOrAssumption: `Home profile (${profile.homeType}, purifier: ${profile.hasPurifier ? "yes" : "no"})`,
    },
    {
      id: "rec-family",
      category: "family_safety",
      title: isSevere
        ? "School & commute precautions for family"
        : "Daily family air check-in",
      action: isSevere
        ? "Coordinate indoor recess/drop-off wait zones and carry well-fitting N95/KF94 masks for necessary outdoor transit."
        : "Review tomorrow's forecast before planning evening outdoor play for children.",
      reason:
        "Children and older adults breathe more air per unit of body weight and are more sensitive to fine particulates.",
      expectedBenefit:
        "Reduces cumulative daily exposure for a family of " + profile.familySize + ".",
      effort: "Low",
      timeWindow: "Morning & school pick-up",
      dataSourceOrAssumption: `Family size: ${profile.familySize}, Sensitive members: ${profile.hasSensitiveMembers ? "Yes" : "No"}`,
    },
    {
      id: "rec-sustain",
      category: "sustainable_lifestyle",
      title: "Cut unnecessary standby power & kitchen smoke",
      action:
        "Use exhaust hood during cooking, avoid incense or indoor open flames, and switch off unused appliances.",
      reason:
        "Indoor combustion (cooking smoke, candles, incense) can spike indoor PM2.5 rapidly, while lowering electricity demand reduces grid emissions.",
      expectedBenefit:
        "Improves indoor air cleanliness and reduces household energy footprint.",
      effort: "Low",
      timeWindow: "Evening cooking & overnight",
      dataSourceOrAssumption: "Standard indoor source-control guidance",
    },
  ];
}
