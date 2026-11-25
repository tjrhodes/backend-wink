/**
 * The content management system's routes. Every one of them needs the CMS token.
 *
 *   GET    /api/cms/posts              list all posts, drafts included
 *   GET    /api/cms/posts/:id          one post, whatever its status
 *   POST   /api/cms/posts              create a post (a draft unless told otherwise)
 *   PATCH  /api/cms/posts/:id          change a post's title, body or hashtags
 *   POST   /api/cms/posts/:id/publish  publish a post
 *   DELETE /api/cms/posts/:id          delete a post
 */
import { Router, type Request, type Response } from "express";
import { requireCmsToken } from "../middleware/requireCmsToken.js";
import { cmsPostListQuery, createPostBody, postIdParams, updatePostBody } from "./post.schemas.js";
import * as posts from "./post.service.js";

export const cmsPostsRouter = Router();
cmsPostsRouter.use(requireCmsToken);
cmsPostsRouter.get("/", listAllPosts);
cmsPostsRouter.get("/:id", showAnyPost);
cmsPostsRouter.post("/", createPost);
cmsPostsRouter.patch("/:id", editPost);
cmsPostsRouter.post("/:id/publish", publishPost);
cmsPostsRouter.delete("/:id", deletePost);

/** Same filters as the blog, plus an optional status filter. */
async function listAllPosts(request: Request, response: Response) {
  const filters = cmsPostListQuery.parse(request.query);
  response.json(await posts.listPosts(filters));
}

async function showAnyPost(request: Request, response: Response) {
  response.json(await posts.findPostOrFail(postIdFrom(request)));
}

/** 201 Created, plus a Location header pointing at the new post. */
async function createPost(request: Request, response: Response) {
  const newPost = await posts.createPost(createPostBody.parse(request.body));
  response.status(201).location(`${request.baseUrl}/${newPost.id}`).json(newPost);
}

async function editPost(request: Request, response: Response) {
  const changes = updatePostBody.parse(request.body);
  response.json(await posts.updatePost(postIdFrom(request), changes));
}

async function publishPost(request: Request, response: Response) {
  response.json(await posts.publishPost(postIdFrom(request)));
}

/** 204 No Content: the post is gone, so there is nothing to send back. */
async function deletePost(request: Request, response: Response) {
  await posts.deletePost(postIdFrom(request));
  response.status(204).end();
}

/** Reads and checks the :id part of the address, shared by every single-post route. */
function postIdFrom(request: Request): string {
  return postIdParams.parse(request.params).id;
}
