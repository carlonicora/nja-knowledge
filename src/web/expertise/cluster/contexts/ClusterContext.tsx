"use client";

import ClusterAccessButtons from "../components/forms/ClusterAccessButtons";
import ClusterDeleter from "../components/forms/ClusterDeleter";
import ClusterEditor from "../components/forms/ClusterEditor";
import { useContentLanguage } from "../../../common/hooks/useContentLanguage";
import { resolveField } from "../../../common/i18n/translationResolver";
import { ClusterInterface } from "../data/ClusterInterface";
import { ClusterService } from "../data/ClusterService";
import { SharedProvider } from "@carlonicora/nextjs-jsonapi/contexts";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { BreadcrumbItemData } from "@carlonicora/nextjs-jsonapi/core";

import { JsonApiHydratedDataInterface, rehydrate } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { createContext, ReactNode, useContext, useState } from "react";
import { KnowledgeModules } from "../../../knowledge.registry";

interface ClusterContextType {
  cluster: ClusterInterface | undefined;
  setCluster: (value: ClusterInterface | undefined) => void;
  reloadCluster: () => Promise<void>;
}

const ClusterContext = createContext<ClusterContextType | undefined>(undefined);

type ClusterProviderProps = {
  children: ReactNode;
  dehydratedCluster?: JsonApiHydratedDataInterface;
};

export const ClusterProvider = ({ children, dehydratedCluster }: ClusterProviderProps) => {
  const generateUrl = usePageUrlGenerator();
  const t = useTranslations();
  const language = useContentLanguage();

  const [cluster, setCluster] = useState<ClusterInterface | undefined>(
    dehydratedCluster ? rehydrate<ClusterInterface>(KnowledgeModules.Cluster, dehydratedCluster) : undefined,
  );

  const reloadCluster = async () => {
    if (!cluster) return;

    const freshCluster = await ClusterService.findOne({ id: cluster.id });
    setCluster(freshCluster);
  };

  const breadcrumb = () => {
    const response: BreadcrumbItemData[] = [];

    response.push({
      name: t(`entities.clusters`, { count: 2 }),
      href: KnowledgeModules.Cluster.pageUrl ? generateUrl({ page: KnowledgeModules.Cluster }) : undefined,
    });

    if (cluster)
      response.push({
        name: cluster.name,
        href: KnowledgeModules.Cluster.pageUrl
          ? generateUrl({ page: KnowledgeModules.Cluster, id: cluster.id })
          : undefined,
      });

    return response;
  };

  const title = () => {
    const response: any = {
      type: t(`entities.clusters`, { count: cluster ? 1 : 2 }),
    };

    const functions: ReactNode[] = [];

    if (cluster) {
      // The hero title resolves the stored translation for the reader's language,
      // the same way the list cells and the details body do (C9).
      response.element = resolveField({
        original: cluster.name,
        translation: cluster.translation,
        field: "name",
        language,
      });

      // Join controls live in the page header so they are reachable from every tab.
      functions.push(
        <ClusterAccessButtons
          key={`ClusterAccessButtons`}
          cluster={cluster}
          propagateChanges={setCluster}
          size="small"
        />,
      );
      functions.push(<ClusterDeleter key={`ClusterDeleter`} cluster={cluster} />);
      functions.push(<ClusterEditor key={`ClusterEditor`} cluster={cluster} propagateChanges={setCluster} />);
    } else {
      functions.push(<ClusterEditor key={`ClusterEditor`} />);
    }

    if (functions.length > 0) response.functions = functions;

    return response;
  };

  return (
    <SharedProvider value={{ breadcrumbs: breadcrumb(), title: title() }}>
      <ClusterContext.Provider
        value={{
          cluster: cluster,
          setCluster: setCluster,
          reloadCluster: reloadCluster,
        }}
      >
        {children}
      </ClusterContext.Provider>
    </SharedProvider>
  );
};

export const useClusterContext = (): ClusterContextType => {
  const context = useContext(ClusterContext);
  if (context === undefined) {
    throw new Error("useClusterContext must be used within a ClusterProvider");
  }
  return context;
};
