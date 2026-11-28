import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { configureKnowledgeUi } from "../../config/knowledge.ui.config";

vi.mock("next-intl", () => ({ useLocale: () => "en" }));

import { useContentLanguage } from "./useContentLanguage";

describe("useContentLanguage", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-knowledge.ui") as unknown as string, undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses the user's saved language", () => {
    configureKnowledgeUi({ revalidatePaths: async () => undefined, useUserLanguage: () => "fr" });

    const { result } = renderHook(() => useContentLanguage());

    expect(result.current).toBe("fr");
  });

  it("falls back to the UI locale", () => {
    configureKnowledgeUi({ revalidatePaths: async () => undefined, useUserLanguage: () => undefined });

    const { result } = renderHook(() => useContentLanguage());

    expect(result.current).toBe("en");
  });
});
