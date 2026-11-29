import test from "node:test";
import assert from "node:assert/strict";
import { getMapEntities } from "../src/lib/services/exposure.ts";

test("Exposure Map entities distinguish model-based estimates from demo fallbacks", () => {
  const liveEntities = getMapEntities("New Delhi", 140, 28.6139, 77.209, false);

  assert.ok(liveEntities.stations.length >= 4);
  assert.equal(liveEntities.stations[0].isDemo, false);
  assert.ok(liveEntities.stations[0].source.includes("Open-Meteo"));

  // Check offset estimation labelling
  assert.ok(liveEntities.stations[1].source.includes("Offset Estimate"));
  assert.ok(liveEntities.hotspots.length >= 2);
  assert.ok(liveEntities.greenSpaces.length >= 2);
});

test("Exposure Map stations correctly compute PM2.5 and AQI relative index", () => {
  const entities = getMapEntities("London", 50, 51.5, -0.12, true);
  const central = entities.stations.find((s) => s.id === "st-central");
  assert.ok(central);
  assert.equal(central.aqi, 50);
  assert.equal(central.pm25, 29);
});
