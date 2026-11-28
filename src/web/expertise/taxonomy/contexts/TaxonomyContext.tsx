"use client";

import TaxonomyDeleter from "../components/forms/TaxonomyDeleter";
import TaxonomyEditor from "../components/forms/TaxonomyEditor";
import { useContentLanguage } from "../../../common/hooks/useContentLanguage";
import { resolveField } from "../../../common/i18n/translationResolver";
import { TaxonomyInterface } from "../data/TaxonomyInterface";
import { TaxonomyService } from "../data/TaxonomyService";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { BreadcrumbItemData } from "@carlonicora/nextjs-jsonapi/core";

import { JsonApiHydratedDataInterface, rehydrate } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { createContext, ReactNode, useContext, useState } from "react";
import { KnowledgeModules } from "../../../knowledge.registry";

interface TaxonomyContextType {
  taxonomy: TaxonomyInterface | undefined;
  setTaxonomy: (value: TaxonomyInterface | undefined) => void;
  reloadTaxonomy: () => Promise<void>;
}

const TaxonomyContext = createContext<TaxonomyContextType | undefined>(undefined);

type TaxonomyProviderProps = {
  children: ReactNode;
  dehydratedTaxonomy?: JsonApiHydratedDataInterface;
};

export const TaxonomyProvider = ({ children, dehydratedTaxonomy }: TaxonomyProviderProps) => {
  const generateUrl = usePageUrlGenerator();
  const t = useTranslations();
  const language = useContentLanguage();

  const [taxonomy, setTaxonomy] = useState<TaxonomyInterface | undefined>(
    dehydratedTaxonomy ? rehydrate<TaxonomyInterface>(KnowledgeModules.Taxonomy, dehydratedTaxonomy) : undefined,
  );

  const reloadTaxonomy = async () => {
    if (!taxonomy) return;

    const freshTaxonomy = await TaxonomyService.findOne({ id: taxonomy.id });
    setTaxonomy(freshTaxonomy);
  };

  const breadcrumb = () => {
    const response: BreadcrumbItemData[] = [];

    response.push({
      name: t(`entities.taxonomies`, { count: 2 }),
      href: KnowledgeModules.Taxonomy.pageUrl ? generateUrl({ page: KnowledgeModules.Taxonomy }) : undefined,
    });

    if (taxonomy)
      response.push({
        name: taxonomy.name,
        href: KnowledgeModules.Taxonomy.pageUrl
          ? generateUrl({ page: KnowledgeModules.Taxonomy, id: taxonomy.id })
          : undefined,
      });

    return response;
  };

  const title = () => {
    const response: any = {
      type: t(`entities.taxonomies`, { count: taxonomy ? 1 : 2 }),
    };

    const functions: ReactNode[] = [];

    if (taxonomy) {
      // The hero title resolves the stored translation for the reader's language,
      // the same way the list cells and the details body do (C9).
      response.element = resolveField({
        original: taxonomy.name,
        translation: taxonomy.translation,
        field: "name",
        language,
      });

      functions.push(<TaxonomyDeleter key={`TaxonomyDeleter`} taxonomy={taxonomy} />);
      functions.push(<TaxonomyEditor key={`TaxonomyEditor`} taxonomy={taxonomy} propagateChanges={setTaxonomy} />);
    } else {
      functions.push(<TaxonomyEditor key={`TaxonomyEditor`} />);
    }

    if (functions.length > 0) response.functions = functions;

    return response;
  };

  return (
    <SharedProvider value={{ breadcrumbs: breadcrumb(), title: title() }}>
      <TaxonomyContext.Provider
        value={{
          taxonomy: taxonomy,
          setTaxonomy: setTaxonomy,
          reloadTaxonomy: reloadTaxonomy,
        }}
      >
        {children}
      </TaxonomyContext.Provider>
    </SharedProvider>
  );
};

export const useTaxonomyContext = (): TaxonomyContextType => {
  const context = useContext(TaxonomyContext);
  if (context === undefined) {
    throw new Error("useTaxonomyContext must be used within a TaxonomyProvider");
  }
  return context;
};
