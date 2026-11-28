"use client";

import ContentFileUpload from "../../../components/forms/ContentFileUpload";
import { DiscussionInput, DiscussionInterface } from "../../data/DiscussionInterface";
import { DiscussionService } from "../../data/DiscussionService";
import CommunityOfExpertiseSelector from "../../../../expertise/community-of-expertise/components/forms/CommunityOfExpertiseSelector";
import TaxonomyMultiSelector from "../../../../expertise/taxonomy/components/forms/TaxonomyMultiSelector";
import { useI18nRouter } from "@carlonicora/nextjs-jsonapi/client";
import { getKnowledgeUiConfig } from "../../../../config/knowledge.ui.config";
import { useContentLanguage } from "../../../../common/hooks/useContentLanguage";
import { ContentLanguage, ContentStatus } from "../../../../../shared";
import {
  BlockNoteEditorContainer,
  EditorSheet,
  FormBlockNote,
  FormFieldWrapper,
  FormInput,
  FormSelect,
} from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action, entityObjectSchema } from "@carlonicora/nextjs-jsonapi/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { ReactNode, useCallback, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { v4 } from "uuid";
import { z } from "zod";
import { KnowledgeModules } from "../../../../knowledge.registry";

type DiscussionEditorProps = {
  discussion?: DiscussionInterface;
  propagateChanges?: (discussion: DiscussionInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

function DiscussionEditorInternal({
  discussion,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: DiscussionEditorProps) {
  const router = useI18nRouter();
  const t = useTranslations();
  const contentLanguage = useContentLanguage();
  const [markdownContent, setMarkdownContent] = useState<string | undefined>(undefined);

  const formSchema = useMemo(
    () =>
      z.object({
        id: z.uuidv4(),
        name: z.string().min(1, {
          message: t(`features.discussion.fields.name.error`),
        }),
        content: z.any(),
        abstract: z.any(),
        tldr: z.string().optional(),
        language: z.string().min(1, {
          message: t(`features.discussion.fields.language.error`),
        }),
        status: z.string().min(1),
        communityOfExpertise: entityObjectSchema.refine((data) => data.id && data.id.length > 0, {
          message: t(`features.discussion.relationships.communityofexpertise.error`),
        }),
        taxonomy: z.array(entityObjectSchema).optional(),
      }),
    [t],
  );

  const getDefaultValues = useCallback(
    () => ({
      id: discussion?.id || v4(),
      name: discussion?.name || "",
      content: discussion?.content || [],
      abstract: discussion?.abstract || [],
      tldr: discussion?.tldr || "",
      language: discussion?.language || contentLanguage,
      status: discussion?.status || ContentStatus.cluster,
      communityOfExpertise: discussion?.communityOfExpertise
        ? { id: discussion.communityOfExpertise.id, name: discussion.communityOfExpertise.name }
        : undefined,
      taxonomy: discussion?.taxonomies ? discussion.taxonomies.map((item) => ({ id: item.id, name: item.name })) : [],
    }),
    [discussion, contentLanguage],
  );

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  // BlockNote reports a mount-time change for an empty editor, which would mark the field dirty and
  // trigger the discard dialog on an untouched form. Emptiness comes from `onEmptyChange`; an empty
  // rich-text field never counts as dirty (pattern: wyrdli ClueEditor / a360ai OpportunityEditor).
  const [isAbstractEmpty, setIsAbstractEmpty] = useState<boolean>(
    !discussion?.abstract || (Array.isArray(discussion.abstract) && discussion.abstract.length === 0),
  );
  const [isContentEmpty, setIsContentEmpty] = useState<boolean>(
    !discussion?.content || (Array.isArray(discussion.content) && discussion.content.length === 0),
  );
  const { dirtyFields } = form.formState;
  const isFormDirty = useCallback(() => {
    const dirty: Record<string, unknown> = { ...dirtyFields };
    if (dirty.abstract && isAbstractEmpty) delete dirty.abstract;
    if (dirty.content && isContentEmpty) delete dirty.content;
    return Object.keys(dirty).length > 0;
  }, [dirtyFields, isAbstractEmpty, isContentEmpty]);

  const languages = useMemo(
    () => Object.values(ContentLanguage).map((language) => ({ id: language, text: t(`common.languages.${language}`) })),
    [t],
  );

  return (
    <EditorSheet
      form={form}
      entityType={t(`entities.discussions`, { count: 1 })}
      entityName={discussion?.name}
      isEdit={!!discussion}
      module={KnowledgeModules.Discussion}
      propagateChanges={propagateChanges}
      isFormDirty={isFormDirty}
      size="xl"
      onSubmit={async (values) => {
        const payload: DiscussionInput = {
          id: values.id,
          name: values.name,
          content: values.content,
          abstract: values.abstract,
          tldr: values.tldr,
          language: values.language,
          status: values.status,
          communityOfExpertiseId: values.communityOfExpertise?.id,
          taxonomyIds: values.taxonomy ? values.taxonomy.map((item) => item.id) : [],
          // `GENERATES` is written by `POST discussions/:id/articles` (spec §5.2), never by the
          // editor — a discussion may generate at most one article.
        };

        return discussion ? await DiscussionService.update(payload) : await DiscussionService.create(payload);
      }}
      onRevalidate={getKnowledgeUiConfig().revalidatePaths}
      onNavigate={(url) => router.push(url)}
      onReset={() => {
        setIsAbstractEmpty(
          !discussion?.abstract || (Array.isArray(discussion.abstract) && discussion.abstract.length === 0),
        );
        setIsContentEmpty(
          !discussion?.content || (Array.isArray(discussion.content) && discussion.content.length === 0),
        );
        setMarkdownContent(undefined);
        return getDefaultValues();
      }}
      onClose={onClose}
      trigger={trigger}
      forceShow={forceShow}
      dialogOpen={dialogOpen}
      onDialogOpenChange={onDialogOpenChange}
    >
      <div className="flex w-full flex-row items-stretch gap-x-4">
        <div className="flex w-2/3 flex-col gap-y-4">
          <FormInput
            form={form}
            id="name"
            name={t(`features.discussion.fields.name.label`)}
            placeholder={t(`features.discussion.fields.name.placeholder`)}
            isRequired
          />
          {/*
            `FormBlockNote` has no `markdownContent` pass-through, and an imported file must be
            parsed by the editor itself (`editor.tryParseMarkdownToBlocks`) — never by app code
            (`references/frontend/06-blocknote.md` rule 6). The container therefore writes its
            blocks straight back into the react-hook-form field.
          */}
          <FormFieldWrapper form={form} name="content" label={t(`features.discussion.fields.content.label`)}>
            {() => (
              <BlockNoteEditorContainer
                id={`discussion-content-${form.getValues("id")}`}
                type="discussion"
                initialContent={discussion?.content}
                markdownContent={markdownContent}
                onChange={(content: any, isEmpty: boolean) => {
                  setIsContentEmpty(isEmpty);
                  form.setValue("content", content, { shouldDirty: !isEmpty });
                }}
                placeholder={t(`features.discussion.fields.content.placeholder`)}
                bordered
              />
            )}
          </FormFieldWrapper>
          <FormBlockNote
            form={form}
            id="abstract"
            name={t(`features.discussion.fields.abstract.label`)}
            placeholder={t(`features.discussion.fields.abstract.placeholder`)}
            type="discussion-abstract"
            onEmptyChange={setIsAbstractEmpty}
          />
          <FormInput
            form={form}
            id="tldr"
            name={t(`features.discussion.fields.tldr.label`)}
            placeholder={t(`features.discussion.fields.tldr.placeholder`)}
          />
        </div>
        <div className="flex w-1/3 flex-col gap-y-4">
          <FormSelect
            form={form}
            id="language"
            name={t(`features.discussion.fields.language.label`)}
            placeholder={t(`features.discussion.fields.language.placeholder`)}
            values={languages}
            isRequired
          />
          <CommunityOfExpertiseSelector
            id="communityOfExpertise"
            form={form}
            label={t(`features.discussion.relationships.communityofexpertise.label`)}
            placeholder={t(`features.discussion.relationships.communityofexpertise.placeholder`)}
            isRequired
          />
          <TaxonomyMultiSelector id="taxonomy" form={form} label={t(`entities.taxonomies`, { count: 2 })} />
          <ContentFileUpload onMarkdownContent={setMarkdownContent} />
        </div>
      </div>
    </EditorSheet>
  );
}

export default function DiscussionEditor(props: DiscussionEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.discussion ? Action.Update : Action.Create;

  if (!hasPermissionToModule({ module: KnowledgeModules.Discussion, action, data: props.discussion })) return null;

  return <DiscussionEditorInternal {...props} />;
}
