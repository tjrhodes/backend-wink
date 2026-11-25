/**
 * The blog's routes: open to everyone, and they only ever show published posts.
 *
 *   GET /api/posts       list published posts (filter by hashtags, paged)
 *   GET /api/posts/:id   one published post
 */
import { Router, type Request, type Response } from "express";
import { PUBLISHED_STATUS } from "../config.js";
import { postIdParams, publicPostListQuery } from "./post.schemas.js";
import { findPostOrFail, listPosts } from "./post.service.js";

export const publicPostsRouter = Router();
publicPostsRouter.get("/", listPublishedPosts);
publicPostsRouter.get("/:id", showPublishedPost);

/** Readers can filter, but they can never ask for drafts: the status is fixed here. */
async function listPublishedPosts(request: Request, response: Response) {
  const filters = publicPostListQuery.parse(request.query);
  response.json(await listPosts({ ...filters, status: PUBLISHED_STATUS }));
}

/** A draft answers 404 here, exactly as if it didn't exist, so drafts never leak. */
async function showPublishedPost(request: Request, response: Response) {
  const { id } = postIdParams.parse(request.params);
  response.json(await findPostOrFail(id, { onlyPublished: true }));
}
