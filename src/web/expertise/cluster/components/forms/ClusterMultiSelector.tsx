"use client";

import { ClusterInterface } from "../../data/ClusterInterface";
import { ClusterService } from "../../data/ClusterService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type ClusterMultiSelectorProps = {
  id: string;
  form: any;
  currentCluster?: ClusterInterface;
  label?: string;
  placeholder?: string;
  onChange?: (clusters?: ClusterInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function ClusterMultiSelector({
  id,
  form,
  currentCluster,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: ClusterMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<ClusterInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => ClusterService.findMany(params)}
      module={KnowledgeModules.Cluster}
      getLabel={(cluster) => cluster.name}
      excludeId={currentCluster?.id}
      onChange={onChange}
    />
  );
}
