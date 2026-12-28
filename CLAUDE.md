# Landscaper Portfolio Site — CLAUDE.md

The business is called **Flora Landscaping**; Marcus Hellwege is the owner.

## Working style — READ THIS FIRST, Claude

The goal is to finish and ship this site for the client. The person you're working with is an experienced frontend developer (Angular/React) who wants Claude to do the implementation.

- Default to **implementing**. When asked for a feature or fix, write the code, verify it works, and summarize what changed.
- Be honest about mistakes, anti-patterns and trade-offs, in existing code as well as new code — this person explicitly does not want to be shielded from critical feedback.
- Use Plan Mode for anything touching 3+ files, schema changes, or the deployment setup — unless the user has already agreed to the plan in conversation, in which case go ahead.
- Work on a branch, never directly on `main`, and commit each finished, tested step.

---

## Project summary

A portfolio gallery website for a landscaping business. Static-ish marketing pages (home + one page per category) built around a photo gallery that the business owner manages himself through an admin panel — upload, delete, reorder, alt text, and full category management (add/rename/delete categories).

**Goals:** ship a real site for the client, and use this as a portfolio piece (React frontend + ASP.NET Core API showcased together).

---

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React (Vite) + React Router + Tailwind + shadcn/ui (admin panel primarily) |
| Backend | ASP.NET Core Web API, EF Core |
| Database | SQLite (file-based) |
| Image processing | SixLabors.ImageSharp → WebP, two sizes per photo; ONNX Runtime to enlarge small ones |
| Image storage | Cloudflare R2 (S3-compatible API, free tier) |
| Drag-and-drop | @dnd-kit/core (admin photo/category reordering) |
| Captcha | Cloudflare Turnstile (public contact form only — never on admin) |
| Hosting | DigitalOcean Droplet ($6/mo, 1GB RAM), Docker Compose |
| Reverse proxy / HTTPS | Caddy (automatic Let's Encrypt certs, minimal config) |
| Email | Resend over SMTP, port 2587 (DigitalOcean blocks the usual mail ports, so Gmail cannot send from the droplet) |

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
  StorageBaseName      -- e.g. "patio-004-1f9c2ab7"; the random suffix stops a renamed category or reused number overwriting files
  SequenceNumber        -- per-category int, next = MAX(existing SequenceNumber for category) + 1; the highest number IS reused if the newest photo is deleted, which is why file names also carry a random suffix
  ThumbnailUrl
  FullUrl
  AltText               -- screen-reader description of the image; should always be populated
  Caption               -- nullable; optional visible copy shown with the *enlarged* image only (see Frontend structure). Deliberately separate from AltText: alt text describes the image for someone who cannot see it, while a caption is editorial copy read *in addition* to the image, so neither substitutes for the other
  SortOrder
  IsFeatured            -- bool, drives homepage
  UploadedAt

SiteSettings               -- exactly one row (Id = 1), created by the migration
  HeroHeadline, HeroText, HeroPhotoId (nullable FK, set null on photo delete)
  AboutText
  PortraitKey            -- nullable R2 file name; null = the portrait built into the site
  Phone, Email, Hours, Street, City, State, Zip

ContactSubmission
  Id
  Name
  Email
  Phone                 -- nullable only for messages sent before the form asked for it; required now
  Message
  SourcePage             -- which page the form was submitted from
  SubmittedAt
```

Notes:
- The category's hero/background image is just the first photo in that category with `IsFeatured = true` and the lowest `SortOrder` — no separate hero image field or upload needed.
- If a category has zero featured photos yet, define a sensible fallback (e.g. first photo regardless of featured flag, or a neutral placeholder background) — flag this as a decision to make during Phase 2 when the admin UI exists to test it.
- Public pages/nav should only ever show categories where `IsVisible = true`; the admin panel shows all categories regardless, with a toggle to flip visibility.
- `Photo.CategoryId` is a required FK with cascade delete: deleting a `Category` deletes all its `Photo` rows in the same DB operation. Because that cascade happens at the database level, it never runs application code — so the category-delete endpoint must explicitly delete each photo's R2 objects itself *before* deleting the category, the same "never orphan files in R2" principle as a single photo delete, just applied one level up.

---

## Image upload pipeline

On photo upload:
1. Browser sends the raw original file to the API as `multipart/form-data` (never directly to R2). `POST /api/photos` binds this with loose `[FromForm]` parameters (`CategoryId`, `AltText`, `SortOrder`, `IsFeatured`, `IFormFile File`) rather than a bindable request class — `IFormFile` doesn't fit a JSON-style record, and a class buys nothing extra here since model binding only ever touches the members explicitly declared either way (no overposting exposure, same as the JSON DTOs elsewhere).
2. API determines the next sequence number for that category from the `Photo.SequenceNumber` int column: `MAX(existing SequenceNumber for this category) + 1`. Deliberately `MAX`, not `COUNT` — deleting a photo out of the middle of a category (e.g. removing `patio-003` from `001-004`) must not produce a number that collides with a surviving row (`COUNT` would; `MAX+1` naturally skips past `004` to `005`).
3. Applies EXIF orientation, then strips EXIF/XMP/IPTC metadata (phone photos carry GPS coordinates of customers' homes; the ICC colour profile is kept). Generates two WebP files via ImageSharp from a single loaded `Image` instance, resizing down in sequence rather than reloading or cloning the source twice: resize to full size and encode first, then resize that same in-memory image further down for the thumbnail and encode again. No quality loss from chaining — WebP compression only happens at `SaveAsWebpAsync`, so the intermediate resize is plain pixel resampling, not a re-encode of already-lossy output — and it avoids holding two full-resolution copies in memory at once. Both sizes resize within a *square* bounding box (`ResizeMode.Max`, width = height), not a fixed width — this caps runaway portrait uploads (e.g. a 2000×8000 source) on whichever dimension is more constraining, without cropping any content out. Neither resize step upscales: if the source (or the already-resized intermediate) is already smaller than the target box, that step is skipped rather than stretching it up.
   - Full size (2400×2400 max, quality 80) → `{category-slug}-{seq:000}-{random}-full.webp`, generated first — used by the desktop lightbox, page heroes, and the few large grid tiles
   - Thumbnail (1000×1000 max, quality 80) → `{category-slug}-{seq:000}-{random}-thumb.webp`, generated from the now-2400-bounded image — used for the grid on every viewport, *and* reused as the enlarged image on small viewports (see Frontend structure), since a phone screen can't resolve the full file's extra detail anyway. Quality matches the full size (not the originally planned ~70-75) since the thumbnail also has to stand on its own as mobile's only enlarged view.
   - **Exception, small photos:** if the longest edge is under 1000px and the owner left "Enhance small photos" on, `UpscalingService` first enlarges the photo 4x with a bundled AI model (Real-ESRGAN general-x4v3, 5 MB, in `backend/Landscaper.Api/Upscaler/`, run by ONNX Runtime on the server; no outside service). One photo at a time on one core, in tiles, so it fits a 1 GB droplet: an 800px photo took 35-65 seconds and the API peaked under 400 MB in testing. If it fails, the photo is published at its original size. ONNX Runtime is pinned to 1.19.2 because newer versions don't run on the Intel development Mac
4. Uploads both to R2 via the AWS S3 SDK for .NET (`AWSSDK.S3`, pointed at R2's S3-compatible endpoint via `ServiceURL` + `ForcePathStyle = true`). Implemented as two single-purpose services mirroring the existing `TokenService` pattern: an image-processing service (ImageSharp resize/encode only, no storage knowledge) and a storage service (R2 upload/delete via the S3 SDK only, no image-format knowledge). The storage service's delete method is reused as-is by the plain photo-delete path and by the category-delete cascade below, rather than duplicating R2-delete logic in two places.
   - **R2/AWS SDK compatibility gotcha**: newer AWS SDK versions (including the v4 generation this project uses) default to streaming/chunked SigV4 payload signing on `PutObject` — R2 doesn't implement that AWS-specific extension and rejects it (`STREAMING-AWS4-HMAC-SHA256-PAYLOAD-TRAILER not implemented`, then `STREAMING-AWS4-HMAC-SHA256-PAYLOAD not implemented` once the first layer is fixed). Required two fixes together: `RequestChecksumCalculation`/`ResponseChecksumValidation` set to `WHEN_REQUIRED` on `AmazonS3Config` (client-level), and `DisablePayloadSigning`/`DisableDefaultChecksumValidation` set to `true` on every `PutObjectRequest` (per-request level) — HTTPS still protects the payload in transit, so this isn't a security downgrade, just opting out of an AWS-only signing scheme R2 doesn't speak.
5. Saves a `Photo` row with both URLs, alt text, category, `SequenceNumber`, and the next `SortOrder` — only after both R2 uploads succeed, so a failed upload never leaves a DB row pointing at objects that don't exist.
6. On delete: remove both R2 objects **and** the DB row — don't orphan files in R2.

---

## Frontend structure

**Public site:**
- Shared page template component: hero (title, paragraph and "Get in touch" button directly on the photo, over a gradient), category-driven nav. `PageHero` has two sizes: `full` for home, `compact` for categories so photos start above the fold
- Header: the logo (`src/assets/logo.webp`) sits on a light tab hanging from the top, because its dark green lettering is unreadable on the hero. Links and buttons have the same solid background, so the photo needs no shading behind the header. Up to four categories are listed inline on wide screens; more than that (9-10 are expected) go under a "Portfolios" button, as they always do on phones. Only portfolios go here, no Contact link: the hero button and the footer cover that. The phone number shows only as a "Call" button on phones, and in full in the footer
- `.hero-copy` shades only the area behind the hero text, leaving the rest of the photo clear, and keeps the text at 4.5:1 or better even on a pure white photo; re-measure if changing it
- Home: hero, category cards (two columns on phones, one under 360px), featured photos grid ("Recent work"), About text beside Marcus's portrait (`AboutSection`: the uploaded photo, or the bundled `src/assets/marcus.webp` if there is none or it fails to load; the whole section is hidden while the text is empty)
- Photo grid (`.photo-grid` in `index.css`): the first photo is double size and the last row always fills the width. Three tiles per row, or four on wide screens from 12 photos up, because galleries are expected to reach 30-40 photos
- Public theme: warm stone background, never pure white; Fraunces for headings, Geist for everything else; deep green hero backing and footer
- Category page: thumbnail grid → click/tap opens an enlarged view of that photo
  - Desktop (wide viewport): modal lightbox using the **full** (2400px) image, with forward/back buttons (left/right side) to navigate to the next/previous photo without closing
  - Small viewport: full-screen swipeable view instead of the modal, reusing the **thumbnail** (1000px) image rather than fetching the full file — a phone screen can't resolve the extra detail in the 2400px file, so loading it there just burns bandwidth. No separate mobile-specific file and no backend involvement — purely a frontend choice of which of the two existing URLs to render, decided by a CSS breakpoint, never user-agent/device detection.
  - Exiting either view returns the user to their last-viewed photo in the grid (not the one they originally clicked in on) — keeps their mental model consistent if they navigated several photos before exiting.
  - Preloading the next/previous image (rather than fetching only on swipe/click) is worth adding if R2 latency turns out to be noticeable (~500ms+) — may be unnecessary now that the mobile view uses the much smaller thumbnail file; revisit once built and only if it feels slow, don't build it preemptively.
  - Captions (`Photo.Caption`): never rendered on the grid thumbnails, on any viewport — the grid stays purely visual. Shown only with the enlarged image: in the desktop lightbox, and in the small-viewport full-screen view, where it stays visible the whole time the image is open rather than hiding behind a tap. Most photos will have no caption, so the enlarged view must lay out correctly when it is absent — no reserved empty strip, no controls shifting position between a captioned and an uncaptioned photo.
  - Accessibility: thumbnails are keyboard-tabbable; activating one (Enter/Space) opens the same enlarged view as a click/tap
  - `loading="lazy"` on all grid thumbnails (not the hero/header image, which stays eager) — needed for a good Google PageSpeed score
- Footer (every page): contact form (name, email, phone and message, all required, with Turnstile; the send button is always enabled, and pressing it shows what is missing) + address + phone
- Reliability: per-image `onError` retry. When an image gives up, `useStorageDown` probes three others; if all fail, R2 is treated as down. If R2 or the API is down, `PublicLayout` swaps every page for `FallbackHome`, which uses photos bundled in `src/assets/fallback/` (alt text comes from the file names) with no nav or galleries. About Marcus stays, with the bundled portrait, when only R2 is down. The contact form stays when only R2 is down and is replaced by "please call" when the API is down. `fallbackSettings` in `siteConfig.ts` holds the contact details shown in that case

**Admin panel** (behind login):
- Category CRUD, drag-to-reorder
- Photo upload (with alt text field), delete, drag-to-reorder within category, toggle featured
- Caption editing per photo, alongside alt text — both optional at upload time and editable from the photo grid afterwards. Surface a visible marker on photos with empty alt text; a missing caption is a normal state, a missing alt text is an accessibility and PageSpeed defect
- Upload form offers to enhance photos under 1000px (on by default), and should warn (not block) if the selected file is smaller than the full-size target (2400×2400) before submitting — client-side dimension check on the picked file, since other too-small sources are never enlarged and end up lower quality than intended
- View and delete contact submissions
- Site details page: hero text and photo, About text, contact details, and Marcus's portrait (cropped to 4:5 in the browser, cut by the server, saved separately from the text through `/api/settings/portrait`). Blank optional fields are left off the public site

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
- The API deliberately has no `UseHttpsRedirection()` — Caddy already terminates HTTPS at the edge and forwards plain HTTP internally, so the API enforcing its own HTTPS redirect behind that would be redundant at best and a redirect-loop risk at worst. This is an intentional decision, not an oversight — don't re-add it without revisiting this note.
- `.env.example` in the repo with placeholder values, for the public GitHub copy
- Config resolution: locally, secrets come from `dotnet user-secrets` (Development-only, never deployed); on the droplet, they come from the `.env` file via Docker Compose's `env_file:`, read through ASP.NET Core's built-in environment-variables config provider — no code difference between environments, `configuration["R2:AccountId"]` resolves the same way either way. The only catch: env var names can't contain `:`, so nested keys use a double underscore instead — the `.env` file needs `R2__AccountId`, `R2__AccessKeyId`, `R2__SecretAccessKey`, `R2__BucketName`, `Jwt__SigningKey`, etc. (double underscore, not colon).
- Email: `EmailQueue` + `EmailSender` (MailKit, SMTP through Resend; Gmail only receives). New enquiries go to `Email__EnquiriesTo` with Reply-To set to the visitor; sending never blocks or fails the form
- R2 health: `StorageHealthService` requests real photos at their public address once a day (deliberately not more often). It emails `Alerts__Email` on failure, weekly while it lasts, on recovery, and once a month to prove alerts still work
- Migrations run automatically when the API starts
- Setup and update steps are in `deploy/README.md`

---

## Status

Everything above is built. Remaining ideas, none needed for launch: AVIF support, copying backups to R2, social preview image.
