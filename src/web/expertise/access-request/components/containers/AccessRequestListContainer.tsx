"use client";

import AccessRequestList from "../lists/AccessRequestList";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

export default function AccessRequestListContainer() {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  return (
    <SharedProvider
      value={{
        breadcrumbs: [
          {
            name: t(`features.accessrequest.title`),
            href: KnowledgeModules.AccessRequest.pageUrl
              ? generateUrl({ page: KnowledgeModules.AccessRequest })
              : undefined,
          },
        ],
        title: { type: t(`features.accessrequest.title`) },
      }}
    >
      <RoundPageContainer module={KnowledgeModules.AccessRequest} fullWidth>
        <AccessRequestList />
      </RoundPageContainer>
    </SharedProvider>
  );
}
