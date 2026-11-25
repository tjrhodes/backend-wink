/**
 * Guards the CMS routes.
 *
 * The brief asks for no real login system, so the CMS proves who it is by
 * sending a fixed token: `Authorization: Bearer <CMS_TOKEN>`.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { settings } from "../config.js";
import { HttpError } from "../errors/HttpError.js";

/** Lets the request through only if it carries the right CMS token; otherwise answers 401. */
export function requireCmsToken(request: Request, response: Response, next: NextFunction) {
  const sentToken = bearerTokenFrom(request.header("authorization"));
  if (sentToken && tokensMatch(sentToken, settings.cmsToken)) return next();
  // Tells the client which kind of credentials we expect.
  response.setHeader("WWW-Authenticate", "Bearer");
  throw new HttpError(401, "A valid CMS token is required");
}

/** Pulls the token out of a header like "Bearer abc123", or gives undefined. */
function bearerTokenFrom(authorizationHeader: string | undefined): string | undefined {
  const [scheme, token] = authorizationHeader?.split(" ") ?? [];
  return scheme?.toLowerCase() === "bearer" ? token : undefined;
}

/**
 * Compares two tokens in constant time, so an attacker can't guess the token
 * by measuring how fast we say no. Hashing first makes both sides equal length.
 */
function tokensMatch(sentToken: string, expectedToken: string): boolean {
  const hashOf = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hashOf(sentToken), hashOf(expectedToken));
}
