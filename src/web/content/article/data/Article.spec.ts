import { describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    Modules: {
      Article: { name: "articles" },
      User: { name: "users" },
      Taxonomy: { name: "taxonomies" },
      CommunityOfExpertise: { name: "communities-of-expertise" },
    },
  };
});

import { Article } from "./Article";

const hydrate = (attributes: Record<string, any>, relationships: Record<string, any> = {}) =>
  new Article().rehydrate({
    jsonApi: { id: "art-1", type: "articles", attributes, relationships },
    included: [],
  } as any);

describe("Article model", () => {
  describe("rehydrate", () => {
    it("parses content and abstract as BlockNote and keeps the scalar attributes", () => {
      const content = [{ type: "paragraph", content: "How the framework works." }];
      const abstract = [{ type: "paragraph", content: "In short." }];
      const article = hydrate({
        name: "Framework primer",
        content: JSON.stringify(content),
        abstract: JSON.stringify(abstract),
        tldr: "Read this first",
        aiStatus: "completed",
        language: "en",
        status: "knowledge",
      });

      expect(article.content).toEqual(content);
      expect(article.abstract).toEqual(abstract);
      expect(article.tldr).toBe("Read this first");
      expect(article.status).toBe("knowledge");
      expect(article.aiStatus).toBe("completed");
    });

    it("parses the three translation maps and the BlockNote values nested in them (C9)", () => {
      const article = hydrate({
        translation: JSON.stringify({ fr: { name: "Introduction", content: "[]" } }),
        abstractTranslation: JSON.stringify({ fr: "[]" }),
        tldrTranslation: JSON.stringify({ fr: "Lisez ceci" }),
      });

      expect(article.translation).toEqual({ fr: { name: "Introduction", content: [] } });
      expect(article.abstractTranslation).toEqual({ fr: [] });
      expect(article.tldrTranslation).toEqual({ fr: "Lisez ceci" });
    });

    it("defaults every optional field when the payload is bare", () => {
      const article = hydrate({});

      expect(article.content).toEqual([]);
      expect(article.abstract).toEqual([]);
      expect(article.translation).toEqual({});
      expect(article.author).toBeUndefined();
      expect(article.taxonomies).toEqual([]);
      expect(article.editors).toEqual([]);
    });
  });

  describe("createJsonApi", () => {
    it("stringifies content, abstract and the translation maps", () => {
      const content = [{ type: "paragraph", content: "Body" }];
      const payload = new Article().createJsonApi({
        id: "art-2",
        name: "Framework primer",
        content,
        abstract: [],
        language: "en",
        status: "cluster",
        translation: { fr: { name: "Introduction" } },
        tldrTranslation: { fr: "Lisez ceci" },
        communityOfExpertiseId: "coe-1",
      });

      expect(payload.data.attributes.content).toBe(JSON.stringify(content));
      expect(payload.data.attributes.translation).toBe(JSON.stringify({ fr: { name: "Introduction" } }));
      expect(payload.data.attributes.tldrTranslation).toBe(JSON.stringify({ fr: "Lisez ceci" }));
      expect(payload.data.attributes.abstractTranslation).toBeUndefined();
    });

    it("round-trips a translation map through createJsonApi and rehydrate", () => {
      const map = { ru: { name: "Введение" } };
      const payload = new Article().createJsonApi({
        id: "art-3",
        name: "x",
        content: [],
        language: "en",
        status: "cluster",
        translation: map,
        communityOfExpertiseId: "coe-1",
      });

      expect(hydrate({ translation: payload.data.attributes.translation }).translation).toEqual(map);
    });

    // The API stamps the author from the session; the editor never sends it.
    it("never emits an author relationship", () => {
      const payload = new Article().createJsonApi({
        id: "art-9",
        name: "x",
        content: [],
        language: "en",
        status: "cluster",
        communityOfExpertiseId: "coe-1",
      });

      expect(payload.data.relationships.author).toBeUndefined();
    });
  });

  describe("createTranslationJsonApi", () => {
    it("emits the language and the fields bag the translations endpoint expects", () => {
      expect(
        new Article().createTranslationJsonApi({ id: "art-4", language: "es", fields: { name: "Introducción" } }),
      ).toEqual({
        data: { type: "articles", id: "art-4", attributes: { language: "es", fields: { name: "Introducción" } } },
      });
    });
  });
});
