"use client";

import { ClusterInput, ClusterInterface } from "../../data/ClusterInterface";
import { ClusterService } from "../../data/ClusterService";
import ClusterParentSelector from "./ClusterParentSelector";
import { useI18nRouter } from "@carlonicora/nextjs-jsonapi/client";
import { getKnowledgeUiConfig } from "../../../../config/knowledge.ui.config";
import { EditorSheet, FormBlockNote, FormInput } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action, entityObjectSchema } from "@carlonicora/nextjs-jsonapi/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { ReactNode, useCallback, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { v4 } from "uuid";
import { z } from "zod";
import { KnowledgeModules } from "../../../../knowledge.registry";

type ClusterEditorProps = {
  cluster?: ClusterInterface;
  propagateChanges?: (cluster: ClusterInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

function ClusterEditorInternal({
  cluster,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: ClusterEditorProps) {
  const router = useI18nRouter();
  const t = useTranslations();

  const formSchema = useMemo(
    () =>
      z.object({
        id: z.uuidv4(),
        name: z.string().min(1, {
          message: t(`features.cluster.fields.name.error`),
        }),
        description: z.any(),
        parent: entityObjectSchema.optional(),
      }),
    [t],
  );

  const getDefaultValues = useCallback(
    () => ({
      id: cluster?.id || v4(),
      name: cluster?.name || "",
      description: cluster?.description || [],
      parent: cluster?.parent ? { id: cluster.parent.id, name: cluster.parent.name } : undefined,
    }),
    [cluster],
  );

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  // BlockNote reports a mount-time change for an empty editor, which would mark the field dirty and
  // trigger the discard dialog on an untouched form. Emptiness comes from `onEmptyChange`; an empty
  // rich-text field never counts as dirty (pattern: wyrdli ClueEditor / a360ai OpportunityEditor).
  const [isDescriptionEmpty, setIsDescriptionEmpty] = useState<boolean>(
    !cluster?.description || (Array.isArray(cluster.description) && cluster.description.length === 0),
  );
  const { dirtyFields } = form.formState;
  const isFormDirty = useCallback(() => {
    const dirty: Record<string, unknown> = { ...dirtyFields };
    if (dirty.description && isDescriptionEmpty) delete dirty.description;
    return Object.keys(dirty).length > 0;
  }, [dirtyFields, isDescriptionEmpty]);

  return (
    <EditorSheet
      form={form}
      entityType={t(`entities.clusters`, { count: 1 })}
      entityName={cluster?.name}
      isEdit={!!cluster}
      module={KnowledgeModules.Cluster}
      propagateChanges={propagateChanges}
      isFormDirty={isFormDirty}
      size="md"
      onSubmit={async (values) => {
        const payload: ClusterInput = {
          id: values.id,
          name: values.name,
          description: values.description,
          parentId: values.parent?.id,
        };

        return cluster ? await ClusterService.update(payload) : await ClusterService.create(payload);
      }}
      onRevalidate={getKnowledgeUiConfig().revalidatePaths}
      onNavigate={(url) => router.push(url)}
      onReset={() => {
        setIsDescriptionEmpty(
          !cluster?.description || (Array.isArray(cluster.description) && cluster.description.length === 0),
        );
        return getDefaultValues();
      }}
      onClose={onClose}
      trigger={trigger}
      forceShow={forceShow}
      dialogOpen={dialogOpen}
      onDialogOpenChange={onDialogOpenChange}
    >
      <div className="flex w-full flex-col gap-y-4">
        <FormInput
          form={form}
          id="name"
          name={t(`features.cluster.fields.name.label`)}
          placeholder={t(`features.cluster.fields.name.placeholder`)}
          isRequired
        />
        <FormBlockNote
          form={form}
          id="description"
          name={t(`features.cluster.fields.description.label`)}
          placeholder={t(`features.cluster.fields.description.placeholder`)}
          type="cluster"
          onEmptyChange={setIsDescriptionEmpty}
        />
        <ClusterParentSelector
          id="parent"
          form={form}
          excludeId={cluster?.id}
          label={t(`features.cluster.relationships.parent.label`)}
          placeholder={t(`features.cluster.relationships.parent.placeholder`)}
        />
      </div>
    </EditorSheet>
  );
}

export default function ClusterEditor(props: ClusterEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.cluster ? Action.Update : Action.Create;

  if (!hasPermissionToModule({ module: KnowledgeModules.Cluster, action, data: props.cluster })) return null;

  return <ClusterEditorInternal {...props} />;
}
