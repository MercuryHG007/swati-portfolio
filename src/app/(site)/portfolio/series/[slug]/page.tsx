import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { getSeriesBySlug, getArtworksBySeriesId, getPublishedSeries, findCurrentSeriesSlug } from "@/lib/queries";
import { ArtworkCard } from "@/components/artwork-card";
import { ShareMenu } from "@/components/share-menu";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { PrevNextNav } from "@/components/prev-next-nav";
import { getPrevNext } from "@/lib/prev-next";
import { getYear } from "@/lib/format";
import { toMetaDescription } from "@/lib/meta-description";
import { absoluteUrl, breadcrumbJsonLd, creativeWorkSeriesJsonLd, mediaImageUrl, pageMetadata } from "@/lib/seo";

export const revalidate = 60;

// Empty on purpose: nothing is prerendered at build, so builds make no database calls. Each series is rendered on its
// first visit and then cached for `revalidate` seconds.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const series = await getSeriesBySlug(slug);
  if (!series) return {};

  const coverUrl = series.coverImage ? mediaImageUrl(series.coverImage.publicId) : undefined;
  return pageMetadata({
    title: `${series.title} — Swati Garg`,
    description: toMetaDescription(series.description) ?? `${series.title}, a series of paintings by Swati Garg.`,
    path: `/portfolio/series/${slug}`,
    image: coverUrl ? { url: coverUrl, alt: series.coverImage?.alt || series.title } : undefined,
  });
}

export default async function SeriesDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const series = await getSeriesBySlug(slug);
  if (!series) {
    const currentSlug = await findCurrentSeriesSlug(slug);
    if (currentSlug) permanentRedirect(`/portfolio/series/${currentSlug}`);
    notFound();
  }

  const [artworks, allSeries] = await Promise.all([getArtworksBySeriesId(series._id), getPublishedSeries()]);
  const currentIndex = allSeries.findIndex((s) => s.slug === slug);
  const siblings = getPrevNext(allSeries, currentIndex);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 py-16">
      <JsonLd
        data={creativeWorkSeriesJsonLd({
          title: series.title,
          description: toMetaDescription(series.description),
          slug,
          image: series.coverImage ? mediaImageUrl(series.coverImage.publicId) : undefined,
          works: artworks.map((artwork) => ({ title: artwork.title, slug: artwork.slug })),
        })}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Portfolio", path: "/portfolio" },
          { name: "Series", path: "/series" },
          { name: series.title, path: `/portfolio/series/${slug}` },
        ])}
      />
      <Breadcrumbs items={[{ label: "Portfolio", href: "/portfolio" }, { label: "Series", href: "/series" }, { label: series.title }]} />
      <header className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <h1 className="min-w-0 text-3xl font-medium text-foreground">{series.title}</h1>
          <ShareMenu
            title={series.title}
            url={absoluteUrl(`/portfolio/series/${slug}`)}
            contentType="series"
            itemId={slug}
          />
        </div>
        {series.description ? <p className="max-w-2xl text-muted">{series.description}</p> : null}
      </header>

      {artworks.length > 0 ? (
        <div className="grid grid-cols-2 gap-6 md:grid-cols-3">
          {artworks.map((artwork, index) => (
            <ArtworkCard
              key={artwork.slug}
              slug={artwork.slug}
              title={artwork.title}
              year={getYear(artwork.dateMade)}
              image={artwork.images?.[0]}
              priority={index === 0}
            />
          ))}
        </div>
      ) : (
        <p className="text-muted">Work from this series is coming soon.</p>
      )}

      <PrevNextNav
        prev={siblings?.prev ? { href: `/portfolio/series/${siblings.prev.slug}`, label: siblings.prev.title } : null}
        next={siblings?.next ? { href: `/portfolio/series/${siblings.next.slug}`, label: siblings.next.title } : null}
      />
    </main>
  );
}
