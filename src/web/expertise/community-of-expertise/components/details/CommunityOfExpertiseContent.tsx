"use client";

import { ImageHoverCard } from "../../../../common/components/details/ImageHoverCard";
import { resolveField } from "../../../../common/i18n/translationResolver";
import { useContentLanguage } from "../../../../common/hooks/useContentLanguage";
import { resolveBlockNoteField } from "../../../common/i18n/resolveBlockNoteField";
import { CommunityOfExpertiseInterface } from "../../data/CommunityOfExpertiseInterface";
import { AttributeElement, BlockNoteEditorContainer, Card, MicroLabel } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";

type CommunityOfExpertiseContentProps = { communityOfExpertise: CommunityOfExpertiseInterface };

export function CommunityOfExpertiseContent({ communityOfExpertise }: CommunityOfExpertiseContentProps) {
  const t = useTranslations();
  const language = useContentLanguage();

  // Stored translations win over the original text for the reader's language (C9).
  const description = resolveBlockNoteField({
    original: communityOfExpertise.description,
    translation: communityOfExpertise.translation,
    field: "description",
    language,
  });

  return (
    <div className="flex flex-col gap-y-8">
      <ImageHoverCard imageSrc={communityOfExpertise.image} altText={communityOfExpertise.name} size="header" />
      <div className="flex flex-col gap-y-3">
        <MicroLabel>{t(`features.communityofexpertise.fields.description.label`)}</MicroLabel>
        <Card className="flex w-full flex-col p-4">
          <BlockNoteEditorContainer
            id={communityOfExpertise.id}
            type="communityOfExpertise"
            initialContent={description}
          />
        </Card>
      </div>
      <div className="flex flex-col gap-y-3">
        <MicroLabel>{t(`features.communityofexpertise.sections.details`)}</MicroLabel>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {communityOfExpertise.cluster && (
            <AttributeElement
              title={t(`features.communityofexpertise.relationships.cluster.label`)}
              value={resolveField({
                original: communityOfExpertise.cluster.name,
                translation: communityOfExpertise.cluster.translation,
                field: "name",
                language,
              })}
            />
          )}
          {communityOfExpertise.parent && (
            <AttributeElement
              title={t(`features.communityofexpertise.relationships.parent.label`)}
              value={resolveField({
                original: communityOfExpertise.parent.name,
                translation: communityOfExpertise.parent.translation,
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
