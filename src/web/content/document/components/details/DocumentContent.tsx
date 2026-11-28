"use client";

import { resolveField, resolveScalar } from "../../../../common/i18n/translationResolver";
import { useContentLanguage } from "../../../../common/hooks/useContentLanguage";
import { resolveBlockNoteTranslation } from "../../../common/utils/translationMaps";
import { DocumentInterface } from "../../data/DocumentInterface";
import { TaxonomyBadgesList } from "../../../../expertise/taxonomy/components/lists/TaxonomyBadgesList";
import { AttributeElement, BlockNoteEditorContainer, Card, MicroLabel } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";

type DocumentContentProps = { document: DocumentInterface };

export function DocumentContent({ document }: DocumentContentProps) {
  const t = useTranslations();
  const language = useContentLanguage();

  // C9: the stored maps win over the original text whenever the reader's language has an entry.
  const name = resolveField({ original: document.name, translation: document.translation, field: "name", language });
  const abstract = resolveBlockNoteTranslation({
    original: document.abstract,
    translation: document.abstractTranslation,
    language,
  });
  const tldr = resolveScalar({ original: document.tldr, translation: document.tldrTranslation, language });

  return (
    <div className="flex flex-col gap-y-8">
      <div className="flex flex-col gap-y-3">
        <MicroLabel as="h3">{t(`features.document.fields.abstract.label`)}</MicroLabel>
        <Card className="flex w-full flex-col p-4">
          <BlockNoteEditorContainer id={`document-abstract-${document.id}`} type="document" initialContent={abstract} />
        </Card>
      </div>
      <div className="flex flex-col gap-y-3">
        <MicroLabel as="h3">{t(`features.document.sections.details`)}</MicroLabel>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {name !== document.name && <AttributeElement title={t(`features.document.fields.name.label`)} value={name} />}
          {tldr && <AttributeElement title={t(`features.document.fields.tldr.label`)} value={tldr} />}
          <AttributeElement title={t(`features.document.fields.aiStatus.label`)} value={document.aiStatus} />
          <AttributeElement
            title={t(`features.document.fields.language.label`)}
            value={document.language ? t(`common.languages.${document.language}`) : ""}
          />
          <AttributeElement
            title={t(`features.document.fields.status.label`)}
            value={document.status ? t(`features.content.status.${document.status}`) : ""}
          />
          {document.communityOfExpertise && (
            <AttributeElement
              title={t(`features.document.relationships.communityofexpertise.label`)}
              value={document.communityOfExpertise.name}
            />
          )}
          {document.taxonomies && document.taxonomies.length > 0 && (
            <div className="flex flex-col gap-y-1">
              <span className="text-muted-foreground text-xs">{t(`entities.taxonomies`, { count: 2 })}</span>
              {/* Spec §8.3 lists TaxonomyBadge/TaxonomyBadgesList as the way a
                  content item shows its tags, and §9.2 TAX-04 asserts the badges
                  on a document. A comma-joined string was neither linked nor
                  translated through `resolveField`; the badge is both. */}
              <TaxonomyBadgesList taxonomies={document.taxonomies} />
            </div>
          )}
          {document.editors && document.editors.length > 0 && (
            <AttributeElement
              title={t(`entities.users`, { count: 2 })}
              value={document.editors.map((item) => item.name).join(", ")}
            />
          )}
        </div>
      </div>
    </div>
  );
}
