/**
 * Sample posts for the hosted demo, so a visitor finds a blog with something
 * in it: some published, some drafts, with overlapping hashtags to filter by.
 * They go in through the normal post service, so every rule applies to them too.
 */
import type { CreatePostInput } from "../posts/post.schemas.js";

export const SAMPLE_POSTS: CreatePostInput[] = [
  {
    title: "Why every API should say exactly what went wrong",
    body: "A 400 with a list of fields and problems saves a client developer an afternoon. A bare 500 costs them one.",
    hashtags: ["api", "rest", "errors"],
    status: "published",
  },
  {
    title: "Drafts are private until they are not",
    body: "A blog's readers should never see a draft, not in a list and not by guessing its address. Hide it everywhere, or it isn't hidden.",
    hashtags: ["cms", "api"],
    status: "published",
  },
  {
    title: "Hashtags are only useful if #NodeJS and nodejs are the same tag",
    body: "Normalise once, when saving, and again with the same function when filtering. Then they can never disagree.",
    hashtags: ["nodejs", "mongodb", "api"],
    status: "published",
  },
  {
    title: "Paging: the page your readers will ask for next",
    body: "Return the page and the totals a paginator needs, and cap the page size so nobody downloads the whole blog in one go.",
    hashtags: ["rest", "mongodb"],
    status: "published",
  },
  {
    title: "Notes for a post about rate limits",
    body: "Still a draft: why a public demo needs a fair share of requests per visitor.",
    hashtags: ["api", "security"],
  },
  {
    title: "Ideas: a hashtag cloud for the blog's sidebar",
    body: "Still a draft: count the hashtags of published posts and size each by how often it appears.",
    hashtags: ["cms", "ideas"],
  },
];
