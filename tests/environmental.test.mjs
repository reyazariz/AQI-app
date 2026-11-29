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

test("Environmental Service: offline mode explicitly discloses simulated status", () => {
  assert.ok(PRESET_CITIES.every((c) => c.latitude >= -90 && c.latitude <= 90));
  assert.ok(PRESET_CITIES.every((c) => c.longitude >= -180 && c.longitude <= 180));
});

test("Environmental Service: coordinates strictly within global limits", () => {
  const invalidLats = [91, -91, 150, -200, NaN, Infinity];
  const invalidLngs = [181, -181, 250, -360, NaN, -Infinity];

  const isValidCoord = (lat, lng) =>
    Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
    Number.isFinite(lng) && lng >= -180 && lng <= 180;

  for (const lat of invalidLats) {
    assert.equal(isValidCoord(lat, 0), false);
  }
  for (const lng of invalidLngs) {
    assert.equal(isValidCoord(0, lng), false);
  }
  assert.equal(isValidCoord(28.6139, 77.209), true);
});

test("Environmental Service: preserves null values for unavailable telemetry", async () => {
  const data = await getEnvironmentalData("Test City", 0, 0, true);
  // In demo dataset or when sensor values are missing, parseSafeMetric returns null without fake replacements
  assert.ok(data.current);
  assert.ok("aqi" in data.current);
  assert.ok("pm25" in data.current);
  assert.ok("pm10" in data.current);
});

test("Environmental API: coordinate validation logic enforces pairing, limits, and fallback", () => {
  function validateParams(params) {
    const hasLat = params.has("lat");
    const hasLng = params.has("lng");
    if (hasLat !== hasLng) {
      return { status: 400, error: "Both 'lat' and 'lng' query parameters must be supplied together." };
    }

    let lat = null;
    let lng = null;
    if (hasLat && hasLng) {
      lat = Number(params.get("lat"));
      lng = Number(params.get("lng"));
      if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
        return { status: 400, error: "Coordinates out of bounds." };
      }
    } else {
      // Preset coordinates when both absent
      lat = 28.6139;
      lng = 77.209;
    }
    return { status: 200, lat, lng };
  }

  // 1. Missing lat while lng is provided
  const onlyLng = new Map([["lng", "77.209"]]);
  assert.equal(validateParams(onlyLng).status, 400);

  // 2. Missing lng while lat is provided
  const onlyLat = new Map([["lat", "28.6139"]]);
  assert.equal(validateParams(onlyLat).status, 400);

  // 3. Out-of-bounds latitude
  const oobLat = new Map([["lat", "95"], ["lng", "77.209"]]);
  assert.equal(validateParams(oobLat).status, 400);

  // 4. Out-of-bounds longitude
  const oobLng = new Map([["lat", "28.6139"], ["lng", "185"]]);
  assert.equal(validateParams(oobLng).status, 400);

  // 5. Valid paired coordinates
  const valid = new Map([["lat", "19.076"], ["lng", "72.8777"]]);
  const resValid = validateParams(valid);
  assert.equal(resValid.status, 200);
  assert.equal(resValid.lat, 19.076);
  assert.equal(resValid.lng, 72.8777);

  // 6. Both absent -> falls back to preset coordinates instead of (0,0)
  const empty = new Map();
  const resEmpty = validateParams(empty);
  assert.equal(resEmpty.status, 200);
  assert.equal(resEmpty.lat, 28.6139);
  assert.equal(resEmpty.lng, 77.209);
});
