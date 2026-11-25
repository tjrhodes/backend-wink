/**
 * What a post looks like in MongoDB.
 *
 * The rules from the brief are built into the schema itself, so the database
 * protects them even if some future code forgets:
 * - the author is always Brian Fox and can never be changed,
 * - a new post starts as a draft,
 * - only the known statuses are allowed.
 */
import { Schema, model, type HydratedDocument, type InferSchemaType } from "mongoose";
import { AUTHOR_NAME, DEFAULT_POST_STATUS, POST_STATUSES } from "../config.js";

const postSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true },
    // Stored already normalised (see hashtags.ts), so filtering is a plain match.
    hashtags: { type: [String], default: [] },
    status: { type: String, enum: POST_STATUSES, default: DEFAULT_POST_STATUS, required: true },
    // `immutable` means Mongoose refuses to change it after the post is created.
    author: { type: String, default: AUTHOR_NAME, immutable: true, required: true },
    // Stays empty until the post is published; the blog sorts by it.
    publishedAt: { type: Date, default: null },
  },
  {
    // Adds createdAt and updatedAt, kept up to date by Mongoose.
    timestamps: true,
    toJSON: { transform: shapePostForClients },
  },
);

/** The blog lists published posts, newest first, so that query gets an index. */
postSchema.index({ status: 1, publishedAt: -1 });
/** Filtering by hashtag is the other common query. */
postSchema.index({ hashtags: 1 });

/**
 * Decides what a post looks like in API responses:
 * a friendly `id` instead of Mongo's `_id`, and no internal `__v` version field.
 */
function shapePostForClients(_document: unknown, storedPost: Record<string, unknown>) {
  const { _id, __v, ...visibleFields } = storedPost;
  return { id: String(_id), ...visibleFields };
}

export type Post = InferSchemaType<typeof postSchema>;
export type PostDocument = HydratedDocument<Post>;
export const PostModel = model("Post", postSchema);
