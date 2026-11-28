"use client";

import { SkillInterface } from "../../data/SkillInterface";
import { SkillService } from "../../data/SkillService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type SkillMultiSelectorProps = {
  id: string;
  form: any;
  currentSkill?: SkillInterface;
  label?: string;
  placeholder?: string;
  onChange?: (skills?: SkillInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function SkillMultiSelector({
  id,
  form,
  currentSkill,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: SkillMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<SkillInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => SkillService.findMany(params)}
      module={KnowledgeModules.ExpertiseSkill}
      getLabel={(skill) => skill.name}
      excludeId={currentSkill?.id}
      onChange={onChange}
    />
  );
}
