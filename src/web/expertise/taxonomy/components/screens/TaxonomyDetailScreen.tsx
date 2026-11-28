"use client";

import type { JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { TaxonomyProvider } from "../../contexts/TaxonomyContext";
import TaxonomyContainer from "../containers/TaxonomyContainer";

export function TaxonomyDetailScreen({ dehydratedTaxonomy }: { dehydratedTaxonomy: JsonApiHydratedDataInterface }) {
  return (
    <TaxonomyProvider dehydratedTaxonomy={dehydratedTaxonomy}>
      <TaxonomyContainer />
    </TaxonomyProvider>
  );
}
