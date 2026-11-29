# Deployment

The app is deployed to Vercel. Production and UAT run from the same code with separate data, so set each variable for the
environment it belongs to. See [Production, UAT and local values](./setup/README.md#production-uat-and-local-values).

## Vercel

1. Import the repository into a Vercel project.
2. Set the variables from [Environment variables](./setup/environment-variables.md) under **Production** and **Preview**.
   Don't set `NEXTAUTH_URL` on Vercel. The app trusts the request host there.
3. Deploy. Each successful production deployment triggers the cache warm-up below.

The scheduled content snapshot is defined in [vercel.json](../vercel.json). Vercel Cron calls
`/api/cron/content-snapshot` every day at 20:30 UTC and sends `CRON_SECRET` with each request, so set the same value in Vercel.

## Cache warm-up

Artwork, series and exhibition pages are cached after their first visit, so the first visitor after each deploy
waits for a render. [warm-cache.yml](../.github/workflows/warm-cache.yml) runs after each production deployment and
requests every URL in the sitemap once, using [warm-cache.mjs](../scripts/warm-cache.mjs).

- The workflow starts when Vercel reports a successful production deployment to GitHub. If your deployments don't
  show up as GitHub deployments, run it by hand from Actions → Warm cache → Run workflow.
- Set the `SITE_URL` repository variable only if the production host changes. It defaults to
  `https://www.artistswatigarg.com`.
- A red run means at least one page did not return 200. The log lists each URL and its status.

## GitHub Actions workflows

All workflows live in [.github/workflows/](../.github/workflows/). Cron times are in UTC. Each one can also be run
by hand from the Actions tab with **Run workflow**.

| Workflow | Schedule | What it does | Details |
| --- | --- | --- | --- |
| [Warm cache](../.github/workflows/warm-cache.yml) | After each production deployment | Requests every sitemap URL once | [Cache warm-up](#cache-warm-up) |
| [Media health](../.github/workflows/media-health.yml) | Every 15 minutes | Checks the image store through the media domain and emails `ALERT_EMAIL` when checks keep failing | [Disaster recovery](./setup/disaster-recovery.md#checking-health) |
| [Disaster recovery](../.github/workflows/disaster-recovery.yml) | Daily at 20:15 UTC | Takes an encrypted database backup when content has changed, and copies it off-site | [Disaster recovery](./setup/disaster-recovery.md) |

The workflows read their values from GitHub Actions secrets (and the `SITE_URL` repository variable). The names
match the app variables in [Environment variables](./setup/environment-variables.md#scripts-and-ci-only).
