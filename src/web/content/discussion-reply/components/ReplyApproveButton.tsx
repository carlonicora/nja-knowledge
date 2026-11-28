"use client";

import { DiscussionReplyInterface } from "../data/DiscussionReplyInterface";
import { DiscussionService } from "../../discussion/data/DiscussionService";
import { Badge, Button, errorToast } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { useState } from "react";

type ReplyApproveButtonProps = {
  discussionId: string;
  reply: DiscussionReplyInterface;
  onApproved?: (replyId: string) => void;
};

/**
 * `PATCH discussions/:id/replies/:replyId/approve` (spec §5.2). The API decides whether the
 * caller may approve (discussion author or CoE manager), so the control is always offered and a
 * refusal arrives as a toast.
 */
export default function ReplyApproveButton({ discussionId, reply, onApproved }: ReplyApproveButtonProps) {
  const t = useTranslations();
  const [isApproved, setIsApproved] = useState<boolean>(reply.discussion?.approvedReply === true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const approve = async () => {
    setIsApproved(true);
    setIsSaving(true);
    try {
      await DiscussionService.approveReply({ id: discussionId, replyId: reply.id });
      onApproved?.(reply.id);
    } catch (error) {
      setIsApproved(false);
      errorToast({ title: t(`features.discussionreply.errors.approve`), error });
    } finally {
      setIsSaving(false);
    }
  };

  if (isApproved)
    return (
      <Badge variant="softGreen" data-testid="reply-approved-badge">
        {t(`features.discussionreply.approved`)}
      </Badge>
    );

  return (
    <Button size="sm" variant="outline" disabled={isSaving} data-testid="reply-approve" onClick={approve}>
      {t(`features.discussionreply.actions.approve`)}
    </Button>
  );
}
