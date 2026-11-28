"use client";

import { ArticleFields } from "../data/ArticleFields";
import { ArticleInterface } from "../data/ArticleInterface";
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

export const useArticleTableStructure: UseTableStructureHook<ArticleInterface, ArticleFields> = (params) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();
  const language = useContentLanguage();

  const tableData = useMemo(() => {
    return params.data.map((article: ArticleInterface) => {
      const entry: TableContent<ArticleInterface> = {
        jsonApiData: article,
      };
      entry[ArticleFields.articleId] = article.id;
      params.fields.forEach((field) => {
        entry[field] = article[field as keyof ArticleInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<ArticleFields, () => any>> = {
    [ArticleFields.articleId]: () =>
      cellId({
        name: "articleId",
        checkedIds: params.checkedIds,
        toggleId: params.toggleId,
      }),
    [ArticleFields.name]: () => ({
      id: "name",
      accessorKey: "name",
      header: t(`features.article.fields.name.label`),
      cell: ({ row }: { row: TableContent<ArticleInterface> }) => {
        const article: ArticleInterface = row.original.jsonApiData;
        // C9: list cells read in the user's language, falling back to the original.
        const name = resolveField({
          original: article.name,
          translation: article.translation,
          field: "name",
          language,
        });
        return (
          <Tooltip>
            <TooltipTrigger>
              {KnowledgeModules.Article.pageUrl ? (
                <Link href={generateUrl({ page: KnowledgeModules.Article, id: article.id })}>{name}</Link>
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
    [ArticleFields.aiStatus]: () => ({
      id: "aiStatus",
      accessorKey: "aiStatus",
      header: t(`features.article.fields.aiStatus.label`),
      cell: ({ row }: { row: TableContent<ArticleInterface> }) => {
        const article: ArticleInterface = row.original.jsonApiData;
        return <span>{article.aiStatus}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [ArticleFields.language]: () => ({
      id: "language",
      accessorKey: "language",
      header: t(`features.article.fields.language.label`),
      cell: ({ row }: { row: TableContent<ArticleInterface> }) => {
        const article: ArticleInterface = row.original.jsonApiData;
        return <span>{article.language ? t(`common.languages.${article.language}`) : ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [ArticleFields.status]: () => ({
      id: "status",
      accessorKey: "status",
      header: t(`features.article.fields.status.label`),
      cell: ({ row }: { row: TableContent<ArticleInterface> }) => {
        const article: ArticleInterface = row.original.jsonApiData;
        return <ContentStatusBadge status={article.status} />;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [ArticleFields.communityOfExpertise]: () => ({
      id: "communityOfExpertise",
      accessorKey: "communityOfExpertise",
      header: t(`features.article.relationships.communityofexpertise.label`),
      cell: ({ row }: { row: TableContent<ArticleInterface> }) => {
        const article: ArticleInterface = row.original.jsonApiData;
        return <span>{article.communityOfExpertise?.name ?? ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [ArticleFields.author]: () => ({
      id: "author",
      accessorKey: "author",
      header: t(`features.article.relationships.author.label`),
      cell: ({ row }: { row: TableContent<ArticleInterface> }) => {
        const article: ArticleInterface = row.original.jsonApiData;
        return <span>{article.author?.name ?? ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [ArticleFields.createdAt]: () =>
      cellDate({
        name: "createdAt",
        title: t(`common.date.create`),
      }),
    [ArticleFields.updatedAt]: () =>
      cellDate({
        name: "updatedAt",
        title: t(`common.date.update`),
      }),
  };

  const columns = useMemo(() => {
    return params.fields.map((field) => fieldColumnMap[field]?.()).filter((col) => col !== undefined) as ColumnDef<
      TableContent<ArticleInterface>
    >[];
  }, [params.fields, fieldColumnMap, t, generateUrl]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(KnowledgeModules.Article, useArticleTableStructure);
