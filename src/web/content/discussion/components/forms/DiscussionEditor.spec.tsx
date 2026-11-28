import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ locale: "it" }));

vi.mock("@carlonicora/nextjs-jsonapi/components", () => {
  const stubs: Record<string, unknown> = {
    EditorSheet: ({ form }: { form: { getValues: (name: string) => string } }) => (
      <span data-testid="language">{form.getValues("language")}</span>
    ),
  };
  return new Proxy(stubs, {
    has: () => true,
    get: (target, key) => (key in target ? target[key as string] : key === "then" ? undefined : () => null),
  });
});
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({ useI18nRouter: () => ({ push: vi.fn() }) }));
// The context user carries no `language`: the default must come from the configured useUserLanguage.
vi.mock("@carlonicora/nextjs-jsonapi/contexts", () => ({
  useCurrentUserContext: () => ({ currentUser: { id: "u1" }, hasPermissionToModule: () => true }),
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key, useLocale: () => mocks.locale }));
vi.mock("../../../../knowledge.registry", () => ({ KnowledgeModules: { Discussion: { name: "discussions" } } }));
vi.mock("../../data/DiscussionService", () => ({ DiscussionService: { create: vi.fn(), update: vi.fn() } }));
vi.mock("../../../components/forms/ContentFileUpload", () => ({ default: () => null }));
vi.mock("../../../../expertise/community-of-expertise/components/forms/CommunityOfExpertiseSelector", () => ({
  default: () => null,
}));
vi.mock("../../../../expertise/taxonomy/components/forms/TaxonomyMultiSelector", () => ({ default: () => null }));

import { configureKnowledgeUi } from "../../../../config/knowledge.ui.config";
import DiscussionEditor from "./DiscussionEditor";

const configure = (language?: string) =>
  configureKnowledgeUi({ revalidatePaths: async () => undefined, useUserLanguage: () => language });

describe("DiscussionEditor default language", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-knowledge.ui") as unknown as string, undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("comes from the user's saved language", () => {
    configure("fr");
    render(<DiscussionEditor forceShow />);

    expect(screen.getByTestId("language").textContent).toBe("fr");
  });

  it("falls back to the UI locale when the user has no saved language", () => {
    configure(undefined);
    render(<DiscussionEditor forceShow />);

    expect(screen.getByTestId("language").textContent).toBe("it");
  });

  it("keeps the discussion's own language when editing", () => {
    configure("fr");
    render(<DiscussionEditor forceShow discussion={{ id: "d1", name: "A", language: "de" } as any} />);

    expect(screen.getByTestId("language").textContent).toBe("de");
  });
});
