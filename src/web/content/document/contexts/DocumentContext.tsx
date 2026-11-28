"use client";

import DocumentDeleter from "../components/forms/DocumentDeleter";
import DocumentEditor from "../components/forms/DocumentEditor";
import { DocumentInterface } from "../data/DocumentInterface";
import { DocumentService } from "../data/DocumentService";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { BreadcrumbItemData } from "@carlonicora/nextjs-jsonapi/core";

import { JsonApiHydratedDataInterface, rehydrate } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { createContext, ReactNode, useContext, useState } from "react";
import { KnowledgeModules } from "../../../knowledge.registry";

interface DocumentContextType {
  document: DocumentInterface | undefined;
  setDocument: (value: DocumentInterface | undefined) => void;
  reloadDocument: () => Promise<void>;
}

const DocumentContext = createContext<DocumentContextType | undefined>(undefined);

type DocumentProviderProps = {
  children: ReactNode;
  dehydratedDocument?: JsonApiHydratedDataInterface;
};

export const DocumentProvider = ({ children, dehydratedDocument }: DocumentProviderProps) => {
  const generateUrl = usePageUrlGenerator();
  const t = useTranslations();

  const [document, setDocument] = useState<DocumentInterface | undefined>(
    dehydratedDocument ? rehydrate<DocumentInterface>(KnowledgeModules.Document, dehydratedDocument) : undefined,
  );

  const reloadDocument = async () => {
    if (!document) return;

    const freshDocument = await DocumentService.findOne({ id: document.id });
    setDocument(freshDocument);
  };

  const breadcrumb = () => {
    const response: BreadcrumbItemData[] = [];

    response.push({
      name: t(`entities.documents`, { count: 2 }),
      href: KnowledgeModules.Document.pageUrl ? generateUrl({ page: KnowledgeModules.Document }) : undefined,
    });

    if (document)
      response.push({
        name: document.name,
        href: KnowledgeModules.Document.pageUrl
          ? generateUrl({ page: KnowledgeModules.Document, id: document.id })
          : undefined,
      });

    return response;
  };

  const title = () => {
    const response: any = {
      type: t(`entities.documents`, { count: document ? 1 : 2 }),
    };

    const functions: ReactNode[] = [];

    if (document) {
      response.element = document.name;

      functions.push(<DocumentDeleter key={`DocumentDeleter`} document={document} />);
      functions.push(<DocumentEditor key={`DocumentEditor`} document={document} propagateChanges={setDocument} />);
    } else {
      functions.push(<DocumentEditor key={`DocumentEditor`} />);
    }

    if (functions.length > 0) response.functions = functions;

    return response;
  };

  return (
    <SharedProvider value={{ breadcrumbs: breadcrumb(), title: title() }}>
      <DocumentContext.Provider
        value={{
          document: document,
          setDocument: setDocument,
          reloadDocument: reloadDocument,
        }}
      >
        {children}
      </DocumentContext.Provider>
    </SharedProvider>
  );
};

export const useDocumentContext = (): DocumentContextType => {
  const context = useContext(DocumentContext);
  if (context === undefined) {
    throw new Error("useDocumentContext must be used within a DocumentProvider");
  }
  return context;
};
