"use client";

import "../../hooks/useCommunityOfExpertiseTableStructure";

import CommunityAccessButtons from "../forms/CommunityAccessButtons";
import CommunityOfExpertiseList from "../lists/CommunityOfExpertiseList";
import { CommunityOfExpertiseFields } from "../../data/CommunityOfExpertiseFields";
import { CommunityOfExpertiseInterface } from "../../data/CommunityOfExpertiseInterface";
import { CommunityOfExpertiseService } from "../../data/CommunityOfExpertiseService";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { ContentListTable, RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { getRoleId } from "@carlonicora/nextjs-jsonapi";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

/**
 * Every community in the company, access filter off
 * (`GET communities-of-expertise/directory`), so a user can find and ask to join
 * the ones they cannot see yet.
 */
function CommunityOfExpertiseDirectoryList() {
  const t = useTranslations();

  const data: DataListRetriever<CommunityOfExpertiseInterface> = useDataListRetriever({
    module: KnowledgeModules.CommunityOfExpertise,
    retriever: (params: any) => CommunityOfExpertiseService.findDirectory(params),
    retrieverParams: {},
  });

  const context = {
    renderActions: (communityOfExpertise: CommunityOfExpertiseInterface) => (
      <CommunityAccessButtons
        communityOfExpertise={communityOfExpertise}
        size="small"
        propagateChanges={(updated) => data.setRefreshedElement(updated)}
      />
    ),
  };

  return (
    <ContentListTable
      data={data}
      fields={[CommunityOfExpertiseFields.name, CommunityOfExpertiseFields.cluster, CommunityOfExpertiseFields.actions]}
      tableGeneratorType={KnowledgeModules.CommunityOfExpertise}
      title={t(`features.communityofexpertise.sections.directory`)}
      allowSearch
      context={context}
      fullWidth
    />
  );
}

function CommunityOfExpertiseListContainerInternal() {
  const { hasRole } = useCurrentUserContext();

  // An administrator already sees every community in the main list.
  const showDirectory = !hasRole(getRoleId().Administrator) && !hasRole(getRoleId().CompanyAdministrator);

  return (
    <RoundPageContainer module={KnowledgeModules.CommunityOfExpertise} fullWidth>
      <div className="flex w-full flex-col gap-y-8">
        <CommunityOfExpertiseList fullWidth />
        {showDirectory && <CommunityOfExpertiseDirectoryList />}
      </div>
    </RoundPageContainer>
  );
}

export default function CommunityOfExpertiseListContainer() {
  return <CommunityOfExpertiseListContainerInternal />;
}
