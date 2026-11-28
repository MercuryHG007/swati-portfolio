import { LEAD_SOURCE_FIELDS, type LeadAttribution } from "@/lib/lead-source";

const STORAGE_KEY = "swati:attribution";
const LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

interface StoredAttribution extends LeadAttribution {
  capturedAt: number;
}

const MAX_VALUE_LENGTH = 300;

const CAMPAIGN_PARAMS = {
  utm_source: "utmSource",
  utm_medium: "utmMedium",
  utm_campaign: "utmCampaign",
  utm_term: "utmTerm",
  utm_content: "utmContent",
  gclid: "gclid",
  fbclid: "fbclid",
} as const;

// Campaign data for the page a visit starts on. Takes plain values, so it can be tested without a browser.
export function attributionFromLanding(
  page: { search: string; pathname: string; origin: string },
  referrer: string,
): LeadAttribution | null {
  const params = new URLSearchParams(page.search);
  const attribution: LeadAttribution = {};
  for (const [param, field] of Object.entries(CAMPAIGN_PARAMS)) {
    const value = params.get(param)?.trim();
    if (value) attribution[field] = value.slice(0, MAX_VALUE_LENGTH);
  }

  const external = externalReferrer(referrer, page.origin);
  if (external) attribution.referrer = external;

  if (!Object.keys(attribution).length) return null;
  attribution.landingPage = `${page.pathname}${page.search}`.slice(0, MAX_VALUE_LENGTH);
  return attribution;
}

function externalReferrer(referrer: string, origin: string): string | undefined {
  if (!referrer) return undefined;
  try {
    const url = new URL(referrer);
    if (url.origin === origin) return undefined;
    return `${url.hostname}${url.pathname}`.slice(0, MAX_VALUE_LENGTH);
  } catch {
    return undefined;
  }
}

function readStored(now: number): StoredAttribution | null {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as StoredAttribution | null;
    if (!stored || typeof stored.capturedAt !== "number" || now - stored.capturedAt > LIFETIME_MS) return null;
    return stored;
  } catch {
    return null;
  }
}

// The first page of a visit is read once and kept in memory, not in storage, until the visitor makes a choice.
// Someone who lands on a campaign link and accepts cookies a few pages later still keeps that campaign.
let landing: LeadAttribution | null = null;
let landingRead = false;

function currentPageAttribution(): LeadAttribution | null {
  return attributionFromLanding(
    { search: window.location.search, pathname: window.location.pathname, origin: window.location.origin },
    document.referrer,
  );
}

export function rememberLanding(): void {
  if (typeof window === "undefined" || landingRead) return;
  landingRead = true;
  landing = currentPageAttribution();
}

export function forgetLanding(): void {
  landing = null;
  landingRead = false;
}

// First touch wins: the first visit that arrives with a campaign or external referrer is kept for 30 days.
export function captureAttribution(now = Date.now()): void {
  if (typeof window === "undefined" || readStored(now)) return;

  const attribution = landingRead ? landing : currentPageAttribution();
  if (!attribution) return;
  try {
    const stored: StoredAttribution = { ...attribution, capturedAt: now };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch {
    // Storage is unavailable in some private browsing modes; attribution is optional.
  }
}

export function clearAttribution(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}

export function readAttribution(now = Date.now()): LeadAttribution | null {
  if (typeof window === "undefined") return null;
  const stored = readStored(now);
  if (!stored) return null;
  const attribution: LeadAttribution = {};
  for (const field of LEAD_SOURCE_FIELDS) {
    const value = stored[field];
    if (value) attribution[field] = value;
  }
  return Object.keys(attribution).length ? attribution : null;
}
