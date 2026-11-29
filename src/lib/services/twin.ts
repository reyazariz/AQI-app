import type {
  EnvironmentalDataset,
  HouseholdProfile,
  TwinScheduleItem,
} from "@/types/aeris";

/**
 * Dynamically generates personalized clean-air tasks based on:
 * - Current AQI and severity level (Good, Moderate, Unhealthy, Hazardous)
 * - Pollutant spikes (PM2.5, PM10, NO2, Ozone)
 * - Weather conditions (Temperature, Humidity, Wind speed, Trends)
 * - Household Profile (Family size, Sensitive members, Purifiers, Home type, Ventilation, Transport mode, Daily schedule)
 * 
 * The number of tasks and specific task details dynamically adjust according to environmental severity and household risk factors!
 */
export function generateTwinSchedule(
  env: EnvironmentalDataset,
  profile: HouseholdProfile
): TwinScheduleItem[] {
  const { current, hourly24h } = env;
  const aqi = current.aqi ?? 100;
  const isAqiAvailable = current.aqi !== null;
  const pm25 = current.pm25 ?? 35;
  const pm10 = current.pm10 ?? 60;
  const no2 = current.no2 ?? 30;
  const o3 = current.o3 ?? 45;
  const temp = current.temperatureC ?? 24;
  const humidity = current.humidityPct ?? 50;
  const windSpeed = current.windSpeedKmh ?? 12;
  const isHazardous = aqi > 250;
  const isVeryUnhealthy = aqi > 200 && aqi <= 250;
  const isUnhealthy = aqi > 150 && aqi <= 200;
  const isModeratePollution = aqi > 100 && aqi <= 150;

  const sourceLabel = `${current.sourceName} (${current.isDemoData ? "Demo" : "Live"}${isAqiAvailable ? "" : " - AQI Unavailable"})`;

  // Find lowest AQI and highest AQI hours from 24h curve (filtering out nulls)
  const validHourly = hourly24h.filter((pt) => pt.aqi !== null);
  const bestHour = validHourly.length > 0
    ? validHourly.reduce(
        (best, pt) => ((pt.aqi as number) < (best.aqi as number) ? pt : best),
        validHourly[0]
      )
    : { time: "14:00", aqi: aqi ?? 50 };

  const worstHour = validHourly.length > 0
    ? validHourly.reduce(
        (worst, pt) => ((pt.aqi as number) > (worst.aqi as number) ? pt : worst),
        validHourly[0]
      )
    : { time: "08:00", aqi: aqi ?? 100 };

  const tasks: TwinScheduleItem[] = [];

  // ==========================================
  // 1. MORNING BLOCK (Dynamic base + risk tasks)
  // ==========================================
  const morningRange = `${profile.morningRoutineTime || "06:30"} – 10:30`;

  if (isHazardous || isVeryUnhealthy) {
    tasks.push({
      id: "twin-morning-severe",
      timeBlock: "morning",
      timeRange: morningRange,
      title: "Severe Inversion Alert: Cancel All Outdoor Workouts",
      action: `Severe ambient AQI (${aqi}) with thermal inversion traps toxic fine particulates (PM2.5: ${pm25} µg/m³). Seal all balcony & window joints. Transition exercise entirely indoors with air purifiers on high speed.`,
      reason: "Early morning cold ground temperatures trap vehicle exhausts and industrial plumes within the lowest 50 meters of the atmosphere.",
      expectedBenefit: "Reduces peak respiratory intake of toxic ultra-fine particles by >85%.",
      effort: "Low",
      dataSourceOrAssumption: `AQI ${aqi} • ${sourceLabel}`,
      status: "pending",
    });
  } else if (isUnhealthy || isModeratePollution) {
    tasks.push({
      id: "twin-morning-moderate",
      timeBlock: "morning",
      timeRange: morningRange,
      title: "Shift Morning Workout Indoors & Seal Drafts",
      action: `Outdoor AQI is ${aqi} (${current.category}). Keep windows closed through morning commute rush. Opt for indoor yoga, treadmill, or bodyweight exercises rather than park jogging.`,
      reason: `Heavy morning traffic elevates roadside NO2 (${no2} µg/m³) and PM2.5 (${pm25} µg/m³).`,
      expectedBenefit: "Prevents acute airway irritation and early morning bronchospasms.",
      effort: "Low",
      dataSourceOrAssumption: `AQI ${aqi} • Morning rush-hour profile`,
      status: "pending",
    });
  } else {
    tasks.push({
      id: "twin-morning-clean",
      timeBlock: "morning",
      timeRange: morningRange,
      title: "Clean Air Outdoor Morning Walk & Aeration Window",
      action: `Air quality is clean (AQI ${aqi}). Open east and west windows for full cross-ventilation to exhaust overnight CO2, and take an active morning walk or jog outdoors before midday sun.`,
      reason: `Ambient levels are below WHO guidelines with favorable wind speeds (${windSpeed} km/h).`,
      expectedBenefit: "Restores indoor oxygen levels and lowers indoor CO2 to <600 ppm.",
      effort: "Low",
      dataSourceOrAssumption: `AQI ${aqi} (${current.category})`,
      status: "pending",
    });
  }

  // ==========================================
  // 2. COMMUTE & MIDDAY TRAVEL BLOCK (Condition & Transport Adaptive)
  // ==========================================
  const commuteRange = `${profile.commuteTime || "08:30"} – 13:00`;

  if (profile.transportPreference === "car") {
    tasks.push({
      id: "twin-commute-car",
      timeBlock: "morning",
      timeRange: commuteRange,
      title: "Vehicle Cabin Air Recirculation & Pre-Drive Flush",
      action: aqi > 100
        ? `Set car HVAC strictly to Internal Recirculation mode BEFORE entering heavy arterial roads. Keep windows rolled up completely. If parked outdoors in sun (${temp}°C), purge cabin air for 60 seconds before getting in.`
        : "Cabin air recirculation recommended during tunnel or junction stops; fresh air intake can be used on open ring roads.",
      reason: "Vehicle cabins without recirculation draw in tunnel and bumper-to-bumper tailpipe NO2 and particulate emissions up to 10× outdoor levels.",
      expectedBenefit: "Filters out 70–90% of roadway soot, black carbon, and diesel fumes.",
      effort: "Low",
      dataSourceOrAssumption: `Car transport preference • PM2.5: ${pm25} µg/m³`,
      status: "pending",
    });
  } else if (profile.transportPreference === "public_transit" || profile.transportPreference === "mixed") {
    tasks.push({
      id: "twin-commute-transit",
      timeBlock: "morning",
      timeRange: commuteRange,
      title: aqi > 120 ? "Wear N95/FFP2 Respirator on Bus/Platform Stops" : "Transit Route Air Optimization",
      action: aqi > 120
        ? `Wear an N95/KN95 respirator at above-ground transit stops and congested intersections where bus idling peaks. Choose air-conditioned metro coaches where air is mechanically filtered.`
        : "Standard transit commute is comfortable today. Keep a light mask handy if waiting near diesel bus terminals.",
      reason: "Above-ground bus stands and road crossings experience localized spikes in diesel soot and PM10 road dust.",
      expectedBenefit: "Shields lung alveoli from coarse dust and fine diesel particulates.",
      effort: "Medium",
      dataSourceOrAssumption: `Public transit commute • Current AQI ${aqi}`,
      status: "pending",
    });
  } else if (profile.transportPreference === "cycling_walk") {
    tasks.push({
      id: "twin-commute-active",
      timeBlock: "morning",
      timeRange: commuteRange,
      title: aqi > 100 ? "Re-Route Cycling Away from Arterial Corridors" : "Clean Air Green-Corridor Ride",
      action: aqi > 100
        ? `AQI is ${aqi}. Switch from main thoroughfares to backstreets, canal paths, or parkside corridors where exposure is 30–45% lower. Avoid cycling during peak rush hours (08:30–10:00).`
        : "Ideal cycling and walking conditions. Take tree-lined avenues to enjoy cleaner air and natural cooling.",
      reason: "Active cyclists inhale 2–3× higher tidal air volume per minute compared to sedentary vehicle passengers.",
      expectedBenefit: "Reduces direct inhalation of toxic combustion gases by ~35%.",
      effort: "Medium",
      dataSourceOrAssumption: `Active mobility profile • Current AQI ${aqi}`,
      status: "pending",
    });
  } else {
    // Carpool preference
    tasks.push({
      id: "twin-commute-carpool",
      timeBlock: "morning",
      timeRange: commuteRange,
      title: "Carpool Route Coordination & Cabin Air Hygiene",
      action: "Coordinate pick-up points on quiet side-streets rather than idling at busy intersections. Keep car cabin air filter active during the joint commute.",
      reason: "Carpooling reduces community tailpipe emissions while minimizing idle waiting at high-pollution junctions.",
      expectedBenefit: "Reduces household commute footprint while maintaining clean in-cabin air.",
      effort: "Low",
      dataSourceOrAssumption: "Carpool preference",
      status: "pending",
    });
  }

  // ==========================================
  // 3. MIDDAY / AFTERNOON VENTILATION & SOLAR BLOCK
  // ==========================================
  const afternoonRange = "12:30 – 16:30";

  if (bestHour.aqi !== null && bestHour.aqi <= 90) {
    tasks.push({
      id: "twin-afternoon-ventilation-open",
      timeBlock: "afternoon",
      timeRange: `${bestHour.time} – 16:00`,
      title: `Optimal Ventilation Window (AQI Dips to ${bestHour.aqi})`,
      action: `Forecast shows air quality improves to AQI ${bestHour.aqi} around ${bestHour.time} due to solar mixing and wind (${windSpeed} km/h). Open cross-ventilation windows for 25–40 minutes to flush indoor stale air.`,
      reason: "Solar heating creates vertical convective thermals that disperse surface pollutants during midday hours.",
      expectedBenefit: "Flushes accumulated indoor volatile organic compounds (VOCs) and stale carbon dioxide without bringing in heavy smog.",
      effort: "Low",
      dataSourceOrAssumption: `24h hourly forecast curve (lowest at ${bestHour.time})`,
      status: "pending",
    });
  } else {
    tasks.push({
      id: "twin-afternoon-ventilation-closed",
      timeBlock: "afternoon",
      timeRange: afternoonRange,
      title: "Maintain Closed Envelope & Run Interior Purifier",
      action: `Midday AQI remains elevated (${aqi}). Keep windows shut. ${
        profile.hasPurifier
          ? "Run indoor HEPA purifier at medium fan speed in primary occupied rooms."
          : "Avoid indoor dust generation, damp-mop hard floors, and avoid opening exterior doors unnecessarily."
      }`,
      reason: `Midday ozone (O3: ${o3} µg/m³) and photochemical smog are elevated under sunlight, making outdoor aeration counterproductive.`,
      expectedBenefit: "Keeps indoor PM2.5 under 25 µg/m³ while outside air is polluted.",
      effort: "Low",
      dataSourceOrAssumption: `Ozone: ${o3} µg/m³ • Purifier: ${profile.hasPurifier ? "Active" : "None"}`,
      status: "pending",
    });
  }

  // ==========================================
  // 4. SENSITIVE MEMBERS TASK (Conditional on family profile)
  // ==========================================
  if (profile.hasSensitiveMembers && aqi > 80) {
    tasks.push({
      id: "twin-sensitive-protection",
      timeBlock: "afternoon",
      timeRange: "14:00 – 17:30",
      title: "Vulnerable Member Respiratory Shield Protocol",
      action: `For children, elderly, or asthma/respiratory-sensitive family members: cancel outdoor playtime or garden walks. Keep oral hydration high and verify inhaler or medication accessibility. Keep bedroom humidity at 45–55%.`,
      reason: "Children inhale more air per kilogram of body weight than adults, and developing lungs have higher vulnerability to PM2.5 infiltration.",
      expectedBenefit: "Prevents asthma flare-ups, wheezing, and allergic rhinitis triggers.",
      effort: "Medium",
      dataSourceOrAssumption: "Sensitive household members flag active",
      status: "pending",
    });
  }

  // ==========================================
  // 5. HOME TYPE & VENTILATION ADAPTIVE TASK
  // ==========================================
  if (profile.homeType === "apartment") {
    tasks.push({
      id: "twin-home-apartment",
      timeBlock: "evening",
      timeRange: "17:30 – 19:30",
      title: "Apartment Balcony Door Seal & Corridor Dampener",
      action: aqi > 100
        ? "Check weatherstripping on street-facing balcony doors. Common stairwells and corridors can channel street exhaust upward (stack effect); keep front entry door draft-sealed."
        : "Balcony doors can be cracked open slightly for evening airflow if outdoor wind is favorable.",
      reason: "Multi-story buildings experience the 'stack effect', drawing street pollutants upward through hallways and service shafts.",
      expectedBenefit: "Stops vertical drift of exhaust fumes into upper floor living spaces.",
      effort: "Low",
      dataSourceOrAssumption: "Home type: Apartment",
      status: "pending",
    });
  } else if (profile.homeType === "independent_house") {
    tasks.push({
      id: "twin-home-house",
      timeBlock: "evening",
      timeRange: "17:30 – 19:30",
      title: "Ground-Floor Perimeter & Driveway Dust Mitigation",
      action: pm10 > 100
        ? `Coarse dust is elevated (PM10: ${pm10} µg/m³). Lightly spray perimeter courtyard or driveway tiles with water mist rather than dry-sweeping, which resuspends settled dust into ground floor windows.`
        : "Inspect perimeter ground drains and porch plants; gentle evening misting keeps boundary air clean.",
      reason: "Independent houses have ground-level entry points vulnerable to vehicular tire dust and road resuspension.",
      expectedBenefit: "Prevents 40% of ground-level dust from migrating into entryways.",
      effort: "Medium",
      dataSourceOrAssumption: `Home type: Independent House • PM10: ${pm10} µg/m³`,
      status: "pending",
    });
  }

  // ==========================================
  // 6. EVENING RETURN & KITCHEN COOKING RESET
  // ==========================================
  const eveningRange = `${profile.returnTime || "18:30"} – 21:30`;

  tasks.push({
    id: "twin-evening-reset",
    timeBlock: "evening",
    timeRange: eveningRange,
    title: "Kitchen Exhaust Range Hood & Evening Air Reset",
    action: `Run kitchen range hood or mechanical exhaust on high during all cooking (especially frying or sautéing) and keep it running for 10 minutes post-cooking. ${
      aqi > 100
        ? "Do NOT open exterior windows for cooking ventilation; rely entirely on direct ducted exhaust."
        : "Cross-ventilate briefly if outdoor air remains below 90 AQI."
    }`,
    reason: `Indoor frying and high-heat cooking generate ultrafine particulates up to 300 µg/m³ in unventilated kitchens. Evening outdoor AQI typically spikes around ${worstHour.time} (~${worstHour.aqi} AQI).`,
    expectedBenefit: "Removes 80–90% of indoor cooking PM2.5 at the source before it distributes across living rooms.",
    effort: "Low",
    dataSourceOrAssumption: `Family size: ${profile.familySize} • Kitchen dynamics`,
    status: "pending",
  });

  // ==========================================
  // 7. HIGH FAMILY SIZE PROTOCOL (If >= 4 members)
  // ==========================================
  if (profile.familySize >= 4) {
    tasks.push({
      id: "twin-family-co2-control",
      timeBlock: "evening",
      timeRange: "20:00 – 22:00",
      title: "Multi-Occupant CO2 Monitoring & Internal Door Airflow",
      action: `With ${profile.familySize} family members in the home, carbon dioxide and human metabolic moisture build up rapidly in closed rooms. Keep interior doors between bedrooms and living areas ajar to equalize indoor air volume and prevent localized CO2 spikes (>1,200 ppm).`,
      reason: "Four or more adults/teens in sealed rooms can double indoor CO2 in under 90 minutes, leading to morning headaches and sluggishness.",
      expectedBenefit: "Prevents indoor hypercapnia and maintains high cognitive sleep quality.",
      effort: "Low",
      dataSourceOrAssumption: `Family size: ${profile.familySize} members`,
      status: "pending",
    });
  }

  // ==========================================
  // 8. NIGHT BEDROOM PURIFICATION PROTOCOL
  // ==========================================
  const nightRange = "21:30 – 06:30";

  tasks.push({
    id: "twin-night-bedroom",
    timeBlock: "night",
    timeRange: nightRange,
    title: profile.hasPurifier
      ? "Overnight HEPA Sleep Mode & Acoustic Purification"
      : "Nighttime Air Trap & Surface Dust Suppression",
    action: profile.hasPurifier
      ? "Position air purifier 1.5–2 meters away from bed headboards. Run on quiet Night/Sleep Mode (whisper fan <30 dB) with bedroom doors shut to establish a clean micro-climate."
      : aqi > 100
        ? `Outdoor AQI is ${aqi}. Ensure bedroom windows are latch-locked. Lightly damp-wipe nightstands to trap settled dust; keep indoor humidity at ${humidity < 40 ? "45% using a clean humidifier" : "moderate levels"}. Avoid room incense or mosquito coils.`
        : "Keep bedroom windows cracked open slightly for fresh airflow if overnight temperature and AQI remain favorable.",
    reason: `You spend 7–8 continuous hours breathing in the bedroom. At night, ground air cooling traps outdoor pollutants, making bedroom sealing essential when AQI is ${aqi}.`,
    expectedBenefit: `Delivers steady clean-air sleep breathing for all ${profile.familySize} household members, reducing next-day airway inflammation.`,
    effort: "Low",
    dataSourceOrAssumption: `Purifier: ${profile.hasPurifier ? "Equipped" : "None"} • Humidity: ${humidity}%`,
    status: "pending",
  });

  return tasks;
}
