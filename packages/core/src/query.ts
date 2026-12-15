/** Characters a search query may contain (letters, digits, + # . and space). */
export const QUERY_CHARS = /^[a-z0-9+#. ]$/i;

const STRIP = /[^a-z0-9+#.]/g;

/**
 * Normalise typed text for matching: lower case, and everything except letters, digits and
 * + # . removed (spaces included). Returns "" when nothing searchable is left.
 */
export function normalizeQuery(input: string): string {
  return input.toLowerCase().replace(STRIP, "");
}
