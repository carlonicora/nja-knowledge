"use client";

import { resolveField } from "../../../../common/i18n/translationResolver";
import { useContentLanguage } from "../../../../common/hooks/useContentLanguage";
import { DiscussionReplyInterface } from "../../data/DiscussionReplyInterface";
import { AttributeElement, BlockNoteEditorContainer, Card, MicroLabel } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";

type DiscussionReplyContentProps = { discussionReply: DiscussionReplyInterface };

export function DiscussionReplyContent({ discussionReply }: DiscussionReplyContentProps) {
  const t = useTranslations();
  const language = useContentLanguage();

  const content = resolveField({
    original: discussionReply.content,
    translation: discussionReply.translation,
    field: "content",
    language,
  });

  return (
    <div className="flex flex-col gap-y-8">
      <div className="flex flex-col gap-y-3">
        <MicroLabel as="h3">{t(`features.discussionreply.fields.content.label`)}</MicroLabel>
        <Card className="flex w-full flex-col p-4">
          <BlockNoteEditorContainer
            id={`discussion-reply-content-${discussionReply.id}`}
            type="discussionReply"
            initialContent={content}
          />
        </Card>
      </div>
      <div className="flex flex-col gap-y-3">
        <MicroLabel as="h3">{t(`features.discussionreply.sections.details`)}</MicroLabel>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {discussionReply.author && (
            <AttributeElement
              title={t(`features.discussionreply.relationships.author.label`)}
              value={discussionReply.author.name}
            />
          )}
          {discussionReply.discussion && (
            <AttributeElement
              title={t(`features.discussionreply.relationships.discussion.label`)}
              value={discussionReply.discussion.name}
            />
          )}
        </div>
      </div>
    </div>
  );
}
