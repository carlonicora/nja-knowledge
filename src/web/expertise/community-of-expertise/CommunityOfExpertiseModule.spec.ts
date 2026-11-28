import type { ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { describe, expect, it, vi } from "vitest";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import { CommunityOfExpertiseModule } from "./CommunityOfExpertiseModule";

describe("CommunityOfExpertiseModule", () => {
  it("passes feature and pageUrl through", () => {
    const factory = vi.fn();

    CommunityOfExpertiseModule(factory as unknown as ModuleFactory, { feature: "x", pageUrl: "/a" });

    expect(factory).toHaveBeenCalledTimes(1);
    const definition = factory.mock.calls[0][0];
    expect(definition.feature).toBe("x");
    expect(definition.pageUrl).toBe("/a");
    expect(definition.moduleId).toBe(KNOWLEDGE_MODULE_IDS.CommunityOfExpertise);
  });

  it("leaves both unset by default", () => {
    const factory = vi.fn();

    CommunityOfExpertiseModule(factory as unknown as ModuleFactory);

    const definition = factory.mock.calls[0][0];
    expect(definition.feature).toBeUndefined();
    expect(definition.pageUrl).toBeUndefined();
    expect(definition.moduleId).toBe(KNOWLEDGE_MODULE_IDS.CommunityOfExpertise);
  });
});
