"use client";

import { SkillFields } from "../data/SkillFields";
import { SkillInterface } from "../data/SkillInterface";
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

export const useSkillTableStructure: UseTableStructureHook<SkillInterface, SkillFields> = (params) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();
  const language = useContentLanguage();

  const tableData = useMemo(() => {
    return params.data.map((skill: SkillInterface) => {
      const entry: TableContent<SkillInterface> = {
        jsonApiData: skill,
      };
      entry[SkillFields.skillId] = skill.id;
      params.fields.forEach((field) => {
        entry[field] = skill[field as keyof SkillInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const fieldColumnMap: Partial<Record<SkillFields, () => any>> = {
    [SkillFields.skillId]: () =>
      cellId({
        name: "skillId",
        checkedIds: params.checkedIds,
        toggleId: params.toggleId,
      }),
    [SkillFields.name]: () => ({
      id: "name",
      accessorKey: "name",
      header: t(`features.skill.fields.name.label`),
      cell: ({ row }: { row: TableContent<SkillInterface> }) => {
        const skill: SkillInterface = row.original.jsonApiData;
        // Stored translations win over the original text for the reader's language (C9).
        const name = resolveField({
          original: skill.name,
          translation: skill.translation,
          field: "name",
          language,
        });
        return (
          <Tooltip>
            <TooltipTrigger>
              {KnowledgeModules.ExpertiseSkill.pageUrl ? (
                <Link href={generateUrl({ page: KnowledgeModules.ExpertiseSkill, id: skill.id })}>{name}</Link>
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
    [SkillFields.image]: () => ({
      id: "image",
      accessorKey: "image",
      header: t(`features.skill.fields.image.label`),
      cell: ({ row }: { row: TableContent<SkillInterface> }) => {
        const skill: SkillInterface = row.original.jsonApiData;
        return <span>{skill.image}</span>;
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [SkillFields.createdAt]: () =>
      cellDate({
        name: "createdAt",
        title: t(`common.date.create`),
      }),
    [SkillFields.updatedAt]: () =>
      cellDate({
        name: "updatedAt",
        title: t(`common.date.update`),
      }),
  };

  const columns = useMemo(() => {
    return params.fields.map((field) => fieldColumnMap[field]?.()).filter((col) => col !== undefined) as ColumnDef<
      TableContent<SkillInterface>
    >[];
  }, [params.fields, fieldColumnMap, t, generateUrl, language]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(KnowledgeModules.ExpertiseSkill, useSkillTableStructure);
