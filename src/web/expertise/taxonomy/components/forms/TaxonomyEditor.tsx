"use client";

import { TaxonomyInput, TaxonomyInterface } from "../../data/TaxonomyInterface";
import { TaxonomyService } from "../../data/TaxonomyService";
import TaxonomySelector from "./TaxonomySelector";
import CommunityOfExpertiseSelector from "../../../community-of-expertise/components/forms/CommunityOfExpertiseSelector";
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

type TaxonomyEditorProps = {
  taxonomy?: TaxonomyInterface;
  propagateChanges?: (taxonomy: TaxonomyInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

function TaxonomyEditorInternal({
  taxonomy,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: TaxonomyEditorProps) {
  const router = useI18nRouter();
  const t = useTranslations();

  const formSchema = useMemo(
    () =>
      z.object({
        id: z.uuidv4(),
        name: z.string().min(1, {
          message: t(`features.taxonomy.fields.name.error`),
        }),
        description: z.any(),
        parent: entityObjectSchema.optional(),
        communityOfExpertise: entityObjectSchema.refine((data) => data.id && data.id.length > 0, {
          message: t(`features.taxonomy.relationships.communityofexpertise.error`),
        }),
      }),
    [t],
  );

  const getDefaultValues = useCallback(
    () => ({
      id: taxonomy?.id || v4(),
      name: taxonomy?.name || "",
      description: taxonomy?.description || [],
      parent: taxonomy?.parent ? { id: taxonomy.parent.id, name: taxonomy.parent.name } : undefined,
      communityOfExpertise: taxonomy?.communityOfExpertise
        ? { id: taxonomy.communityOfExpertise.id, name: taxonomy.communityOfExpertise.name }
        : undefined,
    }),
    [taxonomy],
  );

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  // BlockNote reports a mount-time change for an empty editor, which would mark the field dirty and
  // trigger the discard dialog on an untouched form. Emptiness comes from `onEmptyChange`; an empty
  // rich-text field never counts as dirty (pattern: wyrdli ClueEditor / a360ai OpportunityEditor).
  const [isDescriptionEmpty, setIsDescriptionEmpty] = useState<boolean>(
    !taxonomy?.description || (Array.isArray(taxonomy.description) && taxonomy.description.length === 0),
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
      entityType={t(`entities.taxonomies`, { count: 1 })}
      entityName={taxonomy?.name}
      isEdit={!!taxonomy}
      module={KnowledgeModules.Taxonomy}
      propagateChanges={propagateChanges}
      isFormDirty={isFormDirty}
      size="md"
      onSubmit={async (values) => {
        const payload: TaxonomyInput = {
          id: values.id,
          name: values.name,
          description: values.description,
          parentId: values.parent?.id,
          communityOfExpertiseId: values.communityOfExpertise?.id,
        };

        return taxonomy ? await TaxonomyService.update(payload) : await TaxonomyService.create(payload);
      }}
      onRevalidate={getKnowledgeUiConfig().revalidatePaths}
      onNavigate={(url) => router.push(url)}
      onReset={() => {
        setIsDescriptionEmpty(
          !taxonomy?.description || (Array.isArray(taxonomy.description) && taxonomy.description.length === 0),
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
          name={t(`features.taxonomy.fields.name.label`)}
          placeholder={t(`features.taxonomy.fields.name.placeholder`)}
          isRequired
        />
        <FormBlockNote
          form={form}
          id="description"
          name={t(`features.taxonomy.fields.description.label`)}
          placeholder={t(`features.taxonomy.fields.description.placeholder`)}
          type="taxonomy"
          onEmptyChange={setIsDescriptionEmpty}
        />
        <TaxonomySelector
          id="parent"
          form={form}
          label={t(`features.taxonomy.relationships.parent.label`)}
          placeholder={t(`features.taxonomy.relationships.parent.placeholder`)}
        />
        <CommunityOfExpertiseSelector
          id="communityOfExpertise"
          form={form}
          label={t(`features.taxonomy.relationships.communityofexpertise.label`)}
          placeholder={t(`features.taxonomy.relationships.communityofexpertise.placeholder`)}
          isRequired
        />
      </div>
    </EditorSheet>
  );
}

export default function TaxonomyEditor(props: TaxonomyEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.taxonomy ? Action.Update : Action.Create;

  if (!hasPermissionToModule({ module: KnowledgeModules.Taxonomy, action, data: props.taxonomy })) return null;

  return <TaxonomyEditorInternal {...props} />;
}
