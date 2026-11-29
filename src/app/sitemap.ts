import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/lib/queries";
import { absoluteUrl, isIndexableDeployment, mediaImageUrl } from "@/lib/seo";

// Rendered per request so newly published works appear without a redeploy.
export const dynamic = "force-dynamic";

const STATIC_PATHS = ["/", "/about", "/faq", "/portfolio", "/series", "/exhibitions", "/contact"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Preview and UAT deployments list nothing, matching their noindex and disallow-all robots rules.
  if (!isIndexableDeployment()) return [];

  const { artworks, series, exhibitions } = await getSitemapEntries();
  return [
    ...STATIC_PATHS.map((path) => ({ url: absoluteUrl(path) })),
    ...artworks.map((artwork) => ({
      url: absoluteUrl(`/artwork/${artwork.slug}`),
      lastModified: artwork.updatedAt,
      // Image URLs let Google Images index each work; the sitemap spec requires absolute URLs.
      images: (artwork.images ?? [])
        .map((image) => mediaImageUrl(image.publicId))
        .filter((url): url is string => Boolean(url)),
    })),
    ...series.map((item) => ({
      url: absoluteUrl(`/portfolio/series/${item.slug}`),
      lastModified: item.updatedAt,
    })),
    ...exhibitions.map((exhibition) => ({
      url: absoluteUrl(`/exhibitions/${exhibition.slug}`),
      lastModified: exhibition.updatedAt,
    })),
  ];
}
