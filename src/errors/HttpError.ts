/**
 * An error that already knows which HTTP status code it should become.
 *
 * Anywhere in the app we can `throw new HttpError(404, "Post not found")`
 * and the central error handler turns it into a tidy JSON response.
 */
export class HttpError extends Error {
  constructor(
    /** The HTTP status code the client should receive, e.g. 404. */
    readonly status: number,
    /** A short, human-readable explanation for the client. */
    message: string,
    /** Optional extra information, e.g. which fields failed validation. */
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

/** The one way we say "that post does not exist", so the wording never drifts. */
export function postNotFound(): HttpError {
  return new HttpError(404, "Post not found");
}
