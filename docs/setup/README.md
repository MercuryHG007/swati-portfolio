# Setup guides

Step-by-step instructions for configuring the external services this app depends on.
Each guide lists the accounts to create, the values to copy, and where each value goes.
The guide index is in the [documentation index](../README.md#setup-guides), and every variable is listed in
[Environment variables](./environment-variables.md).

Set up in this order: MongoDB, then image storage (R2), then Resend, GA4 and Gemini. Pages that read content need
MongoDB, images need the media domain, and the admin can't sign in until a first admin exists.

## Required app variables (NextAuth)

These aren't tied to a single service. They sign admin login sessions.

| Variable | Notes |
| --- | --- |
| `NEXTAUTH_SECRET` | Random string used to sign sessions. Generate one with `openssl rand -base64 32`. Changing it signs out every admin |
| `NEXTAUTH_URL` | `http://localhost:3000` for local development. Not needed on Vercel, because the app trusts the request host there |

Set them in `.env.local` for local work, and in Vercel for production. Use a different
`NEXTAUTH_SECRET` for production than for local development.

## Search indexing variables (Bing)

| Variable | Production | UAT and local |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://www.artistswatigarg.com`, with the `www` host you want indexed | blank. Previews then point canonicals at the production domain |
| `INDEXNOW_KEY` | a random 8 to 128 character string of letters, digits and hyphens. Generate one with `openssl rand -hex 16` | blank. Only the live deployment submits URLs |

`NEXT_PUBLIC_SITE_URL` pins the host used for canonical links, the sitemap and `robots.txt`. `INDEXNOW_KEY` is served
publicly at `/indexnow-key.txt` on purpose, so Bing can verify the site owns the URLs it is told about.

## Production, UAT and local values

Production and UAT run from the same code but must not share data or analytics. Set each value below
for the environment shown. Vercel's **Production** and **Preview** rows are the two columns that matter.

| Variable | Production | UAT (Vercel Preview) | Local (`.env.local`) |
| --- | --- | --- | --- |
| `MONGODB_URI` | database `swati_portfolio_prod` | database `swati_portfolio` | `swati_portfolio` (shared with UAT) |
| `NEXTAUTH_SECRET` | production secret | separate secret | separate secret |
| `NEXTAUTH_URL` | not set | not set | `http://localhost:3000` |
| `NEXT_PUBLIC_MEDIA_BASE_URL`, `R2_MEDIA_BUCKET`, `R2_ORIGINALS_BUCKET` | production media domain and buckets | UAT media domain and buckets | UAT buckets (see [Image storage](./media-storage.md)) |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | production `G-…` | UAT `G-…` | blank |
| `GA4_PROPERTY_ID` | production property | UAT property | UAT property |
| `GA4_CLIENT_EMAIL`, `GA4_PRIVATE_KEY` | same service account | same | same |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | production token | blank | set for restore drills only |
| `R2_BACKUP_BUCKET` | `swati-backups` | blank | blank (pass on the command line for restore drills) |
| `BACKUP_ENCRYPTION_KEY`, `CRON_SECRET` | production values (the key also encrypts contact messages spooled during an outage) | not needed | not needed |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | production widget | UAT widget | blank |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | same | same | same |
| `CONTACT_TO_EMAIL` | your inbox | a test inbox | a test inbox |
| `GEMINI_API_KEY` | same | same | same |

Why these differ:
- UAT edits must not change live data, so UAT has its own database.
- Deleting in the admin also deletes the image from R2. UAT needs its own buckets, or deleting a UAT image would remove
  the production copy.
- UAT form tests shouldn't email your real inbox.
- Local development should not count in GA4 or use production services.
- Local and UAT share `swati_portfolio`, so local edits show up in UAT. Use `swati_portfolio_dev`
  in `.env.local` to keep them apart.

Create a UAT admin login with the UAT `MONGODB_URI`, following [MongoDB, Part 6](./mongodb.md#part-6-create-the-first-admin-login).

