"use client";

import "../../../common/hooks/useExpertiseUserTableStructure";

import { ExpertiseUserFields, ExpertiseUsersTable } from "../../../common/hooks/useExpertiseUserTableStructure";
import { ClusterInterface } from "../../data/ClusterInterface";
import { ClusterService } from "../../data/ClusterService";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { Button, ContentListTable, errorToast } from "@carlonicora/nextjs-jsonapi/components";
import { Modules, UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

type ClusterRequestsListProps = {
  cluster: ClusterInterface;
  propagateChanges?: (cluster: ClusterInterface) => void;
};

/** Pending `REQUESTED_ACCESS_TO` rows for one cluster, with approve / reject (spec §5.1). */
export default function ClusterRequestsList({ cluster, propagateChanges }: ClusterRequestsListProps) {
  const t = useTranslations();

  const [requesters, setRequesters] = useState<UserInterface[]>(cluster.requesters);
  const requestersRef = useRef<UserInterface[]>(requesters);

  const data: DataListRetriever<UserInterface> = useDataListRetriever({
    module: Modules.User,
    retriever: async () => requestersRef.current,
    retrieverParams: {},
  });

  const reload = async () => {
    const fresh = await ClusterService.findOne({ id: cluster.id });
    requestersRef.current = fresh.requesters;
    setRequesters(requestersRef.current);
    propagateChanges?.(fresh);
    await data.refresh();
  };

  const approve = async (user: UserInterface) => {
    try {
      await ClusterService.approveAccess({ id: cluster.id, userId: user.id });
      await reload();
    } catch (error) {
      errorToast({ title: t(`features.cluster.access.approve_error`), error });
    }
  };

  const reject = async (user: UserInterface) => {
    try {
      await ClusterService.rejectAccess({ id: cluster.id, userId: user.id });
      await reload();
    } catch (error) {
      errorToast({ title: t(`features.cluster.access.reject_error`), error });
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
      title={t(`features.cluster.sections.requests`)}
      context={context}
    />
  );
}
