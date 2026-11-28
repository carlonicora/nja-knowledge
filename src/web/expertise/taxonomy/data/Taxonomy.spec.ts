import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    Modules: {
      Taxonomy: { name: "taxonomies" },
      CommunityOfExpertise: { name: "communities-of-expertise" },
    },
  };
});

import { CommunityOfExpertise } from "../../community-of-expertise/data/CommunityOfExpertise";
import { DataClassRegistry } from "@carlonicora/nextjs-jsonapi/core";
import { Taxonomy } from "./Taxonomy";

beforeEach(() => {
  DataClassRegistry.registerObjectClass({ name: "taxonomies" } as any, Taxonomy);
  DataClassRegistry.registerObjectClass({ name: "communities-of-expertise" } as any, CommunityOfExpertise);
});

describe("Taxonomy model", () => {
  describe("rehydrate", () => {
    it("parses the stored translation map (C9)", () => {
      const translation = { pt: { name: "Taxonomia" } };
      const taxonomy = new Taxonomy().rehydrate({
        jsonApi: {
          id: "taxonomy-1",
          type: "taxonomies",
          attributes: { name: "Taxonomy", translation: JSON.stringify(translation) },
          relationships: {},
        },
        included: [],
      } as any);

      expect(taxonomy.name).toBe("Taxonomy");
      expect(taxonomy.translation).toEqual(translation);
    });

    it("leaves translation undefined and parent unset when nothing is sent", () => {
      const taxonomy = new Taxonomy().rehydrate({
        jsonApi: { id: "taxonomy-2", type: "taxonomies", attributes: {}, relationships: {} },
        included: [],
      } as any);

      expect(taxonomy.translation).toBeUndefined();
      expect(taxonomy.parent).toBeUndefined();
    });

    it("rehydrates the parent taxonomy", () => {
      const taxonomy = new Taxonomy().rehydrate({
        jsonApi: {
          id: "taxonomy-3",
          type: "taxonomies",
          attributes: { name: "Child" },
          relationships: { parent: { data: { type: "taxonomies", id: "taxonomy-1" } } },
        },
        included: [{ type: "taxonomies", id: "taxonomy-1", attributes: { name: "Parent" }, relationships: {} }],
      } as any);

      expect(taxonomy.parent?.name).toBe("Parent");
    });
  });

  describe("createJsonApi", () => {
    it("stringifies the translation map and wires the community", () => {
      const translation = { pt: { name: "Taxonomia" } };
      const payload = new Taxonomy().createJsonApi({
        id: "taxonomy-4",
        name: "Taxonomy",
        communityOfExpertiseId: "coe-1",
        translation,
      });

      expect(payload.data.attributes.translation).toBe(JSON.stringify(translation));
      expect(payload.data.relationships.communityofexpertise).toEqual({
        data: { type: "communities-of-expertise", id: "coe-1" },
      });
    });
  });

  describe("createTranslationJsonApi", () => {
    it("emits the language and the fields as attributes", () => {
      const payload = new Taxonomy().createTranslationJsonApi({
        id: "taxonomy-5",
        language: "pt",
        fields: { name: "Taxonomia" },
      });

      expect(payload.data.attributes).toEqual({ language: "pt", fields: { name: "Taxonomia" } });
    });
  });
});
