/** The demo's sample posts must pass the same checks as any post a client sends. */
import { describe, expect, it } from "vitest";
import { SAMPLE_POSTS } from "../../src/demo/samplePosts.js";
import { createPostBody } from "../../src/posts/post.schemas.js";

describe("the sample posts", () => {
  it("are all valid posts", () => {
    for (const samplePost of SAMPLE_POSTS) expect(createPostBody.safeParse(samplePost).success).toBe(true);
  });

  it("include drafts and published posts, so both lists have something to show", () => {
    const statuses = new Set(SAMPLE_POSTS.map((samplePost) => samplePost.status ?? "draft"));
    expect([...statuses].sort()).toEqual(["draft", "published"]);
  });
});
