"use client";

import TaxonomyEditor from "../forms/TaxonomyEditor";
import { TaxonomyFields } from "../../data/TaxonomyFields";
import { TaxonomyInterface } from "../../data/TaxonomyInterface";
import { TaxonomyService } from "../../data/TaxonomyService";
import "../../hooks/useTaxonomyTableStructure";
import type { CommunityOfExpertiseInterface } from "../../../community-of-expertise/data/CommunityOfExpertiseInterface";
import { ContentListTable } from "@carlonicora/nextjs-jsonapi/components";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { useTranslations } from "next-intl";
import { ReactNode } from "react";
import { KnowledgeModules } from "../../../../knowledge.registry";

// The parent props are hand-added: the generated container renders this list inside a
// relation tab (`containerTabs.relations`), and the generator does not emit the props
// that tab passes. Shape copied from ~/Development/wyrdli ClueList.
type TaxonomyListProps = {
  fullWidth?: boolean;
  parent?: TaxonomyInterface;
  communityOfExpertise?: CommunityOfExpertiseInterface;
};

export default function TaxonomyList({ fullWidth, parent, communityOfExpertise }: TaxonomyListProps) {
  const t = useTranslations();

  const data: DataListRetriever<TaxonomyInterface> = useDataListRetriever({
    module: KnowledgeModules.Taxonomy,
    retriever: (params: any) => {
      if (parent) return TaxonomyService.findManyByParent({ ...params, parentId: parent.id });
      if (communityOfExpertise)
        return TaxonomyService.findManyByCommunityOfExpertise({
          ...params,
          communityOfExpertiseId: communityOfExpertise.id,
        });
      return TaxonomyService.findMany(params);
    },
    retrieverParams: {},
  });

  const functions: ReactNode[] = [<TaxonomyEditor key="create-taxonomy" />];

  return (
    <ContentListTable
      data={data}
      fields={[TaxonomyFields.name, TaxonomyFields.parent, TaxonomyFields.updatedAt]}
      tableGeneratorType={KnowledgeModules.Taxonomy}
      functions={functions}
      title={t(`entities.taxonomies`, { count: 2 })}
      fullWidth={fullWidth}
    />
  );
}
