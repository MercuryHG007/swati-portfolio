"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { canTrackAds, markAdScriptLoaded, trackAdPageView, trackAdViewContent } from "@/lib/ad-pixels";
import { readConsent, subscribeConsent } from "@/lib/consent";

const noopSubscribe = () => () => {};

// The Meta Pixel loads only after the visitor accepts cookies, and only when its ID is set.
export function AdPixels() {
  const trackable = useSyncExternalStore(noopSubscribe, canTrackAds, () => false);
  const consent = useSyncExternalStore(subscribeConsent, readConsent, () => null);
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (lastPath.current === null) {
      lastPath.current = pathname;
      return;
    }
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    trackAdPageView();
  }, [pathname]);

  if (!trackable || consent !== "granted") return null;

  return (
    <Script
      src="https://connect.facebook.net/en_US/fbevents.js"
      strategy="afterInteractive"
      onLoad={() => markAdScriptLoaded()}
    />
  );
}

// Reports an artwork view to the ad pixels once per mount, so React Strict Mode's double effect doesn't count twice.
export function AdViewContent({ id, name }: { id: string; name: string }) {
  const lastSent = useRef<string | null>(null);

  useEffect(() => {
    if (lastSent.current === id) return;
    lastSent.current = id;
    trackAdViewContent({ id, name });
  }, [id, name]);

  return null;
}
