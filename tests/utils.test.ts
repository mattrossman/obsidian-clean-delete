import { describe, expect, it } from "vitest";
import { buildLinkPatterns, escapeRegex } from "../src/utils";

describe("escapeRegex", () => {
  it("escapes special regex characters", () => {
    expect(escapeRegex("a.b*c")).toBe("a\\.b\\*c");
    expect(escapeRegex("(parens)")).toBe("\\(parens\\)");
    expect(escapeRegex("no specials")).toBe("no specials");
  });
});

describe("buildLinkPatterns", () => {
  describe("wikilink", () => {
    it("matches [[Note Name]]", () => {
      const { wikilink } = buildLinkPatterns("Meeting Notes");
      expect("[[Meeting Notes]]").toMatch(wikilink);
    });

    it("matches [[Note Name|Alias]]", () => {
      const { wikilink } = buildLinkPatterns("Meeting Notes");
      expect("[[Meeting Notes|the meeting]]").toMatch(wikilink);
    });

    it("matches ![[Note Name]] (embed)", () => {
      const { wikilink } = buildLinkPatterns("Meeting Notes");
      expect("![[Meeting Notes]]").toMatch(wikilink);
    });

    it("does not match a different note", () => {
      const { wikilink } = buildLinkPatterns("Meeting Notes");
      expect("[[Other Note]]").not.toMatch(wikilink);
    });
  });

  describe("markdownLink", () => {
    it("matches [Alias](NoteName.md)", () => {
      const { markdownLink } = buildLinkPatterns("Meeting Notes");
      expect("[the meeting](Meeting Notes.md)").toMatch(markdownLink);
    });

    it("matches URL-encoded [Alias](Note%20Name.md)", () => {
      const { markdownLink } = buildLinkPatterns("Meeting Notes");
      expect("[the meeting](Meeting%20Notes.md)").toMatch(markdownLink);
    });

    it("does not match a different note", () => {
      const { markdownLink } = buildLinkPatterns("Meeting Notes");
      expect("[other](Other Note.md)").not.toMatch(markdownLink);
    });
  });
});
