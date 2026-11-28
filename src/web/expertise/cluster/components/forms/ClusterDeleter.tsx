"use client";

import { ClusterInterface } from "../../data/ClusterInterface";
import { ClusterService } from "../../data/ClusterService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";

import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type ClusterDeleterProps = {
  cluster: ClusterInterface;
};

function ClusterDeleterInternal({ cluster }: ClusterDeleterProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  if (!cluster) return null;

  // Spec §5.5 / CLU-06: the Global cluster cannot be deleted — ClusterService.delete
  // answers 400 ("The Global cluster cannot be deleted"). Offering a control whose
  // only outcome is an error toast is a dead end, so the trigger is withheld and the
  // API invariant stays the single source of truth.
  if (cluster.isGlobal) return null;

  return (
    <CommonDeleter
      type={`clusters`}
      testId="cluster-delete"
      deleteFunction={() => ClusterService.delete({ clusterId: cluster.id })}
      redirectTo={KnowledgeModules.Cluster.pageUrl ? generateUrl({ page: KnowledgeModules.Cluster }) : undefined}
    />
  );
}

export default function ClusterDeleter(props: ClusterDeleterProps) {
  return <ClusterDeleterInternal {...props} />;
}
