"use client";

import { SkillInput, SkillInterface } from "../../data/SkillInterface";
import { SkillService } from "../../data/SkillService";
import TaxonomyMultiSelector from "../../../taxonomy/components/forms/TaxonomyMultiSelector";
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

type SkillEditorProps = {
  skill?: SkillInterface;
  propagateChanges?: (skill: SkillInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

function SkillEditorInternal({
  skill,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: SkillEditorProps) {
  const router = useI18nRouter();
  const t = useTranslations();

  const formSchema = useMemo(
    () =>
      z.object({
        id: z.uuidv4(),
        name: z.string().min(1, {
          message: t(`features.skill.fields.name.error`),
        }),
        description: z.any(),
        image: z.string().optional(),
        taxonomy: z.array(entityObjectSchema).optional(),
      }),
    [t],
  );

  const getDefaultValues = useCallback(
    () => ({
      id: skill?.id || v4(),
      name: skill?.name || "",
      description: skill?.description || [],
      image: skill?.image || "",
      taxonomy: skill?.taxonomies ? skill.taxonomies.map((item) => ({ id: item.id, name: item.name })) : [],
    }),
    [skill],
  );

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  // BlockNote reports a mount-time change for an empty editor, which would mark the field dirty and
  // trigger the discard dialog on an untouched form. Emptiness comes from `onEmptyChange`; an empty
  // rich-text field never counts as dirty (pattern: wyrdli ClueEditor / a360ai OpportunityEditor).
  const [isDescriptionEmpty, setIsDescriptionEmpty] = useState<boolean>(
    !skill?.description || (Array.isArray(skill.description) && skill.description.length === 0),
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
      entityType={t(`entities.skills`, { count: 1 })}
      entityName={skill?.name}
      isEdit={!!skill}
      module={KnowledgeModules.ExpertiseSkill}
      propagateChanges={propagateChanges}
      isFormDirty={isFormDirty}
      size="md"
      onSubmit={async (values) => {
        const payload: SkillInput = {
          id: values.id,
          name: values.name,
          description: values.description,
          image: values.image,
          taxonomyIds: values.taxonomy ? values.taxonomy.map((item) => item.id) : [],
        };

        return skill ? await SkillService.update(payload) : await SkillService.create(payload);
      }}
      onRevalidate={getKnowledgeUiConfig().revalidatePaths}
      onNavigate={(url) => router.push(url)}
      onReset={() => {
        setIsDescriptionEmpty(
          !skill?.description || (Array.isArray(skill.description) && skill.description.length === 0),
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
          name={t(`features.skill.fields.name.label`)}
          placeholder={t(`features.skill.fields.name.placeholder`)}
          isRequired
        />
        <FormBlockNote
          form={form}
          id="description"
          name={t(`features.skill.fields.description.label`)}
          placeholder={t(`features.skill.fields.description.placeholder`)}
          type="skill"
          onEmptyChange={setIsDescriptionEmpty}
        />
        <FormInput
          form={form}
          id="image"
          name={t(`features.skill.fields.image.label`)}
          placeholder={t(`features.skill.fields.image.placeholder`)}
        />
        <TaxonomyMultiSelector id="taxonomy" form={form} label={t(`entities.taxonomies`, { count: 2 })} />
      </div>
    </EditorSheet>
  );
}

export default function SkillEditor(props: SkillEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.skill ? Action.Update : Action.Create;

  if (!hasPermissionToModule({ module: KnowledgeModules.ExpertiseSkill, action, data: props.skill })) return null;

  return <SkillEditorInternal {...props} />;
}
