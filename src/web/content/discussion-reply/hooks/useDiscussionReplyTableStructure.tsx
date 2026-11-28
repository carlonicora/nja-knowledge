"use client";

import { DiscussionReplyFields } from "../data/DiscussionReplyFields";
import { DiscussionReplyInterface } from "../data/DiscussionReplyInterface";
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

export const useDiscussionReplyTableStructure: UseTableStructureHook<
  DiscussionReplyInterface,
  DiscussionReplyFields
> = (params) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  const tableData = useMemo(() => {
    return params.data.map((discussionReply: DiscussionReplyInterface) => {
      const entry: TableContent<DiscussionReplyInterface> = {
        jsonApiData: discussionReply,
      };
      entry[DiscussionReplyFields.discussionReplyId] = discussionReply.id;
      params.fields.forEach((field) => {
        entry[field] = discussionReply[field as keyof DiscussionReplyInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<DiscussionReplyFields, () => any>> = {
    [DiscussionReplyFields.discussionReplyId]: () =>
      cellId({
        name: "discussionReplyId",
        checkedIds: params.checkedIds,
        toggleId: params.toggleId,
      }),
    [DiscussionReplyFields.author]: () => ({
      id: "author",
      accessorKey: "author",
      header: t(`features.discussionreply.relationships.author.label`),
      cell: ({ row }: { row: TableContent<DiscussionReplyInterface> }) => {
        const discussionReply: DiscussionReplyInterface = row.original.jsonApiData;
        return (
          <Tooltip>
            <TooltipTrigger>
              {KnowledgeModules.DiscussionReply.pageUrl ? (
                <Link href={generateUrl({ page: KnowledgeModules.DiscussionReply, id: discussionReply.id })}>
                  {discussionReply.author?.name ?? ""}
                </Link>
              ) : (
                <span>{discussionReply.author?.name ?? ""}</span>
              )}
            </TooltipTrigger>
            <TooltipContent>{discussionReply.author?.name ?? ""}</TooltipContent>
          </Tooltip>
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [DiscussionReplyFields.discussion]: () => ({
      id: "discussion",
      accessorKey: "discussion",
      header: t(`features.discussionreply.relationships.discussion.label`),
      cell: ({ row }: { row: TableContent<DiscussionReplyInterface> }) => {
        const discussionReply: DiscussionReplyInterface = row.original.jsonApiData;
        return <span>{discussionReply.discussion?.name ?? ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [DiscussionReplyFields.createdAt]: () =>
      cellDate({
        name: "createdAt",
        title: t(`common.date.create`),
      }),
    [DiscussionReplyFields.updatedAt]: () =>
      cellDate({
        name: "updatedAt",
        title: t(`common.date.update`),
      }),
  };

  const columns = useMemo(() => {
    return params.fields.map((field) => fieldColumnMap[field]?.()).filter((col) => col !== undefined) as ColumnDef<
      TableContent<DiscussionReplyInterface>
    >[];
  }, [params.fields, fieldColumnMap, t, generateUrl]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(KnowledgeModules.DiscussionReply, useDiscussionReplyTableStructure);
