import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    Modules: {
      ExpertiseSkill: { name: "expertise-skills" },
      Taxonomy: { name: "taxonomies" },
      User: { name: "users" },
    },
  };
});

import { Taxonomy } from "../../taxonomy/data/Taxonomy";
import { AbstractApiData, DataClassRegistry, JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { Skill } from "./Skill";

/**
 * The package `User` model reaches for `Modules.Role` / `Modules.Company` at
 * rehydration time, which needs a bootstrapped registry. A stub keeps the test
 * about Skill. It carries NO `proficiency` getter: the edge meta is merged onto
 * the instance with `Object.assign`, which a getter-only property would reject.
 */
class TestUser extends AbstractApiData {
  private _name?: string;

  get name(): string {
    return this._name ?? "";
  }

  rehydrate(data: JsonApiHydratedDataInterface): this {
    super.rehydrate(data);
    this._name = data.jsonApi.attributes.name;
    return this;
  }

  createJsonApi(): any {
    return {};
  }
}

beforeEach(() => {
  DataClassRegistry.registerObjectClass({ name: "expertise-skills" } as any, Skill);
  DataClassRegistry.registerObjectClass({ name: "taxonomies" } as any, Taxonomy);
  DataClassRegistry.registerObjectClass({ name: "users" } as any, TestUser);
});

describe("Skill model", () => {
  describe("rehydrate", () => {
    it("parses the stored translation map (C9)", () => {
      const translation = { ru: { name: "Навык" } };
      const skill = new Skill().rehydrate({
        jsonApi: {
          id: "skill-1",
          type: "expertise-skills",
          attributes: { name: "Skill", translation: JSON.stringify(translation) },
          relationships: {},
        },
        included: [],
      } as any);

      expect(skill.name).toBe("Skill");
      expect(skill.translation).toEqual(translation);
    });

    it("merges the HAS_SKILL proficiency onto every user", () => {
      const skill = new Skill().rehydrate({
        jsonApi: {
          id: "skill-2",
          type: "expertise-skills",
          attributes: { name: "Skill" },
          relationships: {
            users: {
              data: [
                { type: "users", id: "user-1", meta: { proficiency: "master" } },
                { type: "users", id: "user-2", meta: { proficiency: "aware" } },
              ],
            },
          },
        },
        included: [
          { type: "users", id: "user-1", attributes: { name: "Ada" }, relationships: {} },
          { type: "users", id: "user-2", attributes: { name: "Grace" }, relationships: {} },
        ],
      } as any);

      expect(skill.users).toHaveLength(2);
      expect(skill.users[0].name).toBe("Ada");
      expect(skill.users[0].proficiency).toBe("master");
      expect(skill.users[1].proficiency).toBe("aware");
    });

    it("returns an empty user list when the relationship is absent", () => {
      const skill = new Skill().rehydrate({
        jsonApi: { id: "skill-3", type: "expertise-skills", attributes: {}, relationships: {} },
        included: [],
      } as any);

      expect(skill.users).toEqual([]);
      expect(skill.taxonomies).toEqual([]);
      expect(skill.translation).toBeUndefined();
    });
  });

  describe("createJsonApi", () => {
    it("stringifies the translation map and wires the taxonomies", () => {
      const translation = { ru: { name: "Навык" } };
      const payload = new Skill().createJsonApi({
        id: "skill-4",
        name: "Skill",
        taxonomyIds: ["taxonomy-1", "taxonomy-2"],
        translation,
      });

      expect(payload.data.attributes.translation).toBe(JSON.stringify(translation));
      expect(payload.data.relationships.taxonomies.data).toEqual([
        { type: "taxonomies", id: "taxonomy-1" },
        { type: "taxonomies", id: "taxonomy-2" },
      ]);
    });
  });

  describe("dedicated methods", () => {
    it("createClaimJsonApi emits the proficiency as edge meta", () => {
      const payload = new Skill().createClaimJsonApi({ userId: "user-1", proficiency: "expert" });

      expect(payload).toEqual({ data: { type: "users", id: "user-1", meta: { proficiency: "expert" } } });
    });

    it("createProficiencyJsonApi emits the proficiency as an attribute", () => {
      const payload = new Skill().createProficiencyJsonApi({ id: "skill-5", proficiency: "skilled" });

      expect(payload).toEqual({
        data: { type: "expertise-skills", id: "skill-5", attributes: { proficiency: "skilled" } },
      });
    });

    it("createTranslationJsonApi emits the language and the fields", () => {
      const payload = new Skill().createTranslationJsonApi({
        id: "skill-6",
        language: "ru",
        fields: { name: "Навык" },
      });

      expect(payload.data.attributes).toEqual({ language: "ru", fields: { name: "Навык" } });
    });
  });
});
