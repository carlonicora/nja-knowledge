"use client";

import ClusterEditor from "../forms/ClusterEditor";
import { ClusterFields } from "../../data/ClusterFields";
import { ClusterInterface } from "../../data/ClusterInterface";
import { ClusterService } from "../../data/ClusterService";
import "../../hooks/useClusterTableStructure";
import { ContentListTable } from "@carlonicora/nextjs-jsonapi/components";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { useTranslations } from "next-intl";
import { ReactNode } from "react";
import { KnowledgeModules } from "../../../../knowledge.registry";

// The parent props are hand-added: the generated container renders this list inside a
// relation tab (`containerTabs.relations`), and the generator does not emit the props
// that tab passes. Shape copied from ~/Development/wyrdli ClueList.
type ClusterListProps = {
  fullWidth?: boolean;
  parent?: ClusterInterface;
};

export default function ClusterList({ fullWidth, parent }: ClusterListProps) {
  const t = useTranslations();

  const data: DataListRetriever<ClusterInterface> = useDataListRetriever({
    module: KnowledgeModules.Cluster,
    retriever: (params: any) => {
      if (parent) return ClusterService.findManyByParent({ ...params, parentId: parent.id });
      return ClusterService.findMany(params);
    },
    retrieverParams: {},
  });

  const functions: ReactNode[] = [<ClusterEditor key="create-cluster" />];

  return (
    <ContentListTable
      data={data}
      fields={[ClusterFields.name, ClusterFields.parent, ClusterFields.updatedAt]}
      tableGeneratorType={KnowledgeModules.Cluster}
      functions={functions}
      title={t(`entities.clusters`, { count: 2 })}
      fullWidth={fullWidth}
    />
  );
}
