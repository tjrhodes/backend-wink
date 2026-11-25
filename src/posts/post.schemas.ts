/**
 * What clients are allowed to send us, described with Zod.
 *
 * Every route reads its input through one of these schemas, so anything that
 * reaches the service layer is already checked, trimmed and normalised.
 * If a check fails, Zod throws and the error handler answers 400 Bad Request.
 */
import { z } from "zod";
import { HASHTAG_MATCH_MODES, LIMITS, POST_STATUSES } from "../config.js";
import { hashtagsFromQueryValue, isCleanHashtag, normaliseHashtags } from "./hashtags.js";

/** A post id must look like a MongoDB ObjectId: 24 hexadecimal characters. */
export const postIdParams = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Post id must be a 24 character hexadecimal string"),
});

const title = z.string().trim().min(1, "Title cannot be empty").max(LIMITS.titleMaxLength);
const body = z.string().trim().min(1, "Body cannot be empty").max(LIMITS.bodyMaxLength);

/** One normalised hashtag must be short and made only of allowed characters. */
const cleanHashtag = z
  .string()
  .max(LIMITS.hashtagMaxLength)
  .refine(isCleanHashtag, "Hashtags may only contain letters, numbers and underscores");

/** A list of hashtags is normalised first (see hashtags.ts), then checked. */
const hashtagList = z
  .array(z.string())
  .transform(normaliseHashtags)
  .pipe(z.array(cleanHashtag).max(LIMITS.hashtagsPerPost));

/**
 * Creating a post. `strictObject` rejects any extra field, so a client that
 * tries to send an `author` is told clearly that it isn't allowed.
 */
export const createPostBody = z.strictObject({
  title,
  body,
  hashtags: hashtagList.default([]),
  status: z.enum(POST_STATUSES).optional(),
});

/**
 * Editing a post: any of the content fields, but at least one of them.
 * Status is not editable here, because publishing has its own endpoint.
 */
export const updatePostBody = z
  .strictObject({ title: title.optional(), body: body.optional(), hashtags: hashtagList.optional() })
  .refine((changes) => Object.keys(changes).length > 0, "Send at least one field to change");

/** Filters and paging that the blog's post list understands. */
export const publicPostListQuery = z.object({
  hashtags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((value) => (value === undefined ? [] : hashtagsFromQueryValue(value))),
  match: z.enum(HASHTAG_MATCH_MODES).default("any"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(LIMITS.maxPageSize).default(LIMITS.defaultPageSize),
});

/** The CMS list understands everything the blog's does, plus a status filter. */
export const cmsPostListQuery = publicPostListQuery.extend({
  status: z.enum(POST_STATUSES).optional(),
});

export type CreatePostInput = z.infer<typeof createPostBody>;
export type UpdatePostInput = z.infer<typeof updatePostBody>;
export type CmsPostListQuery = z.infer<typeof cmsPostListQuery>;
