/**
 * The single place where errors become HTTP responses.
 *
 * Routes and services just throw; this handler decides the status code and
 * gives every error the same JSON shape: { "error": { "message", "details"? } }.
 */
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { HttpError } from "../errors/HttpError.js";

/** Express recognises an error handler by its four parameters, so `_next` must stay. */
export function handleErrors(error: unknown, _request: Request, response: Response, _next: NextFunction) {
  const httpError = toHttpError(error);
  // Our own bugs get logged; the client only sees a generic message.
  if (httpError.status >= 500) console.error(error);
  const { message, details } = httpError;
  response.status(httpError.status).json({ error: { message, details } });
}

/** Answers 404 for any address the API doesn't know about. */
export function rejectUnknownRoute(request: Request) {
  throw new HttpError(404, `There is no ${request.method} ${request.path} in this API`);
}

/** Works out which HTTP error any thrown thing should become. */
function toHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;
  if (error instanceof ZodError) return new HttpError(400, "Invalid request", listProblems(error));
  if (isClientErrorFromExpress(error)) return new HttpError(error.status, error.message);
  return new HttpError(500, "Something went wrong on our side");
}

/** Turns Zod's report into a short list like [{ field: "title", problem: "Title cannot be empty" }]. */
function listProblems(error: ZodError) {
  return error.issues.map((issue) => ({ field: issue.path.join("."), problem: issue.message }));
}

/**
 * Express's body parser throws its own errors for broken JSON (400) or a body
 * that is too big (413). They carry a status and are marked safe to show.
 */
function isClientErrorFromExpress(error: unknown): error is { status: number; message: string } {
  const candidate = error as { status?: unknown; expose?: unknown };
  return typeof candidate?.status === "number" && candidate.expose === true;
}
