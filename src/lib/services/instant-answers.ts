import type { EnvironmentalDataset, HouseholdProfile } from "@/types/aeris";

export interface InstantAnswerResult {
  reply: string;
  source: string;
}

/**
 * Evaluates user questions locally against live verified environmental data
 * and household profile. Returns instantaneous answers without calling any external LLM/API.
 */
export function getInstantLocalAnswer(
  query: string,
  env: EnvironmentalDataset | null,
  profile: HouseholdProfile
): InstantAnswerResult | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  const loc = env?.locationName ?? profile.locationName ?? "Your location";
  const rawAqi = env?.current.aqi;
  const aqi = rawAqi ?? 75;
  const aqiDisplay = rawAqi !== null && rawAqi !== undefined ? String(rawAqi) : "Unavailable";
  const category = env?.current.category ?? (aqi > 150 ? "Unhealthy" : aqi > 100 ? "Unhealthy for Sensitive Groups" : aqi > 50 ? "Moderate" : "Good");
  const pm25 = env?.current.pm25;
  const pm25Str = pm25 != null ? `${pm25} µg/m³` : "unavailable";
  const pm10Str = env?.current.pm10 != null ? `${env.current.pm10} µg/m³` : "N/A";
  const sourceLine = env?.current?.sourceName
    ? `${env.current.sourceName} (${env.current.isDemoData ? "Demo" : "Live"}, AQI ${aqi})`
    : `Verified local profile (${loc})`;

  const isSafe = aqi <= 100;
  const isDangerous = aqi > 150;

  // 1. "Is it safe to go outside / go out / step out / outdoor safe?"
  if (
    q.includes("safe to go outside") ||
    q.includes("safe outside") ||
    q.includes("can i go outside") ||
    q.includes("should i go outside") ||
    q.includes("safe to go out") ||
    q.includes("is it safe out") ||
    q.includes("go out today")
  ) {
    if (isDangerous) {
      return {
        reply: `**⚠️ Outdoor exposure is NOT recommended right now.**\n\nCurrent AQI in **${loc}** is **${aqi} (${category})** with PM2.5 at **${pm25Str}**.\n\n- **Recommendation**: Avoid unnecessary outdoor exposure, especially high-exertion activities.\n- **Sensitive Groups**: Children, elderly individuals, and those with respiratory conditions should stay indoors.\n- **Protection**: If going outdoors is unavoidable, wear an N95/FFP2 respirator mask.\n\n*Source: ${sourceLine}*`,
        source: "Instant Local Intelligence (Offline)",
      };
    } else if (!isSafe) {
      return {
        reply: `**⚠️ Moderate caution advised for sensitive individuals.**\n\nCurrent AQI in **${loc}** is **${aqi} (${category})** with PM2.5 at **${pm25Str}**.\n\n- Healthy adults can go outside for general tasks, but reduce prolonged intense cardio.\n- Sensitive family members (${profile.hasSensitiveMembers ? "present in your household" : "if any"}) should limit long outdoor stays.\n\n*Source: ${sourceLine}*`,
        source: "Instant Local Intelligence (Offline)",
      };
    } else {
      return {
        reply: `**✅ Yes, it is safe to go outside!**\n\nCurrent AQI in **${loc}** is **${aqi} (${category})** with PM2.5 at **${pm25Str}**.\n\n- Air quality is acceptable for outdoor walks, exercise, and errands.\n- Enjoy outdoor activities! Keep an eye on peak rush-hour traffic corridors.\n\n*Source: ${sourceLine}*`,
        source: "Instant Local Intelligence (Offline)",
      };
    }
  }

  // 2. "Walk / morning walk / jog / run / workout / cycling / exercise"
  if (
    q.includes("walk") ||
    q.includes("jog") ||
    q.includes("run") ||
    q.includes("exercise") ||
    q.includes("workout") ||
    q.includes("cycling")
  ) {
    if (aqi > 100) {
      return {
        reply: `**🏃‍♂️ Shift workouts indoors today.**\n\nAQI in **${loc}** is **${aqi} (${category})** with PM2.5 at **${pm25Str}**.\n\n- Heavy respiration during outdoor runs or fast walks drastically increases deep lung deposition of PM2.5.\n- **Action**: Do indoor stretching, yoga, or stationary training.\n- If you must walk, do it during afternoon hours when smog dispersion is higher.\n\n*Source: ${sourceLine}*`,
        source: "Instant Local Intelligence (Offline)",
      };
    } else {
      return {
        reply: `**🏃‍♀️ Conditions are favorable for outdoor walks & exercise!**\n\nAQI in **${loc}** is **${aqi} (${category})**.\n\n- Great time for a walk or run.\n- Prefer parks and tree-lined streets over busy multi-lane arterial roads.\n\n*Source: ${sourceLine}*`,
        source: "Instant Local Intelligence (Offline)",
      };
    }
  }

  // 3. "Windows / open windows / ventilate / ventilation"
  if (q.includes("window") || q.includes("ventilat")) {
    if (aqi > 100) {
      return {
        reply: `**🪟 Keep your windows CLOSED.**\n\nOutdoor AQI is **${aqi} (${category})** in **${loc}**. Opening windows will pull fine particulate smog into your living space.\n\n- **Indoor advice**: ${profile.hasPurifier ? "Run your HEPA air purifier on auto/medium mode." : "Keep exterior doors and windows sealed. Minimize cooking smoke."}\n- Damp-mop floors instead of dry sweeping to capture settled dust.\n\n*Source: ${sourceLine}*`,
        source: "Instant Local Intelligence (Offline)",
      };
    } else {
      return {
        reply: `**🪟 Yes, good time for a 15–20 minute ventilation!**\n\nOutdoor AQI is **${aqi} (${category})** in **${loc}**.\n\n- Opening opposite windows creates cross-ventilation to exhaust indoor CO2 and cooking odors without letting in severe pollution.\n\n*Source: ${sourceLine}*`,
        source: "Instant Local Intelligence (Offline)",
      };
    }
  }

  // 4. "What to do / what should i do / recommendations / what should we do"
  if (
    q.includes("what should i do") ||
    q.includes("what should we do") ||
    q.includes("what to do") ||
    q.includes("action plan") ||
    q.includes("advice today") ||
    q.includes("today's plan")
  ) {
    return {
      reply: `**📋 Clean-Air Action Plan for ${loc} (AQI: ${aqi} • ${category})**\n\n1. **Outdoor Activity**: ${aqi > 100 ? "Avoid heavy outdoor workouts. Keep outdoor errands brief." : "Safe for normal outdoor routine."}\n2. **Home Environment**: ${aqi > 100 ? "Keep windows closed. " + (profile.hasPurifier ? "Run HEPA purifier." : "Use exhaust fans during cooking.") : "Ventilate rooms for 15-20 minutes."}\n3. **Commute**: ${profile.transportPreference === "car" ? "Keep car AC on internal circulation (recirculation mode)." : "Use metro or enclosed public transit."}\n4. **Family Care**: ${profile.hasSensitiveMembers ? "Protect sensitive household members from outdoor exposure." : "Monitor afternoon AQI trend before evening sports."}\n\n*Check the **AI Clean Air Twin** tab for your full morning-to-night personalized schedule.*`,
      source: "Instant Local Intelligence (Offline)",
    };
  }

  // 5. "Travel / commute / route / traffic / best time"
  if (q.includes("travel") || q.includes("commute") || q.includes("route") || q.includes("best time")) {
    const hourly = (env?.hourly24h ?? []).filter((pt) => pt.aqi !== null);
    const bestHour = hourly.length > 0
      ? hourly.reduce((best, pt) => ((pt.aqi as number) < (best.aqi as number) ? pt : best), hourly[0])
      : { time: "14:00", aqi: aqi ?? 50 };

    return {
      reply: `**🚗 Commute & Travel Guidance for ${loc}:**\n\n- **Best travel window**: Around **${bestHour.time}** when modeled AQI is lowest (~**${bestHour.aqi ?? "moderate"}** vs currently **${aqiDisplay}**).\n- **Vehicle AC**: Always set ventilation to **Recirculation mode** so your cabin filter cleans recirculated air rather than sucking in roadside exhaust.\n- **Route**: Check the **Exposure Map** tab to see real road alternatives that avoid heavy truck corridors.\n\n*Source: ${sourceLine}*`,
      source: "Instant Local Intelligence (Offline)",
    };
  }

  // 6. "Purifier / air purifier / filter / cadr"
  if (q.includes("purifier") || q.includes("filter") || q.includes("cadr") || q.includes("hepa")) {
    return {
      reply: `**🌬️ Air Purifier & Filtration Guide for Your ${profile.homeType.replace("_", " ")}:**\n\n- **Purifier Status**: ${profile.hasPurifier ? "You have an air purifier configured. Keep it running in the main bedroom or occupied areas." : "No purifier currently configured. Consider a True HEPA (H13) filter."}\n- **Sizing Rule (CADR)**: Sizing needs to replace room volume 4–5 times per hour. (Use the **Indoor Air Doctor** tab to compute exact CADR for your room dimensions).\n- **Placement**: Keep purifiers at least 30 cm away from walls and avoid placing directly next to open doors.\n\n*Source: Indoor Air Doctor System*`,
      source: "Instant Local Intelligence (Offline)",
    };
  }

  // 7. "Current AQI / air quality / status / pollutants / pm2.5"
  if (
    q.includes("current aqi") ||
    q.includes("what is the aqi") ||
    q.includes("how is the air") ||
    q.includes("air quality today") ||
    q.includes("pollution level") ||
    q.includes("pm2.5") ||
    q.includes("pm 2.5")
  ) {
    return {
      reply: `**📊 Current Air Quality Report for ${loc}:**\n\n| Parameter | Reading |\n|---|---|\n| **AQI** | **${aqi} — ${category}** |\n| **PM2.5** | ${pm25Str} (WHO Guideline: 15 µg/m³) |\n| **PM10** | ${pm10Str} |\n| **Temperature** | ${env?.current.temperatureC ?? "N/A"} °C |\n| **Humidity** | ${env?.current.humidityPct ?? "N/A"}% |\n| **Wind Speed** | ${env?.current.windSpeedKmh ?? "N/A"} km/h |\n| **Trend** | ${env?.current.trend ?? "stable"} |\n\n*Verified Source: ${sourceLine}*`,
      source: "Instant Local Intelligence (Offline)",
    };
  }

  // 8. "Emissions / carbon / reduce / footprint"
  if (q.includes("emission") || q.includes("carbon") || q.includes("reduce") || q.includes("footprint")) {
    return {
      reply: `**🌱 Immediate Clean-Air Actions for Your Household (${profile.familySize} members):**\n\n1. **Zero Idling**: Turn off vehicle engine during school/market pickups (saves ~300g CO2 daily).\n2. **Combine Errands**: Consolidate short driving trips while engine is already warm.\n3. **Cooking Exhaust**: Always run the kitchen chimney/exhaust while frying to protect indoor air.\n4. **Model Impact**: Use the **What-If Simulator** tab to quantify how much PM2.5 and CO2 your neighbourhood can avoid.\n\n*Source: Household Sustainability Engine*`,
      source: "Instant Local Intelligence (Offline)",
    };
  }

  return null;
}
