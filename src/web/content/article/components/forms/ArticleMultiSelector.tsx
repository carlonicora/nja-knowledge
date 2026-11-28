"use client";

import { ArticleInterface } from "../../data/ArticleInterface";
import { ArticleService } from "../../data/ArticleService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type ArticleMultiSelectorProps = {
  id: string;
  form: any;
  currentArticle?: ArticleInterface;
  label?: string;
  placeholder?: string;
  onChange?: (articles?: ArticleInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function ArticleMultiSelector({
  id,
  form,
  currentArticle,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: ArticleMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<ArticleInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => ArticleService.findMany(params)}
      module={KnowledgeModules.Article}
      getLabel={(article) => article.name}
      excludeId={currentArticle?.id}
      onChange={onChange}
    />
  );
}
