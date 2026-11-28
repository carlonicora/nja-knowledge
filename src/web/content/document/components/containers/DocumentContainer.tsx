"use client";

import ContentStatusBar from "../../../common/components/ContentStatusBar";
import { DocumentContent } from "../details/DocumentContent";
import DocumentDownloader from "../forms/DocumentDownloader";
import { useDocumentContext } from "../../contexts/DocumentContext";
import { DocumentInterface } from "../../data/DocumentInterface";
import { DocumentService } from "../../data/DocumentService";
import TranslationsTab from "../../../../common/components/translations/TranslationsTab";
import { RoundPageContainer, Tab } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type DocumentContainerProps = {
  document: DocumentInterface;
  setDocument: (value: DocumentInterface | undefined) => void;
  reloadDocument: () => Promise<void>;
};

function DocumentContainerInternal({ document, setDocument, reloadDocument }: DocumentContainerProps) {
  const t = useTranslations();

  const tabs: Tab[] = [
    {
      sectionKey: "details",
      label: t(`features.document.sections.details`),
      content: <DocumentContent document={document} />,
    },
    {
      sectionKey: "translations",
      label: t(`features.translations.title`),
      content: (
        <div data-testid="translations-tab">
          <TranslationsTab
            entity={document}
            fields={["name", "abstract", "tldr"]}
            onSave={async (language, fields) => {
              await DocumentService.patchTranslations({ id: document.id, language, fields });
              await reloadDocument();
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <RoundPageContainer
      module={KnowledgeModules.Document}
      id={document.id}
      tabs={tabs}
      header={
        <div className="flex flex-row items-center gap-x-2">
          <ContentStatusBar
            status={document.status}
            propose={() => DocumentService.propose({ id: document.id })}
            approve={() => DocumentService.approve({ id: document.id })}
            reject={() => DocumentService.reject({ id: document.id })}
            onChanged={setDocument}
          />
          <DocumentDownloader document={document} />
        </div>
      }
    />
  );
}

export default function DocumentContainer() {
  const { hasPermissionToModule } = useCurrentUserContext();
  const { document, setDocument, reloadDocument } = useDocumentContext();
  if (!document) return null;
  if (!hasPermissionToModule({ module: KnowledgeModules.Document, action: Action.Read, data: document })) return null;
  return <DocumentContainerInternal document={document} setDocument={setDocument} reloadDocument={reloadDocument} />;
}
