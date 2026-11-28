import { describe, expect, it } from "vitest";
import { blockNoteToMarkdown } from "./blocknote.text";

const block = (text: string) => ({
  id: text,
  type: "paragraph",
  props: { textColor: "default", backgroundColor: "default", textAlignment: "left" },
  content: [{ type: "text", text, styles: {} }],
  children: [],
});

describe("blockNoteToMarkdown", () => {
  it("returns an empty string for empty input", () => {
    expect(blockNoteToMarkdown(undefined)).toBe("");
    expect(blockNoteToMarkdown("")).toBe("");
    expect(blockNoteToMarkdown("[]")).toBe("");
  });

  it("returns an empty string for invalid JSON", () => {
    expect(blockNoteToMarkdown("not json")).toBe("");
  });

  it("extracts the text of the blocks", () => {
    const markdown = blockNoteToMarkdown(JSON.stringify([block("First"), block("Second")]));

    expect(markdown).toContain("First");
    expect(markdown).toContain("Second");
  });
});
