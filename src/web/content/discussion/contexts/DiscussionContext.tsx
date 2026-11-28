"use client";

import DiscussionDeleter from "../components/forms/DiscussionDeleter";
import DiscussionEditor from "../components/forms/DiscussionEditor";
import { DiscussionInterface } from "../data/DiscussionInterface";
import { DiscussionService } from "../data/DiscussionService";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { BreadcrumbItemData } from "@carlonicora/nextjs-jsonapi/core";

import { JsonApiHydratedDataInterface, rehydrate } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { createContext, ReactNode, useContext, useState } from "react";
import { KnowledgeModules } from "../../../knowledge.registry";

interface DiscussionContextType {
  discussion: DiscussionInterface | undefined;
  setDiscussion: (value: DiscussionInterface | undefined) => void;
  reloadDiscussion: () => Promise<void>;
}

const DiscussionContext = createContext<DiscussionContextType | undefined>(undefined);

type DiscussionProviderProps = {
  children: ReactNode;
  dehydratedDiscussion?: JsonApiHydratedDataInterface;
};

export const DiscussionProvider = ({ children, dehydratedDiscussion }: DiscussionProviderProps) => {
  const generateUrl = usePageUrlGenerator();
  const t = useTranslations();

  const [discussion, setDiscussion] = useState<DiscussionInterface | undefined>(
    dehydratedDiscussion
      ? rehydrate<DiscussionInterface>(KnowledgeModules.Discussion, dehydratedDiscussion)
      : undefined,
  );

  const reloadDiscussion = async () => {
    if (!discussion) return;

    const freshDiscussion = await DiscussionService.findOne({ id: discussion.id });
    setDiscussion(freshDiscussion);
  };

  const breadcrumb = () => {
    const response: BreadcrumbItemData[] = [];

    response.push({
      name: t(`entities.discussions`, { count: 2 }),
      href: KnowledgeModules.Discussion.pageUrl ? generateUrl({ page: KnowledgeModules.Discussion }) : undefined,
    });

    if (discussion)
      response.push({
        name: discussion.name,
        href: KnowledgeModules.Discussion.pageUrl
          ? generateUrl({ page: KnowledgeModules.Discussion, id: discussion.id })
          : undefined,
      });

    return response;
  };

  const title = () => {
    const response: any = {
      type: t(`entities.discussions`, { count: discussion ? 1 : 2 }),
    };

    const functions: ReactNode[] = [];

    if (discussion) {
      response.element = discussion.name;

      functions.push(<DiscussionDeleter key={`DiscussionDeleter`} discussion={discussion} />);
      functions.push(
        <DiscussionEditor key={`DiscussionEditor`} discussion={discussion} propagateChanges={setDiscussion} />,
      );
    } else {
      functions.push(<DiscussionEditor key={`DiscussionEditor`} />);
    }

    if (functions.length > 0) response.functions = functions;

    return response;
  };

  return (
    <SharedProvider value={{ breadcrumbs: breadcrumb(), title: title() }}>
      <DiscussionContext.Provider
        value={{
          discussion: discussion,
          setDiscussion: setDiscussion,
          reloadDiscussion: reloadDiscussion,
        }}
      >
        {children}
      </DiscussionContext.Provider>
    </SharedProvider>
  );
};

export const useDiscussionContext = (): DiscussionContextType => {
  const context = useContext(DiscussionContext);
  if (context === undefined) {
    throw new Error("useDiscussionContext must be used within a DiscussionProvider");
  }
  return context;
};
