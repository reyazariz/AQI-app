import test from "node:test";
import assert from "node:assert/strict";
import { diagnoseIndoorRoom, sanitizeRoomInput } from "../src/lib/services/indoor-doctor.ts";

test("Indoor Air Doctor: sanitizes invalid negative or extreme dimensions", () => {
  const sanitized = sanitizeRoomInput({
    lengthM: -10,
    widthM: 0.5,
    heightM: 200,
    occupants: -4,
    roomType: "invalid-type",
    ventilation: "invalid-vent",
  });

  assert.equal(sanitized.lengthM, 1.5);
  assert.equal(sanitized.widthM, 1.5);
  assert.equal(sanitized.heightM, 8.0);
  assert.equal(sanitized.occupants, 1);
  assert.equal(sanitized.roomType, "bedroom");
  assert.equal(sanitized.ventilation, "closed_windows");
});

test("Indoor Air Doctor: calculates CADR according to AHAM/EPA standard ACH", () => {
  const room = {
    roomType: "bedroom",
    lengthM: 4.0,
    widthM: 3.0,
    heightM: 2.5,
    occupants: 2,
    ventilation: "closed_windows",
    hasPurifier: false,
  };

  // Volume = 4 * 3 * 2.5 = 30 m3
  // Normal AQI (80) -> 4 ACH -> CADR = 30 * 4 = 120 m3/h
  const diagNormal = diagnoseIndoorRoom(room, 80, 50);
  assert.equal(diagNormal.roomVolumeM3, 30);
  assert.equal(diagNormal.recommendedCadrM3h, 120);

  // Severe AQI (180) -> 5 ACH -> CADR = 30 * 5 = 150 m3/h
  const diagSmog = diagnoseIndoorRoom(room, 180, 50);
  assert.equal(diagSmog.recommendedCadrM3h, 150);
});

test("Indoor Air Doctor: advises window closure under high outdoor AQI", () => {
  const diag = diagnoseIndoorRoom(
    {
      roomType: "living_room",
      lengthM: 5,
      widthM: 4,
      heightM: 2.8,
      occupants: 3,
      ventilation: "single_window",
      hasPurifier: true,
      question: "Should I open windows?",
    },
    160,
    65
  );

  assert.ok(diag.ventilationGuidance.includes("Keep exterior windows closed"));
  assert.ok(diag.answer?.includes("do not recommend opening windows"));
});

test("Indoor Air Doctor: validates MIME types, size bounds, and labels manual fallback transparently", async () => {
  const { analyzeRoomPhotoWithAi } = await import("../src/lib/services/indoor-doctor.ts");

  // Invalid MIME type rejected
  const badMimeInput = sanitizeRoomInput({
    roomType: "bedroom",
    photoDataUrl: "data:application/pdf;base64,JVBERi0xLjQK",
  });
  assert.equal(badMimeInput.photoDataUrl, undefined);

  // Valid JPEG accepted
  const validJpeg = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
  const goodInput = sanitizeRoomInput({
    roomType: "bedroom",
    photoDataUrl: validJpeg,
  });
  assert.equal(goodInput.photoDataUrl, validJpeg);

  // Without GEMINI_API_KEY, fallback output explicitly sets isAiGenerated: false
  const res = await analyzeRoomPhotoWithAi(validJpeg, "bedroom");
  assert.equal(res.isAiGenerated, false);
  assert.ok(res.note.includes("Standard inspection checklist"));
  assert.ok(res.observations.length >= 2);
  assert.ok(res.observations[0].startsWith("Manual guideline:"));
});

test("Indoor Air Doctor: rejects oversized base64 images exceeding 7MB threshold", () => {
  const hugePayload = "data:image/jpeg;base64," + "A".repeat(8 * 1024 * 1024);
  const sanitized = sanitizeRoomInput({
    roomType: "bedroom",
    photoDataUrl: hugePayload,
  });

  assert.equal(sanitized.photoDataUrl, undefined);
});
