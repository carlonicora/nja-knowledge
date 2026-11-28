"use client";

import {
  registerTableGenerator,
  TableContent,
  usePageUrlGenerator,
  UseTableStructureHook,
} from "@carlonicora/nextjs-jsonapi/client";
import { Link, UserAvatar } from "@carlonicora/nextjs-jsonapi/components";
import { ModuleWithPermissions, Modules, UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { ColumnDef, Row } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { ReactNode, useMemo } from "react";

/**
 * Column set for the people tables of the expertise domain (cluster members and
 * managers, community members, pending access requests, skill holders).
 *
 * The framework already registers a `users` generator, and Task 10 owns the
 * app-side user feature, so this generator is registered under its OWN name
 * rather than overriding `Modules.User` — otherwise two tasks would fight over
 * the same registry slot. Shape copied verbatim from
 * ~/Development/neural-erp/apps/web/src/features/hr/extended-user/hooks/useUserTableStructure.tsx,
 * with the edge-property column (`meta`) and the row actions driven by
 * `ContentListTable`'s `context`.
 */
export enum ExpertiseUserFields {
  userId = "userId",
  name = "name",
  email = "email",
  meta = "meta",
  actions = "actions",
}

export type ExpertiseUserTableContext = {
  /** Header of the edge-property column (community role, skill proficiency). */
  metaHeader?: string;
  /** Cell for the edge-property column. */
  renderMeta?: (user: UserInterface) => ReactNode;
  /** Row actions (approve / reject / remove). */
  renderActions?: (user: UserInterface) => ReactNode;
};

/**
 * `ContentListTable` only reads `name` and `icon` off `tableGeneratorType`, so a
 * bare descriptor is enough to address this generator without touching the
 * module registry.
 */
export const ExpertiseUsersTable = { name: "expertise-users" } as unknown as ModuleWithPermissions;

export const useExpertiseUserTableStructure: UseTableStructureHook<UserInterface, ExpertiseUserFields> = (params) => {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  const tableData = useMemo(() => {
    return params.data.map((user: UserInterface) => {
      const entry: TableContent<UserInterface> = { jsonApiData: user };
      entry[ExpertiseUserFields.userId] = user.id;
      params.fields.forEach((field) => {
        entry[field] = user[field as keyof UserInterface];
      });
      return entry;
    });
  }, [params.data, params.fields]);

  const context = (params.context ?? {}) as ExpertiseUserTableContext;

  const fieldColumnMap: Partial<Record<ExpertiseUserFields, () => any>> = {
    [ExpertiseUserFields.name]: () => ({
      id: "name",
      accessorKey: "name",
      header: t(`user.fields.name.label`),
      cell: ({ row }: { row: Row<TableContent<UserInterface>> }) => {
        const user = row.original.jsonApiData as UserInterface;
        return (
          <Link href={generateUrl({ page: Modules.User, id: user.id })} className="flex items-center gap-2">
            <UserAvatar user={user} />
            {user.name}
          </Link>
        );
      },
      enableSorting: false,
      enableHiding: false,
    }),
    [ExpertiseUserFields.email]: () => ({
      id: "email",
      accessorKey: "email",
      header: t(`common.fields.email.label`),
      cell: ({ row }: { row: Row<TableContent<UserInterface>> }) => <>{row.getValue("email")}</>,
      enableSorting: false,
      enableHiding: false,
    }),
    [ExpertiseUserFields.meta]: () => ({
      id: "meta",
      accessorKey: "meta",
      header: context.metaHeader ?? "",
      cell: ({ row }: { row: Row<TableContent<UserInterface>> }) => (
        <>{context.renderMeta?.(row.original.jsonApiData as UserInterface) ?? null}</>
      ),
      enableSorting: false,
      enableHiding: false,
    }),
    [ExpertiseUserFields.actions]: () => ({
      id: "actions",
      accessorKey: "actions",
      header: "",
      cell: ({ row }: { row: Row<TableContent<UserInterface>> }) => (
        <div className="flex justify-end gap-2">
          {context.renderActions?.(row.original.jsonApiData as UserInterface) ?? null}
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
    }),
  };

  const columns = useMemo(() => {
    return params.fields.map((field) => fieldColumnMap[field]?.()).filter((col) => col !== undefined) as ColumnDef<
      TableContent<UserInterface>
    >[];
  }, [params.fields, fieldColumnMap, t, generateUrl]);

  return useMemo(() => ({ data: tableData, columns: columns }), [tableData, columns]);
};

registerTableGenerator(ExpertiseUsersTable, useExpertiseUserTableStructure);
