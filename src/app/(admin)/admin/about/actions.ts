"use server";

import { revalidatePath } from "next/cache";
import { scheduleSnapshotRefresh } from "@/lib/content-snapshot";
import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/require-admin";
import { notifyIndexNow } from "@/lib/indexnow";
import { connectToDatabase } from "@/lib/mongodb";
import { About } from "@/models";
import { destroyMediaAssets, removedPublicIds } from "@/lib/media-cleanup";
import { readCvRows, readSingleImage } from "@/lib/form-fields";

// Only fields the form actually submitted are written. A missing field means "leave it as it is",
// not "empty it" (see lib/form-fields.ts).
export async function updateAbout(formData: FormData) {
  await requireAdminSession();

  const text = (name: string) => (formData.has(name) ? String(formData.get(name) ?? "").trim() : undefined);
  const photo = readSingleImage(formData, "photo");
  const footerLogo = readSingleImage(formData, "footerLogo");
  const publicCollections = formData.has("publicCollections")
    ? String(formData.get("publicCollections") ?? "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
    : undefined;

  const candidates: Record<string, unknown> = {
    bio: text("bio"),
    statement: text("statement"),
    tagline: text("tagline"),
    location: text("location"),
    resumeUrl: text("resumeUrl"),
    contactEmail: text("contactEmail"),
    phone: text("phone"),
    "socials.instagram": text("instagram"),
    "socials.facebook": text("facebook"),
    "socials.linkedin": text("linkedin"),
    "socials.youtube": text("youtube"),
    photo,
    footerLogo,
    education: readCvRows(formData, "education"),
    awards: readCvRows(formData, "awards"),
    achievements: readCvRows(formData, "achievements"),
    publicCollections,
  };
  const update = Object.fromEntries(Object.entries(candidates).filter(([, value]) => value !== undefined));

  await connectToDatabase();
  const previous = await About.findOneAndUpdate({}, update, { upsert: true }).lean<{
    photo?: { publicId: string } | null;
    footerLogo?: { publicId: string } | null;
  }>();

  // An image the form didn't submit keeps its stored value, so it is never counted as removed.
  const finalPhoto = photo !== undefined ? photo : previous?.photo;
  const finalFooterLogo = footerLogo !== undefined ? footerLogo : previous?.footerLogo;
  await destroyMediaAssets(
    removedPublicIds([previous?.photo, previous?.footerLogo], [finalPhoto, finalFooterLogo])
  );

  scheduleSnapshotRefresh();
  revalidatePath("/", "layout");
  notifyIndexNow(["/", "/about"]);
  redirect("/admin/about?saved=1");
}
