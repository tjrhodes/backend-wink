/**
 * The request limit for the public demo. In its own file, so it starts with a
 * fresh count (each test file loads the app anew).
 */
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { LIMITS } from "../../src/config.js";

const app = createApp();
// A request the API answers without a database (an invalid page size), so the test needs no MongoDB.
const cheapRequest = "/api/posts?limit=500";

describe("the request limit", () => {
  it("answers 429 once a visitor has used up their share for the minute", async () => {
    for (let count = 0; count < LIMITS.requestsPerMinute; count++) await request(app).get(cheapRequest);
    const oneTooMany = await request(app).get(cheapRequest);
    expect(oneTooMany.status).toBe(429);
    expect(oneTooMany.body.error.message).toMatch(/too many requests/i);
  });

  it("doesn't count the test page", async () => {
    expect((await request(app).get("/")).status).toBe(200);
  });
});
