"use client";

import { CommunityOfExpertiseInterface } from "../../data/CommunityOfExpertiseInterface";
import { CommunityOfExpertiseService } from "../../data/CommunityOfExpertiseService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";

import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type CommunityOfExpertiseDeleterProps = {
  communityOfExpertise: CommunityOfExpertiseInterface;
};

function CommunityOfExpertiseDeleterInternal({ communityOfExpertise }: CommunityOfExpertiseDeleterProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  if (!communityOfExpertise) return null;

  return (
    <CommonDeleter
      // `entities.communityofexpertises`, not the endpoint: CommonDeleter feeds `type` to
      // t(`entities.${type}`), and messages/en.json keys these entities without
      // the dashes. The endpoint form raised MISSING_MESSAGE on every render.
      type={`communityofexpertises`}
      deleteFunction={() => CommunityOfExpertiseService.delete({ communityOfExpertiseId: communityOfExpertise.id })}
      redirectTo={
        KnowledgeModules.CommunityOfExpertise.pageUrl
          ? generateUrl({ page: KnowledgeModules.CommunityOfExpertise })
          : undefined
      }
    />
  );
}

export default function CommunityOfExpertiseDeleter(props: CommunityOfExpertiseDeleterProps) {
  return <CommunityOfExpertiseDeleterInternal {...props} />;
}
