"use client";

import { ArticleContent } from "../details/ArticleContent";
import { useArticleContext } from "../../contexts/ArticleContext";
import { ArticleInterface } from "../../data/ArticleInterface";
import { ArticleService } from "../../data/ArticleService";
import TranslationsTab from "../../../../common/components/translations/TranslationsTab";
import ContentStatusBar from "../../../common/components/ContentStatusBar";
import { RoundPageContainer, Tab } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type ArticleContainerProps = {
  article: ArticleInterface;
  setArticle: (value: ArticleInterface | undefined) => void;
  reloadArticle: () => Promise<void>;
};

function ArticleContainerInternal({ article, setArticle, reloadArticle }: ArticleContainerProps) {
  const t = useTranslations();

  const tabs: Tab[] = [
    {
      sectionKey: "details",
      label: t(`features.article.sections.details`),
      content: <ArticleContent article={article} />,
    },
    {
      sectionKey: "translations",
      label: t(`features.translations.title`),
      content: (
        <div data-testid="translations-tab">
          <TranslationsTab
            entity={article}
            fields={["name", "content", "abstract", "tldr"]}
            onSave={async (language, fields) => {
              await ArticleService.patchTranslations({ id: article.id, language, fields });
              await reloadArticle();
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <RoundPageContainer
      module={KnowledgeModules.Article}
      id={article.id}
      tabs={tabs}
      header={
        <ContentStatusBar
          status={article.status}
          propose={() => ArticleService.propose({ id: article.id })}
          approve={() => ArticleService.approve({ id: article.id })}
          reject={() => ArticleService.reject({ id: article.id })}
          onChanged={setArticle}
        />
      }
    />
  );
}

export default function ArticleContainer() {
  const { hasPermissionToModule } = useCurrentUserContext();
  const { article, setArticle, reloadArticle } = useArticleContext();
  if (!article) return null;
  if (!hasPermissionToModule({ module: KnowledgeModules.Article, action: Action.Read, data: article })) return null;
  return <ArticleContainerInternal article={article} setArticle={setArticle} reloadArticle={reloadArticle} />;
}
