"use client";

import { TaxonomyInterface } from "../../data/TaxonomyInterface";
import { TaxonomyService } from "../../data/TaxonomyService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";

import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type TaxonomyDeleterProps = {
  taxonomy: TaxonomyInterface;
};

function TaxonomyDeleterInternal({ taxonomy }: TaxonomyDeleterProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  if (!taxonomy) return null;

  return (
    <CommonDeleter
      type={`taxonomies`}
      deleteFunction={() => TaxonomyService.delete({ taxonomyId: taxonomy.id })}
      redirectTo={KnowledgeModules.Taxonomy.pageUrl ? generateUrl({ page: KnowledgeModules.Taxonomy }) : undefined}
    />
  );
}

export default function TaxonomyDeleter(props: TaxonomyDeleterProps) {
  return <TaxonomyDeleterInternal {...props} />;
}
