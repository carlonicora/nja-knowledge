"use client";

import ReplyApproveButton from "./ReplyApproveButton";
import { DiscussionReplyInterface } from "../data/DiscussionReplyInterface";
import { DiscussionReplyService } from "../data/DiscussionReplyService";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Avatar,
  AvatarFallback,
  AvatarImage,
  BlockNoteEditorContainer,
  Button,
  errorToast,
} from "@carlonicora/nextjs-jsonapi/components";
import { useI18nDateFnsLocale } from "@carlonicora/nextjs-jsonapi/client";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { formatDistanceToNow } from "date-fns";
import { TrashIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

type DiscussionReplyItemProps = {
  discussionId: string;
  reply: DiscussionReplyInterface;
  onDelete: (replyId: string) => void;
  onApproved?: (replyId: string) => void;
};

export default function DiscussionReplyItem({ discussionId, reply, onDelete, onApproved }: DiscussionReplyItemProps) {
  const t = useTranslations();
  const { currentUser } = useCurrentUserContext<UserInterface>();
  const dateFnsLocale = useI18nDateFnsLocale();
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const isAuthor = currentUser?.id === reply.author?.id;
  const timeAgo = reply.createdAt
    ? formatDistanceToNow(new Date(reply.createdAt), { addSuffix: true, locale: dateFnsLocale })
    : "";

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await DiscussionReplyService.delete({ discussionReplyId: reply.id });
      onDelete(reply.id);
    } catch (error) {
      errorToast({ title: t(`features.discussionreply.errors.delete`), error });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div data-testid="reply-item" className="flex gap-4 rounded-lg border p-4">
      <Avatar data-testid="reply-author-avatar" className="h-10 w-10">
        {reply.author?.avatar && <AvatarImage src={reply.author.avatar} alt={reply.author?.name ?? ""} />}
        <AvatarFallback>{reply.author?.name?.charAt(0)?.toUpperCase() ?? "?"}</AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <div className="mb-2 flex items-center justify-between gap-x-2">
          <div className="flex items-center gap-2 text-sm">
            <span data-testid="reply-author-name" className="font-medium">
              {reply.author?.name ?? t(`features.discussionreply.unknown_author`)}
            </span>
            {timeAgo && (
              <span data-testid="reply-timestamp" className="text-muted-foreground">
                {timeAgo}
              </span>
            )}
          </div>

          <div className="flex items-center gap-x-2">
            <ReplyApproveButton discussionId={discussionId} reply={reply} onApproved={onApproved} />
            {isAuthor && (
              <AlertDialog>
                <AlertDialogTrigger
                  render={<Button variant="ghost" size="sm" disabled={isDeleting} data-testid="reply-delete" />}
                >
                  <TrashIcon className="h-4 w-4" />
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t(`features.discussionreply.actions.delete`)}</AlertDialogTitle>
                    <AlertDialogDescription>{t(`features.discussionreply.confirm_delete`)}</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t(`generic.cancel`)}</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete}>
                      {t(`features.discussionreply.actions.delete`)}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>

        <div data-testid="reply-content">
          <BlockNoteEditorContainer
            id={`reply-content-${reply.id}`}
            type="discussionReply"
            initialContent={reply.content}
          />
        </div>
      </div>
    </div>
  );
}
