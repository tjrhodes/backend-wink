/**
 * Every endpoint of the API, described once, as data.
 *
 * The test page builds its forms from this list, so adding an endpoint here
 * is all it takes to make it testable. Each entry says:
 * - group:      "blog" (open to everyone) or "cms" (needs the token)
 * - method, path: the request; `:id` is replaced by the post id field
 * - query:      fields sent in the address, like ?hashtags=api
 * - body:       fields sent as JSON
 */

export const ENDPOINTS = [
  {
    group: "blog", method: "GET", path: "/api/posts", title: "List published posts",
    describe: "What blog readers see: published posts only, newest first. Filter by hashtags, any or all of them.",
    query: ["hashtags", "match", "page", "limit"],
  },
  {
    group: "blog", method: "GET", path: "/api/posts/:id", title: "Read a published post",
    describe: "A draft answers 404 here, exactly as if it didn't exist.",
  },
  {
    group: "cms", method: "GET", path: "/api/cms/posts", title: "List all posts",
    describe: "Drafts included. Same filters as the blog, plus status.",
    query: ["status", "hashtags", "match", "page", "limit"],
  },
  {
    group: "cms", method: "GET", path: "/api/cms/posts/:id", title: "Read any post",
    describe: "Whatever its status.",
  },
  {
    group: "cms", method: "POST", path: "/api/cms/posts", title: "Create a post",
    describe: "A draft unless you choose otherwise. The author is always Brian Fox: try sending one and see.",
    body: ["title", "body", "hashtags", "status"],
  },
  {
    group: "cms", method: "PATCH", path: "/api/cms/posts/:id", title: "Edit a post",
    describe: "Only the fields you fill in change.",
    body: ["title", "body", "hashtags"],
  },
  {
    group: "cms", method: "POST", path: "/api/cms/posts/:id/publish", title: "Publish a post",
    describe: "Safe to repeat: an already published post keeps its original date.",
  },
  {
    group: "cms", method: "DELETE", path: "/api/cms/posts/:id", title: "Delete a post",
    describe: "Answers 204 with no body, then the post is gone everywhere.",
  },
];

/** What each field looks like on the page. Empty fields are never sent. */
export const FIELDS = {
  hashtags: { label: "Hashtags", placeholder: "api, rest" },
  match: { label: "Match", choices: ["", "any", "all"] },
  page: { label: "Page", type: "number", placeholder: "1" },
  limit: { label: "Per page", type: "number", placeholder: "10" },
  status: { label: "Status", choices: ["", "draft", "published"] },
  title: { label: "Title", placeholder: "A new post", wide: true },
  body: { label: "Body", multiline: true, placeholder: "What the post says", wide: true },
};
