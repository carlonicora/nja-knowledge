"use client";

import { CommunityOfExpertiseInput, CommunityOfExpertiseInterface } from "../../data/CommunityOfExpertiseInterface";
import { CommunityOfExpertiseService } from "../../data/CommunityOfExpertiseService";
import ClusterSelector from "../../../cluster/components/forms/ClusterSelector";
import CommunityParentSelector from "./CommunityParentSelector";
import { useI18nRouter } from "@carlonicora/nextjs-jsonapi/client";
import { getKnowledgeUiConfig } from "../../../../config/knowledge.ui.config";
import {
  DropzoneOptions,
  EditorSheet,
  FileInput,
  FileUploader,
  FormBlockNote,
  FormInput,
} from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action, entityObjectSchema, S3Service } from "@carlonicora/nextjs-jsonapi/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { UploadIcon } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { v4 } from "uuid";
import { z } from "zod";
import { KnowledgeModules } from "../../../../knowledge.registry";

type CommunityOfExpertiseEditorProps = {
  communityOfExpertise?: CommunityOfExpertiseInterface;
  propagateChanges?: (communityOfExpertise: CommunityOfExpertiseInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

function CommunityOfExpertiseEditorInternal({
  communityOfExpertise,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: CommunityOfExpertiseEditorProps) {
  const router = useI18nRouter();
  const t = useTranslations();
  const { company } = useCurrentUserContext();

  // Image upload: the form holds the S3 key; the file goes to S3 through a presigned PUT on
  // submit (pattern: neural-erp EvidenceEditor / backup CommunityOfExpertiseEditor).
  const [file, setFile] = useState<File | null>(null);
  const [files, setFiles] = useState<File[] | null>(null);
  const [contentType, setContentType] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const dropzone = {
    multiple: false,
    maxSize: 100 * 1024 * 1024,
    preventDropOnDocument: false,
    accept: {
      "image/*": [".jpg", ".jpeg", ".png", ".gif", ".webp"],
    },
  } satisfies DropzoneOptions;

  useEffect(() => {
    if (files && files.length > 0) setFile(files[0]);
  }, [files]);

  // Object URL lifecycle for the preview.
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const formSchema = useMemo(
    () =>
      z.object({
        id: z.uuidv4(),
        name: z.string().min(1, {
          message: t(`features.communityofexpertise.fields.name.error`),
        }),
        description: z.any(),
        image: z.string().optional(),
        cluster: entityObjectSchema.refine((data) => data.id && data.id.length > 0, {
          message: t(`features.communityofexpertise.relationships.cluster.error`),
        }),
        parent: entityObjectSchema.optional(),
      }),
    [t],
  );

  const getDefaultValues = useCallback(
    () => ({
      id: communityOfExpertise?.id || v4(),
      name: communityOfExpertise?.name || "",
      description: communityOfExpertise?.description || [],
      image: communityOfExpertise?.image || "",
      cluster: communityOfExpertise?.cluster
        ? { id: communityOfExpertise.cluster.id, name: communityOfExpertise.cluster.name }
        : undefined,
      parent: communityOfExpertise?.parent
        ? { id: communityOfExpertise.parent.id, name: communityOfExpertise.parent.name }
        : undefined,
    }),
    [communityOfExpertise],
  );

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  // Generate the S3 key when a file is picked; marking the field dirty enables Save.
  useEffect(() => {
    if (file && company) {
      const id = form.getValues("id");
      const extension = file.type.split("/").pop() ?? "";
      const timestamp = new Date().toISOString().replace(/[-:T]/g, "").split(".")[0];
      form.setValue("image", `companies/${company.id}/communities-of-expertise/${id}/${id}.${timestamp}.${extension}`, {
        shouldDirty: true,
      });
      setContentType(file.type);
    } else {
      setContentType(null);
    }
  }, [file, company]);

  // BlockNote reports a mount-time change for an empty editor, which would mark the field dirty and
  // trigger the discard dialog on an untouched form. Emptiness comes from `onEmptyChange`; an empty
  // rich-text field never counts as dirty (pattern: wyrdli ClueEditor / a360ai OpportunityEditor).
  const [isDescriptionEmpty, setIsDescriptionEmpty] = useState<boolean>(
    !communityOfExpertise?.description ||
      (Array.isArray(communityOfExpertise.description) && communityOfExpertise.description.length === 0),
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
      entityType={t(`entities.communityofexpertises`, { count: 1 })}
      entityName={communityOfExpertise?.name}
      isEdit={!!communityOfExpertise}
      module={KnowledgeModules.CommunityOfExpertise}
      propagateChanges={propagateChanges}
      isFormDirty={isFormDirty}
      size="md"
      onSubmit={async (values) => {
        if (values.image && contentType && file) {
          await S3Service.upload({ key: values.image, contentType, file, isPublic: true });
        }

        const payload: CommunityOfExpertiseInput = {
          id: values.id,
          name: values.name,
          description: values.description,
          // The API returns a resolved URL for `image`; only a freshly picked file sends a new key.
          image: file ? values.image : undefined,
          clusterId: values.cluster?.id,
          parentId: values.parent?.id,
        };

        return communityOfExpertise
          ? await CommunityOfExpertiseService.update(payload)
          : await CommunityOfExpertiseService.create(payload);
      }}
      onRevalidate={getKnowledgeUiConfig().revalidatePaths}
      onNavigate={(url) => router.push(url)}
      onReset={() => {
        setFile(null);
        setFiles(null);
        setIsDescriptionEmpty(
          !communityOfExpertise?.description ||
            (Array.isArray(communityOfExpertise.description) && communityOfExpertise.description.length === 0),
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
          name={t(`features.communityofexpertise.fields.name.label`)}
          placeholder={t(`features.communityofexpertise.fields.name.placeholder`)}
          isRequired
        />
        <FormBlockNote
          form={form}
          id="description"
          name={t(`features.communityofexpertise.fields.description.label`)}
          placeholder={t(`features.communityofexpertise.fields.description.placeholder`)}
          type="communityOfExpertise"
          onEmptyChange={setIsDescriptionEmpty}
        />
        <FileUploader
          value={files}
          onValueChange={setFiles}
          dropzoneOptions={dropzone}
          className="h-40 w-40 rounded-full p-0"
        >
          <FileInput className="bg-muted text-muted-foreground flex h-full w-full flex-col items-center justify-center">
            {previewUrl || communityOfExpertise?.image ? (
              <Image
                src={previewUrl ?? communityOfExpertise?.image ?? ""}
                alt={t(`features.communityofexpertise.fields.image.label`)}
                width={200}
                height={200}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <UploadIcon className="my-4 h-8 w-8" />
            )}
          </FileInput>
        </FileUploader>
        <ClusterSelector
          id="cluster"
          form={form}
          label={t(`features.communityofexpertise.relationships.cluster.label`)}
          placeholder={t(`features.communityofexpertise.relationships.cluster.placeholder`)}
          isRequired
        />
        <CommunityParentSelector
          id="parent"
          form={form}
          clusterId={form.watch("cluster")?.id}
          excludeId={communityOfExpertise?.id}
          label={t(`features.communityofexpertise.relationships.parent.label`)}
          placeholder={t(`features.communityofexpertise.relationships.parent.placeholder`)}
        />
      </div>
    </EditorSheet>
  );
}

export default function CommunityOfExpertiseEditor(props: CommunityOfExpertiseEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.communityOfExpertise ? Action.Update : Action.Create;

  if (
    !hasPermissionToModule({ module: KnowledgeModules.CommunityOfExpertise, action, data: props.communityOfExpertise })
  )
    return null;

  return <CommunityOfExpertiseEditorInternal {...props} />;
}
