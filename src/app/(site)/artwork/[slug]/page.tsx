import { Fragment, type ReactNode } from "react";
import type { Metadata } from "next";
import { TextLink } from "@/components/text-link/text-link";
import { notFound, permanentRedirect } from "next/navigation";
import {
  getArtworkBySlug,
  getArtworksBySeriesId,
  getStandaloneArtworks,
  getExhibitionsForArtwork,
  findCurrentArtworkSlug,
} from "@/lib/queries";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/breadcrumbs";
import { Pill } from "@/components/pill/pill";
import { PrevNextNav } from "@/components/prev-next-nav";
import { ArtworkGallery } from "@/components/artwork-gallery";
import { ShareMenu } from "@/components/share-menu";
import { AdViewContent } from "@/components/analytics/ad-pixels";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { TrackClickButton } from "@/components/analytics/track-click-button";
import { getPrevNext } from "@/lib/prev-next";
import { formatDateRange, formatDimensions, getYear } from "@/lib/format";
import { toMetaDescription } from "@/lib/meta-description";
import { JsonLd } from "@/components/json-ld";
import { absoluteUrl, breadcrumbJsonLd, mediaImageUrl, pageMetadata, visualArtworkJsonLd } from "@/lib/seo";
import type { AvailabilityStatus } from "@/models/shared";

const AVAILABILITY_TEXT: Record<AvailabilityStatus, string> = {
  available: "Available",
  sold: "Sold",
};

export const revalidate = 60;

// Empty on purpose: nothing is prerendered at build, so builds make no database calls. Each artwork is rendered on its
// first visit and then cached for `revalidate` seconds.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const artwork = await getArtworkBySlug(slug);
  if (!artwork) return {};

  const cover = artwork.images?.[0];
  const coverUrl = cover ? mediaImageUrl(cover.publicId) : undefined;
  // Fallback for works without a description, so each page still gets a distinct snippet.
  const fallbackDescription = `${artwork.title}${artwork.medium ? `, ${artwork.medium.name.toLowerCase()}` : ""} by Swati Garg.`;
  return pageMetadata({
    title: `${artwork.title} — Swati Garg`,
    description: toMetaDescription(artwork.description) ?? fallbackDescription,
    path: `/artwork/${slug}`,
    image: coverUrl ? { url: coverUrl, alt: cover?.alt || artwork.title } : undefined,
  });
}

export default async function ArtworkDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const artwork = await getArtworkBySlug(slug);
  if (!artwork) {
    const currentSlug = await findCurrentArtworkSlug(slug);
    if (currentSlug) permanentRedirect(`/artwork/${currentSlug}`);
    notFound();
  }

  const dimensions = formatDimensions(artwork.dimensions);
  const shareImageUrl = artwork.images?.[0] ? mediaImageUrl(artwork.images[0].publicId) : undefined;
  // Only the values that exist become parts, so the separators never lead, trail or double up.
  const metaParts: ReactNode[] = [];
  const year = getYear(artwork.dateMade);
  if (year) metaParts.push(<span>{year}</span>);
  if (artwork.medium) {
    metaParts.push(
      <TextLink href={`/portfolio?medium=${encodeURIComponent(artwork.medium.slug)}#portfolio`} variant="primary">
        {artwork.medium.name}
      </TextLink>
    );
  }
  if (dimensions) metaParts.push(<span>{dimensions}</span>);
  const availabilityText = artwork.availability
    ? AVAILABILITY_TEXT[artwork.availability as AvailabilityStatus]
    : null;
  if (availabilityText) metaParts.push(<span>{availabilityText}</span>);
  // A series only has a public page while it's published — don't link to a 404.
  const seriesIsLinkable = artwork.series?.status === "published";

  // Prev/Next cycles within the artwork's own series when it has one, otherwise
  // across the site-wide standalone list — same scoping as how the artwork is browsed.
  const siblingArtworks = artwork.series
    ? await getArtworksBySeriesId(artwork.series._id)
    : await getStandaloneArtworks();
  const currentIndex = siblingArtworks.findIndex((a) => a.slug === slug);
  const siblings = getPrevNext(siblingArtworks, currentIndex);

  const exhibitions = await getExhibitionsForArtwork(artwork._id);
  const enquireHref = `/contact?artwork=${encodeURIComponent(artwork.slug)}`;
  const enquireLabel = artwork.availability === "sold" ? "Enquire about a similar work" : "Enquire about this work";

  const breadcrumbItems: BreadcrumbItem[] = [{ label: "Portfolio", href: "/portfolio" }];
  if (artwork.series) {
    breadcrumbItems.push({
      label: artwork.series.title,
      href: seriesIsLinkable ? `/portfolio/series/${artwork.series.slug}` : undefined,
    });
  }
  breadcrumbItems.push({ label: artwork.title });

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 py-16">
      <JsonLd
        data={visualArtworkJsonLd({
          title: artwork.title,
          slug: artwork.slug,
          description: artwork.description,
          mediumName: artwork.medium?.name,
          year,
          size: dimensions ?? undefined,
          availability: (artwork.availability as AvailabilityStatus | null) ?? null,
          imagePublicIds: (artwork.images ?? []).map((image: { publicId: string }) => image.publicId),
          subjects: (artwork.subjects ?? []).map((subject: { name: string }) => subject.name),
          series: artwork.series
            ? { title: artwork.series.title, slug: artwork.series.slug, linkable: seriesIsLinkable }
            : undefined,
        })}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Portfolio", path: "/portfolio" },
          ...(artwork.series && seriesIsLinkable
            ? [{ name: artwork.series.title, path: `/portfolio/series/${artwork.series.slug}` }]
            : []),
          { name: artwork.title, path: `/artwork/${artwork.slug}` },
        ])}
      />
      <TrackOnMount
        event="view_item"
        params={{
          items: [{
            item_id: artwork.slug,
            item_name: artwork.title,
            item_category: artwork.medium?.name,
            item_category2: artwork.series?.title,
          }],
        }}
      />
      <AdViewContent id={artwork.slug} name={artwork.title} />
      <Breadcrumbs items={breadcrumbItems} />
      {/* From `lg` the picture (fitted to the viewport height) and its details sit side by side, so neither needs scrolling. */}
      <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-12">
        <ArtworkGallery images={artwork.images ?? []} title={artwork.title} />

        <div className="flex flex-col gap-3 lg:pt-2">
          <div className="flex items-start justify-between gap-4">
            <h1 className="min-w-0 text-2xl font-medium text-foreground">{artwork.title}</h1>
            <div className="flex shrink-0 items-center gap-2">
              <ShareMenu
                title={artwork.title}
                url={absoluteUrl(`/artwork/${artwork.slug}`)}
                contentType="artwork"
                itemId={artwork.slug}
                imageUrl={shareImageUrl}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            {metaParts.map((part, index) => (
              <Fragment key={index}>
                {index > 0 ? <span aria-hidden>·</span> : null}
                {part}
              </Fragment>
            ))}
          </div>

          {artwork.subjects?.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {artwork.subjects.map((subject: { slug: string; name: string }) => (
                  <Pill key={subject.slug} href={`/portfolio?subject=${encodeURIComponent(subject.slug)}#portfolio`}>
                    {subject.name}
                  </Pill>
              ))}
            </div>
          ) : null}

          {artwork.description ? <p className="max-w-2xl text-muted">{artwork.description}</p> : null}

          {artwork.series ? (
            <p className="text-sm text-muted">
              Part of the{" "}
              {seriesIsLinkable ? (
                <TextLink href={`/portfolio/series/${artwork.series.slug}`} variant="primary" className="text-accent">
                  {artwork.series.title}
                </TextLink>
              ) : (
                <span className="text-foreground">{artwork.series.title}</span>
              )}{" "}
              series.
            </p>
          ) : null}

          {exhibitions.length > 0 ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-foreground">Exhibited in {exhibitions.length} exhibition{exhibitions.length === 1 ? "" : "s"}:</p>
              <ul className="flex flex-col gap-1 text-sm">
                {exhibitions.map((exhibition) => (
                  <li key={exhibition.slug}>
                    <TextLink href={`/exhibitions/${exhibition.slug}`} variant="primary" className="text-accent">
                      {exhibition.title}
                    </TextLink>{" "}
                    <span className="text-muted">
                      ({formatDateRange(exhibition.startDate, exhibition.endDate)})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="pt-2">
            <TrackClickButton
              href={enquireHref}
              event="enquire_click"
              params={{ item_id: artwork.slug, location: "artwork_footer" }}
              size="sm"
              variant="inverse"
            >
              {enquireLabel}
            </TrackClickButton>
          </div>
        </div>
      </div>

      <PrevNextNav
        prev={siblings?.prev ? { href: `/artwork/${siblings.prev.slug}`, label: siblings.prev.title } : null}
        next={siblings?.next ? { href: `/artwork/${siblings.next.slug}`, label: siblings.next.title } : null}
      />
    </main>
  );
}
