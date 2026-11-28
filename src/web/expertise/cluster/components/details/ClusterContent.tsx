"use client";

import { resolveField } from "../../../../common/i18n/translationResolver";
import { resolveBlockNoteField } from "../../../common/i18n/resolveBlockNoteField";
import { useContentLanguage } from "../../../../common/hooks/useContentLanguage";
import { ClusterInterface } from "../../data/ClusterInterface";
import { AttributeElement, BlockNoteEditorContainer, Card, MicroLabel } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";

type ClusterContentProps = { cluster: ClusterInterface };

export function ClusterContent({ cluster }: ClusterContentProps) {
  const t = useTranslations();
  const language = useContentLanguage();

  // Stored translations win over the original text for the reader's language (C9).
  const description = resolveBlockNoteField({
    original: cluster.description,
    translation: cluster.translation,
    field: "description",
    language,
  });

  return (
    <div className="flex flex-col gap-y-8">
      <div className="flex flex-col gap-y-3">
        <MicroLabel>{t(`features.cluster.fields.description.label`)}</MicroLabel>
        <Card className="flex w-full flex-col p-4">
          <BlockNoteEditorContainer id={cluster.id} type="cluster" initialContent={description} />
        </Card>
      </div>
      <div className="flex flex-col gap-y-3">
        <MicroLabel>{t(`features.cluster.sections.details`)}</MicroLabel>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <AttributeElement
            title={t(`features.cluster.fields.isGlobal.label`)}
            value={cluster.isGlobal ? t(`generic.yes`) : t(`generic.no`)}
          />
          {cluster.parent && (
            <AttributeElement
              title={t(`features.cluster.relationships.parent.label`)}
              value={resolveField({
                original: cluster.parent.name,
                translation: cluster.parent.translation,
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
