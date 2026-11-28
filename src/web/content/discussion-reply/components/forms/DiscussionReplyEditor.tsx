"use client";

import { DiscussionReplyInput, DiscussionReplyInterface } from "../../data/DiscussionReplyInterface";
import { DiscussionReplyService } from "../../data/DiscussionReplyService";
import DiscussionSelector from "../../../discussion/components/forms/DiscussionSelector";
import { useI18nRouter } from "@carlonicora/nextjs-jsonapi/client";
import { getKnowledgeUiConfig } from "../../../../config/knowledge.ui.config";
import { EditorSheet, FormBlockNote } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action, entityObjectSchema } from "@carlonicora/nextjs-jsonapi/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { ReactNode, useCallback, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { v4 } from "uuid";
import { z } from "zod";
import { KnowledgeModules } from "../../../../knowledge.registry";

type DiscussionReplyEditorProps = {
  discussionReply?: DiscussionReplyInterface;
  propagateChanges?: (discussionReply: DiscussionReplyInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

function DiscussionReplyEditorInternal({
  discussionReply,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: DiscussionReplyEditorProps) {
  const router = useI18nRouter();
  const t = useTranslations();
  const formSchema = useMemo(
    () =>
      z.object({
        id: z.uuidv4(),
        content: z.any(),
        discussion: entityObjectSchema.refine((data) => data.id && data.id.length > 0, {
          message: t(`features.discussionreply.relationships.discussion.error`),
        }),
      }),
    [t],
  );

  const getDefaultValues = useCallback(
    () => ({
      id: discussionReply?.id || v4(),
      content: discussionReply?.content || [],
      discussion: discussionReply?.discussion
        ? { id: discussionReply.discussion.id, name: discussionReply.discussion.name }
        : undefined,
    }),
    [discussionReply],
  );

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  // BlockNote reports a mount-time change for an empty editor, which would mark the field dirty and
  // trigger the discard dialog on an untouched form. Emptiness comes from `onEmptyChange`; an empty
  // rich-text field never counts as dirty (pattern: wyrdli ClueEditor / a360ai OpportunityEditor).
  const [isContentEmpty, setIsContentEmpty] = useState<boolean>(
    !discussionReply?.content || (Array.isArray(discussionReply.content) && discussionReply.content.length === 0),
  );
  const { dirtyFields } = form.formState;
  const isFormDirty = useCallback(() => {
    const dirty: Record<string, unknown> = { ...dirtyFields };
    if (dirty.content && isContentEmpty) delete dirty.content;
    return Object.keys(dirty).length > 0;
  }, [dirtyFields, isContentEmpty]);

  return (
    <EditorSheet
      form={form}
      entityType={t(`entities.discussionreplies`, { count: 1 })}
      entityName={discussionReply?.id}
      isEdit={!!discussionReply}
      module={KnowledgeModules.DiscussionReply}
      propagateChanges={propagateChanges}
      isFormDirty={isFormDirty}
      size="md"
      onSubmit={async (values) => {
        const payload: DiscussionReplyInput = {
          id: values.id,
          content: values.content,
          discussionId: values.discussion?.id,
          // `approvedReply` is written only by PATCH discussions/:id/replies/:replyId/approve.
        };

        return discussionReply
          ? await DiscussionReplyService.update(payload)
          : await DiscussionReplyService.create(payload);
      }}
      onRevalidate={getKnowledgeUiConfig().revalidatePaths}
      onNavigate={(url) => router.push(url)}
      onReset={() => {
        setIsContentEmpty(
          !discussionReply?.content || (Array.isArray(discussionReply.content) && discussionReply.content.length === 0),
        );
        return getDefaultValues();
      }}
      onClose={onClose}
      trigger={trigger}
      forceShow={forceShow}
      dialogOpen={dialogOpen}
      onDialogOpenChange={onDialogOpenChange}
    >
      <div className="flex w-full flex-col gap-y-4">
        <FormBlockNote
          form={form}
          id="content"
          name={t(`features.discussionreply.fields.content.label`)}
          placeholder={t(`features.discussionreply.fields.content.placeholder`)}
          type="discussionReply"
          onEmptyChange={setIsContentEmpty}
        />
        <DiscussionSelector
          id="discussion"
          form={form}
          label={t(`features.discussionreply.relationships.discussion.label`)}
          placeholder={t(`features.discussionreply.relationships.discussion.placeholder`)}
          isRequired
        />
      </div>
    </EditorSheet>
  );
}

export default function DiscussionReplyEditor(props: DiscussionReplyEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.discussionReply ? Action.Update : Action.Create;

  if (!hasPermissionToModule({ module: KnowledgeModules.DiscussionReply, action, data: props.discussionReply }))
    return null;

  return <DiscussionReplyEditorInternal {...props} />;
}
