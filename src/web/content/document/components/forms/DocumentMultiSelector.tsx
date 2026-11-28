"use client";

import { DocumentInterface } from "../../data/DocumentInterface";
import { DocumentService } from "../../data/DocumentService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type DocumentMultiSelectorProps = {
  id: string;
  form: any;
  currentDocument?: DocumentInterface;
  label?: string;
  placeholder?: string;
  onChange?: (documents?: DocumentInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function DocumentMultiSelector({
  id,
  form,
  currentDocument,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: DocumentMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<DocumentInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => DocumentService.findMany(params)}
      module={KnowledgeModules.Document}
      getLabel={(document) => document.name}
      excludeId={currentDocument?.id}
      onChange={onChange}
    />
  );
}
