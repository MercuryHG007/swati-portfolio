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
