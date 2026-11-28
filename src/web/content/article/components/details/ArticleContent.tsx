"use client";

import { resolveField, resolveScalar } from "../../../../common/i18n/translationResolver";
import { ArticleInterface } from "../../data/ArticleInterface";
import { useContentLanguage } from "../../../../common/hooks/useContentLanguage";
import { resolveBlockNoteTranslation } from "../../../common/utils/translationMaps";
import { AttributeElement, BlockNoteEditorContainer, Card, MicroLabel } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";

type ArticleContentProps = { article: ArticleInterface };

export function ArticleContent({ article }: ArticleContentProps) {
  const t = useTranslations();
  const language = useContentLanguage();

  // C9: the stored maps win over the original text whenever the reader's language has an entry.
  const name = resolveField({ original: article.name, translation: article.translation, field: "name", language });
  const content = resolveField({
    original: article.content,
    translation: article.translation,
    field: "content",
    language,
  });
  const abstract = resolveBlockNoteTranslation({
    original: article.abstract,
    translation: article.abstractTranslation,
    language,
  });
  const tldr = resolveScalar({ original: article.tldr, translation: article.tldrTranslation, language });

  return (
    <div className="flex flex-col gap-y-8">
      <div className="flex flex-col gap-y-3">
        <MicroLabel as="h3">{t(`features.article.fields.content.label`)}</MicroLabel>
        <Card className="flex w-full flex-col p-4">
          <BlockNoteEditorContainer id={`article-content-${article.id}`} type="article" initialContent={content} />
        </Card>
      </div>
      <div className="flex flex-col gap-y-3">
        <MicroLabel as="h3">{t(`features.article.fields.abstract.label`)}</MicroLabel>
        <Card className="flex w-full flex-col p-4">
          <BlockNoteEditorContainer id={`article-abstract-${article.id}`} type="article" initialContent={abstract} />
        </Card>
      </div>
      <div className="flex flex-col gap-y-3">
        <MicroLabel as="h3">{t(`features.article.sections.details`)}</MicroLabel>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {name !== article.name && <AttributeElement title={t(`features.article.fields.name.label`)} value={name} />}
          {tldr && <AttributeElement title={t(`features.article.fields.tldr.label`)} value={tldr} />}
          <AttributeElement title={t(`features.article.fields.aiStatus.label`)} value={article.aiStatus} />
          <AttributeElement
            title={t(`features.article.fields.language.label`)}
            value={article.language ? t(`common.languages.${article.language}`) : ""}
          />
          <AttributeElement
            title={t(`features.article.fields.status.label`)}
            value={article.status ? t(`features.content.status.${article.status}`) : ""}
          />
          {article.communityOfExpertise && (
            <AttributeElement
              title={t(`features.article.relationships.communityofexpertise.label`)}
              value={article.communityOfExpertise.name}
            />
          )}
          {article.taxonomies && article.taxonomies.length > 0 && (
            <AttributeElement
              title={t(`entities.taxonomies`, { count: 2 })}
              value={article.taxonomies.map((item) => item.name).join(", ")}
            />
          )}
          {article.editors && article.editors.length > 0 && (
            <AttributeElement
              title={t(`entities.users`, { count: 2 })}
              value={article.editors.map((item) => item.name).join(", ")}
            />
          )}
        </div>
      </div>
    </div>
  );
}
