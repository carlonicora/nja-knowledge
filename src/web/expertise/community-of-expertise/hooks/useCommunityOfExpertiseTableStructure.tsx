"use client";

import { ImageHoverCard } from "../../../common/components/details/ImageHoverCard";
import { CommunityOfExpertiseFields } from "../data/CommunityOfExpertiseFields";
import { CommunityOfExpertiseInterface } from "../data/CommunityOfExpertiseInterface";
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

export const useCommunityOfExpertiseTableStructure: UseTableStructureHook<
  CommunityOfExpertiseInterface,
  CommunityOfExpertiseFields
> = (params) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();
  const language = useContentLanguage();

  const tableData = useMemo(() => {
    return params.data.map((communityOfExpertise: CommunityOfExpertiseInterface) => {
      const entry: TableContent<CommunityOfExpertiseInterface> = {
        jsonApiData: communityOfExpertise,
      };
      entry[CommunityOfExpertiseFields.communityOfExpertiseId] = communityOfExpertise.id;
      params.fields.forEach((field) => {
        entry[field] = communityOfExpertise[field as keyof CommunityOfExpertiseInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<CommunityOfExpertiseFields, () => any>> = {
    [CommunityOfExpertiseFields.communityOfExpertiseId]: () =>
      cellId({
        name: "communityOfExpertiseId",
        checkedIds: params.checkedIds,
        toggleId: params.toggleId,
      }),
    [CommunityOfExpertiseFields.name]: () => ({
      id: "name",
      accessorKey: "name",
      header: t(`features.communityofexpertise.fields.name.label`),
      cell: ({ row }: { row: TableContent<CommunityOfExpertiseInterface> }) => {
        const communityOfExpertise: CommunityOfExpertiseInterface = row.original.jsonApiData;
        // Stored translations win over the original text for the reader's language (C9).
        const name = resolveField({
          original: communityOfExpertise.name,
          translation: communityOfExpertise.translation,
          field: "name",
          language,
        });
        return (
          <Tooltip>
            <TooltipTrigger>
              {KnowledgeModules.CommunityOfExpertise.pageUrl ? (
                <Link href={generateUrl({ page: KnowledgeModules.CommunityOfExpertise, id: communityOfExpertise.id })}>
                  {name}
                </Link>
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
    [CommunityOfExpertiseFields.image]: () => ({
      id: "image",
      accessorKey: "image",
      header: t(`features.communityofexpertise.fields.image.label`),
      cell: ({ row }: { row: TableContent<CommunityOfExpertiseInterface> }) => {
        const communityOfExpertise: CommunityOfExpertiseInterface = row.original.jsonApiData;
        return (
          <ImageHoverCard imageSrc={communityOfExpertise.image} altText={communityOfExpertise.name} size="xs" asSpan />
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [CommunityOfExpertiseFields.cluster]: () => ({
      id: "cluster",
      accessorKey: "cluster",
      header: t(`features.communityofexpertise.relationships.cluster.label`),
      cell: ({ row }: { row: TableContent<CommunityOfExpertiseInterface> }) => {
        const communityOfExpertise: CommunityOfExpertiseInterface = row.original.jsonApiData;
        return <span>{communityOfExpertise.cluster?.name ?? ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    // Row actions supplied by the caller through ContentListTable's `context`
    // (the directory list renders the request-access button here).
    [CommunityOfExpertiseFields.actions]: () => ({
      id: "actions",
      accessorKey: "actions",
      header: "",
      cell: ({ row }: { row: TableContent<CommunityOfExpertiseInterface> }) => (
        <div className="flex justify-end">{params.context?.renderActions?.(row.original.jsonApiData)}</div>
      ),
      enableSorting: false,
      enableHiding: false,
    }),
    [CommunityOfExpertiseFields.createdAt]: () =>
      cellDate({
        name: "createdAt",
        title: t(`common.date.create`),
      }),
    [CommunityOfExpertiseFields.updatedAt]: () =>
      cellDate({
        name: "updatedAt",
        title: t(`common.date.update`),
      }),
  };

  const columns = useMemo(() => {
    return params.fields.map((field) => fieldColumnMap[field]?.()).filter((col) => col !== undefined) as ColumnDef<
      TableContent<CommunityOfExpertiseInterface>
    >[];
  }, [params.fields, fieldColumnMap, t, generateUrl, language]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(KnowledgeModules.CommunityOfExpertise, useCommunityOfExpertiseTableStructure);
