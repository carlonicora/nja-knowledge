import { describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    Modules: {
      Discussion: { name: "discussions" },
      Article: { name: "articles" },
      User: { name: "users" },
      Taxonomy: { name: "taxonomies" },
      CommunityOfExpertise: { name: "communities-of-expertise" },
    },
  };
});

import { Discussion } from "./Discussion";

const hydrate = (attributes: Record<string, any>, relationships: Record<string, any> = {}) =>
  new Discussion().rehydrate({
    jsonApi: { id: "dis-1", type: "discussions", attributes, relationships },
    included: [],
  } as any);

describe("Discussion model", () => {
  describe("rehydrate", () => {
    it("parses content and abstract as BlockNote and keeps the scalar attributes", () => {
      const content = [{ type: "paragraph", content: "Should we standardise this?" }];
      const discussion = hydrate({
        name: "Standardisation",
        content: JSON.stringify(content),
        tldr: "A short thread",
        language: "en",
        status: "cluster",
      });

      expect(discussion.content).toEqual(content);
      expect(discussion.tldr).toBe("A short thread");
      expect(discussion.status).toBe("cluster");
    });

    it("parses the three translation maps and the BlockNote values nested in them (C9)", () => {
      const discussion = hydrate({
        translation: JSON.stringify({ pt: { name: "Padronização" } }),
        abstractTranslation: JSON.stringify({ pt: "[]" }),
        tldrTranslation: JSON.stringify({ pt: "Resumo" }),
      });

      expect(discussion.translation).toEqual({ pt: { name: "Padronização" } });
      expect(discussion.abstractTranslation).toEqual({ pt: [] });
      expect(discussion.tldrTranslation).toEqual({ pt: "Resumo" });
    });

    it("leaves the generated article undefined when the payload has no GENERATES edge", () => {
      const discussion = hydrate({ name: "Standardisation" });

      expect(discussion.article).toBeUndefined();
      expect(discussion.author).toBeUndefined();
      expect(discussion.taxonomies).toEqual([]);
    });
  });

  describe("createJsonApi", () => {
    it("stringifies content and the translation maps", () => {
      const content = [{ type: "paragraph", content: "Body" }];
      const payload = new Discussion().createJsonApi({
        id: "dis-2",
        name: "Standardisation",
        content,
        language: "en",
        status: "cluster",
        translation: { pt: { name: "Padronização" } },
        communityOfExpertiseId: "coe-1",
      });

      expect(payload.data.attributes.content).toBe(JSON.stringify(content));
      expect(payload.data.attributes.translation).toBe(JSON.stringify({ pt: { name: "Padronização" } }));
    });

    it("omits the article relationship when no articleId is supplied", () => {
      const payload = new Discussion().createJsonApi({
        id: "dis-3",
        name: "x",
        content: [],
        language: "en",
        status: "cluster",
        communityOfExpertiseId: "coe-1",
      });

      expect(payload.data.relationships.article).toBeUndefined();
    });

    it("round-trips a translation map through createJsonApi and rehydrate", () => {
      const map = { ar: { name: "التوحيد" } };
      const payload = new Discussion().createJsonApi({
        id: "dis-4",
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
      const payload = new Discussion().createJsonApi({
        id: "dis-9",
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
        new Discussion().createTranslationJsonApi({ id: "dis-5", language: "pt", fields: { tldr: "Resumo" } }),
      ).toEqual({
        data: { type: "discussions", id: "dis-5", attributes: { language: "pt", fields: { tldr: "Resumo" } } },
      });
    });
  });
});
