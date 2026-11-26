/**
 * A fair share of requests per visitor, so the public demo can't be flooded.
 *
 * Each address may make LIMITS.requestsPerMinute requests a minute; after
 * that it gets a 429 Too Many Requests in our usual error shape, plus the
 * standard RateLimit headers that say when to try again.
 */
import { rateLimit } from "express-rate-limit";
import { LIMITS } from "../config.js";
import { HttpError } from "../errors/HttpError.js";

export const limitRequests = rateLimit({
  windowMs: 60_000,
  limit: LIMITS.requestsPerMinute,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  // Hand the refusal to our error handler, so it looks like every other error.
  handler: (_request, _response, next) => next(new HttpError(429, "Too many requests: please wait a minute")),
});
