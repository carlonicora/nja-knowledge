"use client";

import "../../hooks/useAccessRequestTableStructure";

import { AccessRequestFields } from "../../hooks/useAccessRequestTableStructure";
import { AccessRequestInterface, AccessRequestTarget } from "../../data/AccessRequestInterface";
import { AccessRequestService } from "../../data/AccessRequestService";
import { ClusterService } from "../../../cluster/data/ClusterService";
import { CommunityOfExpertiseService } from "../../../community-of-expertise/data/CommunityOfExpertiseService";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { Button, ContentListTable, errorToast } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

/** Manager inbox: pending requests on every cluster and community the user manages (spec §5.1). */
export default function AccessRequestList() {
  const t = useTranslations();

  const data: DataListRetriever<AccessRequestInterface> = useDataListRetriever({
    module: KnowledgeModules.AccessRequest,
    retriever: (params: any) => AccessRequestService.findMany(params),
    retrieverParams: {},
  });

  const approve = async (accessRequest: AccessRequestInterface) => {
    try {
      if (accessRequest.targetType === AccessRequestTarget.cluster)
        await ClusterService.approveAccess({ id: accessRequest.targetId, userId: accessRequest.userId });
      else
        await CommunityOfExpertiseService.approveAccess({ id: accessRequest.targetId, userId: accessRequest.userId });
      await data.refresh();
    } catch (error) {
      errorToast({ title: t(`features.accessrequest.errors.approve`), error });
    }
  };

  const reject = async (accessRequest: AccessRequestInterface) => {
    try {
      if (accessRequest.targetType === AccessRequestTarget.cluster)
        await ClusterService.rejectAccess({ id: accessRequest.targetId, userId: accessRequest.userId });
      else await CommunityOfExpertiseService.rejectAccess({ id: accessRequest.targetId, userId: accessRequest.userId });
      await data.refresh();
    } catch (error) {
      errorToast({ title: t(`features.accessrequest.errors.reject`), error });
    }
  };

  const context = {
    renderActions: (accessRequest: AccessRequestInterface) => (
      <>
        <Button variant="outline" size="sm" data-testid="access-request-approve" onClick={() => approve(accessRequest)}>
          {t(`features.accessrequest.actions.approve`)}
        </Button>
        <Button variant="ghost" size="sm" data-testid="access-request-reject" onClick={() => reject(accessRequest)}>
          {t(`features.accessrequest.actions.reject`)}
        </Button>
      </>
    ),
  };

  return (
    <ContentListTable
      data={data}
      fields={[
        AccessRequestFields.userName,
        AccessRequestFields.targetName,
        AccessRequestFields.targetType,
        AccessRequestFields.requestedAt,
        AccessRequestFields.actions,
      ]}
      tableGeneratorType={KnowledgeModules.AccessRequest}
      title={t(`features.accessrequest.title`)}
      context={context}
      fullWidth
    />
  );
}
