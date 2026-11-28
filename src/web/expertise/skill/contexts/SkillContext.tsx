"use client";

import SkillDeleter from "../components/forms/SkillDeleter";
import SkillEditor from "../components/forms/SkillEditor";
import { useContentLanguage } from "../../../common/hooks/useContentLanguage";
import { resolveField } from "../../../common/i18n/translationResolver";
import { SkillInterface } from "../data/SkillInterface";
import { SkillService } from "../data/SkillService";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { BreadcrumbItemData } from "@carlonicora/nextjs-jsonapi/core";

import { JsonApiHydratedDataInterface, rehydrate } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { createContext, ReactNode, useContext, useState } from "react";
import { KnowledgeModules } from "../../../knowledge.registry";

interface SkillContextType {
  skill: SkillInterface | undefined;
  setSkill: (value: SkillInterface | undefined) => void;
  reloadSkill: () => Promise<void>;
}

const SkillContext = createContext<SkillContextType | undefined>(undefined);

type SkillProviderProps = {
  children: ReactNode;
  dehydratedSkill?: JsonApiHydratedDataInterface;
};

export const SkillProvider = ({ children, dehydratedSkill }: SkillProviderProps) => {
  const generateUrl = usePageUrlGenerator();
  const t = useTranslations();
  const language = useContentLanguage();

  const [skill, setSkill] = useState<SkillInterface | undefined>(
    dehydratedSkill ? rehydrate<SkillInterface>(KnowledgeModules.ExpertiseSkill, dehydratedSkill) : undefined,
  );

  const reloadSkill = async () => {
    if (!skill) return;

    const freshSkill = await SkillService.findOne({ id: skill.id });
    setSkill(freshSkill);
  };

  const breadcrumb = () => {
    const response: BreadcrumbItemData[] = [];

    response.push({
      name: t(`entities.skills`, { count: 2 }),
      href: KnowledgeModules.ExpertiseSkill.pageUrl
        ? generateUrl({ page: KnowledgeModules.ExpertiseSkill })
        : undefined,
    });

    if (skill)
      response.push({
        name: skill.name,
        href: KnowledgeModules.ExpertiseSkill.pageUrl
          ? generateUrl({ page: KnowledgeModules.ExpertiseSkill, id: skill.id })
          : undefined,
      });

    return response;
  };

  const title = () => {
    const response: any = {
      type: t(`entities.skills`, { count: skill ? 1 : 2 }),
    };

    const functions: ReactNode[] = [];

    if (skill) {
      // The hero title resolves the stored translation for the reader's language,
      // the same way the list cells and the details body do (C9).
      response.element = resolveField({
        original: skill.name,
        translation: skill.translation,
        field: "name",
        language,
      });

      functions.push(<SkillDeleter key={`SkillDeleter`} skill={skill} />);
      functions.push(<SkillEditor key={`SkillEditor`} skill={skill} propagateChanges={setSkill} />);
    } else {
      functions.push(<SkillEditor key={`SkillEditor`} />);
    }

    if (functions.length > 0) response.functions = functions;

    return response;
  };

  return (
    <SharedProvider value={{ breadcrumbs: breadcrumb(), title: title() }}>
      <SkillContext.Provider
        value={{
          skill: skill,
          setSkill: setSkill,
          reloadSkill: reloadSkill,
        }}
      >
        {children}
      </SkillContext.Provider>
    </SharedProvider>
  );
};

export const useSkillContext = (): SkillContextType => {
  const context = useContext(SkillContext);
  if (context === undefined) {
    throw new Error("useSkillContext must be used within a SkillProvider");
  }
  return context;
};
