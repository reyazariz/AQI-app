import type { EnvironmentalDataset, HouseholdProfile } from "@/types/aeris";

export interface QAItem {
  id: string;
  question: string;
  summary: string;
  getAnswer: (env: EnvironmentalDataset | null, profile: HouseholdProfile) => string;
}

export interface QACategory {
  id: string;
  name: string;
  iconName: "Outdoor" | "Home" | "Travel" | "Purifier" | "Status" | "Health" | "Eco";
  description: string;
  questions: QAItem[];
}

export const QA_CATEGORIES: QACategory[] = [
  {
    id: "outdoor",
    name: "Outdoor & Routine",
    iconName: "Outdoor",
    description: "Going outside, morning walks, jogging, sports, and outdoor errands",
    questions: [
      {
        id: "out-1",
        question: "Is it safe to go outside right now?",
        summary: "Live safety check for routine outdoor stepping-out",
        getAnswer: (env, profile) => {
          const aqi = env?.current.aqi ?? 75;
          const cat = env?.current.category ?? "Moderate";
          const loc = env?.locationName ?? profile.locationName;
          const pm25 = env?.current.pm25 != null ? `${env.current.pm25} µg/m³` : "N/A";
          if (aqi > 150) {
            return `**⚠️ No — outdoor exposure is NOT recommended right now.**\n\nAQI in **${loc}** is **${aqi} (${cat})** with PM2.5 at **${pm25}**.\n\n- Limit outdoor time to unavoidable errands only.\n- Keep children, elderly, and respiratory patients strictly indoors.\n- Use an N95 mask if stepping out.\n\n*Updated: ${env?.current.recordedAt ? new Date(env.current.recordedAt).toLocaleTimeString() : "Live"}*`;
          }
          if (aqi > 100) {
            return `**⚠️ Proceed with caution.**\n\nAQI in **${loc}** is **${aqi} (${cat})**.\n\n- General population can do essential outdoor tasks.\n- Sensitive household members (${profile.hasSensitiveMembers ? "flagged in your profile" : "if any"}) should avoid prolonged exposure.\n\n*Updated: ${env?.current.recordedAt ? new Date(env.current.recordedAt).toLocaleTimeString() : "Live"}*`;
          }
          return `**✅ Yes, outdoor conditions are safe!**\n\nAQI in **${loc}** is **${aqi} (${cat})** with PM2.5 at **${pm25}**.\n\n- Ideal for outdoor walks, errands, and sports.\n- Enjoy the fresh air!`;
        },
      },
      {
        id: "out-2",
        question: "Can I go for a morning walk or jog?",
        summary: "Cardio & exercise safety based on current fine particulate load",
        getAnswer: (env, profile) => {
          const aqi = env?.current.aqi ?? 75;
          const cat = env?.current.category ?? "Moderate";
          const loc = env?.locationName ?? profile.locationName;
          if (aqi > 100) {
            return `**🏃 Shift your workout indoors today.**\n\nAQI is **${aqi} (${cat})** in **${loc}**.\n\n- Fast walking, jogging, or cycling increases breathing volume by 5–10×, drawing fine PM2.5 deep into the alveoli.\n- **Action**: Do indoor yoga, mobility exercises, or stationary treadmill.\n- If you must walk, do it during afternoon hours when smog dispersion is higher.`;
          }
          return `**🏃 Conditions are great for a walk or jog!**\n\nAQI is **${aqi} (${cat})** in **${loc}**.\n\n- Suitable for running or walking.\n- Prefer parks and green-canopy paths away from high-traffic corridors.`;
        },
      },
      {
        id: "out-3",
        question: "Is it safe for children to play outside?",
        summary: "Specific safeguards for kids' respiratory systems",
        getAnswer: (env, profile) => {
          const aqi = env?.current.aqi ?? 75;
          const loc = env?.locationName ?? profile.locationName;
          if (aqi > 100) {
            return `**🚫 Keep children indoors today.**\n\nChildren breathe faster relative to body weight and their airways are narrower. Current AQI in **${loc}** is **${aqi}**.\n\n- Shift sports and play to indoor play areas or living rooms.\n- Keep doors and windows closed during peak morning pollution.`;
          }
          return `**✅ Safe for children's outdoor play.**\n\nAQI in **${loc}** is **${aqi}** (acceptable).\n\n- Encourage outdoor play in parks or residential gardens away from main vehicle roads.`;
        },
      },
    ],
  },
  {
    id: "home",
    name: "Home & Ventilation",
    iconName: "Home",
    description: "Windows, indoor dusting, kitchen exhaust, and room ventilation timing",
    questions: [
      {
        id: "home-1",
        question: "Should I open my bedroom windows today?",
        summary: "Ventilation timing according to outdoor smog levels",
        getAnswer: (env, profile) => {
          const aqi = env?.current.aqi ?? 75;
          const cat = env?.current.category ?? "Moderate";
          const loc = env?.locationName ?? profile.locationName;
          if (aqi > 100) {
            return `**🪟 Keep your windows CLOSED.**\n\nOutdoor AQI is **${aqi} (${cat})** in **${loc}**.\n\n- Opening windows will bring outdoor smog into your bedrooms.\n- **Action**: ${profile.hasPurifier ? "Run your HEPA purifier on auto/medium mode." : "Keep gaps sealed. Use damp-wiping on surfaces."}\n- Use kitchen exhaust only while actively cooking.`;
          }
          return `**🪟 Yes, cross-ventilate for 15–20 minutes!**\n\nOutdoor air in **${loc}** is relatively clean (AQI **${aqi}**).\n\n- Open opposite windows to flush out accumulated indoor CO2, humidity, and volatile organics.`;
        },
      },
      {
        id: "home-2",
        question: "How can I improve indoor air quality right now?",
        summary: "Immediate steps to drop PM2.5 and dust indoors",
        getAnswer: (env, profile) => {
          const aqi = env?.current.aqi ?? 75;
          return `**🏠 4 Immediate Steps for Your ${profile.homeType.replace("_", " ")} (Outside AQI: ${aqi})**\n\n1. **Seal Exterior Infiltration**: Keep exterior balcony doors and windows tightly closed.\n2. **Damp Mopping**: Damp-wipe desks and hard floors rather than sweeping with a dry broom.\n3. **Kitchen Exhaust**: Always turn on the range hood when frying or using cooking oils.\n4. **Purifier Placement**: ${profile.hasPurifier ? "Position your HEPA purifier central to your occupied bedroom." : "Consider a True HEPA H13 purifier — check CADR in the Indoor Air Doctor tab."}`;
        },
      },
      {
        id: "home-3",
        question: "Do indoor plants clean smog or PM2.5?",
        summary: "Scientific truth on houseplants vs HEPA filtration",
        getAnswer: () => {
          return `**🌿 Houseplants Fact Check:**\n\n- **Science Truth**: Plants look great and help regulate ambient humidity and trace VOCs, but **they cannot filter particulate matter (PM2.5 / PM10)** from smog.\n- **What Works**: Only mechanical **HEPA (H13) air filtration** physically traps fine combustion particles.\n- Enjoy your plants, but do not rely on them as an alternative to HEPA air purifiers during smog season!`;
        },
      },
    ],
  },
  {
    id: "travel",
    name: "Travel & Commute",
    iconName: "Travel",
    description: "Best travel windows, car cabin filtration, and route pollution comparison",
    questions: [
      {
        id: "trv-1",
        question: "What is the best time to travel today?",
        summary: "Find the lowest modeled pollution window in the 24-hour cycle",
        getAnswer: (env, profile) => {
          const aqi = env?.current.aqi;
          const aqiDisplay = aqi !== null && aqi !== undefined ? String(aqi) : "Unavailable";
          const hourly = (env?.hourly24h ?? []).filter((p) => p.aqi !== null);
          const bestHour = hourly.length > 0
            ? hourly.reduce((b, p) => ((p.aqi as number) < (b.aqi as number) ? p : b), hourly[0])
            : { time: "14:00", aqi: aqi ?? 75 };
          return `**🚗 Best Commute Window for ${env?.locationName ?? profile.locationName}:**\n\n- **Optimal Hour**: Around **${bestHour.time}**, when modeled AQI dips to ~**${bestHour.aqi ?? "moderate"}** (compared to current **${aqiDisplay}**).\n- **Rush Hour Warning**: Avoid 08:00–10:00 and 18:00–20:30 along main multi-lane arterial roads.\n- **Vehicle Tip**: Turn car AC to **Recirculation Mode** to keep out direct diesel soot.`;
        },
      },
      {
        id: "trv-2",
        question: "How should I set my car AC during smog?",
        summary: "Cabin air recirculation setting for zero exhaust intake",
        getAnswer: () => {
          return `**🚘 Critical Vehicle AC Setting:**\n\n- **Always switch to 'Recirculation' (the curved arrow inside car icon)**.\n- **Why**: Fresh-air mode pulls exhaust directly from the tailpipes of trucks and cars in front of you.\n- **Filter**: Inspect your car cabin air filter every 6 months — request an activated carbon cabin filter at your next service.`;
        },
      },
    ],
  },
  {
    id: "purifier",
    name: "Air Purifier & Doctor",
    iconName: "Purifier",
    description: "CADR sizing, filter replacement, bedroom placement, and room diagnostics",
    questions: [
      {
        id: "pur-1",
        question: "How do I size an air purifier for my bedroom?",
        summary: "CADR calculation formula based on room cubic volume",
        getAnswer: (env, profile) => {
          return `**🌬️ CADR (Clean Air Delivery Rate) Sizing Rule:**\n\n- **Formula**: \`Room Volume (m³) × 5 Air Changes/Hour = Required CADR (m³/h)\`\n- **Example**: A 4m × 3.5m × 3m bedroom (42 m³) requires a purifier with **CADR ≥ 210 m³/h**.\n- **Recommendation**: Always look for a **True HEPA H13** filter with an activated carbon pre-layer. Open the **Indoor Air Doctor** tab to compute exact specs for your room!`;
        },
      },
      {
        id: "pur-2",
        question: "Where is the best spot to place an air purifier?",
        summary: "Positioning rules to maximize airflow circulation",
        getAnswer: () => {
          return `**📍 Optimal Purifier Placement:**\n\n1. **Distance**: At least 30 cm (1 foot) away from walls and curtains.\n2. **Airflow**: Do not tuck it behind sofas or wardrobes.\n3. **Elevation**: Elevated 1–2 feet off the ground often captures the breathing zone better than deep floor corners.\n4. **Doors**: Keep it away from frequently opened doors.`;
        },
      },
    ],
  },
  {
    id: "status",
    name: "Live AQI & Pollutants",
    iconName: "Status",
    description: "Full breakdown of PM2.5, PM10, NO2, temperature, and pollution trends",
    questions: [
      {
        id: "sta-1",
        question: "What are the live air quality readings right now?",
        summary: "Detailed parameter table of current local readings",
        getAnswer: (env, profile) => {
          const cur = env?.current;
          const loc = env?.locationName ?? profile.locationName;
          const aqi = cur?.aqi ?? 75;
          const cat = cur?.category ?? "Moderate";
          return `**📊 Verified Air Quality Summary for ${loc}:**\n\n| Parameter | Value |\n|---|---|\n| **AQI** | **${aqi} — ${cat}** |\n| **PM2.5** | ${cur?.pm25 != null ? `${cur.pm25} µg/m³` : "N/A"} |\n| **PM10** | ${cur?.pm10 != null ? `${cur.pm10} µg/m³` : "N/A"} |\n| **NO2** | ${cur?.no2 != null ? `${cur.no2} µg/m³` : "N/A"} |\n| **Temperature** | ${cur?.temperatureC ?? "N/A"} °C |\n| **Humidity** | ${cur?.humidityPct ?? "N/A"} % |\n| **Wind** | ${cur?.windSpeedKmh ?? "N/A"} km/h |\n| **Trend** | ${cur?.trend ?? "stable"} |\n\n*Source: ${cur?.sourceName ?? "Open-Meteo Regional Grid"}*`;
        },
      },
      {
        id: "sta-2",
        question: "Why is PM2.5 more dangerous than PM10?",
        summary: "Biological explanation of particulate size and health impact",
        getAnswer: (env) => {
          const pm25 = env?.current.pm25 != null ? `${env.current.pm25} µg/m³` : "current level";
          return `**🔬 PM2.5 vs PM10 Explained:**\n\n- **PM10 (≤10 µm)**: Road dust and pollen. Filtered by nose hairs and upper throat.\n- **PM2.5 (≤2.5 µm)**: 30× thinner than human hair. Bypasses all upper defenses and penetrates deep lung alveoli, entering the bloodstream.\n- **Current PM2.5**: **${pm25}** (WHO safe guideline is 15 µg/m³ over 24 hours).\n- Long-term exposure increases cardiovascular and respiratory strain.`;
        },
      },
    ],
  },
  {
    id: "eco",
    name: "Emissions & Sustainability",
    iconName: "Eco",
    description: "Household carbon cuts, zero-idling impact, and community simulations",
    questions: [
      {
        id: "eco-1",
        question: "How can my family reduce our clean-air footprint?",
        summary: "Top 4 high-impact household habits",
        getAnswer: (env, profile) => {
          return `**🌱 Clean-Air Actions for Your ${profile.familySize}-Person Household:**\n\n1. **Zero Idling**: Turn off vehicle engine when waiting at school gates or markets.\n2. **Combine Errands**: Cold engine starts produce 3× more tailpipe soot. Chain errands into single trips.\n3. **Public Transit & Carpooling**: Switching 2 commute days to carpool avoids ~12 kg CO2 weekly.\n4. **Simulate Neighbourhood Impact**: Visit the **What-If Simulator** tab to calculate community-wide soot reductions!`;
        },
      },
    ],
  },
];
