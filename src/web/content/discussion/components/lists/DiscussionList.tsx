"use client";

import DiscussionEditor from "../forms/DiscussionEditor";
import { DiscussionFields } from "../../data/DiscussionFields";
import { DiscussionInterface } from "../../data/DiscussionInterface";
import { DiscussionService } from "../../data/DiscussionService";
import "../../hooks/useDiscussionTableStructure";
import type { CommunityOfExpertiseInterface } from "../../../../expertise/community-of-expertise/data/CommunityOfExpertiseInterface";
import type { TaxonomyInterface } from "../../../../expertise/taxonomy/data/TaxonomyInterface";
import { ContentListTable } from "@carlonicora/nextjs-jsonapi/components";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { useTranslations } from "next-intl";
import { ReactNode } from "react";
import { KnowledgeModules } from "../../../../knowledge.registry";

// The parent props are hand-added: the generated container renders this list inside a
// relation tab (`containerTabs.relations`), and the generator does not emit the props
// that tab passes. Shape copied from ~/Development/wyrdli ClueList.
type DiscussionListProps = {
  fullWidth?: boolean;
  communityOfExpertise?: CommunityOfExpertiseInterface;
  taxonomy?: TaxonomyInterface;
};

export default function DiscussionList({ fullWidth, communityOfExpertise, taxonomy }: DiscussionListProps) {
  const t = useTranslations();

  const data: DataListRetriever<DiscussionInterface> = useDataListRetriever({
    module: KnowledgeModules.Discussion,
    retriever: (params: any) => {
      if (communityOfExpertise)
        return DiscussionService.findManyByCommunityOfExpertise({
          ...params,
          communityOfExpertiseId: communityOfExpertise.id,
        });
      if (taxonomy) return DiscussionService.findManyByTaxonomy({ ...params, taxonomyId: taxonomy.id });
      return DiscussionService.findMany(params);
    },
    retrieverParams: {},
  });

  const functions: ReactNode[] = [<DiscussionEditor key="create-discussion" />];

  return (
    <ContentListTable
      data={data}
      fields={[
        DiscussionFields.name,
        DiscussionFields.author,
        DiscussionFields.status,
        DiscussionFields.communityOfExpertise,
        DiscussionFields.updatedAt,
      ]}
      tableGeneratorType={KnowledgeModules.Discussion}
      functions={functions}
      title={t(`entities.discussions`, { count: 2 })}
      fullWidth={fullWidth}
    />
  );
}
