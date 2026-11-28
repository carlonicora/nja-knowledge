import { describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    Modules: {
      Document: { name: "documents" },
      User: { name: "users" },
      Taxonomy: { name: "taxonomies" },
      CommunityOfExpertise: { name: "communities-of-expertise" },
    },
  };
});

import { Document } from "./Document";

const hydrate = (attributes: Record<string, any>, relationships: Record<string, any> = {}) =>
  new Document().rehydrate({
    jsonApi: { id: "doc-1", type: "documents", attributes, relationships },
    included: [],
  } as any);

describe("Document model", () => {
  describe("rehydrate", () => {
    it("parses abstract as BlockNote content and keeps the scalar attributes", () => {
      const blocks = [{ type: "paragraph", content: "The signed contract." }];
      const document = hydrate({
        name: "Framework agreement",
        url: "companies/c1/documents/doc-1/doc-1.1.pdf",
        abstract: JSON.stringify(blocks),
        tldr: "One page summary",
        aiStatus: "completed",
        language: "en",
        status: "proposed",
      });

      expect(document.id).toBe("doc-1");
      expect(document.name).toBe("Framework agreement");
      expect(document.url).toBe("companies/c1/documents/doc-1/doc-1.1.pdf");
      expect(document.abstract).toEqual(blocks);
      expect(document.tldr).toBe("One page summary");
      expect(document.aiStatus).toBe("completed");
      expect(document.language).toBe("en");
      expect(document.status).toBe("proposed");
    });

    it("parses the three translation maps and the BlockNote values nested in them (C9)", () => {
      const document = hydrate({
        translation: JSON.stringify({ it: { name: "Accordo quadro" } }),
        abstractTranslation: JSON.stringify({ it: '[{"type":"paragraph"}]' }),
        tldrTranslation: JSON.stringify({ it: "Sintesi" }),
      });

      expect(document.translation).toEqual({ it: { name: "Accordo quadro" } });
      expect(document.abstractTranslation).toEqual({ it: [{ type: "paragraph" }] });
      expect(document.tldrTranslation).toEqual({ it: "Sintesi" });
    });

    it("defaults the translation maps to empty objects when the attributes are missing or unparseable", () => {
      expect(hydrate({}).translation).toEqual({});
      expect(hydrate({ translation: "not json" }).translation).toEqual({});
      expect(hydrate({ abstractTranslation: "" }).abstractTranslation).toEqual({});
      expect(hydrate({ tldrTranslation: null }).tldrTranslation).toEqual({});
    });

    it("returns undefined for author and an empty array for taxonomies when nothing is included", () => {
      const document = hydrate({ name: "Framework agreement" });

      expect(document.author).toBeUndefined();
      expect(document.taxonomies).toEqual([]);
      expect(document.editors).toEqual([]);
      expect(document.abstract).toEqual([]);
    });
  });

  describe("createJsonApi", () => {
    it("stringifies abstract and the three translation maps", () => {
      const blocks = [{ type: "paragraph", content: "The signed contract." }];
      const payload = new Document().createJsonApi({
        id: "doc-2",
        name: "Framework agreement",
        url: "key",
        abstract: blocks,
        language: "en",
        status: "cluster",
        translation: { it: { name: "Accordo quadro" } },
        abstractTranslation: { it: "[]" },
        tldrTranslation: { it: "Sintesi" },
        communityOfExpertiseId: "coe-1",
      });

      expect(payload.data.type).toBe("documents");
      expect(payload.data.id).toBe("doc-2");
      expect(payload.data.attributes.abstract).toBe(JSON.stringify(blocks));
      expect(payload.data.attributes.translation).toBe(JSON.stringify({ it: { name: "Accordo quadro" } }));
      expect(payload.data.attributes.abstractTranslation).toBe(JSON.stringify({ it: "[]" }));
      expect(payload.data.attributes.tldrTranslation).toBe(JSON.stringify({ it: "Sintesi" }));
      expect(payload.data.attributes.url).toBe("key");
      expect(payload.data.attributes.status).toBe("cluster");
    });

    it("round-trips a translation map through createJsonApi and rehydrate", () => {
      const map = { fr: { name: "Accord-cadre" } };
      const payload = new Document().createJsonApi({
        id: "doc-3",
        name: "x",
        url: "k",
        language: "en",
        status: "cluster",
        translation: map,
        communityOfExpertiseId: "coe-1",
      });

      expect(hydrate({ translation: payload.data.attributes.translation }).translation).toEqual(map);
    });

    it("wires communityofexpertise, taxonomies and editors as resource identifiers", () => {
      const payload = new Document().createJsonApi({
        id: "doc-4",
        name: "x",
        url: "k",
        language: "en",
        status: "cluster",
        communityOfExpertiseId: "coe-1",
        taxonomyIds: ["tax-1", "tax-2"],
        editorIds: ["user-2"],
      });

      expect(payload.data.relationships.communityofexpertise.data).toEqual({
        type: "communities-of-expertise",
        id: "coe-1",
      });
      expect(payload.data.relationships.taxonomies.data).toEqual([
        { type: "taxonomies", id: "tax-1" },
        { type: "taxonomies", id: "tax-2" },
      ]);
      // The API stamps the author from the session; the editor never sends it.
      expect(payload.data.relationships.author).toBeUndefined();
      expect(payload.data.relationships.editors.data).toEqual([{ type: "users", id: "user-2" }]);
    });

    it("omits the translation maps when they are undefined", () => {
      const payload = new Document().createJsonApi({
        id: "doc-5",
        name: "x",
        url: "k",
        language: "en",
        status: "cluster",
        communityOfExpertiseId: "coe-1",
      });

      expect(payload.data.attributes.translation).toBeUndefined();
      expect(payload.data.attributes.abstractTranslation).toBeUndefined();
      expect(payload.data.attributes.tldrTranslation).toBeUndefined();
    });
  });

  describe("createTranslationJsonApi", () => {
    it("emits the language and the fields bag the translations endpoint expects", () => {
      const payload = new Document().createTranslationJsonApi({
        id: "doc-6",
        language: "it",
        fields: { name: "Accordo quadro", tldr: "Sintesi" },
      });

      expect(payload).toEqual({
        data: {
          type: "documents",
          id: "doc-6",
          attributes: { language: "it", fields: { name: "Accordo quadro", tldr: "Sintesi" } },
        },
      });
    });

    it("stringifies BlockNote blocks nested in the fields bag — the model converts, not the tab", () => {
      const blocks = [{ type: "paragraph", content: [{ type: "text", text: "Sintesi", styles: {} }] }];
      const payload = new Document().createTranslationJsonApi({
        id: "doc-7",
        language: "it",
        fields: { name: "Accordo quadro", abstract: blocks },
      });

      expect(payload.data.attributes.fields).toEqual({ name: "Accordo quadro", abstract: JSON.stringify(blocks) });
    });
  });
});
