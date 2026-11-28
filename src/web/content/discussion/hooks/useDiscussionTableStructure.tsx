"use client";

import { DiscussionFields } from "../data/DiscussionFields";
import { DiscussionInterface } from "../data/DiscussionInterface";
import { resolveField } from "../../../common/i18n/translationResolver";
import ContentStatusBadge from "../../common/components/ContentStatusBadge";
import { useContentLanguage } from "../../../common/hooks/useContentLanguage";
import { cellDate, cellId } from "@carlonicora/nextjs-jsonapi/components";
import {
  registerTableGenerator,
  TableContent,
  usePageUrlGenerator,
  UseTableStructureHook,
} from "@carlonicora/nextjs-jsonapi/client";
import { Link, Tooltip, TooltipContent, TooltipTrigger } from "@carlonicora/nextjs-jsonapi/components";
import { ColumnDef } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { KnowledgeModules } from "../../../knowledge.registry";

export const useDiscussionTableStructure: UseTableStructureHook<DiscussionInterface, DiscussionFields> = (params) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();
  const language = useContentLanguage();

  const tableData = useMemo(() => {
    return params.data.map((discussion: DiscussionInterface) => {
      const entry: TableContent<DiscussionInterface> = {
        jsonApiData: discussion,
      };
      entry[DiscussionFields.discussionId] = discussion.id;
      params.fields.forEach((field) => {
        entry[field] = discussion[field as keyof DiscussionInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<DiscussionFields, () => any>> = {
    [DiscussionFields.discussionId]: () =>
      cellId({
        name: "discussionId",
        checkedIds: params.checkedIds,
        toggleId: params.toggleId,
      }),
    [DiscussionFields.name]: () => ({
      id: "name",
      accessorKey: "name",
      header: t(`features.discussion.fields.name.label`),
      cell: ({ row }: { row: TableContent<DiscussionInterface> }) => {
        const discussion: DiscussionInterface = row.original.jsonApiData;
        // C9: list cells read in the user's language, falling back to the original.
        const name = resolveField({
          original: discussion.name,
          translation: discussion.translation,
          field: "name",
          language,
        });
        return (
          <Tooltip>
            <TooltipTrigger>
              {KnowledgeModules.Discussion.pageUrl ? (
                <Link href={generateUrl({ page: KnowledgeModules.Discussion, id: discussion.id })}>{name}</Link>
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
    [DiscussionFields.aiStatus]: () => ({
      id: "aiStatus",
      accessorKey: "aiStatus",
      header: t(`features.discussion.fields.aiStatus.label`),
      cell: ({ row }: { row: TableContent<DiscussionInterface> }) => {
        const discussion: DiscussionInterface = row.original.jsonApiData;
        return <span>{discussion.aiStatus}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [DiscussionFields.language]: () => ({
      id: "language",
      accessorKey: "language",
      header: t(`features.discussion.fields.language.label`),
      cell: ({ row }: { row: TableContent<DiscussionInterface> }) => {
        const discussion: DiscussionInterface = row.original.jsonApiData;
        return <span>{discussion.language ? t(`common.languages.${discussion.language}`) : ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [DiscussionFields.status]: () => ({
      id: "status",
      accessorKey: "status",
      header: t(`features.discussion.fields.status.label`),
      cell: ({ row }: { row: TableContent<DiscussionInterface> }) => {
        const discussion: DiscussionInterface = row.original.jsonApiData;
        return <ContentStatusBadge status={discussion.status} />;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [DiscussionFields.communityOfExpertise]: () => ({
      id: "communityOfExpertise",
      accessorKey: "communityOfExpertise",
      header: t(`features.discussion.relationships.communityofexpertise.label`),
      cell: ({ row }: { row: TableContent<DiscussionInterface> }) => {
        const discussion: DiscussionInterface = row.original.jsonApiData;
        return <span>{discussion.communityOfExpertise?.name ?? ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [DiscussionFields.author]: () => ({
      id: "author",
      accessorKey: "author",
      header: t(`features.discussion.relationships.author.label`),
      cell: ({ row }: { row: TableContent<DiscussionInterface> }) => {
        const discussion: DiscussionInterface = row.original.jsonApiData;
        return <span>{discussion.author?.name ?? ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [DiscussionFields.createdAt]: () =>
      cellDate({
        name: "createdAt",
        title: t(`common.date.create`),
      }),
    [DiscussionFields.updatedAt]: () =>
      cellDate({
        name: "updatedAt",
        title: t(`common.date.update`),
      }),
  };

  const columns = useMemo(() => {
    return params.fields.map((field) => fieldColumnMap[field]?.()).filter((col) => col !== undefined) as ColumnDef<
      TableContent<DiscussionInterface>
    >[];
  }, [params.fields, fieldColumnMap, t, generateUrl]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(KnowledgeModules.Discussion, useDiscussionTableStructure);
