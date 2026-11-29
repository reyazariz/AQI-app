import test from "node:test";
import assert from "node:assert/strict";
import { readBoundedJson, getClientIp } from "../src/lib/utils/api-security.ts";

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

test("API Security: getClientIp only trusts x-forwarded-for when TRUST_PROXY is true", () => {
  const req = {
    headers: {
      get: (k) => {
        if (k.toLowerCase() === "x-forwarded-for") return "203.0.113.195, 70.41.3.18";
        if (k.toLowerCase() === "x-real-ip") return "192.0.2.1";
        return null;
      },
    },
  };

  // Without TRUST_PROXY
  delete process.env.TRUST_PROXY;
  assert.equal(getClientIp(req), "192.0.2.1");

  // With TRUST_PROXY=true
  process.env.TRUST_PROXY = "true";
  assert.equal(getClientIp(req), "203.0.113.195");
  delete process.env.TRUST_PROXY;
});
