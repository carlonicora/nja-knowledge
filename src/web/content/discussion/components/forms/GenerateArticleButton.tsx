"use client";

import { DiscussionInterface } from "../../data/DiscussionInterface";
import { DiscussionService } from "../../data/DiscussionService";
import { useI18nRouter } from "@carlonicora/nextjs-jsonapi/client";
import { Button, errorToast } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { SparklesIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { KnowledgeModules } from "../../../../knowledge.registry";

type GenerateArticleButtonProps = {
  discussion: DiscussionInterface;
};

/**
 * `POST discussions/:id/articles` (spec §5.2). A discussion generates at most one article, so the
 * control disappears once `discussion.article` is set.
 */
export default function GenerateArticleButton({ discussion }: GenerateArticleButtonProps) {
  const t = useTranslations();
  const router = useI18nRouter();
  const generateUrl = usePageUrlGenerator();
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  if (discussion.article) return null;

  const generate = async () => {
    setIsGenerating(true);
    try {
      const article = await DiscussionService.generateArticle({ id: discussion.id });
      if (KnowledgeModules.Article.pageUrl)
        router.push(generateUrl({ page: KnowledgeModules.Article, id: article.id }));
    } catch (error) {
      errorToast({ title: t(`features.discussion.errors.generate_article`), error });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Button size="sm" variant="outline" disabled={isGenerating} data-testid="generate-article" onClick={generate}>
      <SparklesIcon />
      {t(`features.discussion.actions.generate_article`)}
    </Button>
  );
}
