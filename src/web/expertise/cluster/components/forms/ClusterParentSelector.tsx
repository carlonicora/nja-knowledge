"use client";

import { ClusterInterface } from "../../data/ClusterInterface";
import { ClusterService } from "../../data/ClusterService";
import { EntitySelector } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { UseFormReturn } from "react-hook-form";
import { KnowledgeModules } from "../../../../knowledge.registry";

type ClusterParentSelectorProps = {
  form: UseFormReturn<any>;
  id: string;
  label?: string;
  placeholder?: string;
  /** The cluster being edited: it cannot be its own parent. */
  excludeId?: string;
  onChange?: (cluster?: ClusterInterface) => void;
};

/**
 * Parent picker restricted to the clusters the current user can reach.
 *
 * `ClusterService.findMany` is already access-filtered server side
 * (`AccessCypher.clusterReadable`), so the restriction the UI adds is only the
 * self-exclusion. Wrapper shape copied verbatim from
 * ~/Development/a360ai/apps/web/src/features/proceedings/document-type/components/forms/DocumentTypeSelector.tsx.
 */
export default function ClusterParentSelector({
  form,
  id,
  label,
  placeholder,
  excludeId,
  onChange,
}: ClusterParentSelectorProps) {
  const t = useTranslations();

  return (
    <EntitySelector<ClusterInterface>
      id={id}
      form={form}
      module={KnowledgeModules.Cluster}
      retriever={(params) => ClusterService.findMany(params)}
      filterData={(data) => data.filter((cluster) => cluster.id !== excludeId)}
      label={label}
      placeholder={placeholder ?? t(`features.cluster.relationships.parent.placeholder`)}
      onChange={onChange}
    />
  );
}
