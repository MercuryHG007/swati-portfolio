# Development

## Prerequisites

- **Node.js 20.9 or newer**, which is the minimum for Next.js 16. The GitHub workflows use Node 22.
- npm, and a MongoDB Atlas database. See [MongoDB](./setup/mongodb.md).
- Image storage is optional for day-to-day UI work, but uploads need R2. See [Image storage](./setup/media-storage.md).

## First run

```bash
npm install
cp .env.local.example .env.local   # fill in the values; see environment-variables.md
npm run create-admin -- <email> <password>
npm run dev
```

- Public site: [http://localhost:3000](http://localhost:3000)
- Admin: [http://localhost:3000/admin/login](http://localhost:3000/admin/login)

Use a separate local database (for example `swati_portfolio_dev`) so local work doesn't reach UAT.
See [Production, UAT and local values](./setup/README.md#production-uat-and-local-values).

Every variable is listed in [Environment variables](./setup/environment-variables.md). Only set the optional ones
you need. Features such as the contact form, GA4 and the AI assistant switch off cleanly when their variables are blank.

## Common commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the Next.js dev server with Turbopack on port 3000 |
| `npm run build` | Production build |
| `npm run start` | Serves the last production build |
| `npm run lint` | Runs ESLint |
| `npm test` | Runs the Vitest suite once (`vitest run`) |

The maintenance scripts (admin creation, seeding, backups, restores and checks) are in [Scripts](./scripts.md).

## Tests

Unit tests sit next to the code they cover, as `*.test.ts` files (for example in `src/lib/`). Run them with `npm test`.
Configuration is in [vitest.config.mts](../vitest.config.mts).

## Before opening a change

Run `npm run lint`, `npm test` and `npm run build`. The build also type-checks the project.

## Code conventions

- Path alias: `@/` points to `src/`.
- Tailwind v4 tokens live in `src/app/globals.css` (`@theme`). Don't add a `tailwind.config.js`.
- Next.js 16 changed several conventions (for example `proxy.ts` replaces `middleware.ts`). Check the bundled guides in
  `node_modules/next/dist/docs/` before relying on older examples.
- Secrets go in `.env.local` only. Never commit them.
