import type { SimulationParams, SimulationResult } from "@/types/aeris";

/**
 * Transparent emission factors (EPA / IPCC reference approximations):
 * - Average passenger car commute: ~24 km/day * 5 days = 120 km/week per household
 * - Passenger car tailpipe CO2: 0.192 kg CO2 / km
 * - Passenger car exhaust PM2.5 (incl. brake/tire): ~0.018 g / km
 * - Passenger car NOx: ~0.22 g / km
 * - Idling fuel burn: ~0.8 L/hour -> ~1.85 kg CO2/hour (~0.031 kg CO2/min)
 * - Household grid electricity baseline: ~85 kWh/week @ 0.45 kg CO2/kWh = 38.25 kg CO2/week
 */
const KM_PER_HOUSEHOLD_WEEK = 120;
const CAR_CO2_KG_PER_KM = 0.192;
const CAR_PM25_G_PER_KM = 0.018;
const CAR_NOX_G_PER_KM = 0.22;
const IDLING_CO2_KG_PER_MIN = 0.031;
const IDLING_NOX_G_PER_MIN = 0.35;
const ELEC_BASELINE_KWH_WEEK = 85;
const GRID_CO2_KG_PER_KWH = 0.45;

export interface SimulationPreset {
  id: string;
  label: string;
  description: string;
  params: SimulationParams;
}

export const SIMULATION_PRESETS: SimulationPreset[] = [
  {
    id: "carpool-100",
    label: "100 Families Carpooling",
    description: "What if 100 families shared rides for 50% of weekly commutes?",
    params: {
      scenarioId: "carpool-100",
      householdsCount: 100,
      carpoolAdoptionPct: 50,
      transitSwitchPct: 10,
      idlingReductionMinutesPerDay: 5,
      cyclingDaysPerWeek: 1,
      electricityReductionPct: 5,
    },
  },
  {
    id: "transit-30",
    label: "30% Switch to Public Transit",
    description: "What if 30% of commuters in a 250-household zone switched to transit?",
    params: {
      scenarioId: "transit-30",
      householdsCount: 250,
      carpoolAdoptionPct: 15,
      transitSwitchPct: 30,
      idlingReductionMinutesPerDay: 4,
      cyclingDaysPerWeek: 0,
      electricityReductionPct: 5,
    },
  },
  {
    id: "school-cycling",
    label: "School Cycling Days",
    description: "What if 150 school households adopted 2 cycling/walking days per week?",
    params: {
      scenarioId: "school-cycling",
      householdsCount: 150,
      carpoolAdoptionPct: 20,
      transitSwitchPct: 10,
      idlingReductionMinutesPerDay: 10,
      cyclingDaysPerWeek: 2,
      electricityReductionPct: 10,
    },
  },
  {
    id: "no-idling",
    label: "Neighbourhood Anti-Idling + Energy",
    description: "What if 200 households cut vehicle idling by 12 min/day and standby power by 20%?",
    params: {
      scenarioId: "no-idling",
      householdsCount: 200,
      carpoolAdoptionPct: 10,
      transitSwitchPct: 5,
      idlingReductionMinutesPerDay: 12,
      cyclingDaysPerWeek: 0,
      electricityReductionPct: 20,
    },
  },
];

function clamp(val: unknown, min: number, max: number, defaultVal: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return defaultVal;
  return Math.min(max, Math.max(min, num));
}

export function sanitizeSimulationParams(raw: Partial<SimulationParams>): SimulationParams {
  return {
    scenarioId: typeof raw.scenarioId === "string" ? raw.scenarioId : "custom",
    householdsCount: Math.round(clamp(raw.householdsCount, 1, 100000, 100)),
    carpoolAdoptionPct: Math.round(clamp(raw.carpoolAdoptionPct, 0, 100, 0)),
    transitSwitchPct: Math.round(clamp(raw.transitSwitchPct, 0, 100, 0)),
    idlingReductionMinutesPerDay: Math.round(clamp(raw.idlingReductionMinutesPerDay, 0, 60, 0)),
    cyclingDaysPerWeek: Math.round(clamp(raw.cyclingDaysPerWeek, 0, 7, 0)),
    electricityReductionPct: Math.round(clamp(raw.electricityReductionPct, 0, 100, 0)),
  };
}

export function runWhatIfSimulation(rawParams: SimulationParams): SimulationResult {
  const params = sanitizeSimulationParams(rawParams);
  const n = params.householdsCount;

  // Baseline weekly emissions across N households
  const baselineTransportCo2 = n * KM_PER_HOUSEHOLD_WEEK * CAR_CO2_KG_PER_KM;
  const baselineIdlingCo2 = n * 15 * 7 * IDLING_CO2_KG_PER_MIN; // assume 15 min/day baseline idling
  const baselineElecCo2 = n * ELEC_BASELINE_KWH_WEEK * GRID_CO2_KG_PER_KWH;
  const baselineTotalCo2 = baselineTransportCo2 + baselineIdlingCo2 + baselineElecCo2;

  const baselinePm25 = n * KM_PER_HOUSEHOLD_WEEK * CAR_PM25_G_PER_KM;
  const baselineNox =
    n * KM_PER_HOUSEHOLD_WEEK * CAR_NOX_G_PER_KM + n * 15 * 7 * IDLING_NOX_G_PER_MIN;

  // Reductions:
  // Individual modal shifts represent fractions of single-occupant driving displaced:
  // 1. Carpool: Sharing rides reduces single-occupant VKT by up to 50% for adopting trips.
  const carpoolFrac = Math.min(0.5, (params.carpoolAdoptionPct / 100) * 0.5);
  // 2. Public transit: High-efficiency transit displaces net ~70% car emissions per switched trip.
  const transitFrac = Math.min(0.7, (params.transitSwitchPct / 100) * 0.7);
  // 3. Cycling: Active transit displaces up to 65% of short commute VKT (scaled by days/5 work days).
  const cyclingFrac = Math.min(0.65, Math.min(1, params.cyclingDaysPerWeek / 5) * 0.65);

  // Non-overlapping combined displacement model:
  // Displaced VKT is calculated using independent non-overlapping probability / successive mode displacement:
  // net_reduction = 1 - (1 - f_carpool) * (1 - f_transit) * (1 - f_cycling)
  // This ensures cumulative mode shifts never exceed physical bounds or double-count the same vehicle trip.
  const combinedModalFrac = 1 - (1 - carpoolFrac) * (1 - transitFrac) * (1 - cyclingFrac);

  // Maximum realistic displaced VKT cap of 85% to account for essential freight, medical, and emergency travel.
  const totalVktReductionFrac = Math.min(0.85, Math.max(0, combinedModalFrac));

  const avoidedTransportCo2 = baselineTransportCo2 * totalVktReductionFrac;
  const avoidedIdlingCo2 =
    n * Math.min(15, params.idlingReductionMinutesPerDay) * 7 * IDLING_CO2_KG_PER_MIN;
  const avoidedElecCo2 = baselineElecCo2 * (params.electricityReductionPct / 100);

  const co2AvoidedKgPerWeek = Math.max(0, avoidedTransportCo2 + avoidedIdlingCo2 + avoidedElecCo2);
  const modifiedTotalCo2 = Math.max(0, baselineTotalCo2 - co2AvoidedKgPerWeek);

  const pm25Avoided = Math.max(0, baselinePm25 * totalVktReductionFrac);
  const noxAvoided = Math.max(
    0,
    n * KM_PER_HOUSEHOLD_WEEK * CAR_NOX_G_PER_KM * totalVktReductionFrac +
    n * Math.min(15, params.idlingReductionMinutesPerDay) * 7 * IDLING_NOX_G_PER_MIN
  );

  const pctDiff =
    baselineTotalCo2 > 0
      ? Number(((co2AvoidedKgPerWeek / baselineTotalCo2) * 100).toFixed(1))
      : 0;

  return {
    baselineCo2KgPerWeek: Math.round(baselineTotalCo2),
    modifiedCo2KgPerWeek: Math.round(modifiedTotalCo2),
    co2AvoidedKgPerWeek: Math.round(co2AvoidedKgPerWeek),
    pm25ExhaustAvoidedGramsPerWeek: Math.round(pm25Avoided),
    noxAvoidedGramsPerWeek: Math.round(noxAvoided),
    percentageDifference: Math.min(100, Math.max(0, pctDiff)),
    explanation: `Across ${n} households, these combined behavioral shifts are estimated to avoid ~${Math.round(
      co2AvoidedKgPerWeek
    ).toLocaleString()} kg of CO2 and ~${Math.round(
      pm25Avoided
    ).toLocaleString()} g of direct vehicle exhaust PM2.5 per week. (Modeled emission reduction, not a direct 1:1 local ambient AQI reduction).`,
    assumptions: [
      `Weekly vehicle kilometers traveled: ${KM_PER_HOUSEHOLD_WEEK} km/household baseline (EPA fleet average: 0.192 kg CO2/km).`,
      "Public transit switch assumes high-efficiency electric or clean-diesel regional transit bus/metro displacing 70% of car travel emissions.",
      "Idling baseline modeled at 15 minutes/day per household at 0.031 kg CO2/min fuel burn.",
      "Direct tailpipe PM2.5 exhaust factor: 0.018 g/km. Note: Does not account for regional background atmospheric dispersion.",
    ],
    chartData: [
      {
        metric: "Weekly CO2 (kg)",
        baseline: Math.round(baselineTotalCo2),
        modified: Math.round(modifiedTotalCo2),
        unit: "kg",
      },
      {
        metric: "Tailpipe PM2.5 (g)",
        baseline: Math.round(baselinePm25),
        modified: Math.round(baselinePm25 - pm25Avoided),
        unit: "g",
      },
      {
        metric: "Nitrogen Oxides NOx (g)",
        baseline: Math.round(baselineNox),
        modified: Math.round(baselineNox - noxAvoided),
        unit: "g",
      },
    ],
  };
}
