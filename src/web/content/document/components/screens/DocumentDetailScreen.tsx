"use client";

import type { JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { DocumentProvider } from "../../contexts/DocumentContext";
import DocumentContainer from "../containers/DocumentContainer";

export function DocumentDetailScreen({ dehydratedDocument }: { dehydratedDocument: JsonApiHydratedDataInterface }) {
  return (
    <DocumentProvider dehydratedDocument={dehydratedDocument}>
      <DocumentContainer />
    </DocumentProvider>
  );
}
