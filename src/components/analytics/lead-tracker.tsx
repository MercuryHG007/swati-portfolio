"use client";

import { useEffect } from "react";
import { trackAdLead } from "@/lib/ad-pixels";
import { trackEvent } from "@/lib/analytics";
import { trackOnce } from "@/lib/track-once";

// The thank-you URL carries a per-enquiry id, so reloading that page doesn't count the enquiry again.
export function LeadTracker({ leadId }: { leadId: string }) {
  useEffect(() => {
    trackOnce(`lead:${leadId}`, () => {
      trackEvent("generate_lead", { lead_source: "contact_form" });
      trackAdLead();
    });
  }, [leadId]);

  return null;
}
