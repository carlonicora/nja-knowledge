"use client";

import DiscussionReplyEditor from "../forms/DiscussionReplyEditor";
import { DiscussionReplyFields } from "../../data/DiscussionReplyFields";
import { DiscussionReplyInterface } from "../../data/DiscussionReplyInterface";
import { DiscussionReplyService } from "../../data/DiscussionReplyService";
import "../../hooks/useDiscussionReplyTableStructure";
import type { DiscussionInterface } from "../../../discussion/data/DiscussionInterface";
import { ContentListTable } from "@carlonicora/nextjs-jsonapi/components";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { useTranslations } from "next-intl";
import { ReactNode } from "react";
import { KnowledgeModules } from "../../../../knowledge.registry";

// The parent prop is hand-added, matching the other content lists (deviation D8).
type DiscussionReplyListProps = {
  fullWidth?: boolean;
  discussion?: DiscussionInterface;
};

export default function DiscussionReplyList({ fullWidth, discussion }: DiscussionReplyListProps) {
  const t = useTranslations();

  const data: DataListRetriever<DiscussionReplyInterface> = useDataListRetriever({
    module: KnowledgeModules.DiscussionReply,
    retriever: (params: any) => {
      if (discussion) return DiscussionReplyService.findManyByDiscussion({ ...params, discussionId: discussion.id });
      return DiscussionReplyService.findMany(params);
    },
    retrieverParams: {},
  });

  const functions: ReactNode[] = [<DiscussionReplyEditor key="create-discussion-reply" />];

  return (
    <ContentListTable
      data={data}
      fields={[DiscussionReplyFields.author, DiscussionReplyFields.discussion, DiscussionReplyFields.updatedAt]}
      tableGeneratorType={KnowledgeModules.DiscussionReply}
      functions={functions}
      title={t(`entities.discussionreplies`, { count: 2 })}
      fullWidth={fullWidth}
    />
  );
}
