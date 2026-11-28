"use client";

import TranslationsTab from "../../../../common/components/translations/TranslationsTab";
import ArticleList from "../../../../content/article/components/lists/ArticleList";
import DiscussionList from "../../../../content/discussion/components/lists/DiscussionList";
import DocumentList from "../../../../content/document/components/lists/DocumentList";
import { CommunityOfExpertiseContent } from "../details/CommunityOfExpertiseContent";
import CommunityMembersList from "../lists/CommunityMembersList";
import CommunityRequestsList from "../lists/CommunityRequestsList";
import { useCommunityOfExpertiseContext } from "../../contexts/CommunityOfExpertiseContext";
import { CommunityOfExpertiseInterface } from "../../data/CommunityOfExpertiseInterface";
import { CommunityOfExpertiseService } from "../../data/CommunityOfExpertiseService";
import TaxonomyList from "../../../taxonomy/components/lists/TaxonomyList";
import { RoundPageContainer, Tab } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type CommunityOfExpertiseContainerProps = {
  communityOfExpertise: CommunityOfExpertiseInterface;
  setCommunityOfExpertise: (communityOfExpertise: CommunityOfExpertiseInterface | undefined) => void;
};

function CommunityOfExpertiseContainerInternal({
  communityOfExpertise,
  setCommunityOfExpertise,
}: CommunityOfExpertiseContainerProps) {
  const t = useTranslations();

  // Tab shape copied from ~/Development/wyrdli/.../ThreatContainer.tsx.
  const tabs: Tab[] = [
    {
      sectionKey: "details",
      label: t(`features.communityofexpertise.sections.details`),
      content: <CommunityOfExpertiseContent communityOfExpertise={communityOfExpertise} />,
    },
    {
      key: KnowledgeModules.Taxonomy,
      label: t(`entities.taxonomies`, { count: 2 }),
      content: <TaxonomyList communityOfExpertise={communityOfExpertise} />,
    },
    {
      key: KnowledgeModules.Document,
      label: t(`entities.documents`, { count: 2 }),
      content: <DocumentList communityOfExpertise={communityOfExpertise} />,
    },
    {
      key: KnowledgeModules.Article,
      label: t(`entities.articles`, { count: 2 }),
      content: <ArticleList communityOfExpertise={communityOfExpertise} />,
    },
    {
      key: KnowledgeModules.Discussion,
      label: t(`entities.discussions`, { count: 2 }),
      content: <DiscussionList communityOfExpertise={communityOfExpertise} />,
    },
    {
      sectionKey: "members",
      label: t(`features.communityofexpertise.sections.members`),
      content: (
        <CommunityMembersList
          communityOfExpertise={communityOfExpertise}
          variant="members"
          propagateChanges={setCommunityOfExpertise}
        />
      ),
    },
    {
      sectionKey: "managers",
      label: t(`features.communityofexpertise.sections.managers`),
      content: (
        <CommunityMembersList
          communityOfExpertise={communityOfExpertise}
          variant="managers"
          propagateChanges={setCommunityOfExpertise}
        />
      ),
    },
    {
      sectionKey: "requests",
      label: t(`features.communityofexpertise.sections.requests`),
      content: (
        <CommunityRequestsList communityOfExpertise={communityOfExpertise} propagateChanges={setCommunityOfExpertise} />
      ),
    },
    {
      sectionKey: "translations",
      label: t(`features.translations.title`),
      contentLabel: <span data-testid="translations-tab">{t(`features.translations.title`)}</span>,
      content: (
        <TranslationsTab
          entity={{ id: communityOfExpertise.id, translation: communityOfExpertise.translation }}
          fields={["name", "description"]}
          onSave={async (language, fields) => {
            setCommunityOfExpertise(
              await CommunityOfExpertiseService.patchTranslations({ id: communityOfExpertise.id, language, fields }),
            );
          }}
        />
      ),
    },
  ];

  return <RoundPageContainer module={KnowledgeModules.CommunityOfExpertise} id={communityOfExpertise.id} tabs={tabs} />;
}

export default function CommunityOfExpertiseContainer() {
  const { hasPermissionToModule } = useCurrentUserContext();
  const { communityOfExpertise, setCommunityOfExpertise } = useCommunityOfExpertiseContext();
  if (!communityOfExpertise) return null;
  if (
    !hasPermissionToModule({
      module: KnowledgeModules.CommunityOfExpertise,
      action: Action.Read,
      data: communityOfExpertise,
    })
  )
    return null;
  return (
    <CommunityOfExpertiseContainerInternal
      communityOfExpertise={communityOfExpertise}
      setCommunityOfExpertise={setCommunityOfExpertise}
    />
  );
}
