import { describe, expect, it } from "vitest";
import { attributionFromLanding } from "./attribution";

const origin = "https://www.example.com";

describe("attributionFromLanding", () => {
  it("keeps campaign tags and click identifiers from the landing URL", () => {
    const attribution = attributionFromLanding(
      { search: "?utm_source=instagram&utm_medium=story&utm_campaign=spring&gclid=abc123", pathname: "/", origin },
      "",
    );
    expect(attribution).toEqual({
      utmSource: "instagram",
      utmMedium: "story",
      utmCampaign: "spring",
      gclid: "abc123",
      landingPage: "/?utm_source=instagram&utm_medium=story&utm_campaign=spring&gclid=abc123",
    });
  });

  it("records an external referrer without its query string", () => {
    const attribution = attributionFromLanding(
      { search: "", pathname: "/artwork/lotus", origin },
      "https://www.google.com/search?q=lotus+painting",
    );
    expect(attribution).toEqual({ referrer: "www.google.com/search", landingPage: "/artwork/lotus" });
  });

  it("ignores a referrer from the same site", () => {
    expect(attributionFromLanding({ search: "", pathname: "/about", origin }, `${origin}/portfolio`)).toBeNull();
  });

  it("returns null for a direct visit with no campaign data", () => {
    expect(attributionFromLanding({ search: "", pathname: "/", origin }, "")).toBeNull();
  });

  it("ignores a referrer that is not a valid URL", () => {
    expect(attributionFromLanding({ search: "", pathname: "/", origin }, "not a url")).toBeNull();
  });

  it("caps each value at 300 characters", () => {
    const long = "a".repeat(400);
    const attribution = attributionFromLanding({ search: `?utm_campaign=${long}`, pathname: "/", origin }, "");
    expect(attribution?.utmCampaign).toHaveLength(300);
  });
});
