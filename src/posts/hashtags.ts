/**
 * Hashtag rules, in one place.
 *
 * The same normalising is used when a post is saved AND when readers filter,
 * so "#NodeJS", "nodejs" and " #nodejs " are always treated as the same tag.
 */

/** A clean hashtag is made only of letters, numbers and underscores (any language). */
const CLEAN_HASHTAG_PATTERN = /^[\p{L}\p{N}_]+$/u;

/** Turns one tag as typed by a person into its stored form: "#NodeJS " becomes "nodejs". */
export function normaliseHashtag(rawTag: string): string {
  const withoutSpaces = rawTag.trim();
  const withoutLeadingHashes = withoutSpaces.replace(/^#+/, "");
  return withoutLeadingHashes.toLowerCase();
}

/** Normalises a whole list, then drops empty tags and duplicates, keeping the original order. */
export function normaliseHashtags(rawTags: readonly string[]): string[] {
  const normalisedTags = rawTags.map(normaliseHashtag);
  const nonEmptyTags = normalisedTags.filter((tag) => tag.length > 0);
  return [...new Set(nonEmptyTags)];
}

/** Tells us whether a normalised tag is made only of allowed characters. */
export function isCleanHashtag(normalisedTag: string): boolean {
  return CLEAN_HASHTAG_PATTERN.test(normalisedTag);
}

/**
 * Readers can send hashtags in a query string either as one comma-separated
 * value (?hashtags=node,express) or repeated (?hashtags=node&hashtags=express).
 * This flattens both shapes into one normalised list.
 */
export function hashtagsFromQueryValue(queryValue: string | string[]): string[] {
  const values = Array.isArray(queryValue) ? queryValue : [queryValue];
  const separateTags = values.flatMap((value) => value.split(","));
  return normaliseHashtags(separateTags);
}
