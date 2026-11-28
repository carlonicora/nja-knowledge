"use client";

import ArticleDeleter from "../components/forms/ArticleDeleter";
import ArticleEditor from "../components/forms/ArticleEditor";
import { ArticleInterface } from "../data/ArticleInterface";
import { ArticleService } from "../data/ArticleService";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { BreadcrumbItemData } from "@carlonicora/nextjs-jsonapi/core";

import { JsonApiHydratedDataInterface, rehydrate } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { createContext, ReactNode, useContext, useState } from "react";
import { KnowledgeModules } from "../../../knowledge.registry";

interface ArticleContextType {
  article: ArticleInterface | undefined;
  setArticle: (value: ArticleInterface | undefined) => void;
  reloadArticle: () => Promise<void>;
}

const ArticleContext = createContext<ArticleContextType | undefined>(undefined);

type ArticleProviderProps = {
  children: ReactNode;
  dehydratedArticle?: JsonApiHydratedDataInterface;
};

export const ArticleProvider = ({ children, dehydratedArticle }: ArticleProviderProps) => {
  const generateUrl = usePageUrlGenerator();
  const t = useTranslations();

  const [article, setArticle] = useState<ArticleInterface | undefined>(
    dehydratedArticle ? rehydrate<ArticleInterface>(KnowledgeModules.Article, dehydratedArticle) : undefined,
  );

  const reloadArticle = async () => {
    if (!article) return;

    const freshArticle = await ArticleService.findOne({ id: article.id });
    setArticle(freshArticle);
  };

  const breadcrumb = () => {
    const response: BreadcrumbItemData[] = [];

    response.push({
      name: t(`entities.articles`, { count: 2 }),
      href: KnowledgeModules.Article.pageUrl ? generateUrl({ page: KnowledgeModules.Article }) : undefined,
    });

    if (article)
      response.push({
        name: article.name,
        href: KnowledgeModules.Article.pageUrl
          ? generateUrl({ page: KnowledgeModules.Article, id: article.id })
          : undefined,
      });

    return response;
  };

  const title = () => {
    const response: any = {
      type: t(`entities.articles`, { count: article ? 1 : 2 }),
    };

    const functions: ReactNode[] = [];

    if (article) {
      response.element = article.name;

      functions.push(<ArticleDeleter key={`ArticleDeleter`} article={article} />);
      functions.push(<ArticleEditor key={`ArticleEditor`} article={article} propagateChanges={setArticle} />);
    } else {
      functions.push(<ArticleEditor key={`ArticleEditor`} />);
    }

    if (functions.length > 0) response.functions = functions;

    return response;
  };

  return (
    <SharedProvider value={{ breadcrumbs: breadcrumb(), title: title() }}>
      <ArticleContext.Provider
        value={{
          article: article,
          setArticle: setArticle,
          reloadArticle: reloadArticle,
        }}
      >
        {children}
      </ArticleContext.Provider>
    </SharedProvider>
  );
};

export const useArticleContext = (): ArticleContextType => {
  const context = useContext(ArticleContext);
  if (context === undefined) {
    throw new Error("useArticleContext must be used within a ArticleProvider");
  }
  return context;
};
