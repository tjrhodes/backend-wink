/**
 * Requests that are answered before any database work happens
 * (wrong token, invalid input, unknown routes), so no MongoDB is needed.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { settings } from "../../src/config.js";

const app = createApp();
const cmsAuthorization = { Authorization: `Bearer ${settings.cmsToken}` };
const someValidId = "aaaaaaaaaaaaaaaaaaaaaaaa";

describe("CMS token", () => {
  it("answers 401 without a token, and says Bearer is expected", async () => {
    const response = await request(app).get("/api/cms/posts");
    expect(response.status).toBe(401);
    expect(response.headers["www-authenticate"]).toBe("Bearer");
  });

  it("answers 401 with the wrong token", async () => {
    const response = await request(app).get("/api/cms/posts").set("Authorization", "Bearer wrong");
    expect(response.status).toBe(401);
  });
});

describe("input validation", () => {
  it("refuses a client-supplied author: it is always Brian Fox", async () => {
    const newPost = { title: "Hi", body: "Hello", author: "Someone Else" };
    const response = await request(app).post("/api/cms/posts").set(cmsAuthorization).send(newPost);
    expect(response.status).toBe(400);
  });

  it("lists every problem with a post, field by field", async () => {
    const newPost = { title: "  ", body: "Hello", hashtags: ["fine", "not fine"] };
    const response = await request(app).post("/api/cms/posts").set(cmsAuthorization).send(newPost);
    const fields = response.body.error.details.map((detail: { field: string }) => detail.field);
    expect(fields).toEqual(["title", "hashtags.1"]);
  });

  it("refuses an edit that changes nothing", async () => {
    const response = await request(app).patch(`/api/cms/posts/${someValidId}`).set(cmsAuthorization).send({});
    expect(response.status).toBe(400);
  });

  it("refuses broken JSON with 400 rather than crashing", async () => {
    const response = await request(app)
      .post("/api/cms/posts")
      .set(cmsAuthorization)
      .set("Content-Type", "application/json")
      .send("{oops");
    expect(response.status).toBe(400);
  });

  it("refuses ids that can't be MongoDB ids", async () => {
    expect((await request(app).get("/api/posts/123")).status).toBe(400);
  });

  it("refuses page sizes over the limit and unknown match modes", async () => {
    expect((await request(app).get("/api/posts?limit=500")).status).toBe(400);
    expect((await request(app).get("/api/posts?match=some")).status).toBe(400);
  });
});

describe("unknown addresses", () => {
  it("answer 404 in the usual JSON error shape", async () => {
    const response = await request(app).get("/api/nothing-here");
    expect(response.status).toBe(404);
    expect(response.body.error.message).toBeTypeOf("string");
  });
});
