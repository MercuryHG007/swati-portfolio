import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchShareImage, shareImageFileName, shareText, shareUrl, whatsappShareHref } from "./share";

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

describe("shareImageFileName", () => {
  it("slugifies the title and takes the extension from the image type", () => {
    expect(shareImageFileName("Lotus & Moon: Study #2", "image/webp")).toBe("lotus-moon-study-2.webp");
  });

  it("falls back to a generic name when the title has no letters or digits", () => {
    expect(shareImageFileName("!!!", "image/jpeg")).toBe("artwork.jpeg");
  });
});

describe("fetchShareImage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns the image as a named File", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(new Blob(["x"], { type: "image/webp" }), { status: 200 })));
    const file = await fetchShareImage("https://media.example.com/a-w1200.webp", "Lotus");
    expect(file?.name).toBe("lotus.webp");
    expect(file?.type).toBe("image/webp");
  });

  it("returns null when the response is an error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("no", { status: 403 })));
    expect(await fetchShareImage("https://media.example.com/a.webp", "Lotus")).toBeNull();
  });

  it("returns null when the request is blocked, such as by a missing CORS policy", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    expect(await fetchShareImage("https://media.example.com/a.webp", "Lotus")).toBeNull();
  });
});
