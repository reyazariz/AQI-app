import test from "node:test";
import assert from "node:assert/strict";
import { generateTwinSchedule } from "../src/lib/services/twin.ts";

test("CleanAir Twin dynamically changes task list based on AQI and conditions", () => {
  const baseProfile = {
    id: "p1",
    name: "Test Family",
    locationName: "New Delhi",
    latitude: 28.61,
    longitude: 77.2,
    familySize: 2,
    hasSensitiveMembers: false,
    homeType: "apartment",
    hasPurifier: true,
    ventilationType: "cross_ventilation",
    transportPreference: "car",
    morningRoutineTime: "06:30",
    commuteTime: "08:30",
    returnTime: "18:00",
    lifestyleNotes: "",
    onboarded: true,
  };

  const cleanEnv = {
    locationName: "New Delhi",
    latitude: 28.61,
    longitude: 77.2,
    current: {
      aqi: 35,
      category: "Good",
      pm25: 8.5,
      pm10: 16.0,
      no2: 12.0,
      o3: 20.0,
      co: 300,
      temperatureC: 22,
      humidityPct: 50,
      windSpeedKmh: 14,
      trend: "stable",
      recordedAt: new Date().toISOString(),
      sourceName: "Test OpenMeteo",
      isDemoData: false,
    },
    hourly24h: Array.from({ length: 24 }, (_, i) => ({
      time: `${i}:00`,
      aqi: 35,
      pm25: 8.5,
      pm10: 16,
    })),
    daily7d: [],
    forecastAvailable: true,
    forecastNote: "",
  };

  const tasksClean = generateTwinSchedule(cleanEnv, baseProfile);
  assert.ok(tasksClean.some((t) => t.title.includes("Clean Air Outdoor Morning Walk")));

  // Severe AQI scenario
  const smogEnv = {
    ...cleanEnv,
    current: {
      ...cleanEnv.current,
      aqi: 240,
      category: "Very Unhealthy",
      pm25: 140,
    },
  };

  const tasksSmog = generateTwinSchedule(smogEnv, baseProfile);
  assert.ok(tasksSmog.some((t) => t.title.includes("Severe Inversion Alert")));

  // Sensitive member activation adds protection task
  const sensitiveProfile = {
    ...baseProfile,
    hasSensitiveMembers: true,
  };
  const tasksSensitive = generateTwinSchedule(smogEnv, sensitiveProfile);
  assert.ok(tasksSensitive.length > tasksSmog.length);
  assert.ok(tasksSensitive.some((t) => t.title.includes("Vulnerable Member Respiratory Shield")));
});
