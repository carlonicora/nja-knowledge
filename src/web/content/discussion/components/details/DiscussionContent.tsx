"use client";

import { resolveField, resolveScalar } from "../../../../common/i18n/translationResolver";
import { useContentLanguage } from "../../../../common/hooks/useContentLanguage";
import { resolveBlockNoteTranslation } from "../../../common/utils/translationMaps";
import { DiscussionInterface } from "../../data/DiscussionInterface";
import { AttributeElement, BlockNoteEditorContainer, Card, MicroLabel } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";

type DiscussionContentProps = { discussion: DiscussionInterface };

export function DiscussionContent({ discussion }: DiscussionContentProps) {
  const t = useTranslations();
  const language = useContentLanguage();

  // C9: the stored maps win over the original text whenever the reader's language has an entry.
  const name = resolveField({
    original: discussion.name,
    translation: discussion.translation,
    field: "name",
    language,
  });
  const content = resolveField({
    original: discussion.content,
    translation: discussion.translation,
    field: "content",
    language,
  });
  const abstract = resolveBlockNoteTranslation({
    original: discussion.abstract,
    translation: discussion.abstractTranslation,
    language,
  });
  const tldr = resolveScalar({ original: discussion.tldr, translation: discussion.tldrTranslation, language });

  return (
    <div className="flex flex-col gap-y-8">
      <div className="flex flex-col gap-y-3">
        <MicroLabel as="h3">{t(`features.discussion.fields.content.label`)}</MicroLabel>
        <Card className="flex w-full flex-col p-4">
          <BlockNoteEditorContainer
            id={`discussion-content-${discussion.id}`}
            type="discussion"
            initialContent={content}
          />
        </Card>
      </div>
      <div className="flex flex-col gap-y-3">
        <MicroLabel as="h3">{t(`features.discussion.fields.abstract.label`)}</MicroLabel>
        <Card className="flex w-full flex-col p-4">
          <BlockNoteEditorContainer
            id={`discussion-abstract-${discussion.id}`}
            type="discussion"
            initialContent={abstract}
          />
        </Card>
      </div>
      <div className="flex flex-col gap-y-3">
        <MicroLabel as="h3">{t(`features.discussion.sections.details`)}</MicroLabel>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {name !== discussion.name && (
            <AttributeElement title={t(`features.discussion.fields.name.label`)} value={name} />
          )}
          {tldr && <AttributeElement title={t(`features.discussion.fields.tldr.label`)} value={tldr} />}
          <AttributeElement title={t(`features.discussion.fields.aiStatus.label`)} value={discussion.aiStatus} />
          <AttributeElement
            title={t(`features.discussion.fields.language.label`)}
            value={discussion.language ? t(`common.languages.${discussion.language}`) : ""}
          />
          <AttributeElement
            title={t(`features.discussion.fields.status.label`)}
            value={discussion.status ? t(`features.content.status.${discussion.status}`) : ""}
          />
          {discussion.communityOfExpertise && (
            <AttributeElement
              title={t(`features.discussion.relationships.communityofexpertise.label`)}
              value={discussion.communityOfExpertise.name}
            />
          )}
          {discussion.taxonomies && discussion.taxonomies.length > 0 && (
            <AttributeElement
              title={t(`entities.taxonomies`, { count: 2 })}
              value={discussion.taxonomies.map((item) => item.name).join(", ")}
            />
          )}
          {discussion.article && (
            <AttributeElement
              title={t(`features.discussion.relationships.article.label`)}
              value={discussion.article.name}
            />
          )}
        </div>
      </div>
    </div>
  );
}
