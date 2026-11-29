import test from "node:test";
import assert from "node:assert/strict";
import { runWhatIfSimulation, sanitizeSimulationParams } from "../src/lib/services/simulator.ts";

test("Simulator boundary check: clamps negative inputs and handles zero adoption", () => {
  const zeroParams = sanitizeSimulationParams({
    householdsCount: -50,
    carpoolAdoptionPct: -10,
    transitSwitchPct: 0,
    idlingReductionMinutesPerDay: -5,
    cyclingDaysPerWeek: -2,
    electricityReductionPct: 0,
  });

  assert.equal(zeroParams.householdsCount, 1);
  assert.equal(zeroParams.carpoolAdoptionPct, 0);
  assert.equal(zeroParams.idlingReductionMinutesPerDay, 0);

  const res = runWhatIfSimulation(zeroParams);
  assert.equal(res.co2AvoidedKgPerWeek, 0);
  assert.equal(res.percentageDifference, 0);
  assert.equal(res.baselineCo2KgPerWeek, res.modifiedCo2KgPerWeek);
});

test("Simulator boundary check: maximum adoption produces capped non-negative reductions", () => {
  const maxParams = {
    scenarioId: "test-max",
    householdsCount: 500,
    carpoolAdoptionPct: 150, // will clamp to 100
    transitSwitchPct: 150,
    idlingReductionMinutesPerDay: 100,
    cyclingDaysPerWeek: 14,
    electricityReductionPct: 100,
  };

  const res = runWhatIfSimulation(maxParams);
  assert.ok(res.baselineCo2KgPerWeek > 0);
  assert.ok(res.modifiedCo2KgPerWeek >= 0);
  assert.ok(res.co2AvoidedKgPerWeek <= res.baselineCo2KgPerWeek);
  assert.ok(res.percentageDifference <= 100 && res.percentageDifference > 0);
  assert.ok(res.chartData.length === 3);
});

test("Simulator calculation consistency across household counts", () => {
  const small = runWhatIfSimulation({
    scenarioId: "s",
    householdsCount: 10,
    carpoolAdoptionPct: 20,
    transitSwitchPct: 10,
    idlingReductionMinutesPerDay: 5,
    cyclingDaysPerWeek: 1,
    electricityReductionPct: 10,
  });

  const large = runWhatIfSimulation({
    scenarioId: "l",
    householdsCount: 100,
    carpoolAdoptionPct: 20,
    transitSwitchPct: 10,
    idlingReductionMinutesPerDay: 5,
    cyclingDaysPerWeek: 1,
    electricityReductionPct: 10,
  });

  // Scaling 10x should produce 10x baseline emissions
  assert.equal(Math.round(large.baselineCo2KgPerWeek / small.baselineCo2KgPerWeek), 10);
  assert.equal(Math.round(large.co2AvoidedKgPerWeek / small.co2AvoidedKgPerWeek), 10);
});

test("Simulator non-overlapping displacement model prevents double-counting mode shifts", () => {
  // Test that 50% carpool + 50% transit + 5 days cycling does not linearly add to >100% or unbounded sums
  const combined = runWhatIfSimulation({
    scenarioId: "combined-test",
    householdsCount: 100,
    carpoolAdoptionPct: 80,
    transitSwitchPct: 80,
    idlingReductionMinutesPerDay: 0,
    cyclingDaysPerWeek: 5,
    electricityReductionPct: 0,
  });

  // Transport emissions avoided cannot exceed the 85% essential mobility boundary
  const baselineTransport = 100 * 140 * 0.192; // 2688 kg
  assert.ok(combined.co2AvoidedKgPerWeek <= baselineTransport * 0.85 + 1);
  assert.ok(combined.modifiedCo2KgPerWeek >= baselineTransport * 0.15 - 1);
});

test("Simulator sanitizes NaN and Infinity parameters to safe fallbacks", () => {
  const sanitized = sanitizeSimulationParams({
    householdsCount: NaN,
    carpoolAdoptionPct: Infinity,
    transitSwitchPct: -Infinity,
    idlingReductionMinutesPerDay: "invalid",
  });

  assert.equal(sanitized.householdsCount, 100);
  assert.equal(sanitized.carpoolAdoptionPct, 0);
  assert.equal(sanitized.transitSwitchPct, 0);
  assert.equal(sanitized.idlingReductionMinutesPerDay, 0);

  const res = runWhatIfSimulation(sanitized);
  assert.ok(Number.isFinite(res.baselineCo2KgPerWeek));
  assert.ok(Number.isFinite(res.modifiedCo2KgPerWeek));
});
