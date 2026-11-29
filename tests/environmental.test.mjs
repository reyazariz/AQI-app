import test from "node:test";
import assert from "node:assert/strict";
import { PRESET_CITIES, getEnvironmentalData } from "../src/lib/services/environmental.ts";

test("Environmental Service: PRESET_CITIES contain valid geographical coordinates", () => {
  assert.ok(PRESET_CITIES.length >= 5);
  for (const city of PRESET_CITIES) {
    assert.ok(city.name && typeof city.name === "string");
    assert.ok(typeof city.latitude === "number" && city.latitude >= -90 && city.latitude <= 90);
    assert.ok(typeof city.longitude === "number" && city.longitude >= -180 && city.longitude <= 180);
    assert.ok(city.region && typeof city.region === "string");
  }
});

test("Environmental Service: getEnvironmentalData returns structured dataset with 24h & 7d trends", async () => {
  const data = await getEnvironmentalData("New Delhi", 28.6139, 77.209, true);

  assert.equal(data.locationName, "New Delhi");
  assert.ok(data.current);
  assert.ok(typeof data.current.aqi === "number");
  assert.ok(data.current.isDemoData);
  assert.ok(["rising", "falling", "stable"].includes(data.current.trend));
  assert.ok(new Date(data.current.recordedAt).getTime() > 0);

  // Hourly and daily arrays must have standard lengths
  assert.equal(data.hourly24h.length, 24);
  assert.equal(data.daily7d.length, 7);

  // Hourly points should have hour formatted as HH:00
  assert.match(data.hourly24h[0].time, /^\d{2}:00$/);
  assert.ok(typeof data.hourly24h[0].isForecast === "boolean");
});

test("Environmental Service: offline mode explicitly discloses simulated status", async () => {
  const data = await getEnvironmentalData("London", 51.5072, -0.1276, true);

  assert.equal(data.current.isDemoData, true);
  assert.ok(data.forecastNote.includes("reference simulation"));
});
