"use client";

import "../../../common/hooks/useExpertiseUserTableStructure";

import { ExpertiseUserFields, ExpertiseUsersTable } from "../../../common/hooks/useExpertiseUserTableStructure";
import { CommunityOfExpertiseInterface } from "../../data/CommunityOfExpertiseInterface";
import { CommunityOfExpertiseService } from "../../data/CommunityOfExpertiseService";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { Button, ContentListTable, errorToast } from "@carlonicora/nextjs-jsonapi/components";
import { Modules, UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

type CommunityRequestsListProps = {
  communityOfExpertise: CommunityOfExpertiseInterface;
  propagateChanges?: (communityOfExpertise: CommunityOfExpertiseInterface) => void;
};

/** Pending `REQUESTED_ACCESS_TO` rows for one community, with approve / reject (spec §5.1). */
export default function CommunityRequestsList({ communityOfExpertise, propagateChanges }: CommunityRequestsListProps) {
  const t = useTranslations();

  const [requesters, setRequesters] = useState<UserInterface[]>(communityOfExpertise.requesters);
  const requestersRef = useRef<UserInterface[]>(requesters);

  const data: DataListRetriever<UserInterface> = useDataListRetriever({
    module: Modules.User,
    retriever: async () => requestersRef.current,
    retrieverParams: {},
  });

  const reload = async () => {
    const fresh = await CommunityOfExpertiseService.findOne({ id: communityOfExpertise.id });
    requestersRef.current = fresh.requesters;
    setRequesters(requestersRef.current);
    propagateChanges?.(fresh);
    await data.refresh();
  };

  const approve = async (user: UserInterface) => {
    try {
      await CommunityOfExpertiseService.approveAccess({ id: communityOfExpertise.id, userId: user.id });
      await reload();
    } catch (error) {
      errorToast({ title: t(`features.communityofexpertise.access.approve_error`), error });
    }
  };

  const reject = async (user: UserInterface) => {
    try {
      await CommunityOfExpertiseService.rejectAccess({ id: communityOfExpertise.id, userId: user.id });
      await reload();
    } catch (error) {
      errorToast({ title: t(`features.communityofexpertise.access.reject_error`), error });
    }
  };

  const context = {
    renderActions: (user: UserInterface) => (
      <>
        <Button variant="outline" size="sm" data-testid="access-request-approve" onClick={() => approve(user)}>
          {t(`features.accessrequest.actions.approve`)}
        </Button>
        <Button variant="ghost" size="sm" data-testid="access-request-reject" onClick={() => reject(user)}>
          {t(`features.accessrequest.actions.reject`)}
        </Button>
      </>
    ),
  };

  return (
    <ContentListTable
      data={data}
      fields={[ExpertiseUserFields.name, ExpertiseUserFields.email, ExpertiseUserFields.actions]}
      tableGeneratorType={ExpertiseUsersTable}
      title={t(`features.communityofexpertise.sections.requests`)}
      context={context}
    />
  );
}
