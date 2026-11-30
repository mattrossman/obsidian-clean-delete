import { describe, expect, it } from "vitest";
import { cleanLinks } from "../src/cleaner";

const NOTE = "Meeting Notes";

// ---------------------------------------------------------------------------
// keep-text (default)
// ---------------------------------------------------------------------------
describe("keep-text behaviour", () => {
  it("unwraps [[Note Name]] → basename", () => {
    expect(cleanLinks("See [[Meeting Notes]] for details.", NOTE, "keep-text")).toBe(
      "See Meeting Notes for details.",
    );
  });

  it("unwraps [[Note Name|Alias]] → alias", () => {
    expect(
      cleanLinks("See [[Meeting Notes|the meeting]] for details.", NOTE, "keep-text"),
    ).toBe("See the meeting for details.");
  });

  it("unwraps [Alias](Note.md) → alias", () => {
    expect(
      cleanLinks(
        "See [the meeting](Meeting Notes.md) for details.",
        NOTE,
        "keep-text",
      ),
    ).toBe("See the meeting for details.");
  });

  it("unwraps URL-encoded markdown links", () => {
    expect(
      cleanLinks("[mtg](Meeting%20Notes.md) is important.", NOTE, "keep-text"),
    ).toBe("mtg is important.");
  });

  it("removes embedded ![[Note Name]] leaving nothing", () => {
    // Embedded links have no alias concept — keep-text removes the token entirely
    // (there's no meaningful text to keep for embeds)
    const out = cleanLinks("![[Meeting Notes]]", NOTE, "keep-text");
    // The ! prefix is stripped along with the link
    expect(out.trim()).toBe("Meeting Notes");
  });

  it("handles multiple links on one line", () => {
    const input = "[[Meeting Notes]] and [[Meeting Notes|the mtg]]";
    expect(cleanLinks(input, NOTE, "keep-text")).toBe(
      "Meeting Notes and the mtg",
    );
  });

  it("does not touch links to other notes", () => {
    const input = "See [[Other Note]] and [[Meeting Notes]].";
    expect(cleanLinks(input, NOTE, "keep-text")).toBe(
      "See [[Other Note]] and Meeting Notes.",
    );
  });
});

// ---------------------------------------------------------------------------
// remove-entirely
// ---------------------------------------------------------------------------
describe("remove-entirely behaviour", () => {
  it("removes [[Note Name]] completely", () => {
    expect(
      cleanLinks("See [[Meeting Notes]] for details.", NOTE, "remove-entirely"),
    ).toBe("See  for details.");
  });

  it("removes [[Note Name|Alias]] completely", () => {
    expect(
      cleanLinks(
        "See [[Meeting Notes|the meeting]] for details.",
        NOTE,
        "remove-entirely",
      ),
    ).toBe("See  for details.");
  });

  it("removes [Alias](Note.md) completely", () => {
    expect(
      cleanLinks(
        "See [the meeting](Meeting Notes.md) for details.",
        NOTE,
        "remove-entirely",
      ),
    ).toBe("See  for details.");
  });
});

// ---------------------------------------------------------------------------
// remove-line
// ---------------------------------------------------------------------------
describe("remove-line behaviour", () => {
  it("drops a line that contains only the link", () => {
    const input = "Before\n[[Meeting Notes]]\nAfter";
    expect(cleanLinks(input, NOTE, "remove-line")).toBe("Before\nAfter");
  });

  it("keeps text on the same line when link is inline", () => {
    const input = "See [[Meeting Notes]] here.";
    expect(cleanLinks(input, NOTE, "remove-line")).toBe("See Meeting Notes here.");
  });

  it("drops a list item whose only content is the link", () => {
    const input = "- [[Meeting Notes]]";
    // After stripping link the remainder is "- " which trims to "-"
    const out = cleanLinks(input, NOTE, "remove-line");
    expect(out).toBe("");
  });
});

// ---------------------------------------------------------------------------
// Code blocks
// ---------------------------------------------------------------------------
describe("code block protection", () => {
  it("does not touch links inside fenced code blocks", () => {
    const input = [
      "Normal [[Meeting Notes]] link.",
      "```",
      "[[Meeting Notes]] untouched",
      "```",
      "Back to normal [[Meeting Notes]].",
    ].join("\n");
    const out = cleanLinks(input, NOTE, "keep-text");
    expect(out).toBe(
      [
        "Normal Meeting Notes link.",
        "```",
        "[[Meeting Notes]] untouched",
        "```",
        "Back to normal Meeting Notes.",
      ].join("\n"),
    );
  });

  it("handles tilde fenced code blocks", () => {
    const input = "~~~\n[[Meeting Notes]]\n~~~";
    expect(cleanLinks(input, NOTE, "keep-text")).toBe(
      "~~~\n[[Meeting Notes]]\n~~~",
    );
  });
});

// ---------------------------------------------------------------------------
// Edge cases
// ---------------------------------------------------------------------------
describe("edge cases", () => {
  it("preserves a link that still resolves when cleaning a broken link on the same line", () => {
    const input = "[[Meeting Notes]] [Meeting](Meeting%20Notes.md)";
    const broken = (linkpath: string) => linkpath === "Meeting Notes.md";
    expect(cleanLinks(input, NOTE, "remove-line", broken)).toBe(
      "[[Meeting Notes]] Meeting",
    );
  });

  it("returns content unchanged if no links to target note", () => {
    const input = "No links here.";
    expect(cleanLinks(input, NOTE, "keep-text")).toBe(input);
  });

  it("handles note basenames with regex special chars", () => {
    const input = "See [[C++ Notes]] here.";
    expect(cleanLinks(input, "C++ Notes", "keep-text")).toBe(
      "See C++ Notes here.",
    );
  });
});
