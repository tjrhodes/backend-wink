/**
 * Everything the app can do with posts, independent of HTTP.
 *
 * Routes decide WHO may do something and read the request;
 * this file decides HOW it is done in the database.
 */
import { DEFAULT_POST_STATUS, PUBLISHED_STATUS, type PostStatus } from "../config.js";
import { postNotFound } from "../errors/HttpError.js";
import { PostModel } from "./post.model.js";
import type { CmsPostListQuery, CreatePostInput, UpdatePostInput } from "./post.schemas.js";

/** Newest published first; drafts (no publish date) fall back to creation date. */
const NEWEST_FIRST = { publishedAt: -1, createdAt: -1, _id: -1 } as const;

/** Lists posts matching the filters, one page at a time, with paging information. */
export async function listPosts(filters: CmsPostListQuery) {
  const mongoFilter = buildMongoFilter(filters);
  const postsToSkip = (filters.page - 1) * filters.limit;
  const [posts, totalItems] = await Promise.all([
    PostModel.find(mongoFilter).sort(NEWEST_FIRST).skip(postsToSkip).limit(filters.limit),
    PostModel.countDocuments(mongoFilter),
  ]);
  return { data: posts, pagination: describePage(filters, totalItems) };
}

/** Translates our filters into a MongoDB query, adding only the filters that were asked for. */
function buildMongoFilter({ status, hashtags, match }: CmsPostListQuery) {
  const hashtagOperator = match === "all" ? "$all" : "$in";
  return {
    ...(status && { status }),
    ...(hashtags.length > 0 && { hashtags: { [hashtagOperator]: hashtags } }),
  };
}

/** Tells the client where it is in the list, so it can draw a paginator. */
function describePage({ page, limit }: CmsPostListQuery, totalItems: number) {
  return { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) };
}

/** Finds one post, or answers 404. Readers pass `onlyPublished` so drafts stay hidden. */
export async function findPostOrFail(postId: string, { onlyPublished = false } = {}) {
  const visibility = onlyPublished ? { status: PUBLISHED_STATUS } : {};
  const post = await PostModel.findOne({ _id: postId, ...visibility });
  if (!post) throw postNotFound();
  return post;
}

/** Creates a post. The author is never taken from the client: the model always sets it. */
export async function createPost(input: CreatePostInput) {
  const { status, ...content } = input;
  return PostModel.create({ ...content, ...publicationFieldsFor(status) });
}

/** Changes the content of a post (title, body, hashtags). */
export async function updatePost(postId: string, changes: UpdatePostInput) {
  const post = await findPostOrFail(postId);
  post.set(changes);
  return post.save();
}

/**
 * Publishes a post. Publishing twice is harmless: an already published post
 * is returned untouched, keeping its original publish date.
 */
export async function publishPost(postId: string) {
  const post = await findPostOrFail(postId);
  if (post.status === PUBLISHED_STATUS) return post;
  post.set(publicationFieldsFor(PUBLISHED_STATUS));
  return post.save();
}

/** Deletes a post for good, or answers 404 if there was nothing to delete. */
export async function deletePost(postId: string) {
  const deletedPost = await PostModel.findByIdAndDelete(postId);
  if (!deletedPost) throw postNotFound();
}

/**
 * The one rule that links status and publish date: a published post has
 * the moment it was published, a draft has none.
 */
function publicationFieldsFor(status: PostStatus = DEFAULT_POST_STATUS) {
  const publishedAt = status === PUBLISHED_STATUS ? new Date() : null;
  return { status, publishedAt };
}
