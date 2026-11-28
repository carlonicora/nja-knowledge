import { describe, expect, it } from "vitest";
import { mergeTranslations, preserveTranslations } from "./translation.merge";

describe("mergeTranslations", () => {
  it("creates the maps when nothing is stored yet", () => {
    const result = mergeTranslations({}, "fr", { name: "Nom" });

    expect(JSON.parse(result.translation)).toEqual({ fr: { name: "Nom" } });
    expect(JSON.parse(result.abstractTranslation)).toEqual({});
    expect(JSON.parse(result.tldrTranslation)).toEqual({});
  });

  it("merges into the existing language without dropping other languages", () => {
    const current = { translation: JSON.stringify({ es: { name: "Nombre" }, fr: { name: "Nom" } }) };

    const result = mergeTranslations(current, "fr", { description: "[]" });

    expect(JSON.parse(result.translation)).toEqual({
      es: { name: "Nombre" },
      fr: { name: "Nom", description: "[]" },
    });
  });

  it("routes abstract and tldr to their own scalar maps", () => {
    const result = mergeTranslations({}, "ar", { name: "الاسم", abstract: "[]", tldr: "موجز" });

    expect(JSON.parse(result.translation)).toEqual({ ar: { name: "الاسم" } });
    expect(JSON.parse(result.abstractTranslation)).toEqual({ ar: "[]" });
    expect(JSON.parse(result.tldrTranslation)).toEqual({ ar: "موجز" });
  });

  it("keeps previously stored abstract and tldr entries", () => {
    const current = {
      abstractTranslation: JSON.stringify({ en: "[]" }),
      tldrTranslation: JSON.stringify({ en: "short" }),
    };

    const result = mergeTranslations(current, "ru", { tldr: "кратко" });

    expect(JSON.parse(result.abstractTranslation)).toEqual({ en: "[]" });
    expect(JSON.parse(result.tldrTranslation)).toEqual({ en: "short", ru: "кратко" });
  });
});

describe("preserveTranslations", () => {
  it("copies stored maps the body omits", () => {
    const out = preserveTranslations(
      { name: "x" },
      { translation: '{"fr":{"name":"y"}}', abstractTranslation: '{"fr":"a"}', tldrTranslation: undefined },
    );
    expect(out).toEqual({ name: "x", translation: '{"fr":{"name":"y"}}', abstractTranslation: '{"fr":"a"}' });
  });
  it("keeps maps the body sends explicitly", () => {
    const out = preserveTranslations({ name: "x", translation: "{}" }, { translation: '{"fr":{}}' });
    expect(out.translation).toBe("{}");
  });
  it("tolerates a missing current entity and undefined attributes", () => {
    expect(preserveTranslations(undefined, null)).toEqual({});
  });
});
