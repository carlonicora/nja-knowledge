"use client";

import "../../hooks/useClusterTableStructure";

import ClusterAccessButtons from "../forms/ClusterAccessButtons";
import ClusterList from "../lists/ClusterList";
import { ClusterFields } from "../../data/ClusterFields";
import { ClusterInterface } from "../../data/ClusterInterface";
import { ClusterService } from "../../data/ClusterService";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { ContentListTable } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { getRoleId } from "@carlonicora/nextjs-jsonapi";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

/**
 * Every cluster in the company, access filter off (`GET clusters/directory`),
 * so a user can find and ask to join the ones they cannot see yet.
 */
function ClusterDirectoryList() {
  const t = useTranslations();

  const data: DataListRetriever<ClusterInterface> = useDataListRetriever({
    module: KnowledgeModules.Cluster,
    retriever: (params: any) => ClusterService.findDirectory(params),
    retrieverParams: {},
  });

  const context = {
    renderActions: (cluster: ClusterInterface) => (
      <ClusterAccessButtons
        cluster={cluster}
        size="small"
        propagateChanges={(updated) => data.setRefreshedElement(updated)}
      />
    ),
  };

  return (
    <ContentListTable
      data={data}
      fields={[ClusterFields.name, ClusterFields.parent, ClusterFields.actions]}
      tableGeneratorType={KnowledgeModules.Cluster}
      title={t(`features.cluster.sections.directory`)}
      allowSearch
      context={context}
    />
  );
}

/**
 * The cluster lists, without page chrome.
 *
 * Mounted once: as the settings rail's Clusters section (tab *content*, a
 * descendant of the rail's shared header). It therefore renders no
 * RoundPageContainer and no title of its own — inside the rail that would nest a
 * second header, breadcrumb bar and title row on top of the settings pane's own.
 *
 * Neither list is `fullWidth`: a settings pane shows the bordered, rounded table
 * card, the way the Employees pane does (the package's `AllUsersListContainer`
 * renders `CompanyUsersList` with no `fullWidth`). A full-bleed table belongs to
 * a page of its own, which this no longer is.
 */
function ClusterListContainerInternal() {
  const { hasRole } = useCurrentUserContext();

  // An administrator already sees every cluster in the main list.
  const showDirectory = !hasRole(getRoleId().Administrator) && !hasRole(getRoleId().CompanyAdministrator);

  return (
    <div className="flex w-full flex-col gap-y-8">
      <ClusterList />
      {showDirectory && <ClusterDirectoryList />}
    </div>
  );
}

export default function ClusterListContainer() {
  return <ClusterListContainerInternal />;
}
