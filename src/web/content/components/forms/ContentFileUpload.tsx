"use client";

import {
  DropzoneOptions,
  errorToast,
  FileInput,
  FileUploader,
  SectionHeader,
} from "@carlonicora/nextjs-jsonapi/components";
import { UploadIcon } from "lucide-react";
import * as mammoth from "mammoth";
import { useTranslations } from "next-intl";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import { useEffect, useState } from "react";
import TurndownService from "turndown";

GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

type ContentFileUploadProps = {
  onMarkdownContent: (markdown: string) => void;
};

async function extractTextFromPdf(arrayBuffer: ArrayBuffer): Promise<string> {
  const pdf = await getDocument({ data: arrayBuffer }).promise;
  const pages: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    let pageText = "";

    for (const item of textContent.items) {
      if (!("str" in item)) continue;
      const textItem = item as { str: string; hasEOL: boolean };
      pageText += textItem.str;
      if (textItem.hasEOL) {
        pageText += "\n";
      }
    }

    pages.push(pageText.trimEnd());
  }

  return pages.join("\n\n");
}

export default function ContentFileUpload({ onMarkdownContent }: ContentFileUploadProps) {
  const t = useTranslations();
  const [files, setFiles] = useState<File[] | null>([]);

  const dropzone = {
    accept: {
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "application/pdf": [".pdf"],
      "text/plain": [".txt"],
      "text/markdown": [".md"],
    },
    multiple: false,
    maxSize: 10 * 1024 * 1024,
  } satisfies DropzoneOptions;

  useEffect(() => {
    const convertFile = async (inputFile: File) => {
      try {
        const extension = inputFile.name.split(".").pop()?.toLowerCase();

        if (extension === "docx") {
          const arrayBuffer = await inputFile.arrayBuffer();
          const result = await mammoth.convertToHtml({ arrayBuffer });
          const turndownService = new TurndownService();
          const md = turndownService.turndown(result.value);
          onMarkdownContent(md);
        } else if (extension === "pdf") {
          const arrayBuffer = await inputFile.arrayBuffer();
          const text = await extractTextFromPdf(arrayBuffer);
          onMarkdownContent(text);
        } else {
          const text = await inputFile.text();
          onMarkdownContent(text);
        }
      } catch (error) {
        errorToast({ title: t(`features.content.import.error`), error });
      }
    };

    if (files && files.length > 0) {
      convertFile(files[0]);
    }
  }, [files]);

  return (
    <div className="flex flex-col gap-y-2">
      <SectionHeader>{t(`features.content.import.title`)}</SectionHeader>
      <p className="text-muted-foreground text-xs">{t(`features.content.import.description`)}</p>
      <FileUploader
        value={files}
        onValueChange={setFiles}
        dropzoneOptions={dropzone}
        className="relative w-full space-y-1"
      >
        <FileInput className="outline-1 outline-dashed">
          <div className="flex w-full flex-col items-center justify-center pt-3 pb-4">
            <UploadIcon className="my-4 h-8 w-8" />
            <p className="text-muted-foreground mb-1 text-center text-sm">
              <span className="font-semibold">{t(`features.content.import.click_drag`)}</span>
            </p>
          </div>
        </FileInput>
      </FileUploader>
    </div>
  );
}
