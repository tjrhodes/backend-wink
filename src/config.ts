/**
 * The one place where every fixed value and setting of the app lives.
 *
 * If a rule of the brief can be written down as a value (who the author is,
 * which statuses exist, how big a page can be), it is written here once,
 * and everything else imports it from here.
 */

/** The brief says every post is written by the same person. */
export const AUTHOR_NAME = "Brian Fox";

/** The life of a post: it starts as a draft and can later be published. */
export const POST_STATUSES = ["draft", "published"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];
export const DEFAULT_POST_STATUS: PostStatus = "draft";
/** The status that makes a post visible to blog readers. */
export const PUBLISHED_STATUS: PostStatus = "published";

/** How readers can combine several hashtags when filtering. */
export const HASHTAG_MATCH_MODES = ["any", "all"] as const;
export type HashtagMatchMode = (typeof HASHTAG_MATCH_MODES)[number];

/** Sensible limits so that nobody can send us a novel instead of a post. */
export const LIMITS = {
  titleMaxLength: 200,
  bodyMaxLength: 50_000,
  hashtagMaxLength: 50,
  hashtagsPerPost: 20,
  defaultPageSize: 10,
  maxPageSize: 50,
  // The hosted demo is public, so each visitor gets a fair share of requests.
  requestsPerMinute: 120,
} as const;

/** Settings that can change between computers come from environment variables. */
export const settings = {
  port: Number(process.env.PORT ?? 3000),
  // Which network address to listen on. On the server it's 127.0.0.1, so
  // only nginx (on the same machine) can reach the API directly.
  host: process.env.HOST ?? "localhost",
  mongoUri: process.env.MONGODB_URI ?? "mongodb://localhost:27017/wink-blog",
  // There is no login system in this exercise, so the CMS uses a fixed token.
  cmsToken: process.env.CMS_TOKEN ?? "wink-cms-demo-token",
} as const;
