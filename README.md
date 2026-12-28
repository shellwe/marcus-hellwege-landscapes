# Flora Landscaping

A portfolio gallery website for a landscaping business. The public site is a set of marketing pages (home + one page per work category — patios, retaining walls, etc.) built around a photo gallery. The business owner manages that gallery himself through an admin panel: uploading and deleting photos, reordering them, editing alt text, and managing categories — no developer involvement needed after launch.

## Project status

**Built and tested end-to-end:**
- Full backend API — Category/Photo/ContactSubmission CRUD, JWT auth
- Image upload pipeline — multipart upload → ImageSharp resize into two WebP sizes → Cloudflare R2 storage → database record, with matching cleanup on delete (single photo and category cascade)
- Split public/admin category reads — the anonymous endpoint returns only visible categories, an authenticated one returns all (see [Category visibility](#category-visibility))
- Frontend tooling — Vite + React + TypeScript, Tailwind v4, shadcn/ui (`base-nova` style, on Base UI), React Router and TanStack Query
- Admin auth plumbing — `apiFetch` helper (attaches the bearer token, clears it on a 401) and `AuthContext` (`AuthProvider` + `useAuth`) tracking login state, backed by a JWT in `localStorage`; protected routes and a password-only login page
- Theming — green/earth palette as shadcn CSS custom properties, all foreground pairings at WCAG AA, plus a light/dark/system toggle (`ThemeContext` + `ModeToggle`, with an inline pre-paint script in `index.html` to avoid a flash on load)

- Admin panel — category add/edit/delete/reorder, photo upload/delete/drag-to-reorder, alt text and captions, featured toggle, contact messages
- Public site — home, category pages, lightbox, contact form with Turnstile, and a fallback page for when the API is unreachable

- Site details — the owner edits the hero, About text and contact details in the admin panel
- Outage handling — a bundled-photo home page when the API or photo storage is unreachable
- Email — new enquiry notifications, and a daily photo storage check that alerts the developer
- Deployment — Docker Compose with Caddy and automatic HTTPS; see [deploy/README.md](deploy/README.md)

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React (Vite) + React Router + Tailwind + shadcn/ui (admin panel) |
| Backend | ASP.NET Core Web API (.NET 10), EF Core |
| Database | SQLite (file-based) |
| Image processing | SixLabors.ImageSharp → WebP, two sizes per photo |
| Image storage | Cloudflare R2 (S3-compatible object storage) |
| Auth | Single-admin JWT (password-only login, bcrypt-hashed) |
| Hosting | DigitalOcean Droplet, Docker Compose, Caddy reverse proxy |

## Repository structure

```
backend/
  Landscaper.Api/
    Controllers/     — CategoriesController, PhotosController, ContactSubmissionsController, AuthController
    Models/           — EF Core entities (Category, Photo, ContactSubmission)
    Dtos/             — request/response shapes exposed over HTTP (entities are never returned directly)
    Services/         — ImageProcessingService (ImageSharp), R2StorageService (S3 SDK), TokenService (JWT)
    Data/             — AppDbContext
    Migrations/       — EF Core migrations
frontend/
  src/
    contexts/         — AuthContext (admin login state, JWT in localStorage), ThemeContext (light/dark/system)
    components/       — AdminHome, CategoryPhotos, Messages, Login and other admin screens
    components/public/ — public site (layout, hero, photo grid, lightbox, contact form)
    components/ui/     — shadcn/ui components (copied into the repo, not imported from node_modules)
    api.ts             — shared fetch helper (attaches bearer token, clears it on a 401)
    types.ts           — shared TypeScript interfaces mirroring the backend DTOs
```

## Data model

**Category** — `Id`, `Title`, `Slug` (unique), `ParagraphText`, `SortOrder`, `IsVisible`. New categories are always created hidden (`IsVisible = false`) — see [Category visibility](#category-visibility). Deleting a category cascades to its photos at the database level, but the API deletes each photo's R2 files first (see "Image pipeline" below) — the DB cascade never runs application code on its own, so it can't clean up external storage by itself.

**Photo** — `Id`, `CategoryId` (FK), `StorageBaseName` (e.g. `patio-004-1f9c2ab7`), `SequenceNumber` (per-category counter), `ThumbnailUrl`, `FullUrl`, `AltText`, `SortOrder`, `IsFeatured`, `UploadedAt`.

**ContactSubmission** — `Id`, `Name`, `Email`, `Phone` (null only on older messages), `Message`, `SourcePage`, `SubmittedAt`. Shown in the admin panel under Messages, and kept so an enquiry is never lost if its email fails to send.

## Image upload pipeline

`POST /api/photos` accepts a `multipart/form-data` request (a raw image file plus `categoryId`, `altText`, `sortOrder`, `isFeatured`). On upload, the API:

1. Looks up the category (for its slug) and computes the next per-category sequence number as `MAX(existing) + 1` — not a count, so numbers are never reused after a photo is deleted mid-sequence.
2. Uses ImageSharp to produce two WebP files from a single decoded image: a full size (1800×1800 max, quality 80, used in the desktop lightbox) and a thumbnail (800×800 max, quality 80, used in the grid on every device and reused as the enlarged view on small viewports). Both are square-bounded (not fixed-width) so an extreme portrait upload can't produce an absurdly tall image, and neither ever upscales a smaller source.
3. Uploads both files to Cloudflare R2 via the AWS SDK for .NET, pointed at R2's S3-compatible endpoint.
4. Only after both uploads succeed, saves the `Photo` row — a failed upload never leaves a database row pointing at files that don't exist.

Deleting a photo (or a category, which cascades) removes the R2 objects before removing the database row(s), so nothing is ever orphaned in storage.

### R2 / AWS SDK compatibility note

Cloudflare R2 doesn't implement AWS's newer streaming/chunked payload-signing extensions that the AWS SDK for .NET (v4) uses by default for `PutObject`. Without the settings below, uploads fail with `STREAMING-AWS4-HMAC-SHA256-PAYLOAD(-TRAILER) not implemented`. Two things are required together (already applied in `R2StorageService`):

- `RequestChecksumCalculation` / `ResponseChecksumValidation` set to `WHEN_REQUIRED` on `AmazonS3Config`.
- `DisablePayloadSigning` / `DisableDefaultChecksumValidation` set to `true` on every `PutObjectRequest`.

HTTPS still protects the upload in transit, so this isn't a security downgrade — it's opting out of an AWS-only signing scheme R2 doesn't speak.

## Category visibility

Categories follow a draft/publish model, like an unpublished blog post. `POST /api/categories` ignores any visibility passed in and always creates the category hidden, so the owner can add photos and write the paragraph text over days or weeks without it appearing on the live site. Publishing is an explicit `PUT` setting `IsVisible = true`.

That split is enforced in the API rather than the frontend, so a draft category can't leak into the public site by forgetting a filter:

| Endpoint | Auth | Hidden categories |
|---|---|---|
| `GET /api/categories` | anonymous | excluded |
| `GET /api/categories/all` | bearer token | included |
| `GET /api/categories/{id}` | bearer token | included |

Photos are deliberately *not* filtered by their category's visibility. The R2 bucket is public, so every photo URL is already reachable by anyone holding it — filtering the API would make draft photos non-enumerable, not private, which isn't worth a second set of endpoints for marketing photos.

## Getting started

Checklist for anyone pulling this repo down fresh (new clone, new machine, etc.):

- [ ] Install the [Prerequisites](#prerequisites) below
- [ ] Set backend [secrets](#secrets) via `dotnet user-secrets`
- [ ] Apply [database](#database) migrations (`dotnet ef database update`)
- [ ] `dotnet run` from `backend/Landscaper.Api` — confirm it's listening on `http://localhost:5164`
- [ ] Copy `frontend/.env.example` to `frontend/.env.local` and fill in `VITE_API_BASE_URL` (see [Frontend](#frontend))
- [ ] `npm install` from `frontend/`
- [ ] `npm run dev` from `frontend/` — confirm it's reachable at `http://localhost:5173`

None of `.env.local`, backend secrets, or the SQLite database file are in git — each of these needs to be (re)done on every machine you work from, even if you're pulling a repo you've already set up elsewhere.

### Prerequisites

- .NET 10 SDK
- Node.js (LTS) and npm
- The [EF Core CLI tool](https://learn.microsoft.com/ef/core/cli/dotnet), if not already installed: `dotnet tool install --global dotnet-ef`
- A [Six Labors Community License](https://sixlabors.com/pricing/) file — ImageSharp requires a valid license at *build* time (free for businesses under $1M annual revenue, but still requires registering and placing a license file, or the project won't build). Save the file as `sixlabors.lic` in `backend/Landscaper.Api/` (already gitignored).
- A Cloudflare R2 bucket, with:
  - Public bucket access enabled (for serving images to visitors)
  - An R2 API token (Object Read & Write) for the Access Key ID / Secret Access Key the API uses to upload/delete

### Secrets

Nothing sensitive lives in `appsettings.json` or source control. Locally, set secrets via `dotnet user-secrets` from `backend/Landscaper.Api`:

```
dotnet user-secrets set "Jwt:SigningKey" "<a long random string>"
dotnet user-secrets set "Admin:PasswordHash" "<a bcrypt hash of the admin password>"
dotnet user-secrets set "R2:AccountId" "<cloudflare account id>"
dotnet user-secrets set "R2:AccessKeyId" "<r2 access key id>"
dotnet user-secrets set "R2:SecretAccessKey" "<r2 secret access key>"
dotnet user-secrets set "R2:BucketName" "<bucket name>"
dotnet user-secrets set "R2:PublicUrl" "<public bucket URL, e.g. https://pub-xxxx.r2.dev>"
```

`Admin:PasswordHash` needs to be a bcrypt hash (via `BCrypt.Net-Next`, already a project dependency), not the plaintext password — the login endpoint only ever compares against the hash.

In production, the same keys are read from environment variables instead (via Docker Compose's `.env`), using a double underscore in place of the colon — e.g. `R2__AccessKeyId`. No code differs between environments; ASP.NET Core's configuration system resolves both the same way.

### Database

```
cd backend/Landscaper.Api
dotnet ef database update
```

Creates a local SQLite file (`app.db`) in whatever directory the process is run from, with the schema from `Migrations/` applied.

### Running

```
dotnet run
```

Listens on `http://localhost:5164` (and `https://localhost:7071` if using the `https` launch profile — note the API currently has no HTTPS redirect enforced itself, since that's handled by the reverse proxy in production, not by Kestrel directly).

### Frontend

```
cd frontend
cp .env.example .env.local
```

Set `VITE_API_BASE_URL` in `.env.local` to wherever the backend is running (`http://localhost:5164` for the default local setup above). This file is gitignored — every machine needs its own copy.

```
npm install
npm run dev
```

Listens on `http://localhost:5173` — the backend's CORS policy (`Program.cs`) only allows that exact origin, so if Vite ever starts on a different port, either free up 5173 or update the CORS policy to match.

## API reference / manual testing

All mutating endpoints except the public contact-form submission require a bearer token. Examples below use `curl.exe` on Windows; PowerShell's built-in `Invoke-RestMethod`/`Invoke-WebRequest` in Windows PowerShell 5.1 don't support `-Form` multipart uploads, so `curl.exe` (bundled with Windows 10/11) is the simplest option for testing file uploads from a terminal.

**Log in:**
```
curl.exe -X POST http://localhost:5164/api/auth/login -H "Content-Type: application/json" -d "{\"password\":\"your-admin-password\"}"
```
Returns `{"token":"..."}` — use that token in the `Authorization: Bearer <token>` header for every command below.

**List categories** (public — visible only):
```
curl.exe http://localhost:5164/api/categories
```

**List all categories** (admin — includes hidden):
```
curl.exe http://localhost:5164/api/categories/all -H "Authorization: Bearer YOUR_TOKEN"
```

**Create a category:**
```
curl.exe -X POST http://localhost:5164/api/categories -H "Authorization: Bearer YOUR_TOKEN" -H "Content-Type: application/json" -d "{\"title\":\"Patios\",\"slug\":\"patios\",\"paragraphText\":\"\",\"sortOrder\":0}"
```
`CreateCategoryRequest` has no `isVisible` field — new categories are always hidden. Use the update endpoint to publish one:
```
curl.exe -X PUT http://localhost:5164/api/categories/1 -H "Authorization: Bearer YOUR_TOKEN" -H "Content-Type: application/json" -d "{\"title\":\"Patios\",\"slug\":\"patios\",\"paragraphText\":\"\",\"sortOrder\":0,\"isVisible\":true}"
```
`UpdateCategoryRequest` requires every field, so send the whole object — a partial body is rejected as a validation error, not merged.

**Upload a photo:**
```
curl.exe -X POST http://localhost:5164/api/photos -H "Authorization: Bearer YOUR_TOKEN" -F "categoryId=1" -F "altText=A test photo" -F "sortOrder=0" -F "isFeatured=false" -F "file=@C:\path\to\photo.jpg"
```
Returns a `PhotoDto` with `thumbnailUrl`/`fullUrl` pointing at the public R2 URL — open either in a browser to confirm the image actually uploaded correctly, not just that the API returned 201.

**Delete a photo:**
```
curl.exe -X DELETE http://localhost:5164/api/photos/{id} -H "Authorization: Bearer YOUR_TOKEN"
```

**Delete a category** (also deletes all its photos, in R2 and the database):
```
curl.exe -X DELETE http://localhost:5164/api/categories/{id} -H "Authorization: Bearer YOUR_TOKEN"
```

## Known gotchas

- **SQLite file location**: the connection string (`Data Source=app.db`) is a relative path, so the actual `app.db` file lands wherever the process's working directory was at launch — not necessarily the project folder. If a database tool shows an unexpectedly empty schema, double-check it's pointed at the right file; most SQLite tools silently create a new empty database rather than erroring on a path that doesn't exist yet.
- **ImageSharp build-time license**: forgetting to place `sixlabors.lic` (or letting it expire without renewal) will fail the build entirely, not just at runtime.
- **`ResizeMode.Max` upscales by default**: ImageSharp doesn't skip resizing a source image that's already smaller than the target box unless you explicitly guard for it — `ImageProcessingService` checks dimensions before each resize for this reason.
