"use client";

import { DocumentInterface } from "../../data/DocumentInterface";
import { Button, errorToast } from "@carlonicora/nextjs-jsonapi/components";
import { S3Interface, S3Service } from "@carlonicora/nextjs-jsonapi/core";
import { DownloadIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

type DocumentDownloaderProps = {
  document: DocumentInterface;
};

/**
 * `url` holds the S3 object key, not a public address, so the link is signed on demand
 * (spec §7) and opened in a new tab.
 */
export default function DocumentDownloader({ document }: DocumentDownloaderProps) {
  const t = useTranslations();
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const download = async () => {
    setIsLoading(true);
    try {
      const s3: S3Interface = await S3Service.getSignedUrl({ key: document.url });
      window.open(s3.url, "_blank", "noopener,noreferrer");
    } catch (error) {
      errorToast({ title: t(`features.document.errors.download`), error });
    } finally {
      setIsLoading(false);
    }
  };

  if (!document.url) return null;

  return (
    <Button
      size="sm"
      variant="ghost"
      className="text-muted-foreground"
      disabled={isLoading}
      data-testid="document-download"
      onClick={download}
    >
      <DownloadIcon />
      {t(`features.document.actions.download`)}
    </Button>
  );
}
