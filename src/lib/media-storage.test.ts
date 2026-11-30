import { describe, expect, it } from "vitest";
import { LOGO_FOLDER, LOGO_VARIANT_QUALITY, VARIANT_QUALITY, variantQualityFor } from "./media-storage";

describe("variantQualityFor", () => {
  it("encodes footer logo uploads at the lower logo quality", () => {
    expect(variantQualityFor(`${LOGO_FOLDER}/3f2a9c1e-0000-4000-8000-000000000000`)).toBe(LOGO_VARIANT_QUALITY);
  });

  it("keeps the standard quality for artwork and other uploads", () => {
    expect(variantQualityFor("swati-portfolio/artworks/3f2a9c1e")).toBe(VARIANT_QUALITY);
    expect(variantQualityFor("swati-portfolio/about/photo/3f2a9c1e")).toBe(VARIANT_QUALITY);
  });

  it("does not treat a folder that only shares the logo prefix as a logo", () => {
    expect(variantQualityFor(`${LOGO_FOLDER}-old/3f2a9c1e`)).toBe(VARIANT_QUALITY);
  });

  it("uses a lower quality for logos than for standard variants", () => {
    expect(LOGO_VARIANT_QUALITY).toBeLessThan(VARIANT_QUALITY);
  });
});
