/** The hashtag rules are pure functions, so they're tested without any database. */
import { describe, expect, it } from "vitest";
import { hashtagsFromQueryValue, isCleanHashtag, normaliseHashtags } from "../../src/posts/hashtags.js";

describe("normaliseHashtags", () => {
  it("strips #, spaces and capitals so equal tags look equal", () => {
    expect(normaliseHashtags(["#NodeJS", " express ", "##Mongo"])).toEqual(["nodejs", "express", "mongo"]);
  });

  it("drops empty tags and duplicates, keeping the first-seen order", () => {
    expect(normaliseHashtags(["b", "#", "", "B", "a", "#b"])).toEqual(["b", "a"]);
  });
});

describe("isCleanHashtag", () => {
  it("accepts letters (any language), numbers and underscores", () => {
    expect(["caffè", "web_dev", "es6"].every(isCleanHashtag)).toBe(true);
  });

  it("rejects spaces and punctuation", () => {
    expect(["two words", "node.js", "c++"].some(isCleanHashtag)).toBe(false);
  });
});

describe("hashtagsFromQueryValue", () => {
  it("reads a comma-separated value", () => {
    expect(hashtagsFromQueryValue("Node, #express")).toEqual(["node", "express"]);
  });

  it("reads repeated query parameters", () => {
    expect(hashtagsFromQueryValue(["node", "express,node"])).toEqual(["node", "express"]);
  });
});
