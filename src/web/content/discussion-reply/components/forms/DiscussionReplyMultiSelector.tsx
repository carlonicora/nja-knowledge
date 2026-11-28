"use client";

import { DiscussionReplyInterface } from "../../data/DiscussionReplyInterface";
import { DiscussionReplyService } from "../../data/DiscussionReplyService";
import { EntityMultiSelector } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type DiscussionReplyMultiSelectorProps = {
  id: string;
  form: any;
  currentDiscussionReply?: DiscussionReplyInterface;
  label?: string;
  placeholder?: string;
  onChange?: (discussionReplies?: DiscussionReplyInterface[]) => void;
  maxCount?: number;
  isRequired?: boolean;
};

export default function DiscussionReplyMultiSelector({
  id,
  form,
  currentDiscussionReply,
  label,
  placeholder,
  onChange,
  isRequired = false,
}: DiscussionReplyMultiSelectorProps) {
  const t = useTranslations();

  return (
    <EntityMultiSelector<DiscussionReplyInterface>
      id={id}
      form={form}
      label={label}
      placeholder={placeholder || t("ui.search.button")}
      emptyText={t("ui.search.no_results_generic")}
      isRequired={isRequired}
      retriever={(params) => DiscussionReplyService.findMany(params)}
      module={KnowledgeModules.DiscussionReply}
      // A reply has no name; the generator fell back to `translation`, which is now a map.
      // Identify a reply by its author, as `displayProp: "id"` intended.
      getLabel={(discussionReply) => discussionReply.author?.name ?? discussionReply.id}
      excludeId={currentDiscussionReply?.id}
      onChange={onChange}
    />
  );
}
