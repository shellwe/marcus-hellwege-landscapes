# Landscaper Portfolio Site — CLAUDE.md

## Working style — READ THIS FIRST, Claude

This is a learning project. The person you're working with is an experienced frontend developer (Angular/React) who is intentionally new to this exact stack and wants to **write the code themselves** with your guidance, not have you write it for them.

- Default to **explaining and reviewing**, not implementing. When asked "how do I do X," explain the approach, point to the relevant files/docs, and let them write it.
- Only write code directly when explicitly asked (e.g., "just write this function for me," "show me what this should look like").
- When reviewing their code, be honest about mistakes and anti-patterns — this person explicitly does not want to be shielded from critical feedback.
- Prefer asking "what do you think the next step is?" over jumping straight to answers, when it's a good teaching moment.
- Use Plan Mode for anything touching 3+ files, schema changes, or the deployment setup — but the explain-first instruction above applies regardless of mode.

---

## Project summary

A portfolio gallery website for a landscaping business. Static-ish marketing pages (home + one page per category) built around a photo gallery that the business owner manages himself through an admin panel — upload, delete, reorder, alt text, and full category management (add/rename/delete categories).

**Goals:** ship a real site for the client, use this as a portfolio piece (React frontend + ASP.NET Core API showcased together), and learn React hands-on.

---

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React (Vite) + React Router + Tailwind + shadcn/ui (admin panel primarily) |
| Backend | ASP.NET Core Web API, EF Core |
| Database | SQLite (file-based) |
| Image processing | SixLabors.ImageSharp → WebP, two sizes per photo |
| Image storage | Cloudflare R2 (S3-compatible API, free tier) |
| Drag-and-drop | @dnd-kit/core (admin photo/category reordering) |
| Captcha | Cloudflare Turnstile (public contact form only — never on admin) |
| Hosting | DigitalOcean Droplet ($6/mo, 1GB RAM), Docker Compose |
| Reverse proxy / HTTPS | Caddy (automatic Let's Encrypt certs, minimal config) |
| Email | SMTP (Gmail app password to start; SendGrid free tier if deliverability becomes an issue) |

---

## Data model

```
Category
  Id
  Title
  Slug
  ParagraphText
  SortOrder
  IsVisible             -- bool, lets the owner hide a category (e.g. out of season) without deleting it

Photo
  Id
  CategoryId (FK)
  StorageBaseName      -- e.g. "patio-004"
  ThumbnailUrl
  FullUrl
  AltText
  SortOrder
  IsFeatured            -- bool, drives homepage
  UploadedAt

ContactSubmission
  Id
  Name
  Email
  Message
  SourcePage             -- which page the form was submitted from
  SubmittedAt
  -- no admin UI in phase 1; table exists so nothing is ever lost
```

Notes:
- The category's hero/background image is just the first photo in that category with `IsFeatured = true` and the lowest `SortOrder` — no separate hero image field or upload needed.
- If a category has zero featured photos yet, define a sensible fallback (e.g. first photo regardless of featured flag, or a neutral placeholder background) — flag this as a decision to make during Phase 2 when the admin UI exists to test it.
- Public pages/nav should only ever show categories where `IsVisible = true`; the admin panel shows all categories regardless, with a toggle to flip visibility.
- `Photo.CategoryId` is a required FK with cascade delete: deleting a `Category` deletes all its `Photo` rows in the same DB operation. Because that cascade happens at the database level, it never runs application code — so the category-delete endpoint must explicitly delete each photo's R2 objects itself *before* deleting the category, the same "never orphan files in R2" principle as a single photo delete, just applied one level up.

---

## Image upload pipeline

On photo upload:
1. Browser sends the raw original file to the API (never directly to R2).
2. API determines the next sequence number for that category: `MAX(existing sequence for this category) + 1`.
3. Generates two WebP files via ImageSharp:
   - Thumbnail (~500px wide, quality ~70-75) → `{category-slug}-{seq:000}-thumb.webp`
   - Full size (~1800px wide, quality ~80) → `{category-slug}-{seq:000}-full.webp`
4. Uploads both to R2 via the AWS S3 SDK for .NET (pointed at R2's S3-compatible endpoint).
5. Saves a `Photo` row with both URLs, alt text, category, and the next `SortOrder`.
6. On delete: remove both R2 objects **and** the DB row — don't orphan files in R2.

---

## Frontend structure

**Public site:**
- Shared page template component: hero (title + background image), paragraph, "Contact Us" button (smooth-scrolls to footer), category-driven nav
- Home: featured photos grid
- Category page: thumbnail grid → click opens lightbox with full-size image
  - Lightbox: forward/back buttons (left/right side) to navigate to the next/previous photo without closing
  - Accessibility: thumbnails are keyboard-tabbable; activating one (Enter/Space) opens the fullscreen lightbox the same as a click
- Footer (every page): contact form (with Turnstile) + address + phone
- Reliability: per-image `onError` retry (couple attempts before giving up gracefully); if the initial categories/photos fetch fails entirely, render a hardcoded fallback home page (locally bundled images, no live menu) + the always-present contact section

**Admin panel** (behind login):
- Category CRUD, drag-to-reorder
- Photo upload (with alt text field), delete, drag-to-reorder within category, toggle featured
- Phase 2: view stored contact submissions

---

## Auth & secrets

- Single admin user, JWT-based auth, no multi-user Identity system needed
- Login form is password-only — no username field, since there's only ever one admin
- Password stored as a bcrypt hash in the server-only `.env` file, never plaintext, never in git
- `.env`, the SQLite DB file, and backups all live **outside** the git-managed repo directory on the droplet (see layout below) so `git pull` can never touch them

```
/opt/landscaper/repo/       ← git-managed source
/opt/landscaper/config/.env ← secrets (gitignored + physically outside repo)
/opt/landscaper/data/app.db ← SQLite file
/opt/landscaper/backups/    ← daily .backup snapshots
```

---

## Deployment

- Docker Compose on the droplet: Caddy (reverse proxy + auto HTTPS) → React static build + ASP.NET Core API container
- `.env.example` in the repo with placeholder values, for the public GitHub copy
- R2 health: a lightweight background check in the API (e.g. periodic `HeadBucket` call) that emails you via the existing SMTP setup only on failure — no third-party monitoring service needed

---

## Suggested build order / phases

1. **Backend foundation** — EF Core models + migrations, SQLite wired up, basic CRUD endpoints for Category/Photo, JWT auth
2. **Image pipeline** — upload endpoint, ImageSharp resizing, R2 upload/delete
3. **Public frontend** — page template, home, category pages, lightbox, footer/contact form (Turnstile wired in), fallback page
4. **Admin frontend** — login, category management, photo upload/reorder/delete UI (dnd-kit)
5. **Deployment** — Dockerfiles, Compose, Caddy, droplet setup, backups, R2 health check
6. **Phase 2 (nice-to-have)** — contact submissions admin view, AVIF support if ImageSharp's current support/license terms work out, monthly SQLite backup cron (`sqlite3 /opt/landscaper/data/app.db ".backup '/opt/landscaper/backups/app-$(date +%F).db'"`, optionally synced to R2)
