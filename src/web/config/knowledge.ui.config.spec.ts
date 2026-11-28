import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { configureKnowledgeUi, getKnowledgeUiConfig, type KnowledgeUiConfig } from "./knowledge.ui.config";

const config = (language?: string): KnowledgeUiConfig => ({
  revalidatePaths: async () => undefined,
  useUserLanguage: () => language,
});

describe("knowledge ui config", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-knowledge.ui") as unknown as string, undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("throws before configuration", () => {
    expect(() => getKnowledgeUiConfig()).toThrow("nja-knowledge: configureKnowledgeUi() was not called");
  });

  it("returns the last configuration", () => {
    const first = config("fr");
    const last = config("es");

    configureKnowledgeUi(first);
    configureKnowledgeUi(last);

    expect(getKnowledgeUiConfig()).toBe(last);
    expect((globalThis as unknown as Record<symbol, unknown>)[Symbol.for("nja-knowledge.ui")]).toBe(last);
  });
});
