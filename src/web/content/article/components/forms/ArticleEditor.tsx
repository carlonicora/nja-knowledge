"use client";

import { ArticleInput, ArticleInterface } from "../../data/ArticleInterface";
import { ArticleService } from "../../data/ArticleService";
import ContentFileUpload from "../../../components/forms/ContentFileUpload";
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

type ArticleEditorProps = {
  article?: ArticleInterface;
  propagateChanges?: (article: ArticleInterface) => void;
  trigger?: ReactNode;
  forceShow?: boolean;
  onClose?: () => void;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
};

function ArticleEditorInternal({
  article,
  propagateChanges,
  trigger,
  forceShow,
  onClose,
  dialogOpen,
  onDialogOpenChange,
}: ArticleEditorProps) {
  const router = useI18nRouter();
  const t = useTranslations();
  const contentLanguage = useContentLanguage();
  const [markdownContent, setMarkdownContent] = useState<string | undefined>(undefined);

  const formSchema = useMemo(
    () =>
      z.object({
        id: z.uuidv4(),
        name: z.string().min(1, {
          message: t(`features.article.fields.name.error`),
        }),
        content: z.any(),
        abstract: z.any(),
        tldr: z.string().optional(),
        language: z.string().min(1, {
          message: t(`features.article.fields.language.error`),
        }),
        status: z.string().min(1),
        communityOfExpertise: entityObjectSchema.refine((data) => data.id && data.id.length > 0, {
          message: t(`features.article.relationships.communityofexpertise.error`),
        }),
        taxonomy: z.array(entityObjectSchema).optional(),
      }),
    [t],
  );

  const getDefaultValues = useCallback(
    () => ({
      id: article?.id || v4(),
      name: article?.name || "",
      content: article?.content || [],
      abstract: article?.abstract || [],
      tldr: article?.tldr || "",
      // Spec §5.2: the API stamps the author's language on create; the form seeds it so the
      // author can correct it before saving.
      language: article?.language || contentLanguage,
      status: article?.status || ContentStatus.cluster,
      communityOfExpertise: article?.communityOfExpertise
        ? { id: article.communityOfExpertise.id, name: article.communityOfExpertise.name }
        : undefined,
      taxonomy: article?.taxonomies ? article.taxonomies.map((item) => ({ id: item.id, name: item.name })) : [],
    }),
    [article, contentLanguage],
  );

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  // BlockNote reports a mount-time change for an empty editor, which would mark the field dirty and
  // trigger the discard dialog on an untouched form. Emptiness comes from `onEmptyChange`; an empty
  // rich-text field never counts as dirty (pattern: wyrdli ClueEditor / a360ai OpportunityEditor).
  const [isAbstractEmpty, setIsAbstractEmpty] = useState<boolean>(
    !article?.abstract || (Array.isArray(article.abstract) && article.abstract.length === 0),
  );
  const [isContentEmpty, setIsContentEmpty] = useState<boolean>(
    !article?.content || (Array.isArray(article.content) && article.content.length === 0),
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
      entityType={t(`entities.articles`, { count: 1 })}
      entityName={article?.name}
      isEdit={!!article}
      module={KnowledgeModules.Article}
      propagateChanges={propagateChanges}
      isFormDirty={isFormDirty}
      size="xl"
      onSubmit={async (values) => {
        const payload: ArticleInput = {
          id: values.id,
          name: values.name,
          content: values.content,
          abstract: values.abstract,
          tldr: values.tldr,
          language: values.language,
          status: values.status,
          communityOfExpertiseId: values.communityOfExpertise?.id,
          taxonomyIds: values.taxonomy ? values.taxonomy.map((item) => item.id) : [],
        };

        return article ? await ArticleService.update(payload) : await ArticleService.create(payload);
      }}
      onRevalidate={getKnowledgeUiConfig().revalidatePaths}
      onNavigate={(url) => router.push(url)}
      onReset={() => {
        setIsAbstractEmpty(!article?.abstract || (Array.isArray(article.abstract) && article.abstract.length === 0));
        setIsContentEmpty(!article?.content || (Array.isArray(article.content) && article.content.length === 0));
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
            name={t(`features.article.fields.name.label`)}
            placeholder={t(`features.article.fields.name.placeholder`)}
            isRequired
          />
          {/*
            `FormBlockNote` has no `markdownContent` pass-through, and the imported file has to be
            parsed by the editor itself (`editor.tryParseMarkdownToBlocks`) — never by app code
            (`references/frontend/06-blocknote.md` rule 6). So the container is used directly and
            writes the blocks straight back into the react-hook-form field.
          */}
          <FormFieldWrapper form={form} name="content" label={t(`features.article.fields.content.label`)}>
            {() => (
              <BlockNoteEditorContainer
                id={`article-content-${form.getValues("id")}`}
                type="article"
                initialContent={article?.content}
                markdownContent={markdownContent}
                onChange={(content: any, isEmpty: boolean) => {
                  setIsContentEmpty(isEmpty);
                  form.setValue("content", content, { shouldDirty: !isEmpty });
                }}
                placeholder={t(`features.article.fields.content.placeholder`)}
                bordered
              />
            )}
          </FormFieldWrapper>
          <FormBlockNote
            form={form}
            id="abstract"
            name={t(`features.article.fields.abstract.label`)}
            placeholder={t(`features.article.fields.abstract.placeholder`)}
            type="article-abstract"
            onEmptyChange={setIsAbstractEmpty}
          />
          <FormInput
            form={form}
            id="tldr"
            name={t(`features.article.fields.tldr.label`)}
            placeholder={t(`features.article.fields.tldr.placeholder`)}
          />
        </div>
        <div className="flex w-1/3 flex-col gap-y-4">
          <FormSelect
            form={form}
            id="language"
            name={t(`features.article.fields.language.label`)}
            placeholder={t(`features.article.fields.language.placeholder`)}
            values={languages}
            isRequired
          />
          <CommunityOfExpertiseSelector
            id="communityOfExpertise"
            form={form}
            label={t(`features.article.relationships.communityofexpertise.label`)}
            placeholder={t(`features.article.relationships.communityofexpertise.placeholder`)}
            isRequired
          />
          <TaxonomyMultiSelector id="taxonomy" form={form} label={t(`entities.taxonomies`, { count: 2 })} />
          <ContentFileUpload onMarkdownContent={setMarkdownContent} />
        </div>
      </div>
    </EditorSheet>
  );
}

export default function ArticleEditor(props: ArticleEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.article ? Action.Update : Action.Create;

  if (!hasPermissionToModule({ module: KnowledgeModules.Article, action, data: props.article })) return null;

  return <ArticleEditorInternal {...props} />;
}
