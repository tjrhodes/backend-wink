/**
 * Builds the Express app: which routes exist and in what order things happen.
 *
 * It does NOT connect to a database or start listening. That lives in server.ts,
 * so tests can create the app and send it requests without a running server.
 */
import express from "express";
import { cmsPostsRouter } from "./posts/cmsPosts.routes.js";
import { publicPostsRouter } from "./posts/publicPosts.routes.js";
import { handleErrors, rejectUnknownRoute } from "./middleware/handleErrors.js";

export function createApp() {
  const app = express();
  // Don't advertise which framework we run on.
  app.disable("x-powered-by");
  // Read JSON bodies, refusing anything unreasonably large.
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_request, response) => response.json({ status: "ok" }));
  app.use("/api/posts", publicPostsRouter);
  app.use("/api/cms/posts", cmsPostsRouter);

  // These two must come last: anything not handled above ends up here.
  app.use(rejectUnknownRoute);
  app.use(handleErrors);
  return app;
}
