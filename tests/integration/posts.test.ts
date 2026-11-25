/**
 * The whole journey of a post, through the real HTTP API and a real database:
 * the CMS writes and publishes, the blog reads.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { AUTHOR_NAME, settings } from "../../src/config.js";
import { useTestDatabase } from "./testDatabase.js";

useTestDatabase();
const app = createApp();
const cmsAuthorization = { Authorization: `Bearer ${settings.cmsToken}` };
const missingId = "aaaaaaaaaaaaaaaaaaaaaaaa";

/** Creates a post through the CMS, with sensible defaults that each test can override. */
async function createPost(fields: Record<string, unknown> = {}) {
  const newPost = { title: "A title", body: "Some text", ...fields };
  const response = await request(app).post("/api/cms/posts").set(cmsAuthorization).send(newPost);
  expect(response.status).toBe(201);
  return response;
}

/** Shortcut for a post that readers can already see. */
async function createPublishedPost(fields: Record<string, unknown> = {}) {
  return createPost({ status: "published", ...fields });
}

/** The titles in a list response, which makes expectations short and readable. */
function titlesIn(response: request.Response): string[] {
  return response.body.data.map((post: { title: string }) => post.title);
}

describe("creating a post", () => {
  it("starts as a draft by Brian Fox, with clean hashtags and no publish date", async () => {
    const { body: post, headers } = await createPost({ hashtags: ["#Node", "node", "Express"] });
    expect(post).toMatchObject({ status: "draft", author: AUTHOR_NAME, publishedAt: null });
    expect(post.hashtags).toEqual(["node", "express"]);
    expect(headers.location).toBe(`/api/cms/posts/${post.id}`);
  });

  it("can be published straight away, getting a publish date", async () => {
    const { body: post } = await createPublishedPost();
    expect(post.status).toBe("published");
    expect(post.publishedAt).toBeTypeOf("string");
  });
});

describe("drafts stay private", () => {
  it("are missing from the blog list and answer 404 on the blog", async () => {
    const { body: draft } = await createPost({ title: "Secret" });
    await createPublishedPost({ title: "Public" });
    expect(titlesIn(await request(app).get("/api/posts"))).toEqual(["Public"]);
    expect((await request(app).get(`/api/posts/${draft.id}`)).status).toBe(404);
  });

  it("are visible to the CMS", async () => {
    const { body: draft } = await createPost();
    const response = await request(app).get(`/api/cms/posts/${draft.id}`).set(cmsAuthorization);
    expect(response.body.status).toBe("draft");
  });

  it("can be listed on their own in the CMS", async () => {
    await createPost({ title: "Draft" });
    await createPublishedPost({ title: "Live" });
    const response = await request(app).get("/api/cms/posts?status=draft").set(cmsAuthorization);
    expect(titlesIn(response)).toEqual(["Draft"]);
  });
});

describe("publishing", () => {
  it("makes a draft public", async () => {
    const { body: draft } = await createPost();
    const response = await request(app).post(`/api/cms/posts/${draft.id}/publish`).set(cmsAuthorization);
    expect(response.body.status).toBe("published");
    expect((await request(app).get(`/api/posts/${draft.id}`)).status).toBe(200);
  });

  it("is safe to repeat: the original publish date is kept", async () => {
    const { body: post } = await createPublishedPost();
    const response = await request(app).post(`/api/cms/posts/${post.id}/publish`).set(cmsAuthorization);
    expect(response.body.publishedAt).toBe(post.publishedAt);
  });

  it("answers 404 for a post that doesn't exist", async () => {
    const response = await request(app).post(`/api/cms/posts/${missingId}/publish`).set(cmsAuthorization);
    expect(response.status).toBe(404);
  });
});

describe("filtering by hashtag", () => {
  /** Three posts with overlapping tags, shared by the tests below. */
  async function createTaggedPosts() {
    await createPublishedPost({ title: "Node only", hashtags: ["node"] });
    await createPublishedPost({ title: "Node and Mongo", hashtags: ["node", "mongo"] });
    await createPublishedPost({ title: "Mongo only", hashtags: ["mongo"] });
  }

  it("matches posts with ANY of the tags by default, ignoring case and #", async () => {
    await createTaggedPosts();
    const response = await request(app).get("/api/posts?hashtags=%23Node,express");
    expect(titlesIn(response).sort()).toEqual(["Node and Mongo", "Node only"]);
  });

  it("matches posts with ALL of the tags when asked", async () => {
    await createTaggedPosts();
    const response = await request(app).get("/api/posts?hashtags=node,mongo&match=all");
    expect(titlesIn(response)).toEqual(["Node and Mongo"]);
  });
});

describe("paging", () => {
  it("returns newest first, one page at a time, with totals for a paginator", async () => {
    for (const title of ["First", "Second", "Third"]) await createPublishedPost({ title });
    const response = await request(app).get("/api/posts?limit=2&page=2");
    expect(titlesIn(response)).toEqual(["First"]);
    expect(response.body.pagination).toEqual({ page: 2, limit: 2, totalItems: 3, totalPages: 2 });
  });
});

describe("editing a post", () => {
  it("changes only the fields sent, and the author stays Brian Fox", async () => {
    const { body: post } = await createPost({ title: "Old", hashtags: ["a"] });
    const changes = { title: "New", hashtags: ["#B"] };
    const response = await request(app).patch(`/api/cms/posts/${post.id}`).set(cmsAuthorization).send(changes);
    expect(response.body).toMatchObject({ title: "New", body: post.body, hashtags: ["b"], author: AUTHOR_NAME });
  });

  it("answers 404 for a post that doesn't exist", async () => {
    const response = await request(app).patch(`/api/cms/posts/${missingId}`).set(cmsAuthorization).send({ title: "x" });
    expect(response.status).toBe(404);
  });
});

describe("deleting a post", () => {
  it("answers 204, then the post is gone everywhere", async () => {
    const { body: post } = await createPublishedPost();
    const deletion = await request(app).delete(`/api/cms/posts/${post.id}`).set(cmsAuthorization);
    expect(deletion.status).toBe(204);
    expect((await request(app).get(`/api/posts/${post.id}`)).status).toBe(404);
  });

  it("answers 404 for a post that doesn't exist", async () => {
    const response = await request(app).delete(`/api/cms/posts/${missingId}`).set(cmsAuthorization);
    expect(response.status).toBe(404);
  });
});
