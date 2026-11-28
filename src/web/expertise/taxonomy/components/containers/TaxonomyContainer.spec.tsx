import { render, screen } from "@testing-library/react";
import type { ModuleWithPermissions } from "@carlonicora/nextjs-jsonapi/core";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ taxonomy: { id: "t1", translation: {} } as Record<string, unknown> }));

vi.mock("@carlonicora/nextjs-jsonapi/core", () => ({
  Action: { Read: "read" },
  Modules: new Proxy({}, { get: (_target, key) => ({ name: String(key) }) }),
}));
vi.mock("@carlonicora/nextjs-jsonapi/contexts", () => ({
  useCurrentUserContext: () => ({ hasPermissionToModule: () => true }),
}));
vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  RoundPageContainer: ({
    tabs,
  }: {
    tabs: { sectionKey?: string; key?: { name: string }; label: string; content: ReactNode }[];
  }) => (
    <ul>
      {tabs.map((tab) => (
        <li key={tab.label} data-testid="tab" data-value={tab.sectionKey ?? tab.key?.name ?? tab.label}>
          {tab.label}
          {tab.content}
        </li>
      ))}
    </ul>
  ),
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("../../contexts/TaxonomyContext", () => ({
  useTaxonomyContext: () => ({ taxonomy: mocks.taxonomy, setTaxonomy: vi.fn() }),
}));
vi.mock("../../data/TaxonomyService", () => ({ TaxonomyService: { patchTranslations: vi.fn() } }));
vi.mock("../details/TaxonomyContent", () => ({ TaxonomyContent: () => <div /> }));
vi.mock("../lists/TaxonomyList", () => ({ default: () => <div /> }));
vi.mock("../../../../content/document/components/lists/DocumentList", () => ({ default: () => <div /> }));
vi.mock("../../../../content/article/components/lists/ArticleList", () => ({ default: () => <div /> }));
vi.mock("../../../../content/discussion/components/lists/DiscussionList", () => ({ default: () => <div /> }));
vi.mock("../../../../common/components/translations/TranslationsTab", () => ({ default: () => <div /> }));

import { configureKnowledgeUi, type KnowledgeUiConfig } from "../../../../config/knowledge.ui.config";
import TaxonomyContainer from "./TaxonomyContainer";

const configure = (tabs?: KnowledgeUiConfig["tabs"]) =>
  configureKnowledgeUi({ revalidatePaths: async () => undefined, useUserLanguage: () => undefined, tabs });

const tabValues = () => screen.getAllByTestId("tab").map((tab) => tab.getAttribute("data-value"));

describe("TaxonomyContainer", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-knowledge.ui") as unknown as string, undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("inserts configured tabs just before Translations", () => {
    configure({
      taxonomy: (_taxonomy, t) => [
        {
          key: { name: "course" } as ModuleWithPermissions,
          label: t("Courses"),
          content: <span data-testid="courses" />,
        },
      ],
    });

    render(<TaxonomyContainer />);

    expect(tabValues()).toEqual(["details", "Taxonomy", "Document", "Article", "Discussion", "course", "translations"]);
    expect(screen.getAllByTestId("tab")[5]).toHaveTextContent("Courses");
    expect(screen.getAllByTestId("tab")[5]).toContainElement(screen.getByTestId("courses"));
  });

  it("adds nothing without tabs", () => {
    configure();

    render(<TaxonomyContainer />);

    expect(tabValues()).toEqual(["details", "Taxonomy", "Document", "Article", "Discussion", "translations"]);
  });

  it("adds nothing for an empty array", () => {
    configure({ taxonomy: () => [] });

    render(<TaxonomyContainer />);

    expect(tabValues()).toEqual(["details", "Taxonomy", "Document", "Article", "Discussion", "translations"]);
  });

  it("passes the record to the tab function", () => {
    const taxonomyTabs = vi.fn(() => []);
    configure({ taxonomy: taxonomyTabs });

    render(<TaxonomyContainer />);

    expect(taxonomyTabs).toHaveBeenCalledWith(mocks.taxonomy, expect.any(Function));
  });
});
