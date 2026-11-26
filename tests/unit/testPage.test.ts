/** The test page is served at the root, next to the API. */
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";

const app = createApp();

describe("the test page", () => {
  it("is served at /", async () => {
    const response = await request(app).get("/");
    expect(response.status).toBe(200);
    expect(response.type).toBe("text/html");
    expect(response.text).toContain("Blog &amp; CMS API");
  });

  it("brings its script and styles", async () => {
    expect((await request(app).get("/test-page.js")).type).toBe("text/javascript");
    expect((await request(app).get("/test-page.css")).type).toBe("text/css");
  });
});
