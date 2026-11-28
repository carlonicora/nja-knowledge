"use client";

import { ClusterService } from "../../../cluster/data/ClusterService";
import { CommunityOfExpertiseInterface } from "../../data/CommunityOfExpertiseInterface";
import { CommunityOfExpertiseService } from "../../data/CommunityOfExpertiseService";
import { EntitySelector } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { UseFormReturn } from "react-hook-form";
import { KnowledgeModules } from "../../../../knowledge.registry";

/** Depth guard: a cluster tree that deep is a data error, not a hierarchy. */
const MAX_CHAIN_DEPTH = 20;

/**
 * `CommunityOfExpertise.cluster` is a required getter and THROWS when the
 * relationship was not included in the response, so a list row has to be read
 * defensively.
 */
function clusterIdOf(community: CommunityOfExpertiseInterface): string | undefined {
  try {
    return community.cluster?.id;
  } catch {
    return undefined;
  }
}

type CommunityParentSelectorProps = {
  form: UseFormReturn<any>;
  id: string;
  /** Cluster the community sits in; its ancestor chain bounds the valid parents. */
  clusterId?: string;
  /** The community being edited: it cannot be its own parent. */
  excludeId?: string;
  label?: string;
  placeholder?: string;
  onChange?: (communityOfExpertise?: CommunityOfExpertiseInterface) => void;
};

/**
 * Parent picker for a community of expertise.
 *
 * Spec §5.5: the parent must sit in a cluster on the ancestor chain of the
 * community's own cluster (the same cluster included). The chain is walked with
 * `ClusterService.findOne` up to the Global cluster and the candidate list is
 * filtered client side. Wrapper shape copied verbatim from
 * ~/Development/a360ai/.../DocumentTypeSelector.tsx.
 */
export default function CommunityParentSelector({
  form,
  id,
  clusterId,
  excludeId,
  label,
  placeholder,
  onChange,
}: CommunityParentSelectorProps) {
  const t = useTranslations();
  const [chain, setChain] = useState<string[] | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;

    const walk = async () => {
      if (!clusterId) {
        setChain(undefined);
        return;
      }

      const ids: string[] = [];
      let current: string | undefined = clusterId;

      for (let depth = 0; current && depth < MAX_CHAIN_DEPTH; depth++) {
        ids.push(current);
        const cluster = await ClusterService.findOne({ id: current });
        current = cluster?.parent?.id;
      }

      if (!cancelled) setChain(ids);
    };

    walk();

    return () => {
      cancelled = true;
    };
  }, [clusterId]);

  return (
    <EntitySelector<CommunityOfExpertiseInterface>
      id={id}
      form={form}
      module={KnowledgeModules.CommunityOfExpertise}
      retriever={(params) => CommunityOfExpertiseService.findMany(params)}
      filterData={(data) =>
        data.filter((community) => {
          if (community.id === excludeId) return false;
          const candidateCluster = clusterIdOf(community);
          // Unknown cluster: leave the row in and let the backend invariant decide.
          if (chain === undefined || candidateCluster === undefined) return true;
          return chain.includes(candidateCluster);
        })
      }
      label={label}
      placeholder={placeholder ?? t(`features.communityofexpertise.relationships.parent.placeholder`)}
      onChange={onChange}
    />
  );
}
