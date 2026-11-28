"use client";

import { DiscussionReplyContent } from "../details/DiscussionReplyContent";
import { useDiscussionReplyContext } from "../../contexts/DiscussionReplyContext";
import { DiscussionReplyInterface } from "../../data/DiscussionReplyInterface";
import { RoundPageContainer, Tab } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type DiscussionReplyContainerProps = { discussionReply: DiscussionReplyInterface };

function DiscussionReplyContainerInternal({ discussionReply }: DiscussionReplyContainerProps) {
  const t = useTranslations();

  const tabs: Tab[] = [
    {
      sectionKey: "details",
      label: t(`features.discussionreply.sections.details`),
      content: <DiscussionReplyContent discussionReply={discussionReply} />,
    },
  ];

  return <RoundPageContainer module={KnowledgeModules.DiscussionReply} id={discussionReply.id} tabs={tabs} />;
}

export default function DiscussionReplyContainer() {
  const { hasPermissionToModule } = useCurrentUserContext();
  const { discussionReply } = useDiscussionReplyContext();
  if (!discussionReply) return null;
  if (!hasPermissionToModule({ module: KnowledgeModules.DiscussionReply, action: Action.Read, data: discussionReply }))
    return null;
  return <DiscussionReplyContainerInternal discussionReply={discussionReply} />;
}
