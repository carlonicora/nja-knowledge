"use client";

import { DocumentFields } from "../data/DocumentFields";
import { DocumentInterface } from "../data/DocumentInterface";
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

export const useDocumentTableStructure: UseTableStructureHook<DocumentInterface, DocumentFields> = (params) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();
  const language = useContentLanguage();

  const tableData = useMemo(() => {
    return params.data.map((document: DocumentInterface) => {
      const entry: TableContent<DocumentInterface> = {
        jsonApiData: document,
      };
      entry[DocumentFields.documentId] = document.id;
      params.fields.forEach((field) => {
        entry[field] = document[field as keyof DocumentInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<DocumentFields, () => any>> = {
    [DocumentFields.documentId]: () =>
      cellId({
        name: "documentId",
        checkedIds: params.checkedIds,
        toggleId: params.toggleId,
      }),
    [DocumentFields.name]: () => ({
      id: "name",
      accessorKey: "name",
      header: t(`features.document.fields.name.label`),
      cell: ({ row }: { row: TableContent<DocumentInterface> }) => {
        const document: DocumentInterface = row.original.jsonApiData;
        // C9: list cells read in the user's language, falling back to the original.
        const name = resolveField({
          original: document.name,
          translation: document.translation,
          field: "name",
          language,
        });
        return (
          <Tooltip>
            <TooltipTrigger>
              {KnowledgeModules.Document.pageUrl ? (
                <Link href={generateUrl({ page: KnowledgeModules.Document, id: document.id })}>{name}</Link>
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
    [DocumentFields.url]: () => ({
      id: "url",
      accessorKey: "url",
      header: t(`features.document.fields.url.label`),
      cell: ({ row }: { row: TableContent<DocumentInterface> }) => {
        const document: DocumentInterface = row.original.jsonApiData;
        return <span>{document.url}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [DocumentFields.aiStatus]: () => ({
      id: "aiStatus",
      accessorKey: "aiStatus",
      header: t(`features.document.fields.aiStatus.label`),
      cell: ({ row }: { row: TableContent<DocumentInterface> }) => {
        const document: DocumentInterface = row.original.jsonApiData;
        return <span>{document.aiStatus}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [DocumentFields.language]: () => ({
      id: "language",
      accessorKey: "language",
      header: t(`features.document.fields.language.label`),
      cell: ({ row }: { row: TableContent<DocumentInterface> }) => {
        const document: DocumentInterface = row.original.jsonApiData;
        return <span>{document.language ? t(`common.languages.${document.language}`) : ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [DocumentFields.status]: () => ({
      id: "status",
      accessorKey: "status",
      header: t(`features.document.fields.status.label`),
      cell: ({ row }: { row: TableContent<DocumentInterface> }) => {
        const document: DocumentInterface = row.original.jsonApiData;
        return <ContentStatusBadge status={document.status} />;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [DocumentFields.communityOfExpertise]: () => ({
      id: "communityOfExpertise",
      accessorKey: "communityOfExpertise",
      header: t(`features.document.relationships.communityofexpertise.label`),
      cell: ({ row }: { row: TableContent<DocumentInterface> }) => {
        const document: DocumentInterface = row.original.jsonApiData;
        return <span>{document.communityOfExpertise?.name ?? ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [DocumentFields.author]: () => ({
      id: "author",
      accessorKey: "author",
      header: t(`features.document.relationships.author.label`),
      cell: ({ row }: { row: TableContent<DocumentInterface> }) => {
        const document: DocumentInterface = row.original.jsonApiData;
        return <span>{document.author?.name ?? ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [DocumentFields.createdAt]: () =>
      cellDate({
        name: "createdAt",
        title: t(`common.date.create`),
      }),
    [DocumentFields.updatedAt]: () =>
      cellDate({
        name: "updatedAt",
        title: t(`common.date.update`),
      }),
  };

  const columns = useMemo(() => {
    return params.fields.map((field) => fieldColumnMap[field]?.()).filter((col) => col !== undefined) as ColumnDef<
      TableContent<DocumentInterface>
    >[];
  }, [params.fields, fieldColumnMap, t, generateUrl]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(KnowledgeModules.Document, useDocumentTableStructure);
