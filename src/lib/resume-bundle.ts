import { strToU8, zipSync } from "fflate";
import { connectToDatabase } from "@/lib/mongodb";
import { About, Artwork, Exhibition, Medium } from "@/models";
import { getSiteUrl } from "@/lib/seo";
import { buildResumeTex, resumeInputFromContent, type ResumeAbout, type ResumeExhibition } from "@/lib/resume-latex";
import { fetchResumePhoto } from "@/lib/resume-photo";

const ARTIST_NAME = "Swati Garg";

// The zip holds resume.tex and photo.jpg, ready to upload to Overleaf. It reads the About phone number, which
// public queries deliberately exclude, so it must only be called from admin-authenticated code.
export async function buildResumeBundle(): Promise<Uint8Array> {
  await connectToDatabase();
  const [about, exhibitions, mediumIds] = await Promise.all([
    About.findOne().lean<(ResumeAbout & { photo?: { publicId?: string } | null }) | null>(),
    Exhibition.find({ status: "published" }).lean<ResumeExhibition[]>(),
    Artwork.distinct("medium", { status: "published" }),
  ]);
  const mediums = await Medium.find({ _id: { $in: mediumIds } })
    .sort({ name: 1 })
    .lean<{ name: string }[]>();

  const photo = about?.photo?.publicId
    ? await fetchResumePhoto(about.photo.publicId, process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "")
    : null;
  const site = getSiteUrl();

  const tex = buildResumeTex(
    resumeInputFromContent({
      name: ARTIST_NAME,
      about,
      exhibitions,
      mediums: mediums.map((medium) => medium.name),
      websiteUrl: site.hostname === "localhost" ? undefined : site.origin,
      photoFile: photo ? "photo.jpg" : undefined,
    })
  );

  return zipSync({
    "resume.tex": strToU8(tex),
    ...(photo ? { "photo.jpg": new Uint8Array(photo) } : {}),
  });
}
