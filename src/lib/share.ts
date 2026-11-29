export type ShareChannel = "native" | "whatsapp" | "copy";
export type ShareContentType = "artwork" | "series" | "exhibition";

// Shared links point at the canonical page and carry their own tags. A visitor's campaign parameters are dropped,
// so the people who open a shared link are credited to the share and not to whatever campaign the sharer came from.
// The channel is the source (e.g. "whatsapp") and "share" is the medium, so each channel shows up as its own source.
export function shareUrl(canonicalUrl: string, channel: ShareChannel, contentType: ShareContentType): string {
  const url = new URL(canonicalUrl);
  url.search = "";
  url.hash = "";
  url.searchParams.set("utm_source", channel);
  url.searchParams.set("utm_medium", "share");
  url.searchParams.set("utm_campaign", `${contentType}_share`);
  return url.toString();
}

export function shareText(title: string): string {
  return `See "${title}" by Swati Garg`;
}

export function whatsappShareHref(text: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
}

// Slugifies the title, so the file name has no spaces or punctuation that could confuse receiving apps.
export function shareImageFileName(title: string, mimeType: string): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const extension = mimeType.split("/")[1]?.split("+")[0] || "jpg";
  return `${slug || "artwork"}.${extension}`;
}

// Returns the image as a File for the native share sheet, or null when it can't be fetched (for example when the
// media bucket has no CORS policy). Callers fall back to sharing the link alone.
export async function fetchShareImage(imageUrl: string, title: string): Promise<File | null> {
  try {
    // cache: "reload" skips a copy the <img> element cached without CORS headers, which a CORS fetch can't use.
    const response = await fetch(imageUrl, { mode: "cors", cache: "reload", credentials: "omit" });
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!blob.type.startsWith("image/")) return null;
    return new File([blob], shareImageFileName(title, blob.type), { type: blob.type });
  } catch {
    return null;
  }
}
