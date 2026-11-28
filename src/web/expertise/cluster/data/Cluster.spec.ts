import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    Modules: {
      Cluster: { name: "clusters" },
      User: { name: "users" },
    },
  };
});

import { AbstractApiData, DataClassRegistry, JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { Cluster } from "./Cluster";

/**
 * The package `User` model reaches for `Modules.Role` / `Modules.Company` at
 * rehydration time, which needs a bootstrapped registry. A stub keeps the test
 * about Cluster.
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
  // `parent`, members, managers and requesters are rehydrated through the registry.
  DataClassRegistry.registerObjectClass({ name: "clusters" } as any, Cluster);
  DataClassRegistry.registerObjectClass({ name: "users" } as any, TestUser);
});

describe("Cluster model", () => {
  describe("rehydrate", () => {
    it("parses the stored translation map (C9)", () => {
      const translation = { fr: { name: "Grappe", description: JSON.stringify([{ type: "paragraph" }]) } };
      const parsed = { fr: { name: "Grappe", description: [{ type: "paragraph" }] } }; // nested BlockNote parsed by the model
      const cluster = new Cluster().rehydrate({
        jsonApi: {
          id: "cluster-1",
          type: "clusters",
          attributes: { name: "Cluster", translation: JSON.stringify(translation) },
          relationships: {},
        },
        included: [],
      } as any);

      expect(cluster.id).toBe("cluster-1");
      expect(cluster.name).toBe("Cluster");
      expect(cluster.translation).toEqual(parsed);
    });

    it("leaves translation undefined when the attribute is missing", () => {
      const cluster = new Cluster().rehydrate({
        jsonApi: { id: "cluster-2", type: "clusters", attributes: {}, relationships: {} },
        included: [],
      } as any);

      expect(cluster.translation).toBeUndefined();
      expect(cluster.isGlobal).toBe(false);
      expect(cluster.members).toEqual([]);
      expect(cluster.managers).toEqual([]);
      expect(cluster.requesters).toEqual([]);
    });

    it("rehydrates members, managers and requesters", () => {
      const cluster = new Cluster().rehydrate({
        jsonApi: {
          id: "cluster-3",
          type: "clusters",
          attributes: { name: "Cluster", isGlobal: true },
          relationships: {
            members: { data: [{ type: "users", id: "user-1" }] },
            managers: { data: [{ type: "users", id: "user-2" }] },
            requesters: { data: [{ type: "users", id: "user-3" }] },
          },
        },
        included: [
          { type: "users", id: "user-1", attributes: { name: "Member" }, relationships: {} },
          { type: "users", id: "user-2", attributes: { name: "Manager" }, relationships: {} },
          { type: "users", id: "user-3", attributes: { name: "Requester" }, relationships: {} },
        ],
      } as any);

      expect(cluster.isGlobal).toBe(true);
      expect(cluster.members[0].id).toBe("user-1");
      expect(cluster.managers[0].id).toBe("user-2");
      expect(cluster.requesters[0].id).toBe("user-3");
    });
  });

  describe("createJsonApi", () => {
    it("stringifies the translation map", () => {
      const translation = { fr: { name: "Grappe" } };
      const payload = new Cluster().createJsonApi({ id: "cluster-4", name: "Cluster", translation });

      expect(payload.data.type).toBe("clusters");
      expect(payload.data.attributes.translation).toBe(JSON.stringify(translation));
    });

    it("omits translation when it is undefined", () => {
      const payload = new Cluster().createJsonApi({ id: "cluster-5", name: "Cluster" });

      expect(payload.data.attributes.translation).toBeUndefined();
    });

    it("wires the parent relationship", () => {
      const payload = new Cluster().createJsonApi({ id: "cluster-6", name: "Cluster", parentId: "cluster-1" });

      expect(payload.data.relationships.parent).toEqual({ data: { type: "clusters", id: "cluster-1" } });
    });
  });

  describe("createTranslationJsonApi", () => {
    it("emits the language and the fields as attributes", () => {
      const payload = new Cluster().createTranslationJsonApi({
        id: "cluster-7",
        language: "fr",
        fields: { name: "Grappe" },
      });

      expect(payload).toEqual({
        data: {
          type: "clusters",
          id: "cluster-7",
          attributes: { language: "fr", fields: { name: "Grappe" } },
        },
      });
    });

    it("stringifies a BlockNote description nested in the fields bag", () => {
      const blocks = [{ type: "paragraph", content: [{ type: "text", text: "Grappe", styles: {} }] }];
      const payload = new Cluster().createTranslationJsonApi({
        id: "cluster-8",
        language: "fr",
        fields: { description: blocks },
      });

      expect(payload.data.attributes.fields).toEqual({ description: JSON.stringify(blocks) });
    });
  });
});
