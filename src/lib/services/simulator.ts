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

export function runWhatIfSimulation(params: SimulationParams): SimulationResult {
  const n = Math.max(1, params.householdsCount);

  // Baseline weekly emissions across N households
  const baselineTransportCo2 = n * KM_PER_HOUSEHOLD_WEEK * CAR_CO2_KG_PER_KM;
  const baselineIdlingCo2 = n * 15 * 7 * IDLING_CO2_KG_PER_MIN; // assume 15 min/day baseline idling
  const baselineElecCo2 = n * ELEC_BASELINE_KWH_WEEK * GRID_CO2_KG_PER_KWH;
  const baselineTotalCo2 = baselineTransportCo2 + baselineIdlingCo2 + baselineElecCo2;

  const baselinePm25 = n * KM_PER_HOUSEHOLD_WEEK * CAR_PM25_G_PER_KM;
  const baselineNox =
    n * KM_PER_HOUSEHOLD_WEEK * CAR_NOX_G_PER_KM + n * 15 * 7 * IDLING_NOX_G_PER_MIN;

  // Reductions:
  // Carpool halves single-occupant VKT for adopting share (factor 0.5)
  const carpoolVktReductionFrac = (params.carpoolAdoptionPct / 100) * 0.5;
  // Public transit displaces ~70% of car emissions per switched commuter
  const transitVktReductionFrac = (params.transitSwitchPct / 100) * 0.7;
  // Cycling days out of 5 commute days
  const cyclingVktReductionFrac = Math.min(1, params.cyclingDaysPerWeek / 5) * 0.65;

  // Combined capped VKT reduction
  const totalVktReductionFrac = Math.min(
    0.85,
    carpoolVktReductionFrac + transitVktReductionFrac + cyclingVktReductionFrac
  );

  const avoidedTransportCo2 = baselineTransportCo2 * totalVktReductionFrac;
  const avoidedIdlingCo2 =
    n * Math.min(15, params.idlingReductionMinutesPerDay) * 7 * IDLING_CO2_KG_PER_MIN;
  const avoidedElecCo2 = baselineElecCo2 * (params.electricityReductionPct / 100);

  const co2AvoidedKgPerWeek = avoidedTransportCo2 + avoidedIdlingCo2 + avoidedElecCo2;
  const modifiedTotalCo2 = Math.max(0, baselineTotalCo2 - co2AvoidedKgPerWeek);

  const pm25Avoided = baselinePm25 * totalVktReductionFrac;
  const noxAvoided =
    n * KM_PER_HOUSEHOLD_WEEK * CAR_NOX_G_PER_KM * totalVktReductionFrac +
    n * Math.min(15, params.idlingReductionMinutesPerDay) * 7 * IDLING_NOX_G_PER_MIN;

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
    percentageDifference: pctDiff,
    explanation: `Across ${n} households, these combined behavioral shifts are estimated to avoid ${Math.round(
      co2AvoidedKgPerWeek
    ).toLocaleString()} kg of CO2 and ${Math.round(
      pm25Avoided
    ).toLocaleString()} g of direct exhaust/wear PM2.5 per week (${pctDiff}% lower modeled emissions). Note: Regional ambient AQI depends on meteorology, regional transport, and background sources—lower local emissions do not guarantee a specific AQI drop.`,
    assumptions: [
      `Baseline commute: ${KM_PER_HOUSEHOLD_WEEK} km/week/household at ${CAR_CO2_KG_PER_KM} kg CO2/km.`,
      `Exhaust + brake/tire PM2.5 factor: ${CAR_PM25_G_PER_KM} g/km; NOx factor: ${CAR_NOX_G_PER_KM} g/km.`,
      `Idling factor: ${IDLING_CO2_KG_PER_MIN} kg CO2/min (0.8 L/hr fuel burn).`,
      `Grid electricity baseline: ${ELEC_BASELINE_KWH_WEEK} kWh/week at ${GRID_CO2_KG_PER_KWH} kg CO2/kWh.`,
      "Modelled emissions reductions are not presented as guaranteed ambient AQI improvements.",
    ],
    chartData: [
      {
        metric: "CO2 (kg/wk)",
        baseline: Math.round(baselineTotalCo2),
        modified: Math.round(modifiedTotalCo2),
        unit: "kg",
      },
      {
        metric: "Exhaust PM2.5 (g/wk)",
        baseline: Math.round(baselinePm25),
        modified: Math.round(Math.max(0, baselinePm25 - pm25Avoided)),
        unit: "g",
      },
      {
        metric: "NOx (10g/wk)",
        baseline: Math.round(baselineNox / 10),
        modified: Math.round(Math.max(0, (baselineNox - noxAvoided) / 10)),
        unit: "10g",
      },
    ],
  };
}
