"use client";

import DiscussionReplyDeleter from "../components/forms/DiscussionReplyDeleter";
import DiscussionReplyEditor from "../components/forms/DiscussionReplyEditor";
import { DiscussionReplyInterface } from "../data/DiscussionReplyInterface";
import { DiscussionReplyService } from "../data/DiscussionReplyService";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { BreadcrumbItemData } from "@carlonicora/nextjs-jsonapi/core";

import { JsonApiHydratedDataInterface, rehydrate } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { createContext, ReactNode, useContext, useState } from "react";
import { KnowledgeModules } from "../../../knowledge.registry";

interface DiscussionReplyContextType {
  discussionReply: DiscussionReplyInterface | undefined;
  setDiscussionReply: (value: DiscussionReplyInterface | undefined) => void;
  reloadDiscussionReply: () => Promise<void>;
}

const DiscussionReplyContext = createContext<DiscussionReplyContextType | undefined>(undefined);

type DiscussionReplyProviderProps = {
  children: ReactNode;
  dehydratedDiscussionReply?: JsonApiHydratedDataInterface;
};

export const DiscussionReplyProvider = ({ children, dehydratedDiscussionReply }: DiscussionReplyProviderProps) => {
  const generateUrl = usePageUrlGenerator();
  const t = useTranslations();

  const [discussionReply, setDiscussionReply] = useState<DiscussionReplyInterface | undefined>(
    dehydratedDiscussionReply
      ? rehydrate<DiscussionReplyInterface>(KnowledgeModules.DiscussionReply, dehydratedDiscussionReply)
      : undefined,
  );

  const reloadDiscussionReply = async () => {
    if (!discussionReply) return;

    const freshDiscussionReply = await DiscussionReplyService.findOne({ id: discussionReply.id });
    setDiscussionReply(freshDiscussionReply);
  };

  const breadcrumb = () => {
    const response: BreadcrumbItemData[] = [];

    response.push({
      name: t(`entities.discussionreplies`, { count: 2 }),
      href: KnowledgeModules.DiscussionReply.pageUrl
        ? generateUrl({ page: KnowledgeModules.DiscussionReply })
        : undefined,
    });

    if (discussionReply)
      response.push({
        name: discussionReply.id,
        href: KnowledgeModules.DiscussionReply.pageUrl
          ? generateUrl({ page: KnowledgeModules.DiscussionReply, id: discussionReply.id })
          : undefined,
      });

    return response;
  };

  const title = () => {
    const response: any = {
      type: t(`entities.discussionreplies`, { count: discussionReply ? 1 : 2 }),
    };

    const functions: ReactNode[] = [];

    if (discussionReply) {
      functions.push(<DiscussionReplyDeleter key={`DiscussionReplyDeleter`} discussionReply={discussionReply} />);
      functions.push(
        <DiscussionReplyEditor
          key={`DiscussionReplyEditor`}
          discussionReply={discussionReply}
          propagateChanges={setDiscussionReply}
        />,
      );
    } else {
      functions.push(<DiscussionReplyEditor key={`DiscussionReplyEditor`} />);
    }

    if (functions.length > 0) response.functions = functions;

    return response;
  };

  return (
    <SharedProvider value={{ breadcrumbs: breadcrumb(), title: title() }}>
      <DiscussionReplyContext.Provider
        value={{
          discussionReply: discussionReply,
          setDiscussionReply: setDiscussionReply,
          reloadDiscussionReply: reloadDiscussionReply,
        }}
      >
        {children}
      </DiscussionReplyContext.Provider>
    </SharedProvider>
  );
};

export const useDiscussionReplyContext = (): DiscussionReplyContextType => {
  const context = useContext(DiscussionReplyContext);
  if (context === undefined) {
    throw new Error("useDiscussionReplyContext must be used within a DiscussionReplyProvider");
  }
  return context;
};
