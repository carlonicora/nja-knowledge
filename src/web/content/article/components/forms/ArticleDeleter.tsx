"use client";

import { ArticleInterface } from "../../data/ArticleInterface";
import { ArticleService } from "../../data/ArticleService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";

import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type ArticleDeleterProps = {
  article: ArticleInterface;
};

function ArticleDeleterInternal({ article }: ArticleDeleterProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  if (!article) return null;

  return (
    <CommonDeleter
      type={`articles`}
      deleteFunction={() => ArticleService.delete({ articleId: article.id })}
      redirectTo={KnowledgeModules.Article.pageUrl ? generateUrl({ page: KnowledgeModules.Article }) : undefined}
    />
  );
}

export default function ArticleDeleter(props: ArticleDeleterProps) {
  return <ArticleDeleterInternal {...props} />;
}
