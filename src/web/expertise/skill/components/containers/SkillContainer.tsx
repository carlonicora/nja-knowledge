"use client";

import TranslationsTab from "../../../../common/components/translations/TranslationsTab";
import { SkillContent } from "../details/SkillContent";
import { useSkillContext } from "../../contexts/SkillContext";
import { SkillInterface } from "../../data/SkillInterface";
import { SkillService } from "../../data/SkillService";
import { RoundPageContainer, Tab } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { getKnowledgeUiConfig } from "../../../../config/knowledge.ui.config";
import { KnowledgeModules } from "../../../../knowledge.registry";

type SkillContainerProps = {
  skill: SkillInterface;
  setSkill: (skill: SkillInterface | undefined) => void;
  reloadSkill: () => Promise<void>;
};

function SkillContainerInternal({ skill, setSkill, reloadSkill }: SkillContainerProps) {
  const t = useTranslations();

  // Tab shape copied from ~/Development/wyrdli/.../ThreatContainer.tsx.
  const tabs: Tab[] = [
    {
      sectionKey: "details",
      label: t(`features.skill.sections.details`),
      content: <SkillContent skill={skill} onChange={reloadSkill} />,
    },
    // Tabs the app adds, just before Translations.
    ...(getKnowledgeUiConfig().tabs?.skill?.(skill, t) ?? []),
    {
      sectionKey: "translations",
      label: t(`features.translations.title`),
      contentLabel: <span data-testid="translations-tab">{t(`features.translations.title`)}</span>,
      content: (
        <TranslationsTab
          entity={{ id: skill.id, translation: skill.translation }}
          fields={["name", "description"]}
          onSave={async (language, fields) => {
            setSkill(await SkillService.patchTranslations({ id: skill.id, language, fields }));
          }}
        />
      ),
    },
  ];

  return <RoundPageContainer module={KnowledgeModules.ExpertiseSkill} id={skill.id} tabs={tabs} />;
}

export default function SkillContainer() {
  const { hasPermissionToModule } = useCurrentUserContext();
  const { skill, setSkill, reloadSkill } = useSkillContext();
  if (!skill) return null;
  if (!hasPermissionToModule({ module: KnowledgeModules.ExpertiseSkill, action: Action.Read, data: skill }))
    return null;
  return <SkillContainerInternal skill={skill} setSkill={setSkill} reloadSkill={reloadSkill} />;
}
