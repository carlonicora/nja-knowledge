import { resolveField, resolveScalar, TranslationMap } from "./translationResolver";
import { describe, expect, it } from "vitest";

const translation: TranslationMap = {
  fr: { name: "Nom", description: "" },
  es: { name: "Nombre" },
};

describe("resolveField", () => {
  it("returns the translated value for the language", () => {
    expect(resolveField({ original: "Name", translation, field: "name", language: "fr" })).toBe("Nom");
  });

  it("falls back to the original when the language is missing", () => {
    expect(resolveField({ original: "Name", translation, field: "name", language: "ru" })).toBe("Name");
    expect(resolveField({ original: "Name", translation, field: "name", language: undefined })).toBe("Name");
  });

  it("falls back to the original when the field is missing or empty", () => {
    expect(resolveField({ original: "Name", translation, field: "tldr", language: "fr" })).toBe("Name");
    expect(resolveField({ original: "Desc", translation, field: "description", language: "fr" })).toBe("Desc");
  });

  it("falls back to the original when there is no translation map", () => {
    expect(resolveField({ original: "Name", translation: undefined, field: "name", language: "fr" })).toBe("Name");
  });
});

describe("resolveScalar", () => {
  it("returns the translated value for the language", () => {
    expect(resolveScalar({ original: "short", translation: { fr: "court" }, language: "fr" })).toBe("court");
  });

  it("falls back to the original", () => {
    expect(resolveScalar({ original: "short", translation: { fr: "court" }, language: "ru" })).toBe("short");
    expect(resolveScalar({ original: "short", translation: undefined, language: "fr" })).toBe("short");
    expect(resolveScalar({ original: "short", translation: { fr: "" }, language: "fr" })).toBe("short");
  });

  it("returns undefined when nothing is available", () => {
    expect(resolveScalar({ original: undefined, translation: undefined, language: "fr" })).toBeUndefined();
  });
});
