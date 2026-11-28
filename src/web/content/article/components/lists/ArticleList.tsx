"use client";

import ArticleEditor from "../forms/ArticleEditor";
import { ArticleFields } from "../../data/ArticleFields";
import { ArticleInterface } from "../../data/ArticleInterface";
import { ArticleService } from "../../data/ArticleService";
import "../../hooks/useArticleTableStructure";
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
type ArticleListProps = {
  fullWidth?: boolean;
  communityOfExpertise?: CommunityOfExpertiseInterface;
  taxonomy?: TaxonomyInterface;
};

export default function ArticleList({ fullWidth, communityOfExpertise, taxonomy }: ArticleListProps) {
  const t = useTranslations();

  const data: DataListRetriever<ArticleInterface> = useDataListRetriever({
    module: KnowledgeModules.Article,
    retriever: (params: any) => {
      if (communityOfExpertise)
        return ArticleService.findManyByCommunityOfExpertise({
          ...params,
          communityOfExpertiseId: communityOfExpertise.id,
        });
      if (taxonomy) return ArticleService.findManyByTaxonomy({ ...params, taxonomyId: taxonomy.id });
      return ArticleService.findMany(params);
    },
    retrieverParams: {},
  });

  const functions: ReactNode[] = [<ArticleEditor key="create-article" />];

  return (
    <ContentListTable
      data={data}
      fields={[
        ArticleFields.name,
        ArticleFields.author,
        ArticleFields.status,
        ArticleFields.communityOfExpertise,
        ArticleFields.updatedAt,
      ]}
      tableGeneratorType={KnowledgeModules.Article}
      functions={functions}
      title={t(`entities.articles`, { count: 2 })}
      fullWidth={fullWidth}
    />
  );
}
