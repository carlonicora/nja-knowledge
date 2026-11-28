"use client";

import { CommunityOfExpertiseInterface } from "../../data/CommunityOfExpertiseInterface";
import { CommunityOfExpertiseService } from "../../data/CommunityOfExpertiseService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type CommunityOfExpertiseMultiSelectorProps = {
  id: string;
  form: any;
  currentCommunityOfExpertise?: CommunityOfExpertiseInterface;
  label?: string;
  placeholder?: string;
  onChange?: (communityOfExpertises?: CommunityOfExpertiseInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function CommunityOfExpertiseMultiSelector({
  id,
  form,
  currentCommunityOfExpertise,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: CommunityOfExpertiseMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<CommunityOfExpertiseInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => CommunityOfExpertiseService.findMany(params)}
      module={KnowledgeModules.CommunityOfExpertise}
      getLabel={(communityOfExpertise) => communityOfExpertise.name}
      excludeId={currentCommunityOfExpertise?.id}
      onChange={onChange}
    />
  );
}
