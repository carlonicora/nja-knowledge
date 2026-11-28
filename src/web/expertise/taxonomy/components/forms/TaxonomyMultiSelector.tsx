"use client";

import { TaxonomyInterface } from "../../data/TaxonomyInterface";
import { TaxonomyService } from "../../data/TaxonomyService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type TaxonomyMultiSelectorProps = {
  id: string;
  form: any;
  currentTaxonomy?: TaxonomyInterface;
  label?: string;
  placeholder?: string;
  onChange?: (taxonomies?: TaxonomyInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function TaxonomyMultiSelector({
  id,
  form,
  currentTaxonomy,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: TaxonomyMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<TaxonomyInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => TaxonomyService.findMany(params)}
      module={KnowledgeModules.Taxonomy}
      getLabel={(taxonomy) => taxonomy.name}
      excludeId={currentTaxonomy?.id}
      onChange={onChange}
    />
  );
}
