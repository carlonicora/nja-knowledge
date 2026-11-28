"use client";

import CommunityOfExpertiseEditor from "../forms/CommunityOfExpertiseEditor";
import { CommunityOfExpertiseFields } from "../../data/CommunityOfExpertiseFields";
import { CommunityOfExpertiseInterface } from "../../data/CommunityOfExpertiseInterface";
import { CommunityOfExpertiseService } from "../../data/CommunityOfExpertiseService";
import "../../hooks/useCommunityOfExpertiseTableStructure";
import type { ClusterInterface } from "../../../cluster/data/ClusterInterface";
import { ContentListTable } from "@carlonicora/nextjs-jsonapi/components";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { useTranslations } from "next-intl";
import { ReactNode } from "react";
import { KnowledgeModules } from "../../../../knowledge.registry";

// The parent props are hand-added: the generated container renders this list inside a
// relation tab (`containerTabs.relations`), and the generator does not emit the props
// that tab passes. Shape copied from ~/Development/wyrdli ClueList.
type CommunityOfExpertiseListProps = {
  fullWidth?: boolean;
  cluster?: ClusterInterface;
};

export default function CommunityOfExpertiseList({ fullWidth, cluster }: CommunityOfExpertiseListProps) {
  const t = useTranslations();

  const data: DataListRetriever<CommunityOfExpertiseInterface> = useDataListRetriever({
    module: KnowledgeModules.CommunityOfExpertise,
    retriever: (params: any) => {
      if (cluster) return CommunityOfExpertiseService.findManyByCluster({ ...params, clusterId: cluster.id });
      return CommunityOfExpertiseService.findMany(params);
    },
    retrieverParams: {},
  });

  const functions: ReactNode[] = [<CommunityOfExpertiseEditor key="create-community-of-expertise" />];

  return (
    <ContentListTable
      data={data}
      fields={[
        CommunityOfExpertiseFields.name,
        CommunityOfExpertiseFields.cluster,
        CommunityOfExpertiseFields.updatedAt,
      ]}
      tableGeneratorType={KnowledgeModules.CommunityOfExpertise}
      functions={functions}
      title={t(`entities.communityofexpertises`, { count: 2 })}
      fullWidth={fullWidth}
    />
  );
}
