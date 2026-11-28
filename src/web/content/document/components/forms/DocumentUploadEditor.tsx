"use client";

import { DocumentInput, DocumentInterface } from "../../data/DocumentInterface";
import { DocumentService } from "../../data/DocumentService";
import { getFileExtension } from "../../utils/fileExtension";
import CommunityOfExpertiseSelector from "../../../../expertise/community-of-expertise/components/forms/CommunityOfExpertiseSelector";
import TaxonomyMultiSelector from "../../../../expertise/taxonomy/components/forms/TaxonomyMultiSelector";
import { useI18nRouter } from "@carlonicora/nextjs-jsonapi/client";
import { getKnowledgeUiConfig } from "../../../../config/knowledge.ui.config";
import { useContentLanguage } from "../../../../common/hooks/useContentLanguage";
import { ContentLanguage, ContentStatus } from "../../../../../shared";
import {
  DropzoneOptions,
  EditorSheet,
  FileInput,
  FileUploader,
  FormBlockNote,
  FormInput,
  FormSelect,
} from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { entityObjectSchema, S3Service } from "@carlonicora/nextjs-jsonapi/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { UploadIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { v4 } from "uuid";
import { z } from "zod";
import { KnowledgeModules } from "../../../../knowledge.registry";

export type DocumentUploadEditorProps = {
  document?: DocumentInterface;
  propagateChanges?: (document: DocumentInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

export default function DocumentUploadEditor({
  document,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: DocumentUploadEditorProps) {
  const router = useI18nRouter();
  const t = useTranslations();
  const contentLanguage = useContentLanguage();
  const { company } = useCurrentUserContext();
  const [files, setFiles] = useState<File[] | null>(null);
  const [file, setFile] = useState<File | null>(null);

  const formSchema = useMemo(
    () =>
      z.object({
        id: z.uuidv4(),
        name: z.string().min(1, {
          message: t(`features.document.fields.name.error`),
        }),
        url: z.string().optional(),
        abstract: z.any(),
        tldr: z.string().optional(),
        language: z.string().min(1, {
          message: t(`features.document.fields.language.error`),
        }),
        status: z.string().min(1),
        communityOfExpertise: entityObjectSchema.refine((data) => data.id && data.id.length > 0, {
          message: t(`features.document.relationships.communityofexpertise.error`),
        }),
        taxonomy: z.array(entityObjectSchema).optional(),
      }),
    [t],
  );

  const getDefaultValues = useCallback(
    () => ({
      id: document?.id || v4(),
      name: document?.name || "",
      url: document?.url || "",
      abstract: document?.abstract || [],
      tldr: document?.tldr || "",
      language: document?.language || contentLanguage,
      status: document?.status || ContentStatus.cluster,
      communityOfExpertise: document?.communityOfExpertise
        ? { id: document.communityOfExpertise.id, name: document.communityOfExpertise.name }
        : undefined,
      taxonomy: document?.taxonomies ? document.taxonomies.map((item) => ({ id: item.id, name: item.name })) : [],
    }),
    [document, contentLanguage],
  );

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  // BlockNote reports a mount-time change for an empty editor, which would mark the field dirty and
  // trigger the discard dialog on an untouched form. Emptiness comes from `onEmptyChange`; an empty
  // rich-text field never counts as dirty (pattern: wyrdli ClueEditor / a360ai OpportunityEditor).
  const [isAbstractEmpty, setIsAbstractEmpty] = useState<boolean>(
    !document?.abstract || (Array.isArray(document.abstract) && document.abstract.length === 0),
  );
  const { dirtyFields } = form.formState;
  const isFormDirty = useCallback(() => {
    const dirty: Record<string, unknown> = { ...dirtyFields };
    if (dirty.abstract && isAbstractEmpty) delete dirty.abstract;
    return Object.keys(dirty).length > 0 || !!file;
  }, [dirtyFields, isAbstractEmpty, file]);

  useEffect(() => {
    if (files && files.length > 0) setFile(files[0]);
  }, [files]);

  useEffect(() => {
    if (!file) return;
    if (!form.getValues("name")) {
      form.setValue("name", file.name.split(".").slice(0, -1).join("."), { shouldDirty: true });
    }
  }, [file]);

  const languages = useMemo(
    () => Object.values(ContentLanguage).map((language) => ({ id: language, text: t(`common.languages.${language}`) })),
    [t],
  );

  const dropzone = {
    multiple: false,
    maxFiles: 1,
    maxSize: 100 * 1024 * 1024,
    preventDropOnDocument: false,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
      "text/plain": [".txt"],
      "text/markdown": [".md"],
      "image/*": [".jpg", ".jpeg", ".png", ".gif", ".webp"],
    },
  } satisfies DropzoneOptions;

  return (
    <EditorSheet
      form={form}
      entityType={t(`entities.documents`, { count: 1 })}
      entityName={document?.name}
      isEdit={!!document}
      module={KnowledgeModules.Document}
      propagateChanges={propagateChanges}
      isFormDirty={isFormDirty}
      size="md"
      onSubmit={async (values) => {
        let url = values.url;

        if (file) {
          if (!company) throw new Error(t(`features.document.errors.no_company`));
          const extension = getFileExtension(file.type);
          url = `companies/${company.id}/documents/${values.id}/${values.id}.${Date.now()}.${extension}`;

          await S3Service.upload({ key: url, contentType: file.type, file });
        }

        if (!url) throw new Error(t(`features.document.errors.no_file`));

        const payload: DocumentInput = {
          id: values.id,
          name: values.name,
          url,
          abstract: values.abstract,
          tldr: values.tldr,
          language: values.language,
          status: values.status,
          communityOfExpertiseId: values.communityOfExpertise?.id,
          taxonomyIds: values.taxonomy ? values.taxonomy.map((item) => item.id) : [],
        };

        return document ? await DocumentService.update(payload) : await DocumentService.create(payload);
      }}
      onRevalidate={getKnowledgeUiConfig().revalidatePaths}
      onNavigate={(url) => router.push(url)}
      onReset={() => {
        setIsAbstractEmpty(!document?.abstract || (Array.isArray(document.abstract) && document.abstract.length === 0));
        setFile(null);
        setFiles(null);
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
          name={t(`features.document.fields.name.label`)}
          placeholder={t(`features.document.fields.name.placeholder`)}
          isRequired
        />
        <FileUploader value={files} onValueChange={setFiles} dropzoneOptions={dropzone} className="w-full p-4">
          <FileInput className="text-muted-foreground outline-dashed" data-testid="document-file-input">
            <div className="flex w-full flex-col items-center justify-center gap-y-2 p-4">
              <UploadIcon className="my-2 h-8 w-8" />
              <span className="text-muted-foreground w-full text-center text-xs">
                {file ? file.name : t(`features.document.click_drag`)}
              </span>
              {document && (
                <span className="text-muted-foreground w-full text-center text-xs font-semibold">
                  {t(`features.document.re_upload`)}
                </span>
              )}
            </div>
          </FileInput>
        </FileUploader>
        <FormBlockNote
          form={form}
          id="abstract"
          name={t(`features.document.fields.abstract.label`)}
          placeholder={t(`features.document.fields.abstract.placeholder`)}
          type="document"
          onEmptyChange={setIsAbstractEmpty}
        />
        <FormInput
          form={form}
          id="tldr"
          name={t(`features.document.fields.tldr.label`)}
          placeholder={t(`features.document.fields.tldr.placeholder`)}
        />
        <FormSelect
          form={form}
          id="language"
          name={t(`features.document.fields.language.label`)}
          placeholder={t(`features.document.fields.language.placeholder`)}
          values={languages}
          isRequired
        />
        <CommunityOfExpertiseSelector
          id="communityOfExpertise"
          form={form}
          label={t(`features.document.relationships.communityofexpertise.label`)}
          placeholder={t(`features.document.relationships.communityofexpertise.placeholder`)}
          isRequired
        />
        <TaxonomyMultiSelector id="taxonomy" form={form} label={t(`entities.taxonomies`, { count: 2 })} />
      </div>
    </EditorSheet>
  );
}
