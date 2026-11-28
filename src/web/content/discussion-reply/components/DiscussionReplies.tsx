"use client";

import DiscussionReplyEditor from "./DiscussionReplyEditor";
import DiscussionReplyItem from "./DiscussionReplyItem";
import { DiscussionReplyInterface } from "../data/DiscussionReplyInterface";
import { DiscussionReplyService } from "../data/DiscussionReplyService";
import { MicroLabel } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";

type DiscussionRepliesProps = {
  discussionId: string;
};

export default function DiscussionReplies({ discussionId }: DiscussionRepliesProps) {
  const t = useTranslations();
  const [replies, setReplies] = useState<DiscussionReplyInterface[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;

    const loadReplies = async () => {
      setIsLoading(true);
      try {
        const fetched = await DiscussionReplyService.findManyByDiscussion({ discussionId, fetchAll: true });
        if (!cancelled) setReplies(fetched);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadReplies();
    return () => {
      cancelled = true;
    };
  }, [discussionId]);

  const handleReplyCreated = useCallback((newReply: DiscussionReplyInterface) => {
    setReplies((previous) => [...previous, newReply]);
  }, []);

  const handleReplyDeleted = useCallback((replyId: string) => {
    setReplies((previous) => previous.filter((reply) => reply.id !== replyId));
  }, []);

  return (
    <div data-testid="discussion-replies" className="flex w-full flex-col gap-y-4">
      <MicroLabel as="h3">{t(`entities.discussionreplies`, { count: replies.length })}</MicroLabel>

      {isLoading ? (
        <div className="text-muted-foreground text-sm">{t(`generic.loading`)}</div>
      ) : replies.length === 0 ? (
        <div data-testid="no-replies-message" className="text-muted-foreground text-sm">
          {t(`features.discussionreply.empty`)}
        </div>
      ) : (
        <div className="flex flex-col gap-y-4">
          {replies.map((reply) => (
            <DiscussionReplyItem
              key={reply.id}
              discussionId={discussionId}
              reply={reply}
              onDelete={handleReplyDeleted}
            />
          ))}
        </div>
      )}

      <DiscussionReplyEditor discussionId={discussionId} onReplyCreated={handleReplyCreated} />
    </div>
  );
}
