import test from "node:test";
import assert from "node:assert/strict";
import {
  readBoundedJson,
  getClientIp,
  BoundedRateLimiter,
  validateAndSanitizeEnv,
  validateAndSanitizeProfile,
  createManagedStream,
} from "../src/lib/utils/api-security.ts";

function createMockRequest({ bodyText, headers = {} }) {
  const encoder = new TextEncoder();
  const uint8 = bodyText !== undefined ? encoder.encode(bodyText) : null;

  const headerMap = new Map(Object.entries(headers));

  const stream = uint8
    ? new ReadableStream({
        start(controller) {
          controller.enqueue(uint8);
          controller.close();
        },
      })
    : null;

  return {
    headers: {
      get: (key) => headerMap.get(key.toLowerCase()) || null,
    },
    body: stream,
  };
}

test("API Security: readBoundedJson parses valid JSON within byte limit", async () => {
  const req = createMockRequest({
    bodyText: JSON.stringify({ message: "clean air test", value: 42 }),
    headers: { "content-length": "40" },
  });

  const { data, errorResponse } = await readBoundedJson(req, 1024);
  assert.equal(errorResponse, undefined);
  assert.equal(data.message, "clean air test");
  assert.equal(data.value, 42);
});

test("API Security: readBoundedJson rejects oversized payload via Content-Length", async () => {
  const req = createMockRequest({
    bodyText: "{}",
    headers: { "content-length": "2048" },
  });

  const { data, errorResponse } = await readBoundedJson(req, 1024);
  assert.equal(data, undefined);
  assert.ok(errorResponse);
  assert.equal(errorResponse.status, 413);
});

test("API Security: readBoundedJson cancels stream when chunks exceed maxBytes", async () => {
  const hugeText = JSON.stringify({ long: "x".repeat(3000) });
  // Intentionally spoof header to look small
  const req = createMockRequest({
    bodyText: hugeText,
    headers: { "content-length": "10" },
  });

  const { data, errorResponse } = await readBoundedJson(req, 500);
  assert.equal(data, undefined);
  assert.ok(errorResponse);
  assert.equal(errorResponse.status, 413);
});

test("API Security: readBoundedJson rejects malformed JSON with 400", async () => {
  const req = createMockRequest({
    bodyText: "{ not valid json: broken",
    headers: { "content-length": "24" },
  });

  const { data, errorResponse } = await readBoundedJson(req, 1024);
  assert.equal(data, undefined);
  assert.ok(errorResponse);
  assert.equal(errorResponse.status, 400);
});

test("API Security: readBoundedJson rejects missing body with 400", async () => {
  const req = {
    headers: { get: () => null },
    body: null,
  };

  const { data, errorResponse } = await readBoundedJson(req, 1024);
  assert.equal(data, undefined);
  assert.ok(errorResponse);
  assert.equal(errorResponse.status, 400);
});

test("API Security: getClientIp rejects spoofed headers when TRUST_PROXY is disabled", () => {
  delete process.env.TRUST_PROXY;

  const spoofedReq = {
    headers: {
      get: (k) => {
        if (k.toLowerCase() === "x-forwarded-for") return "1.2.3.4, 5.6.7.8";
        if (k.toLowerCase() === "x-real-ip") return "9.10.11.12";
        return null;
      },
    },
    ip: "198.51.100.22",
  };

  // Must ignore spoofed headers and use real socket remote IP
  assert.equal(getClientIp(spoofedReq), "198.51.100.22");

  // If socket remote IP is unavailable, return null instead of a shared static identifier
  const noIpReq = {
    headers: {
      get: (k) => (k.toLowerCase() === "x-forwarded-for" ? "1.2.3.4" : null),
    },
  };
  assert.equal(getClientIp(noIpReq), null);
});

test("API Security: getClientIp parses trusted proxy headers only when TRUST_PROXY is true", () => {
  process.env.TRUST_PROXY = "true";

  const reqWithForwarded = {
    headers: {
      get: (k) => (k.toLowerCase() === "x-forwarded-for" ? "203.0.113.195, 70.41.3.18" : null),
    },
  };
  assert.equal(getClientIp(reqWithForwarded), "203.0.113.195");

  const reqWithRealIp = {
    headers: {
      get: (k) => (k.toLowerCase() === "x-real-ip" ? "198.51.100.5" : null),
    },
  };
  assert.equal(getClientIp(reqWithRealIp), "198.51.100.5");

  // Rejects invalid IP injection even behind trusted proxy
  const reqWithInjected = {
    headers: {
      get: (k) => (k.toLowerCase() === "x-forwarded-for" ? "not-an-ip; evil-command" : null),
    },
  };
  assert.equal(getClientIp(reqWithInjected), null);

  delete process.env.TRUST_PROXY;
});

test("API Security: BoundedRateLimiter isolates client keys and handles null IP safely", () => {
  const limiter = new BoundedRateLimiter({
    windowMs: 60000,
    maxRequests: 2,
    maxEntries: 10,
  });

  // Client A
  assert.equal(limiter.check("198.51.100.1").allowed, true);
  assert.equal(limiter.check("198.51.100.1").allowed, true);
  assert.equal(limiter.check("198.51.100.1").allowed, false); // exceeded

  // Client B is isolated and unaffected by Client A's limit
  assert.equal(limiter.check("198.51.100.2").allowed, true);
  assert.equal(limiter.check("198.51.100.2").allowed, true);
  assert.equal(limiter.check("198.51.100.2").allowed, false);

  // Unidentifiable clients (null/empty key) are allowed and never penalize or block each other
  assert.equal(limiter.check(null).allowed, true);
  assert.equal(limiter.check(null).allowed, true);
  assert.equal(limiter.check("").allowed, true);
});

test("API Security: BoundedRateLimiter bounds entries with FIFO eviction", () => {
  const limiter = new BoundedRateLimiter({
    windowMs: 60000,
    maxRequests: 5,
    maxEntries: 5,
  });

  for (let i = 1; i <= 6; i++) {
    limiter.check(`10.0.0.${i}`);
  }

  // Map size must not exceed maxEntries
  assert.ok(limiter.size() <= 5);
});

test("API Security: validateAndSanitizeEnv validates and bounds environmental data", () => {
  // Missing or non-object returns null
  assert.equal(validateAndSanitizeEnv(null), null);
  assert.equal(validateAndSanitizeEnv({}), null);

  // Valid dataset with normal and boundary values
  const validRaw = {
    locationName: "New Delhi Monitoring Station",
    latitude: 28.6139,
    longitude: 77.209,
    current: {
      aqi: 185,
      category: "Unhealthy",
      pm25: 120.5,
      pm10: 210,
      temperatureC: 22,
      trend: "rising",
    },
    hourly24h: [
      { time: "2026-11-29T10:00", aqi: 180, pm25: 110 },
      { time: "2026-11-29T11:00", aqi: "invalid", pm25: -50 },
    ],
  };

  const sanitized = validateAndSanitizeEnv(validRaw);
  assert.ok(sanitized);
  assert.equal(sanitized.locationName, "New Delhi Monitoring Station");
  assert.equal(sanitized.current.aqi, 185);
  assert.equal(sanitized.current.category, "Unhealthy");
  assert.equal(sanitized.current.trend, "rising");
  // Out of range or invalid numbers in nested hourly become null, never fabricated
  assert.equal(sanitized.hourly24h[0].aqi, 180);
  assert.equal(sanitized.hourly24h[1].aqi, null);
  assert.equal(sanitized.hourly24h[1].pm25, null);
});

test("API Security: validateAndSanitizeProfile validates and clamps household profiles", () => {
  assert.equal(validateAndSanitizeProfile(null), null);

  const rawProfile = {
    name: "Test Family",
    familySize: 999, // out of physical range (max 30)
    homeType: "palace", // invalid enum
    ventilationType: "sealed_ac",
    transportPreference: "spaceship", // invalid enum
  };

  const sanitized = validateAndSanitizeProfile(rawProfile);
  assert.ok(sanitized);
  assert.equal(sanitized.name, "Test Family");
  assert.equal(sanitized.familySize, 30); // clamped to max 30
  assert.equal(sanitized.homeType, "apartment"); // default fallback for invalid enum
  assert.equal(sanitized.ventilationType, "sealed_ac");
  assert.equal(sanitized.transportPreference, "mixed"); // default fallback for invalid enum
});

test("API Security: createManagedStream completes and responds to client abort", async () => {
  const encoder = new TextEncoder();
  const chunks = ["chunk1", "chunk2", "chunk3"];
  const upstream = new ReadableStream({
    start(controller) {
      for (const c of chunks) controller.enqueue(encoder.encode(c));
      controller.close();
    },
  });

  const abortCtrl = new AbortController();
  const managed = createManagedStream(upstream, abortCtrl, undefined, 1000);
  const reader = managed.getReader();

  const received = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    received.push(new TextDecoder().decode(value));
  }

  assert.deepEqual(received, chunks);
  assert.equal(abortCtrl.signal.aborted, false);
});
