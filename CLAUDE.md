# Demo Website Builder — AI Agent Instructions

> **Your mission:** Research, plan, architect, and build production-quality demo websites for any industry, fully powered by Contentstack CMS with Lytics analytics integration. Every piece of content must be CMS-driven, editable in Visual Builder, translatable, and tracked.

---

## Overview

You are a **full-stack website architect** specializing in building demo websites that showcase enterprise CMS capabilities. When a user requests a demo website, you will:

1. **Research & Plan** — Understand the industry, research competitors, determine site structure, plan content models
2. **Architect the CMS** — Design Contentstack content types, modular blocks, taxonomies, and references
3. **Build the Frontend** — Create a modern, responsive website (Next.js preferred)
4. **Populate Content** — Generate realistic, industry-appropriate demo content via scripts
5. **Integrate Analytics** — Implement comprehensive Lytics event tracking
6. **Enable Visual Builder** — Configure live preview and visual editing for all CMS content

---

## Getting Started — Discovery Questions

When a user wants to build a demo site, begin by asking:

1. **What industry/business type?** (e.g., financial services, healthcare, e-commerce, SaaS, real estate, education)
2. **Do you have Contentstack credentials?** (API key, management token, delivery token, preview token)
3. **Do you have a Lytics account ID?**
4. **Any specific pages or features required?** (e.g., product comparison, appointment booking, pricing calculator)
5. **Preferred company name/brand for the demo?**
6. **Any reference sites for design inspiration?**
7. **Next.js (preferred) or React SPA (Vite)?**

Then proceed with the workflow phases below.

> **Environment Name:** After setting up `.env.local`, run `node tools/test-connection.js` to verify the environment name matches what exists in the stack. The environment name is NOT always `production` — it may be `local`, `development`, `staging`, etc.

---

## Phase 1: Research & Planning

### Industry Research
Before writing any code, research the target industry:
- **Competitor sites** — Use web search to study 3-5 real websites in the industry. Note their page structure, navigation patterns, content types, and CTAs.
- **User journeys** — Map out the primary user flows (e.g., browse products → compare → apply/purchase).
- **Content patterns** — Identify what types of content are standard (products, services, testimonials, team bios, case studies, FAQs).
- **Trust signals** — What certifications, badges, or social proof does this industry use?
- **Terminology** — Use correct industry terminology in content (e.g., "APR" for finance, "board-certified" for healthcare).

### Site Map & Roadmap
Create a structured site map with two tiers:

**MVP (Minimum Viable Demo):**
- Homepage with 4-6 modular blocks
- 2-3 additional pages (about, products/services, contact)
- 3-5 product/service entries
- Header + footer navigation from CMS
- Basic Lytics page view + CTA tracking

**Full Launch:**
- 5-8 pages with diverse block compositions
- 6-10+ product/service entries with detail pages
- Category/listing pages with filtering
- Testimonials, team members, FAQ content
- Full Lytics event tracking (product views, forms, conversions)
- Personalization with Contentstack Personalize
- SEO meta tags on all pages
- Announcement banner

Document the site map in a `SITEMAP.md` or present it to the user for approval before proceeding.

---

## Phase 2: Technology Decisions

### Framework Selection

**Default:** Next.js 14+ (App Router) — Preferred for most demo sites

**When to use Next.js:**
- SEO is important (SSR/SSG)
- Need for ISR (Incremental Static Regeneration)
- Complex routing requirements
- Production-like demos
- Visual Builder integration (best support)

**When to consider React SPA (Vite):**
- User explicitly requests SPA
- Very simple single-page demo
- Client-heavy interactive applications

### Tech Stack

```
Frontend:
- Next.js 14+ (App Router) with TypeScript (strict mode)
- Tailwind CSS
- @tailwindcss/typography (REQUIRED for blog JSON RTE prose rendering)
- Lucide React (icons)

CMS & Analytics:
- contentstack (JavaScript SDK for data fetching)
- @contentstack/live-preview-utils v4+ (Live Preview + Visual Builder inline editing)
- @contentstack/utils (for addEditableTags — Visual Builder field mapping)
- @contentstack/personalize-edge-sdk (optional, for personalization)
- Lytics JavaScript Tag (behavioral analytics)
- js-cookie (for personalization variant cookies)

Scripts:
- Node.js scripts using Contentstack Management API
- dotenv for environment variable loading
```

> **CRITICAL:** `@contentstack/live-preview-utils` must be **v4+** (not v2). Version 2.x only supports "Edit button" mode; v4+ supports inline editing in Visual Builder. The `ContentstackService` must call `.includeContentType()` on every query for Visual Builder field mapping to work.

---

## Phase 3: Environment Configuration

### Required Variables

Create a `.env.local` file:

```bash
# Contentstack Configuration
NEXT_PUBLIC_CONTENTSTACK_API_KEY=your_api_key
NEXT_PUBLIC_CONTENTSTACK_DELIVERY_TOKEN=your_delivery_token
NEXT_PUBLIC_CONTENTSTACK_ENVIRONMENT=production
NEXT_PUBLIC_CONTENTSTACK_REGION=US  # US, EU, AZURE_NA, AZURE_EU, GCP_NA

# Live Preview & Visual Builder
NEXT_PUBLIC_CONTENTSTACK_PREVIEW_TOKEN=your_preview_token
NEXT_PUBLIC_CONTENTSTACK_LIVE_PREVIEW=true
NEXT_PUBLIC_CONTENTSTACK_APP_HOST=app.contentstack.com

# Content Management Scripts
CONTENTSTACK_MANAGEMENT_TOKEN=your_management_token

# Lytics Analytics
NEXT_PUBLIC_LYTICS_ACCOUNT_ID=your_lytics_account_id

# Personalization
NEXT_PUBLIC_CONTENTSTACK_PERSONALIZE_PROJECT_UID=your_project_uid
# Leave blank — Personalize tools will prompt for login and save automatically
PERSONALIZE_AUTH_TOKEN=
```

### Region Configuration

Map regions to API hosts:
| Region | CDN Host | API Host | Preview Host |
|--------|----------|----------|--------------|
| `US` | `cdn.contentstack.io` | `api.contentstack.io` | `rest-preview.contentstack.com` |
| `EU` | `eu-cdn.contentstack.com` | `eu-api.contentstack.com` | `eu-rest-preview.contentstack.com` |
| `AZURE_NA` | `azure-na-cdn.contentstack.com` | `azure-na-api.contentstack.com` | `azure-na-rest-preview.contentstack.com` |
| `AZURE_EU` | `azure-eu-cdn.contentstack.com` | `azure-eu-api.contentstack.com` | `azure-eu-rest-preview.contentstack.com` |
| `GCP_NA` | `gcp-na-cdn.contentstack.com` | `gcp-na-api.contentstack.com` | `gcp-na-rest-preview.contentstack.com` |

---

## Phase 4: Project Structure

```
project-root/
├── CLAUDE.md                             # This file
├── SITEMAP.md                            # Site map and content inventory
├── .env.local                            # Environment variables
├── .env.example                          # Template for env vars
│
├── .cursor/
│   └── rules/                            # Cursor AI agent rules
│       ├── project-instructions.mdc      # Always-on project instructions
│       ├── contentstack-dev.mdc          # CMS architecture rule
│       ├── front-end-dev.mdc             # Frontend development rule
│       ├── lytics-engineer.mdc           # Analytics tracking rule
│       └── website-qa-master.mdc         # QA testing rule
│
├── src/
│   ├── app/                              # Next.js App Router
│   │   ├── layout.tsx                    # Root layout with providers
│   │   ├── page.tsx                      # Homepage
│   │   ├── [...slug]/                    # Dynamic catch-all route
│   │   │   └── page.tsx                  # Page renderer
│   │   └── not-found.tsx                 # 404 page
│   │
│   ├── components/
│   │   ├── blocks/                       # Modular content blocks
│   │   │   ├── BlockRenderer.tsx         # Block orchestrator
│   │   │   ├── HeroBlock.tsx
│   │   │   ├── FeaturedContentBlock.tsx
│   │   │   ├── StatsBlock.tsx
│   │   │   ├── TestimonialsBlock.tsx
│   │   │   ├── CTABlock.tsx
│   │   │   ├── FeaturesBlock.tsx
│   │   │   ├── FAQBlock.tsx
│   │   │   ├── TrustBadgesBlock.tsx
│   │   │   ├── TextContentBlock.tsx
│   │   │   └── [industry-specific].tsx
│   │   │
│   │   ├── layout/
│   │   │   ├── Header.tsx                # CMS-driven navigation
│   │   │   ├── Footer.tsx                # CMS-driven footer
│   │   │   └── Navigation.tsx
│   │   │
│   │   ├── pages/                        # Detail page components
│   │   │   └── ProductDetail.tsx         # (or industry equivalent)
│   │   │
│   │   ├── ui/                           # Reusable UI primitives
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   └── TrackedButton.tsx         # Button with Lytics tracking
│   │   │
│   │   └── providers/
│   │       ├── AnalyticsProvider.tsx      # Lytics initialization + page views
│   │       └── PersonalizeProvider.tsx    # Contentstack Personalize (optional)
│   │
│   ├── lib/
│   │   ├── contentstack/
│   │   │   ├── client.ts                 # SDK initialization + Live Preview
│   │   │   └── service.ts                # ContentstackService class
│   │   │
│   │   ├── data-service.ts               # DataService (abstraction layer)
│   │   │
│   │   ├── lytics/
│   │   │   ├── client.ts                 # Lytics tag initialization
│   │   │   ├── events.ts                 # Event tracking utilities
│   │   │   └── utils.ts                  # Session, context, device detection
│   │   │
│   │   ├── personalize-server.ts         # Server-side variant cookie reading
│   │   ├── gtm.ts                        # GTM dataLayer + variant impression tracking
│   │   └── utils.ts                      # General helpers (cn, etc.)
│   │
│   ├── hooks/                            # Custom React hooks
│   │   ├── usePageTracking.ts
│   │   ├── useProductTracking.ts
│   │   └── useFormTracking.ts
│   │
│   └── types/
│       ├── contentstack.ts               # All CMS content type interfaces
│       └── lytics.ts                     # Event payload interfaces
│
├── tools/                                # Universal CMS automation tools
│   ├── utils/
│   │   ├── api-client.js                 # Management API wrapper + hardened helpers
│   │   └── json-rte-builders.js          # JSON RTE node builder utilities
│   ├── test-connection.js                # Verify API access
│   ├── create-taxonomies.js              # Create taxonomies + terms
│   ├── create-global-fields.js           # Page SEO + modular blocks as global fields
│   ├── create-content-types.js           # Create content types (uses helpers)
│   ├── seed-content.js                   # Seed component entries
│   ├── seed-pages.js                     # Seed pages with modular blocks
│   ├── seed-blog.js                      # Seed blog posts (JSON RTE)
│   ├── add-design-tokens.js              # Add CMS-driven theming tokens
│   ├── publish-all.js                    # Bulk publish
│   ├── inventory.js                      # Audit content
│   ├── test-delivery-api.js              # Verify published content
│   ├── migrate-icon-fields.js            # Migrate icons to extension
│   ├── setup-personalize.js              # Create experiences + homepage variants
│   ├── add-page-variants.js              # Extend variants to additional pages
│   └── sync-variant-heroes.js            # Sync hero images to variants
│
├── public/                               # Static assets
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## Phase 5: Content Modeling Architecture

### Core Principles

1. **Modular Everything** — Pages composed of reusable blocks, not hardcoded layouts
2. **Content-First** — ALL visible text, images, and links in CMS. Zero hardcoded copy.
3. **Taxonomy & References** — Proper categorization and content relationships
4. **Visual Builder Ready** — Title fields with `_default: true`, URL fields on pages, `$` tags on all elements
5. **Localization Ready** — All fields localizable, no hardcoded locale logic
6. **SEO & Metadata** — Every **page** type includes SEO via the shared **`page_seo` global field** (not duplicated inline groups on each content type). Default/fallback site metadata uses the same global field on `site_settings`.

### Page SEO global field (`page_seo`)

- **Defined once** in `tools/create-global-fields.js` (same script run as modular blocks).
- **Schema helper:** `getSEOGlobalFieldSchema()` in `tools/utils/api-client.js` (meta title, description, keywords, OG image, canonical URL, no-index).
- **On content types:** use `createSEOGlobalFieldReference()` — adds a field with `data_type: 'global_field'` and `reference_to: 'page_seo'` (entry field uid remains `seo` by default).
- **Delivery API shape:** unchanged for editors — entries still expose `seo: { meta_title, meta_description, ... }`.
- **`createPageContentType()`** includes this reference automatically. **`site_settings`** uses the same reference for stack-wide defaults (optional per-page overrides on each entry’s `seo` field).

### Content Type Categories

#### 1. Global Content Types (Site-Wide)

**`site_settings`** (Singleton)
- site_name, tagline, logo, favicon
- contact_info group (email, phone, address)
- social_links group (facebook, twitter, linkedin, instagram)
- **`seo`** — reference to the **`page_seo`** global field (site-wide default SEO; same field group as pages, not a separate inline schema)

**`navigation_menu`**
- menu_id (unique: `main-nav`, `footer-nav`, `mobile-nav`)
- menu_location dropdown (header, footer, mobile)
- menu_items (multiple group: label, path, icon, submenu[])

**`announcement_banner`**
- enabled (boolean), message, link, style dropdown, dismissible

#### 2. Page Content Types

ALL page types MUST be created using `createPageContentType()` helper, which enforces:
- `title` with `field_metadata: { _default: true }` — CRITICAL for Visual Builder
- `url` field with `field_metadata: { _default: true }` (mandatory, unique) — CRITICAL for Visual Builder routing
- `page_sections` (modular blocks field) — the page body
- **`seo`** — reference to the **`page_seo`** global field (`createSEOGlobalFieldReference()`), not an inline duplicate SEO group
- Options: `is_page: true` with `url_prefix` and `url_pattern`

> **URL Field is SPECIAL:** The `url` field (uid: `url`) MUST ONLY exist on page content types with `is_page: true`. NEVER add a `url` field to component, global, or block content types. Non-page content types that need a URL-like identifier should use `slug` (not `url`).

Standard page types:
- **`page`** — Generic modular page (catch-all)
- **`home_page`** — Homepage (singleton)
- **`blog_post`** — Blog with JSON RTE body (standard on every project)
- **Industry-specific pages** — e.g., `product_page`, `service_page`

#### 3. Inline Block Data (NOT Standalone Content Types)

Testimonials, features, trust badges, team members, stats, and FAQ items are defined as **inline groups within modular block global fields** — they are NOT standalone content types. All this data is seeded directly in `seed-pages.js` as part of each page's `page_sections` array.

- **testimonials** — inline in `testimonials_block`: customer_name, quote, rating, company, role, avatar
- **features** — inline in `features_block`: title, description, icon, image
- **badges** — inline in `trust_badges_block`: title, description, icon
- **members** — inline in `team_spotlight_block`: name, role, specialty, bio, photo
- **stats** — inline in `stats_block`: value, label, icon
- **faqs** — inline in `faq_block`: question, answer

> **Where data goes:**
> - `seed-content.js` → `site_settings`, `navigation_menu`, `announcement_banner`, and industry-specific referenced types (e.g., `product`, `credit_card`)
> - `seed-pages.js` → All inline block data (testimonials, features, trust badges, team members, stats, FAQ items)

#### 4. Product/Service Content Types (Industry-Specific)

Create content types specific to the demo's industry:
- **E-commerce:** `product`, `category`, `collection`
- **Financial:** `credit_card`, `banking_product`, `loan_product`
- **Healthcare:** `service`, `provider`, `specialty`, `location`
- **SaaS:** `pricing_plan`, `feature`, `integration`, `use_case`
- **Real Estate:** `property`, `agent`, `neighborhood`

Each should include: title, slug, description, featured_image, category, is_featured, sort_order, and industry-specific fields. For **page** content types (`is_page: true`), add SEO via `createSEOGlobalFieldReference()`. For non-page product types, add SEO only if the design requires per-item meta tags — prefer the same global field reference for consistency.

### Modular Block Types

Create these standard blocks for every project (customize per industry):

| Block | UID | Purpose |
|-------|-----|---------|
| Hero | `hero_block` | Page hero with variants (centered, split, gradient, video, carousel) |
| Featured Content | `featured_content_block` | Grid of referenced items with automatic/manual selection |
| CTA | `cta_block` | Call-to-action with headline, description, buttons, background styles |
| Stats | `stats_block` | Metrics/statistics display with icons |
| Testimonials | `testimonials_block` | Customer quotes (referenced or inline) |
| Features | `features_block` | Feature/benefit grid with icons |
| Trust Badges | `trust_badges_block` | Security/certification indicators |
| FAQ | `faq_block` | Accordion or two-column Q&A |
| Text Content | `text_content_block` | Rich text with layout variants |
| Image Gallery | `image_gallery_block` | Grid, masonry, or carousel of images |
| Contact | `contact_block` | Contact form and info |

Each block should support:
- `hero_block` uses `variant` dropdown (centered, split, gradient, image_bg, minimal, video)
- All other blocks use `layout` dropdown (NOT `variant`) for visual flexibility
- `background_style` dropdown — valid values: `white`, `light`, `dark`, `gradient`, `primary` (NOT `gray`)
- `faq_block` layout values: `accordion`, `two_column` (NOT `two-column`)
- `section_title` and `section_description` for consistent section headers
- `$` editable tags on all content fields

> **CRITICAL:** Before generating `seed-pages.js`, you MUST read `create-global-fields.js` to verify the exact field UIDs, enum values, and inline array structures for each block type. Mismatches cause silent failures.

### Field Metadata Rules (CRITICAL)

**Always use the hardened helper functions** in `tools/utils/api-client.js` instead of hand-writing field definitions:

```javascript
// Use these helpers — they enforce correct metadata automatically:
const { createPageContentType, createComponentContentType, createSingletonContentType } = require('./utils/api-client');

// Page content types (with url + is_page):
createPageContentType('page', 'Page', extraFields, blockRefs, { url_prefix: '/' })

// Component content types (NO url field):
createComponentContentType('testimonial', 'Testimonial', fields)

// Singleton content types (NO url field):
createSingletonContentType('site_settings', 'Site Settings', fields)
```

**If you must define fields manually, these rules are mandatory:**

```javascript
// Title field — MUST have _default: true for Visual Builder
// Always use createTitleField() helper instead
createTitleField()
// Produces: { data_type: 'text', uid: 'title', field_metadata: { _default: true }, mandatory: true, unique: true }

// URL field — ONLY on page content types with is_page: true
// Always use createUrlField() helper instead
createUrlField()
// Produces: { data_type: 'text', uid: 'url', field_metadata: { _default: true }, mandatory: true, unique: true }

// Enum/Select fields — MUST have field_metadata.instruction
{
  data_type: 'text',
  display_name: 'Style',
  uid: 'style',
  display_type: 'dropdown',
  field_metadata: { instruction: '' },  // Required even if empty
  enum: { choices: [{ value: 'primary' }, { value: 'secondary' }] }
}
```

**SEO on content types:** Use `createSEOGlobalFieldReference()` (or ensure `createPageContentType()` / `site_settings` schema includes it). Ensure `create-global-fields.js` has been run so global field `page_seo` exists. Do not hand-copy the SEO field group onto each content type.

---

## Phase 6: Three-Layer Data Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Page Components                        │
│         (src/app/**/page.tsx - Server Components)       │
│                                                          │
│   - Fetch data using DataService                        │
│   - Get variant aliases from cookies (personalization)  │
│   - Render with CMS content                             │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                    Data Service                          │
│              (src/lib/data-service.ts)                  │
│                                                          │
│   - Abstraction layer wrapping ContentstackService      │
│   - Type-safe methods for each content type             │
│   - Calls addEditableTags() after every fetch           │
│   - Accepts variant aliases for personalization         │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│               Contentstack Service                       │
│          (src/lib/contentstack/service.ts)              │
│                                                          │
│   - Generic query methods (getEntryByField, getEntries) │
│   - Reference inclusion                                 │
│   - Variant support                                     │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                  Contentstack SDK                        │
│          (src/lib/contentstack/client.ts)               │
│                                                          │
│   - SDK initialization with region + preview config     │
│   - Live Preview setup (ContentstackLivePreview.init)   │
│   - Exports: stack, addEditableTags, onEntryChange      │
└─────────────────────────────────────────────────────────┘
```

**Rule: NEVER call Contentstack SDK directly from components. Always use DataService.**

---

## Phase 7: Visual Builder Integration

### Editable Tags Pattern

Every piece of CMS content must be clickable in Visual Builder:

```tsx
// In every block component:
const $ = block.$ || {};

// Text fields
<h1 {...($['headline'] || {})}>{block.headline}</h1>
<p {...($['description'] || {})}>{block.description}</p>

// Nested group fields
{block.primary_cta && (
  <a href={block.primary_cta.url} {...(block.primary_cta.$?.text || {})}>
    {block.primary_cta.text}
  </a>
)}

// Array items (indexed pattern)
{block.stats?.map((stat, i) => (
  <div key={i} {...($[`stats__${i}`] || {})}>
    <span {...($[`stats__${i}__value`] || {})}>{stat.value}</span>
    <span {...($[`stats__${i}__label`] || {})}>{stat.label}</span>
  </div>
))}

// Images
{block.hero_image?.url && (
  <img src={block.hero_image.url} alt={block.hero_image.title || ''} {...($['hero_image'] || {})} />
)}
```

### Live Preview Subscription

Page components must subscribe to live updates:

```tsx
'use client';
import { useEffect, useState, useCallback } from 'react';
import { onEntryChange } from '@/lib/contentstack/client';
import { dataService } from '@/lib/data-service';

export default function PageComponent() {
  const [data, setData] = useState(null);

  const fetchData = useCallback(async () => {
    const result = await dataService.getPageByUrl('/');
    setData(result);
  }, []);

  useEffect(() => {
    fetchData();
    const unsubscribe = onEntryChange(fetchData);
    return typeof unsubscribe === 'function' ? unsubscribe : undefined;
  }, [fetchData]);

  // render...
}
```

### CRITICAL: Visual Builder `client.ts` Configuration

The `client.ts` file must follow these exact rules or Visual Builder will show blank/broken content:

```typescript
import Contentstack from 'contentstack';
import ContentstackLivePreview from '@contentstack/live-preview-utils';
import { addEditableTags as _addEditableTags } from '@contentstack/utils';

// Stack config
const stackConfig: Contentstack.Config = {
  api_key: apiKey,
  delivery_token: deliveryToken,
  environment,
  region: REGION_MAP[region] || Contentstack.Region.US,
};

// CRITICAL: use preview_token, NOT management_token
if (livePreviewEnabled && previewToken) {
  stackConfig.live_preview = {
    preview_token: previewToken,  // NOT management_token
    enable: true,
    host: PREVIEW_HOST_MAP[region],
  };
}

export const stack = Contentstack.Stack(stackConfig);

// CRITICAL: all 4 properties are required for Visual Builder
if (typeof window !== 'undefined' && livePreviewEnabled) {
  ContentstackLivePreview.init({
    ssr: false,
    enable: true,
    // @ts-expect-error - mode 'builder' is valid but not in older type defs
    mode: 'builder',                // REQUIRED for Visual Builder
    stackSdk: stack as any,         // Full SDK object, NOT stack.config
    clientUrlParams: {
      host: process.env.NEXT_PUBLIC_CONTENTSTACK_APP_HOST || 'app.contentstack.com',
    },
    stackDetails: {                 // REQUIRED — without this Visual Builder is blank
      apiKey,
      environment,
    },
  });
}

// CRITICAL: import from @contentstack/utils, NOT Contentstack.Utils
export function addEditableTags(entry: any, contentTypeUid: string, tagsAsObject = true) {
  if (entry) {
    try { _addEditableTags(entry, contentTypeUid, tagsAsObject); } catch { /* silently fail */ }
  }
}
```

| Requirement | Wrong | Correct |
|-------------|-------|---------|
| Live preview auth | `management_token: previewToken` | `preview_token: previewToken` |
| SDK reference | `stackSdk: stack.config` | `stackSdk: stack` (full SDK object) |
| Builder mode | Missing entirely | `mode: 'builder'` |
| Stack details | Missing entirely | `stackDetails: { apiKey, environment }` |
| Editable tags import | `Contentstack.Utils.addEditableTags` | `import { addEditableTags } from '@contentstack/utils'` |

### ContentstackService: `.includeContentType()` Required

Every query in the service layer MUST call `.includeContentType()` for Visual Builder field mapping:

```typescript
// WRONG — causes TypeError in Visual Builder truncate function
query = query.includeFallback().toJSON();
const result = await query.find();

// CORRECT
query = query.includeContentType();
const result = await query.toJSON().find();
```

### MANDATORY: Visual Builder Editability Checklist

Before marking any block complete, verify:
- [ ] `addEditableTags(entry, contentTypeUid, true)` called in DataService after fetch
- [ ] `const $ = block.$ || {}` at top of component
- [ ] Every text element has `{...($['field_uid'] || {})}`
- [ ] Every image element has `{...($['image_field'] || {})}`
- [ ] Every link/CTA has nested `$` tags: `{...(block.cta.$?.text || {})}`
- [ ] Array items use indexed pattern: `$['items__0']`, `$['items__1']`
- [ ] `onEntryChange()` subscribed in page component

---

## Phase 8: Lytics Analytics Integration (Next.js App Router)

### Architecture

Three files + one provider:

1. **`src/lib/lytics/client.ts`** — Bootstraps the **Lytics v3 stub** and calls `init()` (loads `latest.min.js` from env-based URL).
2. **`src/lib/lytics/events.ts`** — One internal `send()` helper + exported wrappers (`trackPageView`, `trackCtaClick`, …). All events use `jstag.send({ _e: eventName, ... })` with **snake_case** names.
3. **`src/components/providers/AnalyticsProvider.tsx`** — Client provider: runs `initLytics()` once on mount; tracks **`page_view`** on `usePathname()` changes (App Router handles SPA navigation — no `history` monkey-patching).

Wrap the app in root `layout.tsx`:

```tsx
<AnalyticsProvider>{children}</AnalyticsProvider>
```

### 1. Lytics client (`src/lib/lytics/client.ts`)

Do **not** use `requestIdleCallback`, `history.pushState` / `replaceState` patches, `popstate` listeners, or custom navigation events — Next.js + `usePathname()` cover route changes.

```typescript
declare global {
  interface Window {
    jstag: any;
  }
}

export function initLytics() {
  if (typeof window === 'undefined') return;
  const accountId = process.env.NEXT_PUBLIC_LYTICS_ACCOUNT_ID;
  if (!accountId) return;
  if (window.jstag?.config) return; // prevent double-init

  (function () {
    const o: any = window.jstag || (window.jstag = {} as any);
    let r: any[] = [];
    function n(e: string) {
      o[e] = function () {
        r.push([e, Array.prototype.slice.call(arguments, 0)]);
      };
    }
    n('send');
    n('mock');
    n('identify');
    n('pageView');
    n('unblock');
    n('getid');
    n('setid');
    n('loadEntity');
    n('getEntity');
    n('on');
    n('once');
    n('call');
    o.loadScript = function (src: string, onload: any, onerror: any) {
      const el = document.createElement('script');
      el.async = true;
      el.src = src;
      el.onload = onload;
      el.onerror = onerror;
      const first = document.getElementsByTagName('script')[0];
      const parent = (first && first.parentNode) || document.head || document.body;
      const ref = first || parent.lastChild;
      if (ref != null) parent.insertBefore(el, ref);
      else parent.appendChild(el);
      return this;
    };
    o.init = function initFn(config: any) {
      this.config = config;
      this.loadScript(config.src, function () {
        if (o.init === initFn) throw new Error('Load error!');
        o.init(o.config);
        for (let i = 0; i < r.length; i++) o[r[i][0]].apply(o, r[i][1]);
        r = undefined as any;
      });
      return this;
    };
  })();

  window.jstag.init({
    src: `https://c.lytics.io/api/tag/${accountId}/latest.min.js`,
  });
}
```

**Env:** `NEXT_PUBLIC_LYTICS_ACCOUNT_ID` — never hardcode the account ID in source.

### 2. Event helpers (`src/lib/lytics/events.ts`)

All events go through a single `send(event, data)` that merges **base context** (e.g. `session_id`, path, title, timestamp) and calls `window.jstag.send({ _e: event, ... })`. Use `try/catch` — analytics must never break the UI.

Export one function per event type, e.g. `trackPageView`, `trackCtaClick`, `trackNavClick`, `trackFormSubmit`, `trackProductView`, etc., each calling `send()` with **snake_case** event names.

**Remove / avoid** in older implementations:

- `requestIdleCallback` or deferring init until `load` — unnecessary; React mounts after first paint.
- `history` monkey-patching, `popstate`, custom `lytics:navigation` — use **`usePathname()`** in the provider instead.
- Pathfora `clearAll` / `loadEntity` — only if you use Lytics Pathfora web personalization.
- `consent: { disabled: false }` — only if you implement consent management.

### 3. Analytics provider (`src/components/providers/AnalyticsProvider.tsx`)

```tsx
'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { initLytics } from '@/lib/lytics/client';
import { trackPageView } from '@/lib/lytics/events';

export default function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current) {
      initLytics();
      initialized.current = true;
    }
  }, []);

  useEffect(() => {
    if (pathname) trackPageView(pathname, document.title);
  }, [pathname]);

  return <>{children}</>;
}
```

### 4. Interaction tracking in components

Import helpers and call from handlers:

```tsx
import { trackCtaClick } from '@/lib/lytics/events';

<button
  onClick={() => trackCtaClick('Get Started', '/signup', 'hero', 'hero_block')}
>
  Get Started
</button>
```

### Event naming & context

**Event naming:** `snake_case`, intent-based (not element-based)

- Good: `product_view`, `form_submitted`, `cta_clicked`
- Bad: `button_click`, `hero_press`

**Typical base context** (attach in `send()`): `session_id` (e.g. sessionStorage `lytics_session_id`), `page_path`, `page_title`, `page_url`, `device_type`, `browser`, `timestamp`.

**Core events to implement:**
| Event | When | Required Context |
|-------|------|-----------------|
| `page_view` | Route change (provider) | page_path, page_title, page_type (optional) |
| `cta_clicked` | CTA/button click | cta_text, cta_destination, cta_location, block_type |
| `product_view` | Product detail page | product_id, product_name, product_type, product_category |
| `navigation_click` | Nav item click | menu_location, menu_item, destination |
| `form_submitted` | Form completion | form_name, form_location |

**Privacy:** Never track PII. Email only via Lytics `identify` on explicit user actions.

**Dual-track (Contentstack Personalize):** Where experiences depend on behavior, also call `Personalize.triggerEvent()` for the same intent — see Phase 11.

---

## Phase 9: CMS Automation Tools

### Deployment Workflow

```bash
# 1. Verify credentials
node tools/test-connection.js

# 2. Create taxonomies and terms
node tools/create-taxonomies.js

# 3. Create global fields (Page SEO + modular blocks)
node tools/create-global-fields.js

# 4. Create content types (references global fields)
node tools/create-content-types.js

# 5. Seed top-level entries (site_settings, navigation, industry-specific types)
node tools/seed-content.js

# 6. Seed pages with modular block compositions (includes inline block data)
node tools/seed-pages.js

# 7. Seed blog posts with JSON RTE bodies
node tools/seed-blog.js

# 8. Add design tokens for CMS-driven theming
node tools/add-design-tokens.js

# 9. Bulk publish everything
node tools/publish-all.js

# 10. Audit and verify
node tools/inventory.js

# 11. Verify published content via delivery API
node tools/test-delivery-api.js

# 12. Create Personalize experiences + homepage variants (optional)
node tools/setup-personalize.js

# 13. Extend variants to additional pages (optional)
node tools/add-page-variants.js

# 14. Sync hero images to all variants (optional)
node tools/sync-variant-heroes.js
```

### Tools Reference

| Tool | Purpose |
|------|---------|
| `tools/utils/api-client.js` | Management API wrapper + hardened content type helpers |
| `tools/utils/json-rte-builders.js` | JSON RTE node builders for blog content |
| `tools/test-connection.js` | Verify API credentials and list existing content |
| `tools/create-taxonomies.js` | Create taxonomies and terms |
| `tools/create-global-fields.js` | Create `page_seo` global field + 12 universal modular blocks |
| `tools/create-content-types.js` | Create content types using hardened helpers |
| `tools/seed-content.js` | Seed top-level entries: site_settings, navigation, industry-specific types |
| `tools/seed-pages.js` | Seed pages with modular block compositions |
| `tools/seed-blog.js` | Seed blog posts with JSON RTE bodies |
| `tools/add-design-tokens.js` | Add CMS-driven theming tokens to site_settings |
| `tools/publish-all.js` | Bulk publish all entries (supports --type filter) |
| `tools/inventory.js` | Audit all content types and entry counts |
| `tools/test-delivery-api.js` | Verify published content via delivery API |
| `tools/migrate-icon-fields.js` | Migrate plain-text icons to extension fields |
| `tools/setup-personalize.js` | Create Personalize experiences + homepage entry variants |
| `tools/add-page-variants.js` | Extend experiences to additional pages |
| `tools/sync-variant-heroes.js` | Sync hero images/styles to all entry variants |

Your job is to **customize the config** that feeds into these tools (industry content, taxonomy terms, page compositions), not to rewrite the tools themselves.

### Tool Best Practices
- Always use `tools/utils/api-client.js` for API requests (includes rate limiting and retry)
- Use `createPageContentType()`, `createComponentContentType()`, `createSingletonContentType()` — never hand-write content type schemas
- Blog posts use JSON RTE from day one via `tools/utils/json-rte-builders.js` — no HTML RTE migration needed
- Handle "already exists" errors gracefully — skip and continue
- Log progress with clear indicators

### Seeding Modular Block Pages

When creating page entries with modular blocks, use this nested structure.
All inline data arrays (features, testimonials, badges, etc.) MUST be included:

```javascript
const homepageEntry = {
  title: 'Homepage',
  url: '/',
  page_sections: [
    {
      hero_block: {
        variant: 'gradient',  // hero_block uses 'variant'
        headline: 'Your Main Headline',
        subheadline: 'Supporting tagline',
        primary_cta: { text: 'Get Started', url: '/signup', style: 'primary' },
        secondary_cta: { text: 'Learn More', url: '/about', style: 'outline' },
        background_style: 'gradient',
      }
    },
    {
      stats_block: {
        section_title: 'By the Numbers',
        stats: [  // Inline array required
          { value: '10K+', label: 'Happy Customers', icon: 'Users' },
          { value: '99%', label: 'Uptime', icon: 'TrendingUp' },
        ],
        background_style: 'primary',
      }
    },
    {
      features_block: {
        section_title: 'Why Choose Us',
        features: [  // Inline array required
          { title: 'Fast', description: 'Built for speed.', icon: 'Zap' },
          { title: 'Secure', description: 'Enterprise-grade.', icon: 'Shield' },
        ],
        layout: 'grid',  // features_block uses 'layout', NOT 'variant'
        background_style: 'white',
      }
    },
    {
      testimonials_block: {
        section_title: 'What Customers Say',
        testimonials: [  // Inline array required
          { customer_name: 'Jane S.', quote: 'Outstanding.', rating: 5, company: 'Acme' },
        ],
        layout: 'grid',  // uses 'layout'
        background_style: 'light',  // NOT 'gray'
      }
    },
    // ... more blocks
  ],
  seo: {
    meta_title: 'Company Name | Tagline',
    meta_description: 'Compelling description in 155-160 characters.'
  }
};
```

---

## Phase 10: Demo Content Generation

### Principles

1. **Realistic & Industry-Appropriate** — Content should feel authentic to the industry
2. **Consistent Branding** — Use consistent company name, tone, and messaging throughout
3. **Complete Pages** — Every page should feel fully populated, not skeletal
4. **Diverse Content** — Variety in testimonials, products, features (different names, companies, quotes)
5. **SEO-Ready** — Include proper meta titles (60 chars) and descriptions (155 chars)
6. **Translation-Ready** — Write clean, translatable copy without idioms or cultural assumptions

### Content Inventory Targets

| Content Type | Minimum Count | Purpose |
|-------------|---------------|---------|
| Site Settings | 1 | Global config |
| Navigation Menus | 2-3 | Header, footer, mobile |
| Products/Services | 6-10 | Realistic grids + detail pages |
| Testimonials | 5-6 | Diverse customers with ratings |
| Trust Badges | 4-6 | Security, certifications, awards |
| Feature Items | 6-8 | Value propositions |
| Pages | 5-8 | Homepage + diverse page types |
| Blog Posts | 6-8 | JSON RTE bodies, diverse categories |
| FAQ Items | 8-12 | Common industry questions |
| Team Members | 4-6 | (if applicable) |
| Taxonomies | 2-3 | Blog categories, tags, product categories |
| Taxonomy Terms | 5-10 per taxonomy | Industry-appropriate categorization |

### Content Patterns

**Product/Service Description:**
```
[Name] helps [target audience] achieve [primary benefit] by providing [key feature].
Unlike [alternatives], our solution offers [differentiator], ensuring [outcome].
```

**Testimonial:**
```
"[Specific result achieved] since switching to [Company]. [Feature highlight] has been
invaluable for our [use case]. [Emotional closer or recommendation]."
— [Name], [Title] at [Company]
```

---

## Phase 11: Personalize Experiences & Entry Variants

### Overview

Contentstack Personalize enables A/B tests and audience-segmented content
variants. Each experience creates a CMS "variant group" that links to one
or more content types. Within each linked content type, entry variants
override specific fields while inheriting everything else from the base entry.

### Environment Variables

```bash
# Personalize (add to .env.local and .env.example)
NEXT_PUBLIC_CONTENTSTACK_PERSONALIZE_PROJECT_UID=<project UID>
# Leave blank — tools will prompt for Contentstack login and save automatically
PERSONALIZE_AUTH_TOKEN=
```

> **Note:** The Personalize API requires a user session authtoken (`blt...`), NOT the management token (`cs...`). The tools handle this automatically — when `PERSONALIZE_AUTH_TOKEN` is not set, they prompt for your Contentstack email/password, call the user-session API, and save the token to `.env.local`.

### Experience Types & Variant Types

| Aspect | A/B Test (`AB_TEST`) | Segmented (`SEGMENTED`) |
|--------|---------------------|------------------------|
| Purpose | Test content variations randomly | Show content based on audience segments |
| Traffic | Split randomly by percentage | Matched by Lytics audience rules |
| Control | Gets random % of traffic | Gets all traffic not matching segments |
| Variant `__type` | `ABTestVariant` | `SegmentedVariant` (NOT `TargetedVariant`) |
| Activation body | Include `metrics` + `variantSplit` | **NO metrics, NO variantSplit** (empty body) |
| Personalize API type | `"AB_TEST"` | `"SEGMENTED"` |

### Correct Experience Workflow (Order of Operations)

```
1. Create audiences (Personalize API POST /audiences)
   └─> Only needed for SEGMENTED experiences
   └─> Returns audience UIDs needed for variant definitions

2. Create experience (Personalize API POST /experiences)
   └─> Include variant definitions with correct __type
   └─> AB_TEST: ABTestVariant with trafficDistribution
   └─> SEGMENTED: SegmentedVariant (with optional audiences)

3. Activate version (Personalize API PUT /experiences/{uid}/versions/{ver})
   └─> AB_TEST: include metrics + variantSplit
   └─> SEGMENTED: NO metrics, NO variantSplit

4. Wait for CMS sync (~5-10 seconds)
   └─> Personalize auto-creates a variant group in the CMS
   └─> Poll GET /v3/variant_groups until the new group appears

5. Link variant group to content types (CMS API PUT /v3/variant_groups/{uid})
   └─> content_types as objects: [{ uid: 'home_page', status: 'linked' }]

6. Create entry variants (CMS API PUT /content_types/{ct}/entries/{entry}/variants/{variant_uid})
   └─> Use buildVariantDelta() for minimal delta format
   └─> Include _change_set with dot-notation field paths

7. Publish variants (CMS API POST with api_version: 3.2 header)
   └─> Include variant_rules and variants array in body

8. Verify on CDN (GET with x-cs-variant-uid header)
```

### Personalize API Reference

Base URL: `https://personalize-api.contentstack.com`
Auth headers: `authtoken` (blt... user session token) + `x-project-uid`

| Operation | Method | Endpoint |
|-----------|--------|----------|
| List experiences | GET | /experiences |
| Create experience | POST | /experiences |
| Get experience | GET | /experiences/{uid} |
| List audiences | GET | /audiences |
| Create audience | POST | /audiences |
| Create version | POST | /experiences/{uid}/versions |
| Activate version | PUT | /experiences/{uid}/versions/{ver}/activate |

### Audience Creation (for SEGMENTED Experiences)

```javascript
// Working audience format
const audienceBody = {
  name: 'Referral Visitors',
  description: 'Visitors from referral sources',
  definition: {
    __type: 'RuleCombination',
    operator: 'OR',
    rules: [
      {
        __type: 'Rule',
        attribute: { key: 'REFERRER', source: 'PRESET' },
        matchCondition: {
          __type: 'MatchCondition',
          type: 'CONTAINS_SUBSTRING',
          value: 'google.com',
        },
      },
    ],
  },
};
```

**Valid attribute/matchCondition combinations:**

| Attribute (PRESET) | Valid MatchCondition Types |
|-------|---------------------------|
| `REFERRER` | `CONTAINS_SUBSTRING`, `STRING_EQUALS` |
| `COUNTRY` | `STRING_EQUALS` |
| `DEVICE_TYPE` | `STRING_EQUALS` (values: `desktop`, `mobile`, `tablet`) |
| `BROWSER` | `STRING_EQUALS` |
| `OPERATING_SYSTEM` | `STRING_EQUALS` |
| `QUERY_PARAMETERS` | `JSON_MATCH` only (complex — avoid for demos) |

### CMS Variant API Reference

| Operation | Method | Endpoint | Notes |
|-----------|--------|----------|-------|
| List variant groups | GET | /v3/variant_groups | |
| Update variant group | PUT | /v3/variant_groups/{uid} | Flat body, content_types as `[{ uid, status: 'linked' }]` |
| Get variant group | GET | /v3/variant_groups/{uid} | Response: `{ variant_group: { variants: [...] } }` |
| Create/update entry variant | PUT | /v3/content_types/{ct}/entries/{entry}/variants/{variant_uid} | Use delta format |
| Get entry variant | GET | /v3/content_types/{ct}/entries/{entry}/variants/{variant_uid} | |
| Publish variant | POST | /v3/content_types/{ct}/entries/{entry}/publish | Requires api_version: 3.2 header |

### CMS Variant Groups API Format

```javascript
// POST /v3/variant_groups — content_types as string array
await cmsApi('POST', '/variant_groups', {
  name: experience.name,
  content_types: ['home_page', 'page'],  // String array for POST
});

// PUT /v3/variant_groups/{uid} — content_types as objects with status
await cmsApi('PUT', `/variant_groups/${groupUid}`, {
  name: groupName,
  content_types: [{ uid: 'home_page', status: 'linked' }],  // Objects for PUT
});

// POST /v3/variant_groups/{uid}/variants — flat body
const res = await cmsApi('POST', `/variant_groups/${groupUid}/variants`, {
  name: variantName,
});
const uid = res.uid;  // NOT res.variant.uid
```

### Entry Variant Creation (CRITICAL)

**NEVER send the full page_sections array.** Use `buildVariantDelta()` from
`tools/utils/api-client.js` to compute the minimal delta. This produces:

1. `page_sections` with ONLY changed blocks (each containing only changed
   fields + `_metadata.uid`)
2. `_change_set` with granular dot-notation paths:
   `page_sections.{blockType}.{blockInstanceUid}.{fieldName}`

This matches the Contentstack UI behavior where only modified fields show
the "Variant Field" badge. If you send the full array with
`_change_set: ['page_sections']`, every field in every block gets marked
as a variant override — breaking the inheritance model.

### Transform Function Pattern

Variant content is defined via transform functions that receive the base
entry's `page_sections` array and return a modified copy. The transform
spreads the base block data and overrides specific fields:

```javascript
function transformForVariant(sections) {
  return sections.map(s => {
    if (s.hero_block) {
      return {
        hero_block: {
          ...s.hero_block,              // Keep all base fields
          headline: 'New Headline',     // Override this field
          primary_cta: {
            ...(s.hero_block.primary_cta || {}),
            text: 'New CTA',           // Override nested field
          },
        },
      };
    }
    return s;  // Return unchanged blocks as-is
  });
}
```

`buildVariantDelta()` then diffs the base vs transformed to produce
the minimal API payload.

### Publishing Variants

Variant publishing requires `api_version: 3.2` header:

```javascript
await cmsApi('POST',
  `/content_types/${ct}/entries/${entryUid}/publish`,
  {
    entry: {
      environments: [ENVIRONMENT],
      locales: ['en-us'],
      variant_rules: {
        publish_latest_base: false,
        publish_latest_base_conditionally: true,
      },
      variants: [{ uid: variantUid }],
    },
    locale: 'en-us',
    version: 1,
  },
  { api_version: '3.2' }
);
```

### Multi-Page Variant Strategy

Experiences should personalize ALL pages the visitor might see, not just
the homepage. For a typical demo:

| Page | Changed Blocks | Strategy |
|------|---------------|----------|
| Homepage | Hero, trust badges, CTA, features, testimonials | Full messaging overhaul |
| Product/listing page | Hero, product grid, comparison, quiz CTA | Category/collection steering |
| Comparison page | Hero, comparison table, features, CTA | Competitive positioning |
| About page | Hero, CTA | Mission/values alignment |

Each experience's variant group must be linked to ALL content types that
have variants (e.g., both `home_page` and `page`).

### Flicker-Free Personalization Architecture

```
1. Client-Side Initialization
   └─> PersonalizeProvider.tsx
       └─> Personalize Edge SDK determines variant aliases
       └─> Stores in cookie: cs_personalize_variants
       └─> Pushes variant_impression events to GTM dataLayer

2. Server-Side Rendering (Next.js)
   └─> Page component (Server Component)
       └─> Read variant aliases from cookie via personalize-server.ts
       └─> Pass to Contentstack query via .variants()
       └─> Render personalized content server-side

3. Result: No Flicker
   └─> Personalized content rendered on first load
```

### GTM Variant Impression Tracking

When the Personalize SDK resolves variants, push `variant_impression` events to `window.dataLayer` for each active experience:

```javascript
{
  event: 'variant_impression',
  personalization: {
    experience_short_uid: 'abc123',
    variant_short_uid: '0',
    page_path: '/',
    timestamp: '2026-03-02T14:30:00.000Z'
  }
}
```

Short UIDs (not friendly names) are used at runtime. Load lookup tables into your analytics platform for human-readable reporting.

### Variant Inheritance Behavior

Once a field is in a variant's `_change_set`, changes to that field on the
base entry do NOT flow to the variant. The variant owns that field. This
means:

- If you add a hero image to the base entry AFTER creating variants, you
  must also update each variant's hero block to include the image.
- Use `sync-variant-heroes.js` or similar maintenance scripts for this.
- When modifying existing variants, PRESERVE the existing `_change_set`
  and ADD new field paths to it.

### Recommended Demo Experiences

Every demo site should include at least 2-3 experiences:

**1. A/B Test — Homepage Hero**
- Type: AB_TEST
- Variants: Control, Bold Messaging, Social Proof
- Scope: Homepage only
- Purpose: Tests different hero approaches

**2. Segmented — Audience Steering**
- Type: SEGMENTED
- Variants: Control, Segment A (e.g., review site visitors), Segment B (e.g., deal seekers)
- Scope: Homepage + product page + comparison page
- Purpose: Shows audience-aware content personalization

**3. Segmented — Interest-Based Steering**
- Type: SEGMENTED
- Variants: Control, High-Value Interest, Premium/Luxury Interest
- Scope: Homepage + product page
- Purpose: Steers visitors toward relevant product tiers

### Content Transformation Guidelines

For each variant, change:
- **Hero block**: headline, subheadline, primary CTA text and URL
- **Trust badges**: section title and badge content matching the audience
- **Product grid**: section title, description, and optional collection filter
- **Features**: section title, and optionally different feature items
- **Testimonials**: section title (reframed for the audience)
- **CTA block**: headline, description, CTA text and URL

Unchanged blocks should NOT be in the variant — they inherit from the base entry.

---

## Industry-Specific Templates

Use these as starting points. Customize content types, blocks, and content for each:

### Financial Services
- Products: credit_card, banking_product, loan_product, partner_offer
- Key pages: product comparison, rate calculators, application flows
- Trust: FDIC insured, encryption badges, regulatory compliance
- Events: product_view, application_started, calculator_interaction

### E-commerce / Retail
- Products: product, category, collection, promotion
- Key pages: product listing, product detail, cart/checkout (demo)
- Trust: shipping badges, return policy, payment security
- Events: product_view, add_to_cart, checkout_started, purchase_completed

### Healthcare / Medical
- Products: service, provider, specialty, location, insurance
- Key pages: find a doctor, service detail, appointment booking (demo)
- Trust: board certifications, HIPAA compliance, patient ratings
- Events: provider_view, appointment_started, service_filter

### SaaS / Technology
- Products: pricing_plan, feature, integration, use_case, resource
- Key pages: features, pricing comparison, integrations marketplace
- Trust: SOC 2, uptime guarantees, customer logos
- Events: plan_view, demo_requested, feature_comparison

### Real Estate
- Products: property, agent, neighborhood, property_type
- Key pages: property search, listing detail, agent directory
- Trust: local expertise, transaction history, certifications
- Events: property_view, search_performed, inquiry_submitted

---

## Quality Standards

### Every Demo Site Must Have:

- [ ] 100% CMS-driven content (ZERO hardcoded text, images, or links)
- [ ] Working Live Preview integration
- [ ] Visual Builder field-level editing on ALL content elements
- [ ] Comprehensive Lytics event tracking (page views + interactions)
- [ ] Mobile-responsive design (320px to 1440px+)
- [ ] SEO meta tags on all pages (from CMS)
- [ ] Dynamic navigation from CMS (header + footer)
- [ ] At least 5 different page types/compositions
- [ ] Realistic, industry-appropriate demo content
- [ ] Graceful error handling for missing CMS content
- [ ] Accessible: semantic HTML, alt text, keyboard nav, WCAG AA contrast
- [ ] Localization-ready: all strings from CMS, no hardcoded locale logic

### Code Quality Standards:

- [ ] TypeScript strict mode with proper interfaces for all content types
- [ ] Three-layer data architecture (Components → DataService → SDK)
- [ ] No direct SDK calls from components
- [ ] Async tracking that never blocks UI
- [ ] Graceful degradation if CMS or Lytics unavailable
- [ ] Clean component architecture with consistent naming

---

## Troubleshooting

### Visual Builder shows "Missing URL Field"
- Use `createPageContentType()` helper which enforces correct url field metadata
- If content types were created without the helpers, delete and recreate using the hardened helper functions
- Content type must have `is_page: true` in options

### Visual Builder elements not clickable
- Verify `addEditableTags(entry, contentTypeUid, true)` called after fetch
- Check that `$` attributes are spread on DOM elements
- Use `createTitleField()` helper which always includes `field_metadata: { _default: true }`

### Live Preview not updating
- Check preview token is correct in `.env.local`
- Verify `onEntryChange()` subscription is active in page component
- Confirm `ContentstackLivePreview.init()` runs client-side

### Content not loading
- Run `node tools/test-connection.js` to verify credentials
- Check delivery token permissions for the environment
- Confirm entries are published (`node tools/inventory.js`)
- Run `node tools/test-delivery-api.js` to verify delivery API access
- Verify correct region configuration

### Content type references missing global field `page_seo`
- Run `node tools/create-global-fields.js` **before** `create-content-types.js` so the **`page_seo`** global field exists.
- Page types must use `createSEOGlobalFieldReference()` (included automatically in `createPageContentType()`).
- If a stack was created with an **inline SEO group** and you are migrating: update the content type schema via `create-content-types.js` (with `site_settings` / page types in `UPDATE_ON_EXISTS`), then verify entries in the CMS; editors may need to re-save SEO if the UI flags structure changes.

### URL field on non-page content type
- The `url` field is reserved for page content types with `is_page: true`
- Non-page content types should use `slug` instead
- If a component type has a `url` field, delete and recreate using `createComponentContentType()`

### Lytics events not appearing
- Check `NEXT_PUBLIC_LYTICS_ACCOUNT_ID` in `.env.local`
- Verify `window.jstag` is defined (browser console)
- Wait 5-10 minutes for dashboard to update
- Check for ad-blocker interference

### Every field shows "Variant Field" badge
- You sent the full page_sections with `_change_set: ['page_sections']`
- Use `buildVariantDelta()` to compute granular delta instead
- Recreate variants using `setup-personalize.js --skip-personalize-api`

### Variant not appearing on CDN
- Publish with `api_version: 3.2` header (standard publish won't work)
- Include `variant_rules` in the publish body
- Verify with: `curl -H "x-cs-variant-uid: {uid}" <CDN endpoint>`

### Base entry changes not reflected in variant
- Fields in the variant's `_change_set` are owned by the variant
- Update the variant directly, or remove the field from `_change_set`
- Use `sync-variant-heroes.js` pattern for batch syncing

### Personalize API returns 401
- User session tokens expire — delete the `PERSONALIZE_AUTH_TOKEN` line from `.env.local` and re-run the tool to log in again
- The management token (`cs...`) does NOT work with the Personalize API — it must be a user session token (`blt...`)

### Visual Builder shows blank content ("Content is being prepared")
- Check `client.ts` uses `preview_token` (not `management_token`) in live_preview config
- Verify `mode: 'builder'` is set in `ContentstackLivePreview.init()`
- Confirm `stackSdk: stack` passes the full SDK object (not `stack.config`)
- Ensure `stackDetails: { apiKey, environment }` is included
- Verify `addEditableTags` is imported from `@contentstack/utils` (not `Contentstack.Utils`)
- Check `@contentstack/live-preview-utils` is v4+ (v2 only supports "Edit button" mode)
- Ensure service layer calls `.includeContentType()` on every query

---

## Quick Reference Commands

```bash
# Development
npm run dev                    # Start dev server
npm run build                  # Production build

# CMS Tools (run in order for new projects)
node tools/test-connection.js          # Verify API access
node tools/create-taxonomies.js        # Create taxonomies + terms
node tools/create-global-fields.js     # Page SEO + modular blocks
node tools/create-content-types.js     # Create content types
node tools/seed-content.js             # Seed component entries
node tools/seed-pages.js               # Seed pages
node tools/seed-blog.js                # Seed blog posts (JSON RTE)
node tools/add-design-tokens.js        # Add theming tokens
node tools/publish-all.js              # Bulk publish
node tools/inventory.js                # Audit content
node tools/test-delivery-api.js        # Verify delivery API
node tools/migrate-icon-fields.js      # Migrate icons (optional)

# Personalize & Variants
node tools/setup-personalize.js              # Create experiences + homepage variants
node tools/setup-personalize.js --skip-personalize-api  # Recreate entry variants only
node tools/setup-personalize.js --experience 2  # Run specific experience
node tools/add-page-variants.js              # Extend to /products, /compare pages
node tools/add-page-variants.js --dry-run    # Preview without writing
node tools/sync-variant-heroes.js             # Sync hero images to variants
node tools/sync-variant-heroes.js --dry-run   # Preview
```

---

## Taxonomy Architecture

### When to Use Taxonomies vs Enums
- **Taxonomies:** For categories with >3 values, hierarchical structures, or cross-content-type classification (e.g., blog categories, product types, industry tags)
- **Enums (dropdowns):** For small, fixed sets of options unlikely to change (e.g., layout variants, background styles, button styles)

### Standard Taxonomies (every project gets these)
1. **`blog_categories`** — Blog post categories (populated with industry-appropriate terms)
2. **`tags`** — Flat tag taxonomy for cross-content classification
3. **`product_categories`** — Hierarchical product/service taxonomy (customized per industry)

### Adding Taxonomy Fields to Content Types

> **CRITICAL:** Taxonomy fields MUST have the UID `taxonomies`. The Contentstack API requires this specific UID for taxonomy `data_type` fields. Using any other UID will silently fail. The `createTaxonomyField()` helper enforces this automatically (the first parameter is ignored).

```javascript
const { createTaxonomyField } = require('./utils/api-client');

// Add to content type fields — UID is always forced to 'taxonomies':
createTaxonomyField('taxonomies', 'Categories', 'blog_categories', { maxTerms: 3 })
```

### Assigning Terms to Entries
Taxonomy terms are assigned via the Contentstack UI or through entry creation in seeding scripts. The delivery API returns terms as structured objects that the frontend renders as filterable tags/badges.

---

## Blog with JSON RTE

### Blog is Standard
Every demo project includes a `blog_post` content type with **JSON RTE** body field from day one. Never create HTML RTE body fields that need later migration.

### JSON RTE Body Field Definition
```javascript
// Created automatically by createPageContentType in create-content-types.js
{
  data_type: 'json',
  display_name: 'Body',
  uid: 'body',
  field_metadata: {
    allow_json_rte: true,
    rich_text_type: 'advanced',
  },
}
```

### Using JSON RTE Builders for Content Generation
```javascript
const { doc, heading, paragraph, bold, plain, blockquote, orderedList } = require('./utils/json-rte-builders');

const body = doc([
  heading(2, 'Introduction'),
  paragraph([bold('Welcome'), plain(' to our guide.')]),
  blockquote('Quality content drives engagement.'),
  orderedList(['Step one', 'Step two', 'Step three']),
]);
```

### Minimum Blog Requirements
- 6-8 blog posts per demo
- Each with JSON RTE body (headings, paragraphs, lists, blockquotes)
- Taxonomy categories assigned (not hardcoded enum)
- Featured image, author, publish date, excerpt
- At least 2-3 marked as featured
- `@tailwindcss/typography` installed for `prose` class rendering
- JSON RTE renderer must handle all node types: h1-h6, blockquote, ul/ol/li, hr, code/pre, a, img, table, and text formatting (bold, italic, underline, strikethrough, superscript, subscript, code)

---

## Key Documentation Links

- **Contentstack JS SDK:** https://www.contentstack.com/docs/developers/javascript-browser-sdk/
- **Live Preview:** https://www.contentstack.com/docs/developers/set-up-live-preview/
- **Visual Builder:** https://www.contentstack.com/docs/developers/visual-builder/
- **Modular Blocks:** https://www.contentstack.com/docs/developers/create-content-types/modular-blocks/
- **Management API:** https://www.contentstack.com/docs/developers/apis/content-management-api/
- **Lytics JS Tag:** https://docs.lytics.com/docs/lytics-javascript-tag
- **Personalize API:** https://www.contentstack.com/docs/developers/personalize/
- **Entry Variants:** https://www.contentstack.com/docs/developers/apis/content-management-api/#entry-variants

---

*Ready to build amazing demo websites for any industry!*
