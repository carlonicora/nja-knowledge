import type { ModuleWithPermissions } from "@carlonicora/nextjs-jsonapi/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KNOWLEDGE_MODULE_NAMES, KnowledgeModules } from "./knowledge.registry";

const NINE = [
  "AccessRequest",
  "Article",
  "Cluster",
  "CommunityOfExpertise",
  "Discussion",
  "DiscussionReply",
  "Document",
  "ExpertiseSkill",
  "Taxonomy",
];

const module = (name: string) => ({ name }) as unknown as ModuleWithPermissions;

// The library's ModuleRegistry keeps its map and bootstrapper on globalThis under these symbols.
const useRegistry = (names: readonly string[]) => {
  vi.stubGlobal(Symbol.for("nextjs-jsonapi:modules") as unknown as string, new Map(names.map((n) => [n, module(n)])));
};

describe("KnowledgeModules", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nextjs-jsonapi:bootstrapper") as unknown as string, null);
    vi.stubGlobal(Symbol.for("nextjs-jsonapi:bootstrapAttempted") as unknown as string, true);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("names the nine knowledge modules", () => {
    expect([...KNOWLEDGE_MODULE_NAMES].sort()).toEqual([...NINE].sort());
  });

  it("returns each registered module", () => {
    useRegistry(NINE);

    for (const name of NINE) {
      expect(KnowledgeModules[name as (typeof KNOWLEDGE_MODULE_NAMES)[number]]).toEqual(module(name));
    }
  });

  it.each(NINE)("throws a package error on first access when %s is not registered", (missing) => {
    useRegistry(NINE.filter((name) => name !== missing));

    expect(() => KnowledgeModules[missing as (typeof KNOWLEDGE_MODULE_NAMES)[number]]).toThrow(
      `nja-knowledge: module "${missing}" is not registered`,
    );
  });
});
