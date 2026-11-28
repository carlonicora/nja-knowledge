"use client";

import { DiscussionReplyInterface } from "../../data/DiscussionReplyInterface";
import { DiscussionReplyService } from "../../data/DiscussionReplyService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";

import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type DiscussionReplyDeleterProps = {
  discussionReply: DiscussionReplyInterface;
};

function DiscussionReplyDeleterInternal({ discussionReply }: DiscussionReplyDeleterProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  if (!discussionReply) return null;

  return (
    <CommonDeleter
      // `entities.discussionreplies`, not the endpoint: CommonDeleter feeds `type` to
      // t(`entities.${type}`), and messages/en.json keys these entities without
      // the dashes. The endpoint form raised MISSING_MESSAGE on every render.
      type={`discussionreplies`}
      deleteFunction={() => DiscussionReplyService.delete({ discussionReplyId: discussionReply.id })}
      redirectTo={
        KnowledgeModules.DiscussionReply.pageUrl ? generateUrl({ page: KnowledgeModules.DiscussionReply }) : undefined
      }
    />
  );
}

export default function DiscussionReplyDeleter(props: DiscussionReplyDeleterProps) {
  return <DiscussionReplyDeleterInternal {...props} />;
}
