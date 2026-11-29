# Architecture

A Next.js (App Router) site with a public portfolio and an authenticated admin CMS. Content lives in MongoDB,
images live in Cloudflare R2, and the app runs on Vercel.

## Stack

- **Next.js 16** (App Router, Turbopack) and **React 19**, written in TypeScript.
- **Tailwind CSS v4**. Design tokens are CSS-first, using `@theme` in [globals.css](../src/app/globals.css). There is no `tailwind.config.js`.
- **MongoDB Atlas** with **Mongoose** for content and settings.
- **Cloudflare R2** (S3-compatible, through `@aws-sdk/client-s3`) for images and backups.
- **NextAuth v5** with the Credentials provider for admin login. Passwords are hashed with bcryptjs.
- **Resend** for contact-form notifications.
- **dnd-kit** for drag-to-reorder in the admin.
- **Vitest** for unit tests and **ESLint 9** for linting.

Fonts are Inter (sans) and Space Mono (accent and mono), loaded with `next/font/google`.

## Route groups

| Group | Path | Purpose |
| --- | --- | --- |
| `(site)` | [src/app/(site)/](<../src/app/(site)/>) | Public pages. Has its own root layout with the public header and footer |
| `(admin)` | [src/app/(admin)/](<../src/app/(admin)/>) | Admin CRUD screens. Has its own root layout with no public header or footer |
| `api` | [src/app/api/](../src/app/api/) | Route handlers (see [API surface](#api-surface)) |

Public pages include Home, Portfolio (filterable by medium, series and subject), Artwork detail, Series,
Exhibitions, About, Contact, FAQ, Privacy and Copyright. Admin pages cover artworks, series, exhibitions, mediums,
subjects, the About page, FAQ, home and series settings, messages, analytics, the AI assistant and the account page.

## Auth and request routing

[src/proxy.ts](../src/proxy.ts) is the Next.js 16 `proxy` file, which replaces the older `middleware.js` convention.

- **Admin routes** (`/admin/*`) run through the NextAuth wrapper. Signed-out visitors are redirected to
  `/admin/login`. Signed-in visitors who open the login page are redirected to `/admin`.
- **Public routes** skip the auth wrapper, so they don't set session cookies.
- **Public requests** first check slug routing. Moved slugs get a redirect, and retired slugs get a 404 (see
  [src/lib/slug-routing.ts](../src/lib/slug-routing.ts)). Requests that ask for Markdown are negotiated in
  [src/lib/markdown.ts](../src/lib/markdown.ts).

Admin API routes check the session themselves (for example [api/admin/upload/sign](../src/app/api/admin/upload/sign/route.ts)).

## Data access

- [src/lib/queries.ts](../src/lib/queries.ts): published-only reads for the public site.
- [src/lib/admin-queries.ts](../src/lib/admin-queries.ts): unfiltered reads for the admin screens.
- Public reads are wrapped in `resilient()` ([src/lib/resilient-read.ts](../src/lib/resilient-read.ts)), which serves the
  content snapshot when a live read fails or comes back empty. See [Backups and snapshots](#backups-and-snapshots).

Mongoose models live in [src/models/](../src/models/). They are: Artwork, Series, SeriesSettings, Medium, Subject,
Exhibition, About, Faq, HomeSettings, ContactMessage, AdminUser, AiSuggestion, ArtworkAssistSettings,
AnalyticsSummary and SubmissionThrottle.

## Image pipeline

1. The admin asks `/api/admin/upload/sign` for a presigned URL, and the browser uploads the original straight to R2's private originals bucket.
2. `/api/admin/upload/process` reads that original, builds the WebP variants and writes them to the public media bucket.
3. The site serves variants from `NEXT_PUBLIC_MEDIA_BASE_URL`. Nothing is served from the originals bucket.
4. `/api/admin/upload/discard` cleans up an upload that was never saved.

Deleting an artwork in the admin also deletes its images from R2. For the setup steps, see [Image storage](./setup/media-storage.md).

## API surface

| Path | Purpose |
| --- | --- |
| `/api/portfolio/*` | Public JSON for artworks, a single artwork by slug, facets, mediums, subjects and series |
| `/api/markdown/*` | Markdown versions of public pages. The proxy routes requests that send `Accept: text/markdown` here |
| `/api/admin/*` | Admin-only: uploads, AI assistant suggestions, analytics summary |
| `/api/health/{db,media,snapshot}` | Health checks for the database, the media domain and the content snapshot |
| `/api/cron/content-snapshot` | Scheduled content snapshot. Requires `CRON_SECRET` |
| `/api/auth/[...nextauth]` | NextAuth endpoints |
| `/openapi.json`, `/llms.txt`, `/api-docs` | Machine-readable and human-readable API documentation |

Search and crawler files: `sitemap.ts`, `robots.txt`, and `indexnow-key.txt` (served for IndexNow verification).
The sitemap drives the [cache warm-up](./deployment.md#cache-warm-up).

## Backups and snapshots

- **Content snapshot.** `/api/cron/content-snapshot` stores the public query results in R2 at `content/<database name>/snapshot.json`.
  It is rebuilt after each admin save and daily at 20:30 UTC. Public reads fall back to it when MongoDB fails.
- **Contact spool.** If saving a contact message fails, it is encrypted and written to R2 under `contact-spool/`. The
  nightly cron moves it into the database.
- **Database backups.** A nightly workflow dumps and encrypts the database, and copies it off-site. The procedure is in
  [Disaster recovery](./setup/disaster-recovery.md).

## Analytics

The public site loads GA4 and the Meta Pixel only when their IDs are set, and both respect cookie consent. The admin
analytics pages read the GA4 Data API through [src/lib/analytics.ts](../src/lib/analytics.ts). See [GA4](./setup/ga4.md)
and [Meta Pixel](./setup/meta-pixel.md).
