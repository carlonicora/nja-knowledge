"use client";

import CommunityAccessButtons from "../components/forms/CommunityAccessButtons";
import CommunityOfExpertiseDeleter from "../components/forms/CommunityOfExpertiseDeleter";
import CommunityOfExpertiseEditor from "../components/forms/CommunityOfExpertiseEditor";
import { useContentLanguage } from "../../../common/hooks/useContentLanguage";
import { resolveField } from "../../../common/i18n/translationResolver";
import { CommunityOfExpertiseInterface } from "../data/CommunityOfExpertiseInterface";
import { CommunityOfExpertiseService } from "../data/CommunityOfExpertiseService";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { BreadcrumbItemData } from "@carlonicora/nextjs-jsonapi/core";

import { JsonApiHydratedDataInterface, rehydrate } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { createContext, ReactNode, useContext, useState } from "react";
import { KnowledgeModules } from "../../../knowledge.registry";

interface CommunityOfExpertiseContextType {
  communityOfExpertise: CommunityOfExpertiseInterface | undefined;
  setCommunityOfExpertise: (value: CommunityOfExpertiseInterface | undefined) => void;
  reloadCommunityOfExpertise: () => Promise<void>;
}

const CommunityOfExpertiseContext = createContext<CommunityOfExpertiseContextType | undefined>(undefined);

type CommunityOfExpertiseProviderProps = {
  children: ReactNode;
  dehydratedCommunityOfExpertise?: JsonApiHydratedDataInterface;
};

export const CommunityOfExpertiseProvider = ({
  children,
  dehydratedCommunityOfExpertise,
}: CommunityOfExpertiseProviderProps) => {
  const generateUrl = usePageUrlGenerator();
  const t = useTranslations();
  const language = useContentLanguage();

  const [communityOfExpertise, setCommunityOfExpertise] = useState<CommunityOfExpertiseInterface | undefined>(
    dehydratedCommunityOfExpertise
      ? rehydrate<CommunityOfExpertiseInterface>(KnowledgeModules.CommunityOfExpertise, dehydratedCommunityOfExpertise)
      : undefined,
  );

  const reloadCommunityOfExpertise = async () => {
    if (!communityOfExpertise) return;

    const freshCommunityOfExpertise = await CommunityOfExpertiseService.findOne({ id: communityOfExpertise.id });
    setCommunityOfExpertise(freshCommunityOfExpertise);
  };

  const breadcrumb = () => {
    const response: BreadcrumbItemData[] = [];

    response.push({
      name: t(`entities.communityofexpertises`, { count: 2 }),
      href: KnowledgeModules.CommunityOfExpertise.pageUrl
        ? generateUrl({ page: KnowledgeModules.CommunityOfExpertise })
        : undefined,
    });

    if (communityOfExpertise)
      response.push({
        name: communityOfExpertise.name,
        href: KnowledgeModules.CommunityOfExpertise.pageUrl
          ? generateUrl({ page: KnowledgeModules.CommunityOfExpertise, id: communityOfExpertise.id })
          : undefined,
      });

    return response;
  };

  const title = () => {
    const response: any = {
      type: t(`entities.communityofexpertises`, { count: communityOfExpertise ? 1 : 2 }),
    };

    const functions: ReactNode[] = [];

    if (communityOfExpertise) {
      // The hero title resolves the stored translation for the reader's language,
      // the same way the list cells and the details body do (C9).
      response.element = resolveField({
        original: communityOfExpertise.name,
        translation: communityOfExpertise.translation,
        field: "name",
        language,
      });

      // Join controls live in the page header so they are reachable from every tab.
      functions.push(
        <CommunityAccessButtons
          key={`CommunityAccessButtons`}
          communityOfExpertise={communityOfExpertise}
          propagateChanges={setCommunityOfExpertise}
          size="small"
        />,
      );
      functions.push(
        <CommunityOfExpertiseDeleter key={`CommunityOfExpertiseDeleter`} communityOfExpertise={communityOfExpertise} />,
      );
      functions.push(
        <CommunityOfExpertiseEditor
          key={`CommunityOfExpertiseEditor`}
          communityOfExpertise={communityOfExpertise}
          propagateChanges={setCommunityOfExpertise}
        />,
      );
    } else {
      functions.push(<CommunityOfExpertiseEditor key={`CommunityOfExpertiseEditor`} />);
    }

    if (functions.length > 0) response.functions = functions;

    return response;
  };

  return (
    <SharedProvider value={{ breadcrumbs: breadcrumb(), title: title() }}>
      <CommunityOfExpertiseContext.Provider
        value={{
          communityOfExpertise: communityOfExpertise,
          setCommunityOfExpertise: setCommunityOfExpertise,
          reloadCommunityOfExpertise: reloadCommunityOfExpertise,
        }}
      >
        {children}
      </CommunityOfExpertiseContext.Provider>
    </SharedProvider>
  );
};

export const useCommunityOfExpertiseContext = (): CommunityOfExpertiseContextType => {
  const context = useContext(CommunityOfExpertiseContext);
  if (context === undefined) {
    throw new Error("useCommunityOfExpertiseContext must be used within a CommunityOfExpertiseProvider");
  }
  return context;
};
