import { CleanBehaviour } from "./settings";
import { buildLinkPatterns } from "./utils";

/**
 * Remove or transform all links to `basename` inside `content`.
 *
 * This is a pure function with no Obsidian dependency — easy to unit test.
 */
export function cleanLinks(
  content: string,
  basename: string,
  behaviour: CleanBehaviour,
  shouldCleanLink: (linkpath: string) => boolean = () => true,
): string {
  const patterns = buildLinkPatterns(basename);
  const wikilink = shouldCleanLink(basename) ? patterns.wikilink : null;
  const markdownLink = shouldCleanLink(`${basename}.md`)
    ? patterns.markdownLink
    : null;
  if (!wikilink && !markdownLink) return content;

  const lines = content.split("\n");
  const result: string[] = [];

  let inFencedCodeBlock = false;

  for (const line of lines) {
    // Track fenced code blocks (``` or ~~~)
    if (/^[ \t]*(`{3,}|~{3,})/.test(line)) {
      inFencedCodeBlock = !inFencedCodeBlock;
      result.push(line);
      continue;
    }

    // Never touch lines inside code blocks
    if (inFencedCodeBlock) {
      result.push(line);
      continue;
    }

    const cleaned = cleanLine(line, basename, behaviour, wikilink, markdownLink);

    if (cleaned === null) {
      // remove-line: drop the entire line
      continue;
    }

    result.push(cleaned);
  }

  return result.join("\n");
}

/**
 * Clean a single line.
 *
 * Returns `null` when the entire line should be removed (remove-line behaviour
 * AND the link was the only meaningful content on that line).
 */
function cleanLine(
  line: string,
  basename: string,
  behaviour: CleanBehaviour,
  wikilink: RegExp | null,
  markdownLink: RegExp | null,
): string | null {
  // Check whether any match exists at all before deciding on remove-line
  const hasWikilink = wikilink && line.search(wikilink) !== -1;
  const hasMarkdown = markdownLink && line.search(markdownLink) !== -1;

  if (!hasWikilink && !hasMarkdown) return line;

  if (behaviour === "remove-line") {
    let stripped = line;
    if (wikilink) stripped = stripped.replace(wikilink, "");
    if (markdownLink) stripped = stripped.replace(markdownLink, "");
    stripped = stripped.trim();
    if (stripped === "" || stripped === "!" || stripped === "-") {
      // Line was only the link (possibly a list bullet with just the link)
      return null;
    }
    // Falls through to keep-text / remove-entirely for inline cases
  }

  let updated = line;

  if (wikilink) {
    updated = updated.replace(wikilink, (_match, alias?: string) => {
      if (behaviour === "remove-entirely") return "";
      return alias?.trim() ?? basename;
    });
  }

  if (markdownLink) {
    updated = updated.replace(markdownLink, (_match, alias: string) => {
      if (behaviour === "remove-entirely") return "";
      return alias;
    });
  }

  return updated;
}
