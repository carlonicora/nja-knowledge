"use client";

import { resolveField } from "../../../../common/i18n/translationResolver";
import { useContentLanguage } from "../../../../common/hooks/useContentLanguage";
import { resolveBlockNoteField } from "../../../common/i18n/resolveBlockNoteField";
import { TaxonomyInterface } from "../../data/TaxonomyInterface";
import { AttributeElement, BlockNoteEditorContainer, Card, MicroLabel } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";

type TaxonomyContentProps = { taxonomy: TaxonomyInterface };

export function TaxonomyContent({ taxonomy }: TaxonomyContentProps) {
  const t = useTranslations();
  const language = useContentLanguage();

  // Stored translations win over the original text for the reader's language (C9).
  const description = resolveBlockNoteField({
    original: taxonomy.description,
    translation: taxonomy.translation,
    field: "description",
    language,
  });

  return (
    <div className="flex flex-col gap-y-8">
      <div className="flex flex-col gap-y-3">
        <MicroLabel>{t(`features.taxonomy.fields.description.label`)}</MicroLabel>
        <Card className="flex w-full flex-col p-4">
          <BlockNoteEditorContainer id={taxonomy.id} type="taxonomy" initialContent={description} />
        </Card>
      </div>
      <div className="flex flex-col gap-y-3">
        <MicroLabel>{t(`features.taxonomy.sections.details`)}</MicroLabel>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {taxonomy.parent && (
            <AttributeElement
              title={t(`features.taxonomy.relationships.parent.label`)}
              value={resolveField({
                original: taxonomy.parent.name,
                translation: taxonomy.parent.translation,
                field: "name",
                language,
              })}
            />
          )}
          {taxonomy.communityOfExpertise && (
            <AttributeElement
              title={t(`features.taxonomy.relationships.communityofexpertise.label`)}
              value={resolveField({
                original: taxonomy.communityOfExpertise.name,
                translation: taxonomy.communityOfExpertise.translation,
                field: "name",
                language,
              })}
            />
          )}
        </div>
      </div>
    </div>
  );
}
