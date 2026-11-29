# Environment variables

The complete reference for every variable the app and its scripts read. Set local values in `.env.local`
(copy from [.env.local.example](../../.env.local.example)) and production values in the Vercel project. For
which value to use in each environment, see [Production, UAT and local values](./README.md#production-uat-and-local-values).

Variables that begin with `NEXT_PUBLIC_` are copied into the browser build. They are public, and changing one needs a redeploy.
Secrets (private keys, API keys, tokens) go only in `.env.local` locally and in the Vercel dashboard for production.
Never commit them, and never paste them into chat or issues.

## Needed to run the site and admin

| Variable | Scope | Notes | Guide |
| --- | --- | --- | --- |
| `MONGODB_URI` | server | MongoDB Atlas connection string. Pages that read content need it | [MongoDB](./mongodb.md) |
| `NEXTAUTH_SECRET` | server | Signs admin sessions. Generate with `openssl rand -base64 32`. Changing it signs out every admin | [Setup overview](./README.md#required-app-variables-nextauth) |
| `NEXTAUTH_URL` | server | `http://localhost:3000` for local development. Not needed on Vercel, which trusts the request host | [Setup overview](./README.md#required-app-variables-nextauth) |

## Images (needed for uploads and image delivery)

| Variable | Scope | Notes | Guide |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_MEDIA_BASE_URL` | public | Public media domain, for example `https://media.<your domain>`. Images are served from its R2 variants | [Image storage](./media-storage.md) |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | server | R2 API token. Without them, uploads and the media health check fail | [Image storage](./media-storage.md) |
| `R2_ORIGINALS_BUCKET` | server | Private bucket for uploaded originals | [Image storage](./media-storage.md) |
| `R2_MEDIA_BUCKET` | server | Public bucket for WebP variants | [Image storage](./media-storage.md) |

## Search indexing (optional)

| Variable | Scope | Notes | Guide |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | public | Host used for canonical links, the sitemap and `robots.txt`. Blank outside production | [Setup overview](./README.md#search-indexing-variables-bing) |
| `INDEXNOW_KEY` | public | IndexNow key, served at `/indexnow-key.txt`. Blank outside production | [Setup overview](./README.md#search-indexing-variables-bing) |

## Contact form

| Variable | Scope | Notes | Guide |
| --- | --- | --- | --- |
| `RESEND_API_KEY` | server | Resend API key. Without it, contact messages still save to MongoDB and no email is sent | [Resend](./resend.md) |
| `CONTACT_TO_EMAIL` | server | Inbox that receives contact message notifications | [Resend](./resend.md) |
| `RESEND_FROM_EMAIL` | server | Sender address. Defaults to Resend's sandbox sender until a domain is verified | [Resend](./resend.md) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | public | Turnstile widget site key. Set together with the secret key, or neither | [Turnstile](./turnstile.md) |
| `TURNSTILE_SECRET_KEY` | server | Turnstile secret key | [Turnstile](./turnstile.md) |

## Analytics and tracking

| Variable | Scope | Notes | Guide |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | public | GA4 measurement ID (`G-…`). Loads gtag on the public site only | [GA4](./ga4.md) |
| `GA4_PROPERTY_ID` | server | GA4 property used by `/admin/analytics` | [GA4](./ga4.md) |
| `GA4_CLIENT_EMAIL`, `GA4_PRIVATE_KEY` | server | Read-only service account for the GA4 Data API. Keep the key on one line with literal `\n` for newlines | [GA4](./ga4.md) |
| `NEXT_PUBLIC_META_PIXEL_ID` | public | Meta Pixel ID. The script loads only after the visitor accepts cookies. Blank keeps it off | [Meta Pixel](./meta-pixel.md) |

## AI assistant (optional)

| Variable | Scope | Notes | Guide |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | server | Enables the "Suggest details with AI" buttons on the artwork and series forms | [Gemini](./gemini.md) |
| `GEMINI_ARTWORK_MODELS` | server | Comma-separated model IDs to try in order. The order can be changed at `/admin/ai-assistant` without a redeploy, and that setting takes priority. Defaults to `gemini-3.7-flash,gemini-3.1-flash-lite` | [Gemini](./gemini.md) |

## Backups and monitoring (optional)

| Variable | Scope | Notes | Guide |
| --- | --- | --- | --- |
| `R2_BACKUP_BUCKET` | server | Private bucket for content snapshots and encrypted database backups | [Disaster recovery](./disaster-recovery.md) |
| `BACKUP_ENCRYPTION_KEY` | server | Encrypts database backups and contact messages spooled during an outage. Keep a copy outside this repo and outside the database | [Disaster recovery](./disaster-recovery.md) |
| `CRON_SECRET` | server | Vercel Cron sends this to `/api/cron/content-snapshot`. Set the same value in Vercel | [Disaster recovery](./disaster-recovery.md) |

## Scripts and CI only

These are read by scripts or GitHub Actions. They are not needed by the running app.

| Variable | Where it's set | Notes |
| --- | --- | --- |
| `SITE_URL` | Shell, or the `SITE_URL` repository variable | Site that [warm-cache.mjs](../../scripts/warm-cache.mjs) warms. Defaults to `https://www.artistswatigarg.com` |
| `ALERT_EMAIL` | GitHub Actions secret | Recipient for media-health alerts from [probe-media-health.mjs](../../scripts/probe-media-health.mjs) |
| `MONGODB_URI`, `BACKUP_ENCRYPTION_KEY`, `R2_*`, `RESEND_*`, `NEXT_PUBLIC_MEDIA_BASE_URL` | GitHub Actions secrets | Same names as above. Used by the [GitHub workflows](../deployment.md#github-actions-workflows) |
| `BACKUP_REPO_TOKEN` | GitHub Actions secret | Token used to commit off-site backups to the private backup repository |

## Set automatically by the platform

Vercel sets `VERCEL_ENV`, `VERCEL_URL`, `VERCEL_PROJECT_PRODUCTION_URL` and `VERCEL_GIT_COMMIT_REF`. Don't set these yourself.
