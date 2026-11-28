import { render, screen } from "@testing-library/react";
import type { ModuleWithPermissions } from "@carlonicora/nextjs-jsonapi/core";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ skill: { id: "s1", translation: {} } as Record<string, unknown> }));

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
vi.mock("../../contexts/SkillContext", () => ({
  useSkillContext: () => ({ skill: mocks.skill, setSkill: vi.fn(), reloadSkill: vi.fn() }),
}));
vi.mock("../../data/SkillService", () => ({ SkillService: { patchTranslations: vi.fn() } }));
vi.mock("../details/SkillContent", () => ({ SkillContent: () => <div /> }));
vi.mock("../../../../common/components/translations/TranslationsTab", () => ({ default: () => <div /> }));

import { configureKnowledgeUi, type KnowledgeUiConfig } from "../../../../config/knowledge.ui.config";
import SkillContainer from "./SkillContainer";

const configure = (tabs?: KnowledgeUiConfig["tabs"]) =>
  configureKnowledgeUi({ revalidatePaths: async () => undefined, useUserLanguage: () => undefined, tabs });

const tabValues = () => screen.getAllByTestId("tab").map((tab) => tab.getAttribute("data-value"));

describe("SkillContainer", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-knowledge.ui") as unknown as string, undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("inserts configured tabs just before Translations", () => {
    configure({
      skill: (_skill, t) => [
        {
          key: { name: "course" } as ModuleWithPermissions,
          label: t("Courses"),
          content: <span data-testid="courses" />,
        },
      ],
    });

    render(<SkillContainer />);

    expect(tabValues()).toEqual(["details", "course", "translations"]);
    expect(screen.getAllByTestId("tab")[1]).toHaveTextContent("Courses");
    expect(screen.getAllByTestId("tab")[1]).toContainElement(screen.getByTestId("courses"));
  });

  it("adds nothing without tabs", () => {
    configure();

    render(<SkillContainer />);

    expect(tabValues()).toEqual(["details", "translations"]);
  });

  it("adds nothing for an empty array", () => {
    configure({ skill: () => [] });

    render(<SkillContainer />);

    expect(tabValues()).toEqual(["details", "translations"]);
  });

  it("passes the record to the tab function", () => {
    const skillTabs = vi.fn(() => []);
    configure({ skill: skillTabs });

    render(<SkillContainer />);

    expect(skillTabs).toHaveBeenCalledWith(mocks.skill, expect.any(Function));
  });
});
