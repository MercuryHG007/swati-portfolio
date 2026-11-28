import type { Metadata } from "next";
import type { AvailabilityStatus } from "@/models/shared";
import { r2MediaUrl } from "@/lib/media-storage";
import { toMetaDescription } from "@/lib/meta-description";

// NEXT_PUBLIC_SITE_URL pins the canonical host (e.g. https://www.example.com) so canonicals, the sitemap and
// Bing's canonical checks never depend on which domain Vercel happens to list first. Without it, fall back to
// VERCEL_PROJECT_PRODUCTION_URL, so preview and UAT deployments still point canonical links at the live site.
export function getSiteUrl(): URL {
  const pinned = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (pinned) return new URL(pinned);
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  return new URL(host ? `https://${host}` : "http://localhost:3000");
}

// Only the live site (main branch) may be indexed. Preview and UAT copies duplicate the live content.
// The branch check also covers UAT if the develop branch is ever set as the project's production branch.
export function isIndexableDeployment(): boolean {
  if (!process.env.VERCEL_ENV) return true;
  const branch = process.env.VERCEL_GIT_COMMIT_REF;
  return process.env.VERCEL_ENV === "production" && (!branch || branch === "main");
}

// Content Signals: no AI training, search indexing allowed, and AI assistants may read pages to answer questions.
export const CONTENT_SIGNAL = "ai-train=no, search=yes, ai-input=yes";

export function absoluteUrl(path: string): string {
  // The root has no trailing slash, matching the canonical tag Next renders for the home page.
  if (path === "/") return getSiteUrl().origin;
  return new URL(path, getSiteUrl()).toString();
}

// Absolute URL of the image served from the R2 media domain, for OG, Twitter and JSON-LD. Crawlers need a plain URL.
export function mediaImageUrl(publicId: string, width = 1200): string | undefined {
  if (!publicId) return undefined;
  return r2MediaUrl(publicId, width);
}

type PageMetadataInput = {
  // Full document title, including the site name.
  title: string;
  description?: string;
  // Path without query string, so filtered URLs share one canonical page.
  path: string;
  image?: { url: string; alt: string };
};

// Pages without a work image use the site's default card, so every page gets a large preview when shared.
const DEFAULT_SOCIAL_IMAGE = { path: "/og-default.png", alt: "Swati Garg, paintings" };

export function pageMetadata({ title, description, path, image }: PageMetadataInput): Metadata {
  const social = image ?? { url: absoluteUrl(DEFAULT_SOCIAL_IMAGE.path), alt: DEFAULT_SOCIAL_IMAGE.alt };
  const images = [{ url: social.url, alt: social.alt }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type: "website", images },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: images.map((item) => item.url),
    },
  };
}

// Breadcrumb trail for JSON-LD. Paths must be the same pages the visible breadcrumbs link to.
export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function artistReference() {
  return { "@type": "Person", "@id": absoluteUrl("/#artist"), name: "Swati Garg" };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": absoluteUrl("/#website"),
    name: "Swati Garg",
    url: absoluteUrl("/"),
    inLanguage: "en",
    author: artistReference(),
  };
}

export type ArtistProfile = {
  location?: string;
  bio?: string;
  photoPublicId?: string;
  socials?: { instagram?: string; facebook?: string; linkedin?: string; youtube?: string };
};

// sameAs links the site to profiles the artist controls. homeLocation tells search engines and AI tools which "Swati Garg" this is.
export function artistJsonLd({ location, bio, photoPublicId, socials }: ArtistProfile = {}) {
  const sameAs = [socials?.instagram, socials?.facebook, socials?.linkedin, socials?.youtube].filter(
    (url): url is string => Boolean(url)
  );
  const description = toMetaDescription(bio);
  const image = photoPublicId ? mediaImageUrl(photoPublicId) : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": absoluteUrl("/#artist"),
    name: "Swati Garg",
    jobTitle: "Artist",
    url: absoluteUrl("/"),
    ...(description && { description }),
    ...(image && { image }),
    ...(location && { homeLocation: { "@type": "Place", name: location } }),
    ...(sameAs.length > 0 && { sameAs }),
  };
}

// Listing pages (portfolio, series, exhibitions) describe a collection of the artist's work. `items` lists the entries
// on the page, so search engines can read the collection as a list.
export function collectionJsonLd({
  name,
  description,
  path,
  items,
}: {
  name: string;
  description: string;
  path: string;
  items?: { name: string; path: string }[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: absoluteUrl(path),
    isPartOf: { "@id": absoluteUrl("/#website") },
    ...(items &&
      items.length > 0 && {
        mainEntity: {
          "@type": "ItemList",
          itemListElement: items.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.name,
            url: absoluteUrl(item.path),
          })),
        },
      }),
  };
}

// A series of works. Lists its paintings, so search engines connect each work to the series it belongs to.
export function creativeWorkSeriesJsonLd({
  title,
  description,
  slug,
  image,
  works,
}: {
  title: string;
  description?: string;
  slug: string;
  image?: string;
  works: { title: string; slug: string }[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWorkSeries",
    name: title,
    url: absoluteUrl(`/portfolio/series/${slug}`),
    ...(description && { description }),
    ...(image && { image }),
    creator: artistReference(),
    hasPart: works.map((work) => ({
      "@type": "VisualArtwork",
      name: work.title,
      url: absoluteUrl(`/artwork/${work.slug}`),
    })),
  };
}

// schema.org offer availability. Works without a status get no offer.
const OFFER_AVAILABILITY: Partial<Record<AvailabilityStatus, string>> = {
  available: "https://schema.org/InStock",
  sold: "https://schema.org/SoldOut",
};

export function visualArtworkJsonLd(artwork: {
  title: string;
  slug: string;
  description?: string;
  mediumName?: string;
  year?: number | null;
  size?: string;
  availability?: AvailabilityStatus | null;
  imagePublicIds: string[];
  series?: { title: string; slug: string; linkable: boolean };
  subjects?: string[];
}) {
  const images = artwork.imagePublicIds
    .map((publicId) => mediaImageUrl(publicId))
    .filter((url): url is string => Boolean(url));
  const availability = artwork.availability ? OFFER_AVAILABILITY[artwork.availability] : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    name: artwork.title,
    url: absoluteUrl(`/artwork/${artwork.slug}`),
    ...(images.length > 0 && { image: images }),
    ...(artwork.description && { description: artwork.description }),
    ...(artwork.mediumName && { artMedium: artwork.mediumName }),
    ...(artwork.subjects && artwork.subjects.length > 0 && { keywords: artwork.subjects.join(", ") }),
    ...(artwork.year && { dateCreated: String(artwork.year) }),
    ...(artwork.size && { size: artwork.size }),
    ...(availability && {
      offers: {
        "@type": "Offer",
        availability,
        url: absoluteUrl(`/artwork/${artwork.slug}`),
        seller: artistReference(),
      },
    }),
    creator: artistReference(),
    ...(artwork.series?.linkable && {
      isPartOf: {
        "@type": "CreativeWorkSeries",
        name: artwork.series.title,
        url: absoluteUrl(`/portfolio/series/${artwork.series.slug}`),
      },
    }),
  };
}

export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

// Exhibition dates are stored at UTC midnight (see lib/format.ts), so the UTC calendar day is the stored day.
function isoDay(date: Date | string | undefined): string | undefined {
  if (!date) return undefined;
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString().slice(0, 10);
}

export function exhibitionJsonLd(exhibition: {
  title: string;
  slug: string;
  venue: string;
  city?: string;
  country?: string;
  startDate: Date | string;
  endDate?: Date | string;
  images?: { publicId: string; alt?: string }[];
}) {
  const image = exhibition.images?.[0] ? mediaImageUrl(exhibition.images[0].publicId) : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "ExhibitionEvent",
    name: exhibition.title,
    url: absoluteUrl(`/exhibitions/${exhibition.slug}`),
    startDate: isoDay(exhibition.startDate),
    ...(isoDay(exhibition.endDate) && { endDate: isoDay(exhibition.endDate) }),
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: exhibition.venue,
      address: {
        "@type": "PostalAddress",
        ...(exhibition.city && { addressLocality: exhibition.city }),
        ...(exhibition.country && { addressCountry: exhibition.country }),
      },
    },
    ...(image && { image: [image] }),
    performer: artistReference(),
  };
}
