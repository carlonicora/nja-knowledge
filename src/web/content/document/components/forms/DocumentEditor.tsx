"use client";

import DocumentUploadEditor, { DocumentUploadEditorProps } from "./DocumentUploadEditor";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { KnowledgeModules } from "../../../../knowledge.registry";

type DocumentEditorProps = DocumentUploadEditorProps;

/**
 * A Document is a file, not a form field: the generated editor's `url` text input is replaced by
 * the presigned upload in `DocumentUploadEditor`. This file keeps the permission gate and the
 * props contract the generated context and list already depend on.
 */
export default function DocumentEditor(props: DocumentEditorProps) {
  const { hasPermissionToModule } = useCurrentUserContext();
  const action = props.document ? Action.Update : Action.Create;

  if (!hasPermissionToModule({ module: KnowledgeModules.Document, action, data: props.document })) return null;

  return <DocumentUploadEditor {...props} />;
}
