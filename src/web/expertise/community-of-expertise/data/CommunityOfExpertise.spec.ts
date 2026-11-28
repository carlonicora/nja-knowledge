import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    Modules: {
      Cluster: { name: "clusters" },
      CommunityOfExpertise: { name: "communities-of-expertise" },
      User: { name: "users" },
    },
  };
});

import { AbstractApiData, DataClassRegistry, JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { Cluster } from "../../cluster/data/Cluster";
import { CommunityOfExpertise } from "./CommunityOfExpertise";

/**
 * The package `User` model reaches for `Modules.Role` / `Modules.Company` at
 * rehydration time, which needs a bootstrapped registry. A stub keeps the test
 * about CommunityOfExpertise. It carries NO `role` getter: the edge meta is
 * merged onto the instance with `Object.assign`, which a getter-only property
 * would reject.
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
  DataClassRegistry.registerObjectClass({ name: "communities-of-expertise" } as any, CommunityOfExpertise);
  DataClassRegistry.registerObjectClass({ name: "clusters" } as any, Cluster);
  DataClassRegistry.registerObjectClass({ name: "users" } as any, TestUser);
});

describe("CommunityOfExpertise model", () => {
  describe("rehydrate", () => {
    it("parses the stored translation map (C9)", () => {
      const translation = { es: { name: "Comunidad" } };
      const community = new CommunityOfExpertise().rehydrate({
        jsonApi: {
          id: "coe-1",
          type: "communities-of-expertise",
          attributes: { name: "Community", translation: JSON.stringify(translation) },
          relationships: {},
        },
        included: [],
      } as any);

      expect(community.name).toBe("Community");
      expect(community.translation).toEqual(translation);
    });

    it("merges the HAS_EXPERTISE role onto every member", () => {
      const community = new CommunityOfExpertise().rehydrate({
        jsonApi: {
          id: "coe-2",
          type: "communities-of-expertise",
          attributes: { name: "Community" },
          relationships: {
            members: {
              data: [
                { type: "users", id: "user-1", meta: { role: "leader" } },
                { type: "users", id: "user-2", meta: { role: "member" } },
              ],
            },
          },
        },
        included: [
          { type: "users", id: "user-1", attributes: { name: "Ada" }, relationships: {} },
          { type: "users", id: "user-2", attributes: { name: "Grace" }, relationships: {} },
        ],
      } as any);

      expect(community.members).toHaveLength(2);
      expect(community.members[0].name).toBe("Ada");
      expect(community.members[0].role).toBe("leader");
      expect(community.members[1].role).toBe("member");
    });

    it("returns an empty member list when the relationship is absent", () => {
      const community = new CommunityOfExpertise().rehydrate({
        jsonApi: { id: "coe-3", type: "communities-of-expertise", attributes: {}, relationships: {} },
        included: [],
      } as any);

      expect(community.members).toEqual([]);
      expect(community.translation).toBeUndefined();
    });
  });

  describe("createJsonApi", () => {
    it("stringifies the translation map and wires the cluster", () => {
      const translation = { es: { name: "Comunidad" } };
      const payload = new CommunityOfExpertise().createJsonApi({
        id: "coe-4",
        name: "Community",
        clusterId: "cluster-1",
        translation,
      });

      expect(payload.data.attributes.translation).toBe(JSON.stringify(translation));
      expect(payload.data.relationships.cluster).toEqual({ data: { type: "clusters", id: "cluster-1" } });
    });
  });

  describe("dedicated methods", () => {
    it("createTranslationJsonApi emits the language and the fields", () => {
      const payload = new CommunityOfExpertise().createTranslationJsonApi({
        id: "coe-5",
        language: "es",
        fields: { name: "Comunidad" },
      });

      expect(payload.data.attributes).toEqual({ language: "es", fields: { name: "Comunidad" } });
    });

    it("createRoleJsonApi emits the role as an attribute", () => {
      const payload = new CommunityOfExpertise().createRoleJsonApi({ id: "coe-6", role: "expert" });

      expect(payload).toEqual({
        data: { type: "communities-of-expertise", id: "coe-6", attributes: { role: "expert" } },
      });
    });
  });
});
