# Purdue Photo Website

<div align="center">

Astro and React frontend for Purdue Photography Club's public site, member dashboard, gallery, events, memberships, studio, darkroom, and equipment workflows.

[![CI](https://github.com/PurduePhotographyClub/purdue-photo-website/actions/workflows/ci.yml/badge.svg)](https://github.com/PurduePhotographyClub/purdue-photo-website/actions/workflows/ci.yml)
![Astro](https://img.shields.io/badge/Astro-6.x-ff5d01)
![React](https://img.shields.io/badge/React-18-61dafb)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers-f38020)

</div>

## What It Does

This repo is the website layer for the club. It renders the public marketing pages, serves the authenticated dashboard, and forwards application API traffic to the private API Worker through a Cloudflare service binding. Browser traffic stays same-origin under `/api/*`, while the backend remains isolated from direct public routing.

## Product Areas

| Area | Purpose |
| --- | --- |
| Public site | Home, meetings, facilities, events, competitions, gallery, merch, and request forms |
| Member dashboard | Activation, account settings, notifications, gallery uploads, competition tools, and member workflows |
| Admin dashboard | Membership, keys, gallery, competitions, events, darkroom, studio, merch, newsletter, and equipment management |
| API bridge | Same-origin `/api/*` route that forwards to the private API Worker over a Cloudflare service binding |
| Performance layer | SWR fetch helpers, versioned API URL routing, 15-photo gallery pagination, thumbnail-aware image loading, and cached public JSON defaults |

## Architecture

```mermaid
flowchart LR
  Browser["Browser"] --> Astro["Astro SSR Worker"]
  Astro --> Pages["Public Pages and Dashboard"]
  Pages --> Bridge["/api/* bridge"]
  Bridge --> Binding["Cloudflare service binding"]
  Binding --> API["Private API Worker"]
  API --> Data["D1, R2, Discord Worker, Email, Scheduler"]
```

## Request Flow

```mermaid
sequenceDiagram
  participant User as Visitor or Member
  participant Site as Astro Website
  participant Bridge as API Bridge Route
  participant API as Private API Worker

  User->>Site: Opens public page or dashboard
  Site->>Bridge: Calls same-origin /api/*
  Bridge->>API: Forwards request over service binding
  API-->>Bridge: Returns JSON, image, or auth response
  Bridge-->>Site: Preserves same-origin browser contract
  Site-->>User: Updates page or dashboard state
```

## Tech Stack

| Layer | Technology |
| --- | --- |
| App framework | Astro 6 with React islands |
| UI | React 18, Tailwind CSS 4, lucide-react, custom dashboard components |
| Data fetching | SWR and shared fetch helpers in `src/lib/http.ts` |
| Runtime | Cloudflare Workers via `@astrojs/cloudflare` |
| Auth client | Better Auth client integration |
| Human verification | Cloudflare Turnstile widgets on public forms |

## Development

```sh
npm install
npm run dev
```

The website runs locally at `http://localhost:4321` and connects to the deployed
API Worker through the `API_WORKER` service binding, configured with
`"remote": true` in `wrangler.jsonc`. Authenticate with `npx wrangler login` if
Wrangler requests Cloudflare access. API requests use the deployed API and its data.

The Astro adapter enables remote bindings for local development. Production builds
and CI prerender locally without a Cloudflare login or API token. The deployed
website still connects to the API Worker through its service binding.

Set `WEBSITE_PROXY_INTERNAL_TOKEN` in the local `.dev.vars` file to the value
shared by the deployed website and API Workers. A missing or outdated token causes
API requests to return `403` with `internal_token_required`, even when the remote
binding is connected. Cloudflare login does not download deployed secret values.

Use the Wrangler preview script when checking service-binding behavior:

```sh
npm run dev:wrangler
```

Runtime configuration is managed outside this public repository through the hosting platform and Cloudflare bindings.

## Verification

```sh
npm run typecheck
npm run build
npm run doctor
npm run verify
```

CI runs install, typecheck, production build, React Doctor, and dependency/security checks.

The scoped `svgo` dependency overrides keep its selector stack on patched
`css-select`, `css-what`, and `domutils` releases. Keep these overrides until
SVGO's own dependency ranges include the patched stack. The SVG dependency tests
check locked versions, stylesheet inlining, and gradient references.

## Project Map

```text
src/
  components/           Public site and dashboard React components
  components/dashboard/ Member and admin dashboard surfaces
  layouts/              Public and dashboard shells
  lib/                  HTTP helpers, auth client, cache helpers, shared domain utilities
  pages/                Astro routes and the /api bridge
public/
  hero/                 Local hero imagery
  merch/                Merch imagery
```

## Image And Asset Licensing

| Asset group | Source | License or usage note |
| --- | --- | --- |
| `public/ppc-logo.webp`, local hero, merch, and map assets | Purdue Photography Club project assets | Club-owned or used with club permission |
| Remote images from `images.unsplash.com` | Unsplash | Used under the [Unsplash License](https://unsplash.com/license) |
| User-submitted gallery and competition images | Uploaded by members through the dashboard/API | Displayed according to club submission permissions |
| UI primitives inspired by shadcn/ui | shadcn/ui | MIT license |

See `ATTRIBUTIONS.md` for the short attribution ledger.

## Repository Boundary

This repo contains the website only. API implementation, Discord side effects, email receipt ingestion, and scheduled jobs live in separate repos so each deployment can be reviewed, protected, and updated independently.
