# Swati Garg — Watercolor Artist Portfolio

The website and admin CMS for watercolor and mixed-media artist Swati Garg. Visitors can browse the artwork,
series, exhibitions and biography, and get in touch through a contact form. The artist manages all of it from a private admin area.

## Features

**Public site**
- Artwork portfolio, filterable by medium, series and subject
- Series, exhibitions, About, FAQ, and a contact form with optional captcha and email notifications

**Admin**
- Manage artworks, series, exhibitions, mediums, subjects, the About page, FAQ and homepage content
- Upload images, which are stored as originals and served as optimised WebP variants
- Read contact messages and view site analytics
- Optional AI-assisted descriptions for artworks and series

## Stack

- Next.js 16 (App Router) with React 19 and TypeScript
- Tailwind CSS v4
- MongoDB Atlas with Mongoose
- Cloudflare R2 for images and backups
- NextAuth v5 for admin login
- Resend for email
- Vercel for hosting

See [docs/architecture.md](docs/architecture.md) for details.

## Getting started

```bash
npm install
cp .env.local.example .env.local   # then fill in the values
npm run dev
```

- Public site: [http://localhost:3000](http://localhost:3000)
- Admin: [http://localhost:3000/admin/login](http://localhost:3000/admin/login). Create a login first with
  `npm run create-admin -- <email> <password>`

A MongoDB database is needed for content and admin login. The full setup, including services and variables, is in [docs/development.md](docs/development.md).

## Documentation

All guides are indexed in [docs/README.md](docs/README.md).

## Copyright

Copyright 2026 Swati Garg and Harshit Garg. All rights reserved. The repository is public for transparency and
portfolio purposes. Viewing or forking it does not grant permission to use its contents. See [LICENSE](LICENSE)
and [OWNERSHIP.md](OWNERSHIP.md).

