"use client";

import { BlockNoteTranslationMap, ScalarTranslationMap, TranslationMap } from "../../i18n/translationResolver";
import { ContentLanguage } from "../../../../shared";
import {
  Button,
  errorToast,
  Form,
  FormBlockNote,
  FormInput,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@carlonicora/nextjs-jsonapi/components";
import { showToast } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";

export type TranslatableField = "name" | "description" | "content" | "abstract" | "tldr";

/** Rich-text fields hold a blocks array in memory: the model parsed them, and the model's
 *  `createTranslationJsonApi` stringifies them on the way out. This component never converts. */
const BLOCK_NOTE_FIELDS: TranslatableField[] = ["description", "content", "abstract"];

export type TranslationsTabEntity = {
  id: string;
  language?: string;
  translation?: TranslationMap;
  abstractTranslation?: BlockNoteTranslationMap;
  tldrTranslation?: ScalarTranslationMap;
};

export type TranslationsTabProps = {
  entity: TranslationsTabEntity;
  fields: TranslatableField[];
  onSave: (language: string, fields: Record<string, unknown>) => Promise<void>;
};

function defaultValueFor(params: { entity: TranslationsTabEntity; field: TranslatableField; language: string }): any {
  const { entity, field, language } = params;

  const value =
    field === "abstract"
      ? entity.abstractTranslation?.[language]
      : field === "tldr"
        ? entity.tldrTranslation?.[language]
        : entity.translation?.[language]?.[field];

  if (value === undefined || value === null) return BLOCK_NOTE_FIELDS.includes(field) ? [] : "";
  return value;
}

function TranslationsTabPanel({ entity, fields, language, onSave }: TranslationsTabProps & { language: string }) {
  const t = useTranslations();
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const defaultValues = useMemo(() => {
    const values: Record<string, any> = { id: entity.id };
    fields.forEach((field) => {
      values[field] = defaultValueFor({ entity, field, language });
    });
    return values;
  }, [entity, fields, language]);

  const form = useForm<Record<string, any>>({ defaultValues });

  const submit = async (values: Record<string, any>) => {
    setIsSaving(true);
    try {
      const payload: Record<string, unknown> = {};
      fields.forEach((field) => {
        payload[field] = values[field];
      });
      await onSave(language, payload);
      showToast(t(`features.translations.saved`));
    } catch (error) {
      errorToast({ error });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="flex w-full flex-col gap-y-4">
        {fields.map((field) =>
          BLOCK_NOTE_FIELDS.includes(field) ? (
            <FormBlockNote
              key={field}
              form={form}
              id={field}
              name={t(`features.translations.fields.${field}.label`)}
              placeholder={t(`features.translations.fields.${field}.placeholder`)}
              type={`translation-${language}-${field}`}
            />
          ) : (
            <FormInput
              key={field}
              form={form}
              id={field}
              name={t(`features.translations.fields.${field}.label`)}
              placeholder={t(`features.translations.fields.${field}.placeholder`)}
            />
          ),
        )}
        <div className="flex w-full justify-end">
          <Button type="submit" disabled={isSaving} data-testid={`translations-save-${language}`}>
            {t(`features.translations.save`)}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export default function TranslationsTab({ entity, fields, onSave }: TranslationsTabProps) {
  const t = useTranslations();

  const languages = useMemo(
    () => Object.values(ContentLanguage).filter((language) => language !== entity.language),
    [entity.language],
  );

  if (languages.length === 0) return null;

  return (
    <Tabs defaultValue={languages[0]}>
      <TabsList>
        {languages.map((language) => (
          <TabsTrigger key={language} value={language} data-testid={`translations-tab-${language}`}>
            {t(`common.languages.${language}`)}
          </TabsTrigger>
        ))}
      </TabsList>
      {languages.map((language) => (
        <TabsContent key={language} value={language}>
          <TranslationsTabPanel entity={entity} fields={fields} language={language} onSave={onSave} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
