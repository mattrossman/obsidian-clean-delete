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
): string {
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

    const cleaned = cleanLine(line, basename, behaviour);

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
): string | null {
  const { wikilink, markdownLink } = buildLinkPatterns(basename);

  // Check whether any match exists at all before deciding on remove-line
  const hasWikilink = wikilink.test(line);
  wikilink.lastIndex = 0;
  const hasMarkdown = markdownLink.test(line);
  markdownLink.lastIndex = 0;

  if (!hasWikilink && !hasMarkdown) return line;

  if (behaviour === "remove-line") {
    const stripped = line
      .replace(wikilink, "")
      .replace(markdownLink, "")
      .trim();
    if (stripped === "" || stripped === "!" || stripped === "-") {
      // Line was only the link (possibly a list bullet with just the link)
      return null;
    }
    // Falls through to keep-text / remove-entirely for inline cases
  }

  let updated = line;

  // Replace wikilinks
  updated = updated.replace(wikilink, (_match, alias?: string) => {
    if (behaviour === "remove-entirely") return "";
    // keep-text or remove-line with inline link: keep alias or basename
    return alias?.trim() ?? basename;
  });

  // Replace markdown links
  updated = updated.replace(markdownLink, (_match, alias: string) => {
    if (behaviour === "remove-entirely") return "";
    return alias;
  });

  return updated;
}
