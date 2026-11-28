"use client";

import { DocumentInterface } from "../../data/DocumentInterface";
import { DocumentService } from "../../data/DocumentService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";

import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type DocumentDeleterProps = {
  document: DocumentInterface;
};

function DocumentDeleterInternal({ document }: DocumentDeleterProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  if (!document) return null;

  return (
    <CommonDeleter
      type={`documents`}
      deleteFunction={() => DocumentService.delete({ documentId: document.id })}
      redirectTo={KnowledgeModules.Document.pageUrl ? generateUrl({ page: KnowledgeModules.Document }) : undefined}
    />
  );
}

export default function DocumentDeleter(props: DocumentDeleterProps) {
  return <DocumentDeleterInternal {...props} />;
}
