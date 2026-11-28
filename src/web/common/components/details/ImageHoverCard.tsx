"use client";

import { cn } from "@carlonicora/nextjs-jsonapi/core";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@carlonicora/nextjs-jsonapi/components";
import Image from "next/image";
import { useState } from "react";

type ImageHoverCardProps = {
  imageSrc?: string;
  altText: string;
  size?: "xs" | "sm" | "header";
  asSpan?: boolean;
};

/** Ported from the earlier codebase's apps/web/src/features/common/components/details/ImageHoverCard.tsx. */
export function ImageHoverCard({ imageSrc, altText, size = "sm", asSpan = false }: ImageHoverCardProps) {
  const [orientation, setOrientation] = useState<"landscape" | "portrait" | null>(null);

  if (!imageSrc) return null;

  return (
    <HoverCard>
      <HoverCardTrigger
        render={asSpan ? <span /> : undefined}
        className={cn(
          `relative block`,
          size === "xs" && "h-8 w-8",
          size === "sm" && "h-12 w-12",
          size === "header" && "h-20 w-full",
        )}
      >
        <Image src={imageSrc} alt={altText} fill className="object-cover" />
      </HoverCardTrigger>
      <HoverCardContent side="bottom" align="end" sideOffset={8} className="w-auto p-1">
        <Image
          src={imageSrc}
          alt={altText}
          width={560}
          height={560}
          className={
            orientation === "landscape"
              ? "h-auto w-140 rounded"
              : orientation === "portrait"
                ? "h-140 w-auto rounded"
                : "max-h-140 max-w-140 rounded"
          }
          onLoad={(e) => {
            const img = e.currentTarget;
            setOrientation(img.naturalWidth >= img.naturalHeight ? "landscape" : "portrait");
          }}
          unoptimized
        />
      </HoverCardContent>
    </HoverCard>
  );
}
