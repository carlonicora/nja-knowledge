"use client";

import { AccessRequestInterface, AccessRequestTarget } from "../data/AccessRequestInterface";
import {
  registerTableGenerator,
  TableContent,
  usePageUrlGenerator,
  UseTableStructureHook,
} from "@carlonicora/nextjs-jsonapi/client";
import { cellDate, Link } from "@carlonicora/nextjs-jsonapi/components";
import { Modules } from "@carlonicora/nextjs-jsonapi/core";
import { ColumnDef, Row } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { KnowledgeModules } from "../../../knowledge.registry";

export enum AccessRequestFields {
  accessRequestId = "accessRequestId",
  userName = "userName",
  targetName = "targetName",
  targetType = "targetType",
  requestedAt = "requestedAt",
  actions = "actions",
}

export const useAccessRequestTableStructure: UseTableStructureHook<AccessRequestInterface, AccessRequestFields> = (
  params,
) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  const tableData = useMemo(() => {
    return params.data.map((accessRequest: AccessRequestInterface) => {
      const entry: TableContent<AccessRequestInterface> = { jsonApiData: accessRequest };
      entry[AccessRequestFields.accessRequestId] = accessRequest.id;
      params.fields.forEach((field) => {
        entry[field] = accessRequest[field as keyof AccessRequestInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<AccessRequestFields, () => any>> = {
    [AccessRequestFields.userName]: () => ({
      id: "userName",
      accessorKey: "userName",
      header: t(`features.accessrequest.fields.user.label`),
      cell: ({ row }: { row: Row<TableContent<AccessRequestInterface>> }) => {
        const accessRequest = row.original.jsonApiData as AccessRequestInterface;
        return (
          <Link href={generateUrl({ page: Modules.User, id: accessRequest.userId })}>{accessRequest.userName}</Link>
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [AccessRequestFields.targetName]: () => ({
      id: "targetName",
      accessorKey: "targetName",
      header: t(`features.accessrequest.fields.target.label`),
      cell: ({ row }: { row: Row<TableContent<AccessRequestInterface>> }) => {
        const accessRequest = row.original.jsonApiData as AccessRequestInterface;
        const page =
          accessRequest.targetType === AccessRequestTarget.cluster
            ? KnowledgeModules.Cluster
            : KnowledgeModules.CommunityOfExpertise;
        return page.pageUrl ? (
          <Link href={generateUrl({ page, id: accessRequest.targetId })}>{accessRequest.targetName}</Link>
        ) : (
          <span>{accessRequest.targetName}</span>
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [AccessRequestFields.targetType]: () => ({
      id: "targetType",
      accessorKey: "targetType",
      header: t(`features.accessrequest.fields.type.label`),
      cell: ({ row }: { row: Row<TableContent<AccessRequestInterface>> }) => {
        const accessRequest = row.original.jsonApiData as AccessRequestInterface;
        return (
          <span>
            {accessRequest.targetType === AccessRequestTarget.cluster
              ? t(`entities.clusters`, { count: 1 })
              : t(`entities.communityofexpertises`, { count: 1 })}
          </span>
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [AccessRequestFields.requestedAt]: () =>
      cellDate({
        name: "requestedAt",
        title: t(`features.accessrequest.fields.requestedAt.label`),
      }),
    [AccessRequestFields.actions]: () => ({
      id: "actions",
      accessorKey: "actions",
      header: "",
      cell: ({ row }: { row: Row<TableContent<AccessRequestInterface>> }) => (
        <div className="flex justify-end gap-2">
          {params.context?.renderActions?.(row.original.jsonApiData as AccessRequestInterface)}
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
    }),
  };

  const columns = useMemo(() => {
    return params.fields.map((field) => fieldColumnMap[field]?.()).filter((col) => col !== undefined) as ColumnDef<
      TableContent<AccessRequestInterface>
    >[];
  }, [params.fields, fieldColumnMap, t, generateUrl]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(KnowledgeModules.AccessRequest, useAccessRequestTableStructure);
