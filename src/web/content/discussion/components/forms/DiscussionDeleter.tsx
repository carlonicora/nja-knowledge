"use client";

import { DiscussionInterface } from "../../data/DiscussionInterface";
import { DiscussionService } from "../../data/DiscussionService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";

import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type DiscussionDeleterProps = {
  discussion: DiscussionInterface;
};

function DiscussionDeleterInternal({ discussion }: DiscussionDeleterProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  if (!discussion) return null;

  return (
    <CommonDeleter
      type={`discussions`}
      deleteFunction={() => DiscussionService.delete({ discussionId: discussion.id })}
      redirectTo={KnowledgeModules.Discussion.pageUrl ? generateUrl({ page: KnowledgeModules.Discussion }) : undefined}
    />
  );
}

export default function DiscussionDeleter(props: DiscussionDeleterProps) {
  return <DiscussionDeleterInternal {...props} />;
}
