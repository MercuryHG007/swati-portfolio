// Builds the LaTeX résumé from the live site content (About details, published exhibitions grouped by venue) and
// compiles it to a PDF when tectonic or pdflatex is installed. Reads the database only; nothing is written to it.
//   node --env-file=.env.local scripts/build-resume.mjs
// Output goes to resume/ (git-ignored, it holds personal contact details).
import { spawnSync } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { buildResumeTex, resumeInputFromContent } from "../src/lib/resume-latex.ts";
import { fetchResumePhoto } from "../src/lib/resume-photo.ts";

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error("Missing MONGODB_URI (did you forget --env-file=.env.local?)");
  process.exit(1);
}

const outDir = fileURLToPath(new URL("../resume/", import.meta.url));
const ARTIST_NAME = "Swati Garg";

await mongoose.connect(MONGODB_URI);
try {
  const db = mongoose.connection.db;
  const about = await db.collection("abouts").findOne({});
  const exhibitions = await db.collection("exhibitions").find({ status: "published" }).toArray();
  const mediumIds = await db.collection("artworks").distinct("medium", { status: "published" });
  const mediums = await db
    // Mongoose pluralizes the Medium model to "media".
    .collection("media")
    .find({ _id: { $in: mediumIds } })
    .sort({ name: 1 })
    .toArray();

  if (!about) console.warn("No About document found; the résumé will only list exhibitions.");

  if (!process.env.NEXT_PUBLIC_SITE_URL?.trim()) {
    console.warn("NEXT_PUBLIC_SITE_URL is not set; the website link is left out of the contact bar.");
  }

  await mkdir(outDir, { recursive: true });
  await rm(`${outDir}photo.jpg`, { force: true });
  let photoFile;
  if (about?.photo?.publicId) {
    const photo = await fetchResumePhoto(about.photo.publicId, process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "");
    if (photo) {
      await writeFile(`${outDir}photo.jpg`, photo);
      photoFile = "photo.jpg";
    } else {
      console.warn("Could not fetch the About photo; building without it.");
    }
  }

  const tex = buildResumeTex(
    resumeInputFromContent({
      name: ARTIST_NAME,
      about,
      exhibitions,
      mediums: mediums.map((medium) => medium.name),
      websiteUrl: process.env.NEXT_PUBLIC_SITE_URL?.trim() || undefined,
      photoFile,
    })
  );
  await writeFile(`${outDir}resume.tex`, tex);
  console.log(`Wrote ${outDir}resume.tex (${exhibitions.length} published exhibitions).`);
} finally {
  await mongoose.disconnect();
}

function run(command, args) {
  return spawnSync(command, args, { cwd: outDir, stdio: "inherit" });
}

const available = (command) => spawnSync(command, ["--version"], { stdio: "ignore" }).status === 0;

if (available("tectonic")) {
  const result = run("tectonic", ["resume.tex"]);
  process.exit(result.status ?? 1);
} else if (available("pdflatex")) {
  // Two passes so "Page X of Y" resolves.
  const first = run("pdflatex", ["-interaction=nonstopmode", "-halt-on-error", "resume.tex"]);
  const second = first.status === 0 ? run("pdflatex", ["-interaction=nonstopmode", "-halt-on-error", "resume.tex"]) : first;
  process.exit(second.status ?? 1);
} else {
  console.log(
    "No LaTeX engine found. Install tectonic (https://tectonic-typesetting.github.io) or upload resume/resume.tex and resume/photo.jpg to Overleaf."
  );
}
