import { describe, expect, it } from "vitest";
import {
  parseBlockNoteTranslationAttribute,
  parseTranslationAttribute,
  serialiseTranslationFields,
  stringifyBlockNoteTranslationAttribute,
  stringifyTranslationAttribute,
} from "./jsonAttribute";

const blocks = [{ type: "paragraph", content: [{ type: "text", text: "Bonjour", styles: {} }] }];

describe("translation attribute helpers", () => {
  it("parses the translation map and the BlockNote strings nested in it", () => {
    const wire = JSON.stringify({ fr: { name: "Nom", description: JSON.stringify(blocks) } });
    expect(parseTranslationAttribute(wire)).toEqual({ fr: { name: "Nom", description: blocks } });
  });

  it("wraps a plain-text nested description as one paragraph instead of throwing", () => {
    const wire = JSON.stringify({ fr: { description: "not json" } });
    expect(parseTranslationAttribute(wire)?.fr.description).toEqual([
      { type: "paragraph", content: [{ type: "text", text: "not json", styles: {} }] },
    ]);
  });

  it("parses every value of the abstract map to blocks", () => {
    expect(parseBlockNoteTranslationAttribute(JSON.stringify({ fr: JSON.stringify(blocks) }))).toEqual({ fr: blocks });
  });

  it("returns undefined for missing or non-object input", () => {
    expect(parseTranslationAttribute(undefined)).toBeUndefined();
    expect(parseTranslationAttribute("not json")).toBeUndefined();
    expect(parseBlockNoteTranslationAttribute("")).toBeUndefined();
  });

  it("serialises BlockNote fields of one language and leaves scalars alone", () => {
    expect(serialiseTranslationFields({ name: "Nom", description: blocks, tldr: "Court" })).toEqual({
      name: "Nom",
      description: JSON.stringify(blocks),
      tldr: "Court",
    });
  });

  it("round-trips the translation and abstract maps through stringify and parse", () => {
    const translation = { fr: { name: "Nom", content: blocks } };
    expect(parseTranslationAttribute(stringifyTranslationAttribute(translation))).toEqual(translation);
    const abstracts = { fr: blocks };
    expect(parseBlockNoteTranslationAttribute(stringifyBlockNoteTranslationAttribute(abstracts))).toEqual(abstracts);
  });
});
