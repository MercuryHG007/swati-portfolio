"use client";

import { useState, type CSSProperties } from "react";
import { ProtectedImage } from "@/components/media-image";
import dynamic from "next/dynamic";
import type { LightboxSlide } from "@/components/artwork-lightbox/artwork-lightbox";
import { r2MediaUrl } from "@/lib/media-storage";

// Loaded on first zoom, so the lightbox code is not part of the initial page load.
const ArtworkLightbox = dynamic(() =>
  import("@/components/artwork-lightbox/artwork-lightbox").then((mod) => mod.ArtworkLightbox)
);

type GalleryImage = { publicId: string; alt?: string; width: number; height: number };

// Vertical space on desktop kept for what sits above and below the picture (page padding and breadcrumbs, on
// top of the sticky header) so the whole artwork is visible without scrolling.
const RESERVE = "9rem";
// The thumbnail strip (and its gap) under the picture when there is more than one image.
const THUMBNAILS_RESERVE = "5.5rem";

export function ArtworkGallery({ images, title }: { images: GalleryImage[]; title: string }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) return null;

  // The lightbox takes plain URLs, so these are built here rather than by the image component.
  const slides: LightboxSlide[] = images.map((image) => ({
    src: r2MediaUrl(image.publicId, 2400),
    thumbSrc: r2MediaUrl(image.publicId, 320),
    alt: image.alt || title,
    width: image.width,
    height: image.height,
  }));

  const hasMultiple = images.length > 1;
  const reserve = hasMultiple ? `calc(${RESERVE} + ${THUMBNAILS_RESERVE})` : RESERVE;

  return (
    <div className="flex flex-col gap-6 lg:gap-4">
      <div className="flex flex-col gap-6">
        {images.map((image, index) => (
          // Below `lg` every image is stacked. From `lg` up only the active one shows, sized so the whole
          // picture fits in the viewport (width = available height x aspect ratio, capped to the column).
          <button
            key={image.publicId}
            type="button"
            onClick={() => setOpenIndex(index)}
            aria-label={`Zoom into image ${index + 1} of ${images.length}`}
            style={
              {
                "--ar": image.width / image.height,
                "--reserve": reserve,
              } as CSSProperties
            }
            className={`w-full cursor-zoom-in border-0 bg-transparent p-0 text-left lg:mx-auto lg:w-[min(100%,calc((100dvh-var(--header-height)-var(--reserve))*var(--ar)))] ${
              index === activeIndex ? "block" : "block lg:hidden"
            }`}
          >
            <ProtectedImage
              src={image.publicId}
              alt={image.alt || title}
              width={image.width}
              height={image.height}
              sizes="(min-width: 1152px) 656px, (min-width: 1024px) 60vw, calc(100vw - 3rem)"
              className="h-auto w-full rounded-md"
              // On phones the first two images stack above the fold, and the larger one can be the LCP element,
              // so both load eagerly. Next 16 recommends `loading="eager"` over the deprecated `priority` prop.
              loading={index < 2 ? "eager" : "lazy"}
              fetchPriority={index < 2 ? "high" : undefined}
            />
          </button>
        ))}
      </div>

      {hasMultiple && (
        <div
          className="hidden max-w-full gap-3 self-center overflow-x-auto p-[3px] lg:flex"
          role="group"
          aria-label={`${title} images`}
        >
          {images.map((image, index) => (
            <button
              key={image.publicId}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Show image ${index + 1} of ${images.length}`}
              aria-current={index === activeIndex}
              className={`h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-md border-0 bg-transparent p-0 transition-opacity ${
                index === activeIndex ? "opacity-100 ring-2 ring-foreground" : "opacity-60 hover:opacity-100"
              }`}
            >
              <ProtectedImage
                src={image.publicId}
                alt=""
                width={image.width}
                height={image.height}
                sizes="64px"
                crop="fill"
                className="h-full w-full"
              />
            </button>
          ))}
        </div>
      )}

      {openIndex !== null && (
        <ArtworkLightbox
          slides={slides}
          title={title}
          initialIndex={openIndex}
          onClose={() => setOpenIndex(null)}
        />
      )}
    </div>
  );
}
