"use client";

import TranslationsTab from "../../../../common/components/translations/TranslationsTab";
import ArticleList from "../../../../content/article/components/lists/ArticleList";
import DiscussionList from "../../../../content/discussion/components/lists/DiscussionList";
import DocumentList from "../../../../content/document/components/lists/DocumentList";
import { TaxonomyContent } from "../details/TaxonomyContent";
import TaxonomyList from "../lists/TaxonomyList";
import { useTaxonomyContext } from "../../contexts/TaxonomyContext";
import { TaxonomyInterface } from "../../data/TaxonomyInterface";
import { TaxonomyService } from "../../data/TaxonomyService";
import { RoundPageContainer, Tab } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { getKnowledgeUiConfig } from "../../../../config/knowledge.ui.config";
import { KnowledgeModules } from "../../../../knowledge.registry";

type TaxonomyContainerProps = {
  taxonomy: TaxonomyInterface;
  setTaxonomy: (taxonomy: TaxonomyInterface | undefined) => void;
};

function TaxonomyContainerInternal({ taxonomy, setTaxonomy }: TaxonomyContainerProps) {
  const t = useTranslations();

  // Tab shape copied from ~/Development/wyrdli/.../ThreatContainer.tsx.
  const tabs: Tab[] = [
    {
      sectionKey: "details",
      label: t(`features.taxonomy.sections.details`),
      content: <TaxonomyContent taxonomy={taxonomy} />,
    },
    {
      key: KnowledgeModules.Taxonomy,
      label: t(`entities.taxonomies`, { count: 2 }),
      content: <TaxonomyList parent={taxonomy} />,
    },
    {
      key: KnowledgeModules.Document,
      label: t(`entities.documents`, { count: 2 }),
      content: <DocumentList taxonomy={taxonomy} />,
    },
    {
      key: KnowledgeModules.Article,
      label: t(`entities.articles`, { count: 2 }),
      content: <ArticleList taxonomy={taxonomy} />,
    },
    {
      key: KnowledgeModules.Discussion,
      label: t(`entities.discussions`, { count: 2 }),
      content: <DiscussionList taxonomy={taxonomy} />,
    },
    // Tabs the app adds, just before Translations.
    ...(getKnowledgeUiConfig().tabs?.taxonomy?.(taxonomy, t) ?? []),
    {
      sectionKey: "translations",
      label: t(`features.translations.title`),
      contentLabel: <span data-testid="translations-tab">{t(`features.translations.title`)}</span>,
      content: (
        <TranslationsTab
          entity={{ id: taxonomy.id, translation: taxonomy.translation }}
          fields={["name", "description"]}
          onSave={async (language, fields) => {
            setTaxonomy(await TaxonomyService.patchTranslations({ id: taxonomy.id, language, fields }));
          }}
        />
      ),
    },
  ];

  return <RoundPageContainer module={KnowledgeModules.Taxonomy} id={taxonomy.id} tabs={tabs} />;
}

export default function TaxonomyContainer() {
  const { hasPermissionToModule } = useCurrentUserContext();
  const { taxonomy, setTaxonomy } = useTaxonomyContext();
  if (!taxonomy) return null;
  if (!hasPermissionToModule({ module: KnowledgeModules.Taxonomy, action: Action.Read, data: taxonomy })) return null;
  return <TaxonomyContainerInternal taxonomy={taxonomy} setTaxonomy={setTaxonomy} />;
}
