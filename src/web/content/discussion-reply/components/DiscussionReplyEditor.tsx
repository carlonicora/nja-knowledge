"use client";

import { DiscussionReplyInput, DiscussionReplyInterface } from "../data/DiscussionReplyInterface";
import { DiscussionReplyService } from "../data/DiscussionReplyService";
import { BlockNoteEditorContainer, Button, errorToast, SectionHeader } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { v4 } from "uuid";

type DiscussionReplyEditorProps = {
  discussionId: string;
  onReplyCreated: (reply: DiscussionReplyInterface) => void;
};

/**
 * The inline composer at the foot of a discussion thread. This is deliberately NOT the generated
 * `components/forms/DiscussionReplyEditor` (an `EditorSheet`): a reply is posted in place, not
 * through a sheet. Ported from the earlier codebase's .../DiscussionReplyEditor.tsx.
 */
export default function DiscussionReplyEditor({ discussionId, onReplyCreated }: DiscussionReplyEditorProps) {
  const t = useTranslations();
  const contentRef = useRef<any>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [editorKey, setEditorKey] = useState<number>(0);
  const [hasContent, setHasContent] = useState<boolean>(false);

  // Emptiness comes from the editor, never from inspecting the blocks
  // (`references/frontend/06-blocknote.md` rule 5).
  const handleContentChange = (content: any, isEmpty: boolean) => {
    contentRef.current = isEmpty ? null : content;
    setHasContent(!isEmpty);
  };

  const handleSubmit = async () => {
    if (!contentRef.current) return;

    setIsSubmitting(true);
    try {
      const payload: DiscussionReplyInput = {
        id: v4(),
        content: contentRef.current,
        discussionId,
      };

      const newReply = await DiscussionReplyService.create(payload);
      onReplyCreated(newReply);

      contentRef.current = null;
      setHasContent(false);
      setEditorKey((previous) => previous + 1);
    } catch (error) {
      errorToast({ title: t(`features.discussionreply.errors.create`), error });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div data-testid="reply-editor" className="flex flex-col gap-y-4 rounded-lg border p-4">
      <SectionHeader>{t(`features.discussionreply.add_reply`)}</SectionHeader>

      <BlockNoteEditorContainer
        key={editorKey}
        id={`reply-editor-${discussionId}-${editorKey}`}
        type="discussionReply"
        onChange={handleContentChange}
        placeholder={t(`features.discussionreply.fields.content.placeholder`)}
        bordered
      />

      <div className="flex justify-end">
        <Button onClick={handleSubmit} disabled={isSubmitting || !hasContent} data-testid="reply-submit">
          {t(`features.discussionreply.actions.submit`)}
        </Button>
      </div>
    </div>
  );
}
