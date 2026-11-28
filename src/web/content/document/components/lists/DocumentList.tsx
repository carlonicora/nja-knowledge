"use client";

import DocumentEditor from "../forms/DocumentEditor";
import { DocumentFields } from "../../data/DocumentFields";
import { DocumentInterface } from "../../data/DocumentInterface";
import { DocumentService } from "../../data/DocumentService";
import "../../hooks/useDocumentTableStructure";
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
type DocumentListProps = {
  fullWidth?: boolean;
  communityOfExpertise?: CommunityOfExpertiseInterface;
  taxonomy?: TaxonomyInterface;
};

export default function DocumentList({ fullWidth, communityOfExpertise, taxonomy }: DocumentListProps) {
  const t = useTranslations();

  const data: DataListRetriever<DocumentInterface> = useDataListRetriever({
    module: KnowledgeModules.Document,
    retriever: (params: any) => {
      if (communityOfExpertise)
        return DocumentService.findManyByCommunityOfExpertise({
          ...params,
          communityOfExpertiseId: communityOfExpertise.id,
        });
      if (taxonomy) return DocumentService.findManyByTaxonomy({ ...params, taxonomyId: taxonomy.id });
      return DocumentService.findMany(params);
    },
    retrieverParams: {},
  });

  const functions: ReactNode[] = [<DocumentEditor key="create-document" />];

  return (
    <ContentListTable
      data={data}
      fields={[
        DocumentFields.name,
        DocumentFields.author,
        DocumentFields.status,
        DocumentFields.communityOfExpertise,
        DocumentFields.updatedAt,
      ]}
      tableGeneratorType={KnowledgeModules.Document}
      functions={functions}
      title={t(`entities.documents`, { count: 2 })}
      fullWidth={fullWidth}
    />
  );
}
