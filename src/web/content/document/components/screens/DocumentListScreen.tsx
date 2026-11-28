"use client";

import { DocumentProvider } from "../../contexts/DocumentContext";
import DocumentListContainer from "../containers/DocumentListContainer";

export function DocumentListScreen() {
  return (
    <DocumentProvider>
      <DocumentListContainer />
    </DocumentProvider>
  );
}
