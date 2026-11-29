import test from "node:test";
import assert from "node:assert/strict";
import { getInstantLocalAnswer } from "../src/lib/services/instant-answers.ts";
import { QA_CATEGORIES } from "../src/lib/services/questions-catalog.ts";

test("Instant Q&A catalog covers all key environmental and lifestyle categories", () => {
  assert.ok(QA_CATEGORIES.length >= 6);
  const totalQuestions = QA_CATEGORIES.reduce((s, c) => s + c.questions.length, 0);
  assert.ok(totalQuestions >= 12);
});

test("Instant answers respond with zero latency and safety-first advice without API keys", () => {
  const env = {
    locationName: "New Delhi",
    latitude: 28.61,
    longitude: 77.2,
    current: {
      aqi: 180,
      category: "Unhealthy",
      pm25: 95.0,
      pm10: 160.0,
      no2: 45.0,
      o3: 30.0,
      co: 900,
      temperatureC: 18,
      humidityPct: 65,
      windSpeedKmh: 8,
      trend: "rising",
      recordedAt: new Date().toISOString(),
      sourceName: "Open-Meteo",
      isDemoData: false,
    },
    hourly24h: [],
    daily7d: [],
    forecastAvailable: true,
    forecastNote: "",
  };

  const profile = {
    id: "p1",
    name: "Test Household",
    locationName: "New Delhi",
    latitude: 28.61,
    longitude: 77.2,
    familySize: 3,
    hasSensitiveMembers: true,
    homeType: "apartment",
    hasPurifier: true,
    ventilationType: "sealed_ac",
    transportPreference: "car",
    morningRoutineTime: "07:00",
    commuteTime: "08:30",
    returnTime: "18:00",
    lifestyleNotes: "",
    onboarded: true,
  };

  // Check window question
  const windowAns = getInstantLocalAnswer("is it safe to open windows?", env, profile);
  assert.ok(windowAns);
  assert.ok(windowAns.reply.toLowerCase().includes("closed"));

  // Check outdoor jog question
  const runAns = getInstantLocalAnswer("can i go for a morning walk?", env, profile);
  assert.ok(runAns);
  assert.ok(runAns.reply.toLowerCase().includes("indoors"));
});
