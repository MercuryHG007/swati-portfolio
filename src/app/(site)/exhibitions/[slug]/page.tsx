import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { ProtectedImage } from "@/components/media-image";
import { getExhibitionBySlug, getPublishedExhibitions, findCurrentExhibitionSlug } from "@/lib/queries";
import { formatDateRange } from "@/lib/format";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { PrevNextNav } from "@/components/prev-next-nav";
import { getPrevNext } from "@/lib/prev-next";
import { ArtworkCard } from "@/components/artwork-card";
import { ShareMenu } from "@/components/share-menu";
import { getYear } from "@/lib/format";
import { toMetaDescription } from "@/lib/meta-description";
import { absoluteUrl, breadcrumbJsonLd, exhibitionJsonLd, mediaImageUrl, pageMetadata } from "@/lib/seo";

export const revalidate = 60;

// Empty on purpose: nothing is prerendered at build, so builds make no database calls. Each exhibition is rendered on
// its first visit and then cached for `revalidate` seconds.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const exhibition = await getExhibitionBySlug(slug);
  if (!exhibition) return {};

  const cover = exhibition.images?.[0];
  const coverUrl = cover ? mediaImageUrl(cover.publicId) : undefined;
  const place = exhibition.city ? `${exhibition.venue}, ${exhibition.city}` : exhibition.venue;
  return pageMetadata({
    title: `${exhibition.title} — Swati Garg`,
    description: toMetaDescription(exhibition.description) ?? `${exhibition.title} at ${place}.`,
    path: `/exhibitions/${slug}`,
    image: coverUrl ? { url: coverUrl, alt: cover?.alt || exhibition.title } : undefined,
  });
}

export default async function ExhibitionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const exhibition = await getExhibitionBySlug(slug);
  if (!exhibition) {
    const currentSlug = await findCurrentExhibitionSlug(slug);
    if (currentSlug) permanentRedirect(`/exhibitions/${currentSlug}`);
    notFound();
  }

  const allExhibitions = await getPublishedExhibitions();
  const currentIndex = allExhibitions.findIndex((e) => e.slug === slug);
  const siblings = getPrevNext(allExhibitions, currentIndex);

  const location = [exhibition.city, exhibition.country].filter(Boolean).join(", ");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 py-16">
      <JsonLd data={exhibitionJsonLd(exhibition)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Exhibitions", path: "/exhibitions" },
          { name: exhibition.title, path: `/exhibitions/${slug}` },
        ])}
      />
      <Breadcrumbs items={[{ label: "Exhibitions", href: "/exhibitions" }, { label: exhibition.title }]} />
      <header className="flex flex-col gap-4">
        <p className="text-xs uppercase tracking-widest text-muted">
          {exhibition.type === "solo" ? "Solo exhibition" : "Group exhibition"}
        </p>
        <div className="flex items-start justify-between gap-4">
          <h1 className="min-w-0 text-4xl font-medium leading-tight tracking-tight text-foreground md:text-6xl">
            {exhibition.title}
          </h1>
          <ShareMenu
            title={exhibition.title}
            url={absoluteUrl(`/exhibitions/${exhibition.slug}`)}
            contentType="exhibition"
            itemId={exhibition.slug}
          />
        </div>
        <p className="text-lg text-foreground">
          {exhibition.venue}
          {location ? `, ${location}` : ""}
        </p>
        <p className="text-muted">{formatDateRange(exhibition.startDate, exhibition.endDate)}</p>
      </header>

      {exhibition.description ? <p className="max-w-2xl text-muted">{exhibition.description}</p> : null}

      {exhibition.images?.length > 0 ? (
        <div className="flex flex-col gap-6">
          {exhibition.images.map((image: { publicId: string; alt?: string; width: number; height: number }, index: number) => (
            <ProtectedImage
              key={image.publicId}
              src={image.publicId}
              alt={image.alt || exhibition.title}
              width={image.width}
              height={image.height}
              sizes="(min-width: 768px) 768px, 100vw"
              className="h-auto w-full rounded-md"
              loading={index === 0 ? "eager" : "lazy"}
            />
          ))}
        </div>
      ) : null}

      {exhibition.artworks?.length > 0 ? (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-medium text-foreground">
            Artworks in this exhibition ({exhibition.artworks.length})
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {exhibition.artworks.map(
              (artwork: { slug: string; title: string; dateMade?: Date | string; images?: { publicId: string; alt?: string }[] }, index: number) => (
                <ArtworkCard
                  key={artwork.slug}
                  slug={artwork.slug}
                  title={artwork.title}
                  year={getYear(artwork.dateMade)}
                  image={artwork.images?.[0]}
                  priority={index === 0 && !(exhibition.images?.length > 0)}
                />
              )
            )}
          </div>
        </section>
      ) : null}

      <PrevNextNav
        prev={siblings?.prev ? { href: `/exhibitions/${siblings.prev.slug}`, label: siblings.prev.title } : null}
        next={siblings?.next ? { href: `/exhibitions/${siblings.next.slug}`, label: siblings.next.title } : null}
      />
    </main>
  );
}
