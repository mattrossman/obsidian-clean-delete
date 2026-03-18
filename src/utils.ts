/**
 * Escape a string so it can be used literally inside a RegExp.
 */
export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Build matchers for all link formats that reference `basename`.
 *
 * Formats handled:
 *   [[Note Name]]
 *   [[Note Name|Alias]]
 *   ![[Note Name]]          (embedded)
 *   [Alias](Note%20Name.md) (markdown link, URL-encoded or plain)
 */
export function buildLinkPatterns(basename: string) {
  const escaped = escapeRegex(basename);

  // [[Note Name]] or [[Note Name|Alias]] (with optional ! prefix for embeds)
  const wikilink = new RegExp(
    `!?\\[\\[${escaped}(?:\\|([^\\]]*?))?\\]\\]`,
    "g",
  );

  // [Alias](NoteName.md) — handles URL-encoded spaces too
  const encodedName = escapeRegex(encodeURIComponent(basename));
  const markdownLink = new RegExp(
    `\\[([^\\]]*?)\\]\\((?:${escaped}|${encodedName})\\.md\\)`,
    "g",
  );

  return { wikilink, markdownLink };
}
