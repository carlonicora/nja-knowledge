"use client";

import SkillEditor from "../forms/SkillEditor";
import { SkillFields } from "../../data/SkillFields";
import { SkillInterface } from "../../data/SkillInterface";
import { SkillService } from "../../data/SkillService";
import "../../hooks/useSkillTableStructure";
import { ContentListTable } from "@carlonicora/nextjs-jsonapi/components";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { useTranslations } from "next-intl";
import { ReactNode } from "react";
import { KnowledgeModules } from "../../../../knowledge.registry";

type SkillListProps = {
  fullWidth?: boolean;
};

export default function SkillList({ fullWidth }: SkillListProps) {
  const t = useTranslations();

  const data: DataListRetriever<SkillInterface> = useDataListRetriever({
    module: KnowledgeModules.ExpertiseSkill,
    retriever: (params) => SkillService.findMany(params),
    retrieverParams: {},
  });

  const functions: ReactNode[] = [<SkillEditor key="create-skill" />];

  return (
    <ContentListTable
      data={data}
      fields={[SkillFields.name, SkillFields.taxonomies, SkillFields.updatedAt]}
      tableGeneratorType={KnowledgeModules.ExpertiseSkill}
      functions={functions}
      title={t(`entities.skills`, { count: 2 })}
      fullWidth={fullWidth}
    />
  );
}
