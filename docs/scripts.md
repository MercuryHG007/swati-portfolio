# Scripts

Maintenance scripts live in [scripts/](../scripts/). Most read their configuration from an env file, and each file's
header comment repeats its usage.

The `.env.local` scripts run against whatever database that file points to. The `.env.prod` scripts touch production,
so run them only when you mean to.

## npm scripts

| Command | Env file | Purpose |
| --- | --- | --- |
| `npm run create-admin -- <email> <password>` | `.env.local` | Creates an admin login, or resets the password of an existing one. Use the UAT `MONGODB_URI` for a UAT login |
| `npm run seed-resume-content` | `.env.local` | Loads the artist's résumé content: mediums, About CV lists and exhibitions. Safe to re-run, because records are upserted by slug |
| `npm run resume` | `.env.local` | Builds a two-column LaTeX résumé from the About details and published exhibitions grouped by venue, then compiles `resume/resume.pdf` if `tectonic` or `pdflatex` is installed. Read-only. Set `NEXT_PUBLIC_SITE_URL` to include the website link. The output folder is git-ignored. See [LaTeX résumé](#latex-résumé) |
| `npm run backfill-image-bytes` | `.env.local` | Records the original file size on older images. Dry run by default. Add `-- --apply` to write the sizes |

## Standalone scripts

Run these with `node --env-file=<file> scripts/<name>.mjs`. Each script's header comment has its flags. Backup and
restore procedures are in [Disaster recovery](./setup/disaster-recovery.md).

| Script | Env file | Purpose |
| --- | --- | --- |
| [backup-mongo-to-r2.mjs](../scripts/backup-mongo-to-r2.mjs) | `.env.local` | Dumps, encrypts and uploads the database to the backup bucket. Needs MongoDB Database Tools on `PATH` |
| [backup-r2-to-offsite.mjs](../scripts/backup-r2-to-offsite.mjs) | `.env.prod` | Copies the newest dump or the image originals into a local folder for the off-site backup repository |
| [restore-mongo-from-r2.mjs](../scripts/restore-mongo-from-r2.mjs) | `.env.prod` | Restores an encrypted dump into a target database |
| [restore-media-from-offsite.mjs](../scripts/restore-media-from-offsite.mjs) | `.env.prod` | Restores images from the off-site copy |
| [ensure-media-canary.mjs](../scripts/ensure-media-canary.mjs) | `.env.prod` | Creates the health-check object in the media bucket. Safe to re-run |
| [probe-media-health.mjs](../scripts/probe-media-health.mjs) | `.env.local` | Checks the image store and writes the result to R2. Use `--dry-run` to print without writing or emailing |
| [warm-cache.mjs](../scripts/warm-cache.mjs) | none | Requests every sitemap URL once. Uses `SITE_URL`. See [Cache warm-up](./deployment.md#cache-warm-up) |

The scheduled backup, media probe and cache warm-up run from GitHub Actions. See
[GitHub Actions workflows](./deployment.md#github-actions-workflows).

## LaTeX résumé

Admin → About has a **Download résumé (LaTeX .zip)** button, and `npm run resume` builds the same files locally.

- **Content:** the bio is the summary under the name. The contact bar uses the contact email, the résumé-only phone
  number (never shown on the public site), the location, Instagram and the site URL. Working mediums are the mediums
  with published work. Education, awards and achievements come from the About rows.
- **Exhibitions:** published exhibitions are grouped under a bold venue heading. Venues are ordered by their newest
  show, and shows inside a venue newest first. To merge repeat shows into one line with every date, give them the same
  **Edition group** (and fill **Merged title** on one of them) in the exhibition form.
- **Compiling:** upload `resume.tex` and `photo.jpg` from the zip to Overleaf, or install
  [tectonic](https://tectonic-typesetting.github.io) and run `npm run resume` to get `resume/resume.pdf`. The template
  also works with `pdflatex`.
