"use client";

import { ClusterFields } from "../data/ClusterFields";
import { ClusterInterface } from "../data/ClusterInterface";
import { cellDate, cellId } from "@carlonicora/nextjs-jsonapi/components";
import {
  registerTableGenerator,
  TableContent,
  usePageUrlGenerator,
  UseTableStructureHook,
} from "@carlonicora/nextjs-jsonapi/client";
import { Link, Tooltip, TooltipContent, TooltipTrigger } from "@carlonicora/nextjs-jsonapi/components";
import { resolveField } from "../../../common/i18n/translationResolver";
import { useContentLanguage } from "../../../common/hooks/useContentLanguage";
import { ColumnDef } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { KnowledgeModules } from "../../../knowledge.registry";

export const useClusterTableStructure: UseTableStructureHook<ClusterInterface, ClusterFields> = (params) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();
  const language = useContentLanguage();

  const tableData = useMemo(() => {
    return params.data.map((cluster: ClusterInterface) => {
      const entry: TableContent<ClusterInterface> = {
        jsonApiData: cluster,
      };
      entry[ClusterFields.clusterId] = cluster.id;
      params.fields.forEach((field) => {
        entry[field] = cluster[field as keyof ClusterInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<ClusterFields, () => any>> = {
    [ClusterFields.clusterId]: () =>
      cellId({
        name: "clusterId",
        checkedIds: params.checkedIds,
        toggleId: params.toggleId,
      }),
    [ClusterFields.name]: () => ({
      id: "name",
      accessorKey: "name",
      header: t(`features.cluster.fields.name.label`),
      cell: ({ row }: { row: TableContent<ClusterInterface> }) => {
        const cluster: ClusterInterface = row.original.jsonApiData;
        // Stored translations win over the original text for the reader's language (C9).
        const name = resolveField({
          original: cluster.name,
          translation: cluster.translation,
          field: "name",
          language,
        });
        return (
          <Tooltip>
            <TooltipTrigger>
              {KnowledgeModules.Cluster.pageUrl ? (
                <Link href={generateUrl({ page: KnowledgeModules.Cluster, id: cluster.id })}>{name}</Link>
              ) : (
                <span>{name}</span>
              )}
            </TooltipTrigger>
            <TooltipContent>{name}</TooltipContent>
          </Tooltip>
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [ClusterFields.isGlobal]: () => ({
      id: "isGlobal",
      accessorKey: "isGlobal",
      header: t(`features.cluster.fields.isGlobal.label`),
      cell: ({ row }: { row: TableContent<ClusterInterface> }) => {
        const cluster: ClusterInterface = row.original.jsonApiData;
        return <span>{cluster.isGlobal ? t(`generic.yes`) : t(`generic.no`)}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [ClusterFields.parent]: () => ({
      id: "parent",
      accessorKey: "parent",
      header: t(`features.cluster.relationships.parent.label`),
      cell: ({ row }: { row: TableContent<ClusterInterface> }) => {
        const cluster: ClusterInterface = row.original.jsonApiData;
        return <span>{cluster.parent?.name ?? ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    // Row actions supplied by the caller through ContentListTable's `context`
    // (the directory list renders the request-access button here).
    [ClusterFields.actions]: () => ({
      id: "actions",
      accessorKey: "actions",
      header: "",
      cell: ({ row }: { row: TableContent<ClusterInterface> }) => (
        <div className="flex justify-end">{params.context?.renderActions?.(row.original.jsonApiData)}</div>
      ),
      enableSorting: false,
      enableHiding: false,
    }),
    [ClusterFields.createdAt]: () =>
      cellDate({
        name: "createdAt",
        title: t(`common.date.create`),
      }),
    [ClusterFields.updatedAt]: () =>
      cellDate({
        name: "updatedAt",
        title: t(`common.date.update`),
      }),
  };

  const columns = useMemo(() => {
    return params.fields.map((field) => fieldColumnMap[field]?.()).filter((col) => col !== undefined) as ColumnDef<
      TableContent<ClusterInterface>
    >[];
  }, [params.fields, fieldColumnMap, t, generateUrl, language]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(KnowledgeModules.Cluster, useClusterTableStructure);
