// Fetches the About photo and crops it to a square JPEG for the résumé's circular frame. Alias-free so
// scripts/build-resume.mjs can import it directly under Node.
import sharp from "sharp";

const PHOTO_WIDTH = 960;
const PHOTO_SIZE = 700;

export async function fetchResumePhoto(publicId: string, mediaBaseUrl: string): Promise<Buffer | null> {
  const base = mediaBaseUrl.replace(/\/$/, "");
  if (!base || !publicId) return null;
  try {
    const response = await fetch(`${base}/${publicId}-w${PHOTO_WIDTH}.webp`);
    if (!response.ok) return null;
    const input = Buffer.from(await response.arrayBuffer());
    return await sharp(input)
      .rotate()
      .resize(PHOTO_SIZE, PHOTO_SIZE, { fit: "cover", position: "attention" })
      .jpeg({ quality: 88 })
      .toBuffer();
  } catch {
    return null;
  }
}
