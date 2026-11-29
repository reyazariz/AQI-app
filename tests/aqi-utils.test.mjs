import test from "node:test";
import assert from "node:assert/strict";
import { getAQICategory, getAQIColorToken, formatTimestamp } from "../src/lib/utils/aqi.ts";

test("AQI category calculation maps exact EPA bands", () => {
  assert.equal(getAQICategory(0), "Good");
  assert.equal(getAQICategory(50), "Good");
  assert.equal(getAQICategory(51), "Moderate");
  assert.equal(getAQICategory(100), "Moderate");
  assert.equal(getAQICategory(101), "Unhealthy for Sensitive Groups");
  assert.equal(getAQICategory(150), "Unhealthy for Sensitive Groups");
  assert.equal(getAQICategory(151), "Unhealthy");
  assert.equal(getAQICategory(200), "Unhealthy");
  assert.equal(getAQICategory(201), "Very Unhealthy");
  assert.equal(getAQICategory(300), "Very Unhealthy");
  assert.equal(getAQICategory(301), "Hazardous");
  assert.equal(getAQICategory(500), "Hazardous");
});

test("AQI category handles null, undefined, and non-finite values safely without falsifying as Good or Moderate", () => {
  assert.equal(getAQICategory(null), "Unavailable");
  assert.equal(getAQICategory(undefined), "Unavailable");
  assert.equal(getAQICategory(NaN), "Unavailable");
  assert.equal(getAQICategory(-5), "Unavailable");
  assert.equal(getAQICategory(Infinity), "Unavailable");
});

test("AQI color token handles null and unavailable gracefully with neutral tokens", () => {
  const nullToken = getAQIColorToken(null);
  assert.equal(nullToken.accentHex, "#64748B");
  assert.ok(nullToken.badgeBg.includes("slate"));
  assert.equal(getAQICategory(null), "Unavailable");
});

test("AQI color token provides light-theme high-contrast color tokens", () => {
  const good = getAQIColorToken(25);
  assert.equal(good.accentHex, "#16A34A");
  assert.ok(good.badgeBg.includes("emerald"));

  const hazardous = getAQIColorToken(350);
  assert.equal(hazardous.accentHex, "#9333EA");
  assert.ok(hazardous.badgeBg.includes("purple"));
});

test("formatTimestamp safely formats invalid and valid date strings", () => {
  assert.equal(formatTimestamp(""), "Unavailable");
  assert.equal(formatTimestamp("invalid-date"), "Unavailable");
  const formatted = formatTimestamp("2026-11-29T12:00:00Z");
  assert.ok(formatted.length > 3);
});
