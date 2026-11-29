# Documentation

| Document | Read it when you need to |
| --- | --- |
| [Development](./development.md) | Set up a local copy, run the dev server, run tests and lint |
| [Architecture](./architecture.md) | Understand the routes, admin auth, data access, image pipeline and API |
| [Environment variables](./setup/environment-variables.md) | Look up what a variable does and whether it's required |
| [Deployment](./deployment.md) | Deploy to Vercel, check the cron jobs and GitHub workflows, warm the cache |
| [Scripts](./scripts.md) | Create an admin, seed content, back up, restore, or check image health |

## Setup guides

Step-by-step instructions for each external service. Start with [Setup overview](./setup/README.md).

| Guide | Covers |
| --- | --- |
| [MongoDB Atlas](./setup/mongodb.md) | Database, `MONGODB_URI`, first admin login. **Required** |
| [Image storage (R2)](./setup/media-storage.md) | Image buckets, the public media domain, upload CORS, and the health canary. **Required** |
| [Resend](./setup/resend.md) | Contact-form email notifications. Optional |
| [Google Analytics 4](./setup/ga4.md) | Website tracking, the admin analytics page, and the contact-form lead source. Optional |
| [Meta Pixel](./setup/meta-pixel.md) | Meta Pixel for artwork views and contact messages, loaded only after consent. Optional |
| [Gemini](./setup/gemini.md) | The AI artwork assistant on the admin artwork form. Optional |
| [Cloudflare Turnstile](./setup/turnstile.md) | Captcha on the contact form. Optional, but enable it in production |
| [Disaster recovery](./setup/disaster-recovery.md) | Content snapshot, nightly backups, contact-message spool, media health monitoring, restore steps. Optional, recommended for production |

Set up in this order, starting with MongoDB, as described in the [setup overview](./setup/README.md).
