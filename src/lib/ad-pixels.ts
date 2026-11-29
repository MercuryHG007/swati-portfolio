import { META_PIXEL_ID, isAutomatedBrowser } from "@/lib/analytics";
import { readConsent } from "@/lib/consent";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

let metaLoaded = false;
// Calls made before the Meta script has loaded, such as the first artwork view, wait here and are sent on load.
const queued: unknown[][] = [];

export function canTrackAds(): boolean {
  if (typeof window === "undefined") return false;
  return META_PIXEL_ID !== "" && !isAutomatedBrowser();
}

// Every conversion checks consent at the moment it is sent, so rejecting cookies stops events on the current page too.
function send(args: unknown[]): void {
  if (!META_PIXEL_ID || readConsent() !== "granted") return;
  if (!metaLoaded) {
    queued.push(args);
    return;
  }
  window.fbq?.(...args);
}

// Called from the Meta script's onLoad. Initialises the pixel, then sends whatever was waiting for it.
export function markAdScriptLoaded(): void {
  metaLoaded = true;
  window.fbq?.("init", META_PIXEL_ID);
  window.fbq?.("track", "PageView");
  for (const args of queued.splice(0)) send(args);
}

export function trackAdPageView(): void {
  send(["track", "PageView"]);
}

export function trackAdViewContent(item: { id: string; name: string }): void {
  send(["track", "ViewContent", { content_ids: [item.id], content_name: item.name, content_type: "product" }]);
}

export function trackAdLead(): void {
  send(["track", "Lead"]);
}
