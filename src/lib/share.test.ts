import { describe, expect, it } from "vitest";
import { shareText, shareUrl, whatsappShareHref } from "./share";

describe("shareUrl", () => {
  it("tags the canonical page with its share channel and content type", () => {
    expect(shareUrl("https://www.example.com/artwork/lotus-3", "whatsapp", "artwork")).toBe(
      "https://www.example.com/artwork/lotus-3?utm_source=whatsapp&utm_medium=share&utm_campaign=artwork_share",
    );
  });

  it("drops the visitor's own query string and hash, so their campaign is not passed on", () => {
    const url = shareUrl(
      "https://www.example.com/portfolio/series/crane?utm_source=instagram&gclid=abc#top",
      "copy",
      "series",
    );
    expect(url).toBe("https://www.example.com/portfolio/series/crane?utm_source=copy&utm_medium=share&utm_campaign=series_share");
  });
});

describe("whatsappShareHref", () => {
  it("encodes the message and the tagged link into one wa.me text parameter", () => {
    const href = whatsappShareHref(shareText("Lotus"), "https://www.example.com/artwork/lotus?utm_source=whatsapp");
    expect(href.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(href.slice("https://wa.me/?text=".length))).toBe(
      'See "Lotus" by Swati Garg\nhttps://www.example.com/artwork/lotus?utm_source=whatsapp',
    );
  });
});
