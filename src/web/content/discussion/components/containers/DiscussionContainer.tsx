"use client";

import TranslationsTab from "../../../../common/components/translations/TranslationsTab";
import ContentStatusBar from "../../../common/components/ContentStatusBar";
import DiscussionReplies from "../../../discussion-reply/components/DiscussionReplies";
import { DiscussionContent } from "../details/DiscussionContent";
import GenerateArticleButton from "../forms/GenerateArticleButton";
import { useDiscussionContext } from "../../contexts/DiscussionContext";
import { DiscussionInterface } from "../../data/DiscussionInterface";
import { DiscussionService } from "../../data/DiscussionService";
import { RoundPageContainer, Tab } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type DiscussionContainerProps = {
  discussion: DiscussionInterface;
  setDiscussion: (value: DiscussionInterface | undefined) => void;
  reloadDiscussion: () => Promise<void>;
};

function DiscussionContainerInternal({ discussion, setDiscussion, reloadDiscussion }: DiscussionContainerProps) {
  const t = useTranslations();

  const tabs: Tab[] = [
    {
      sectionKey: "details",
      label: t(`features.discussion.sections.details`),
      content: <DiscussionContent discussion={discussion} />,
    },
    {
      key: KnowledgeModules.DiscussionReply,
      sectionKey: "replies",
      label: t(`entities.discussionreplies`, { count: 2 }),
      content: <DiscussionReplies discussionId={discussion.id} />,
    },
    {
      sectionKey: "translations",
      label: t(`features.translations.title`),
      content: (
        <div data-testid="translations-tab">
          <TranslationsTab
            entity={discussion}
            fields={["name", "content", "abstract", "tldr"]}
            onSave={async (language, fields) => {
              await DiscussionService.patchTranslations({ id: discussion.id, language, fields });
              await reloadDiscussion();
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <RoundPageContainer
      module={KnowledgeModules.Discussion}
      id={discussion.id}
      tabs={tabs}
      header={
        <div className="flex flex-row items-center gap-x-2">
          <ContentStatusBar
            status={discussion.status}
            propose={() => DiscussionService.propose({ id: discussion.id })}
            approve={() => DiscussionService.approve({ id: discussion.id })}
            reject={() => DiscussionService.reject({ id: discussion.id })}
            onChanged={setDiscussion}
          />
          <GenerateArticleButton discussion={discussion} />
        </div>
      }
    />
  );
}

export default function DiscussionContainer() {
  const { hasPermissionToModule } = useCurrentUserContext();
  const { discussion, setDiscussion, reloadDiscussion } = useDiscussionContext();
  if (!discussion) return null;
  if (!hasPermissionToModule({ module: KnowledgeModules.Discussion, action: Action.Read, data: discussion }))
    return null;
  return (
    <DiscussionContainerInternal
      discussion={discussion}
      setDiscussion={setDiscussion}
      reloadDiscussion={reloadDiscussion}
    />
  );
}
