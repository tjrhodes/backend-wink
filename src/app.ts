/**
 * Builds the Express app: which routes exist and in what order things happen.
 *
 * It does NOT connect to a database or start listening. That lives in server.ts,
 * so tests can create the app and send it requests without a running server.
 */
import { fileURLToPath } from "node:url";
import express from "express";
import { cmsPostsRouter } from "./posts/cmsPosts.routes.js";
import { publicPostsRouter } from "./posts/publicPosts.routes.js";
import { handleErrors, rejectUnknownRoute } from "./middleware/handleErrors.js";
import { limitRequests } from "./middleware/limitRequests.js";

/** The test page (public/index.html), found from this file whether it runs from src/ or dist/. */
const TEST_PAGE_FOLDER = fileURLToPath(new URL("../public", import.meta.url));

export function createApp() {
  const app = express();
  // Don't advertise which framework we run on.
  app.disable("x-powered-by");
  // On the server, nginx passes requests on from the same machine: trust it
  // to say who the visitor really is, so the request limit counts per visitor.
  app.set("trust proxy", "loopback");
  // Read JSON bodies, refusing anything unreasonably large.
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_request, response) => response.json({ status: "ok" }));
  app.use("/api", limitRequests);
  app.use("/api/posts", publicPostsRouter);
  app.use("/api/cms/posts", cmsPostsRouter);
  // A page for trying every endpoint from the browser.
  app.use(express.static(TEST_PAGE_FOLDER));

  // These two must come last: anything not handled above ends up here.
  app.use(rejectUnknownRoute);
  app.use(handleErrors);
  return app;
}
