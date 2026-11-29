"use client";

import type { ComponentProps, MouseEvent } from "react";
import { TextLink } from "@/components/text-link/text-link";
import { trackEvent } from "@/lib/analytics";

type TrackTextLinkProps = ComponentProps<typeof TextLink> & {
  event: string;
  params?: Record<string, unknown>;
};

// A TextLink that reports its click. Server components can't attach onClick, so the wrapper is a client component.
export function TrackTextLink({ event, params, onClick, ...props }: TrackTextLinkProps) {
  function handleClick(click: MouseEvent<HTMLAnchorElement>) {
    onClick?.(click);
    trackEvent(event, params);
  }

  return <TextLink {...props} onClick={handleClick} />;
}
