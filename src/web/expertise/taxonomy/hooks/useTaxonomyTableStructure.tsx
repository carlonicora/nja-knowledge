"use client";

import { TaxonomyFields } from "../data/TaxonomyFields";
import { TaxonomyInterface } from "../data/TaxonomyInterface";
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

export const useTaxonomyTableStructure: UseTableStructureHook<TaxonomyInterface, TaxonomyFields> = (params) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();
  const language = useContentLanguage();

  const tableData = useMemo(() => {
    return params.data.map((taxonomy: TaxonomyInterface) => {
      const entry: TableContent<TaxonomyInterface> = {
        jsonApiData: taxonomy,
      };
      entry[TaxonomyFields.taxonomyId] = taxonomy.id;
      params.fields.forEach((field) => {
        entry[field] = taxonomy[field as keyof TaxonomyInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<TaxonomyFields, () => any>> = {
    [TaxonomyFields.taxonomyId]: () =>
      cellId({
        name: "taxonomyId",
        checkedIds: params.checkedIds,
        toggleId: params.toggleId,
      }),
    [TaxonomyFields.name]: () => ({
      id: "name",
      accessorKey: "name",
      header: t(`features.taxonomy.fields.name.label`),
      cell: ({ row }: { row: TableContent<TaxonomyInterface> }) => {
        const taxonomy: TaxonomyInterface = row.original.jsonApiData;
        // Stored translations win over the original text for the reader's language (C9).
        const name = resolveField({
          original: taxonomy.name,
          translation: taxonomy.translation,
          field: "name",
          language,
        });
        return (
          <Tooltip>
            <TooltipTrigger>
              {KnowledgeModules.Taxonomy.pageUrl ? (
                <Link href={generateUrl({ page: KnowledgeModules.Taxonomy, id: taxonomy.id })}>{name}</Link>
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
    [TaxonomyFields.parent]: () => ({
      id: "parent",
      accessorKey: "parent",
      header: t(`features.taxonomy.relationships.parent.label`),
      cell: ({ row }: { row: TableContent<TaxonomyInterface> }) => {
        const taxonomy: TaxonomyInterface = row.original.jsonApiData;
        return <span>{taxonomy.parent?.name ?? ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [TaxonomyFields.communityOfExpertise]: () => ({
      id: "communityOfExpertise",
      accessorKey: "communityOfExpertise",
      header: t(`features.taxonomy.relationships.communityofexpertise.label`),
      cell: ({ row }: { row: TableContent<TaxonomyInterface> }) => {
        const taxonomy: TaxonomyInterface = row.original.jsonApiData;
        return <span>{taxonomy.communityOfExpertise?.name ?? ""}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [TaxonomyFields.createdAt]: () =>
      cellDate({
        name: "createdAt",
        title: t(`common.date.create`),
      }),
    [TaxonomyFields.updatedAt]: () =>
      cellDate({
        name: "updatedAt",
        title: t(`common.date.update`),
      }),
  };

  const columns = useMemo(() => {
    return params.fields.map((field) => fieldColumnMap[field]?.()).filter((col) => col !== undefined) as ColumnDef<
      TableContent<TaxonomyInterface>
    >[];
  }, [params.fields, fieldColumnMap, t, generateUrl, language]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(KnowledgeModules.Taxonomy, useTaxonomyTableStructure);
