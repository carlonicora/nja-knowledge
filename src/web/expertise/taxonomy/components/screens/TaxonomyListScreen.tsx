"use client";

import { TaxonomyProvider } from "../../contexts/TaxonomyContext";
import TaxonomyListContainer from "../containers/TaxonomyListContainer";

export function TaxonomyListScreen() {
  return (
    <TaxonomyProvider>
      <TaxonomyListContainer />
    </TaxonomyProvider>
  );
}
