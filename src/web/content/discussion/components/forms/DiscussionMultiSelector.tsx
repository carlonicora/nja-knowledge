"use client";

import { DiscussionInterface } from "../../data/DiscussionInterface";
import { DiscussionService } from "../../data/DiscussionService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type DiscussionMultiSelectorProps = {
  id: string;
  form: any;
  currentDiscussion?: DiscussionInterface;
  label?: string;
  placeholder?: string;
  onChange?: (discussions?: DiscussionInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function DiscussionMultiSelector({
  id,
  form,
  currentDiscussion,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: DiscussionMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<DiscussionInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => DiscussionService.findMany(params)}
      module={KnowledgeModules.Discussion}
      getLabel={(discussion) => discussion.name}
      excludeId={currentDiscussion?.id}
      onChange={onChange}
    />
  );
}
