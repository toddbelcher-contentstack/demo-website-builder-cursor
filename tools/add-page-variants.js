#!/usr/bin/env node
/**
 * add-page-variants.js
 *
 * Extends existing Personalize experiences to additional pages beyond the
 * homepage. For example, personalize /products, /compare, /about pages so
 * the visitor's experience is consistent across their journey.
 *
 * *** AGENT: Customize TARGET_EXPERIENCES and TRANSFORMS for your industry. ***
 *
 * Flow:
 *   1. Look up existing experiences and their variant UIDs from Personalize API
 *   2. Link each experience's variant group to the `page` content type
 *   3. Fetch base page entries by URL
 *   4. Create entry variants with page-specific transforms
 *   5. Publish all variants (api_version: 3.2)
 *
 * Requires:
 *   - setup-personalize.js already run (experiences exist)
 *   - Pages already seeded and published
 *
 * Usage:
 *   node tools/add-page-variants.js              # Create and publish all variants
 *   node tools/add-page-variants.js --dry-run     # Preview without writing
 */

require('dotenv').config({ path: '.env.local' });

const { apiRequest, delay, buildVariantDelta } = require('./utils/api-client');
const { resolvePersonalizeAuthToken } = require('./utils/auth');

const DRY_RUN = process.argv.includes('--dry-run');

// ============================================================================
// Configuration
// ============================================================================

const ENVIRONMENT =
  process.env.NEXT_PUBLIC_CONTENTSTACK_ENVIRONMENT ||
  process.env.CONTENTSTACK_ENVIRONMENT ||
  'production';

const API_KEY =
  process.env.NEXT_PUBLIC_CONTENTSTACK_API_KEY ||
  process.env.CONTENTSTACK_API_KEY;

const MANAGEMENT_TOKEN = process.env.CONTENTSTACK_MANAGEMENT_TOKEN;

const REGION =
  process.env.NEXT_PUBLIC_CONTENTSTACK_REGION ||
  process.env.CONTENTSTACK_REGION ||
  'US';

const PROJECT_UID =
  process.env.NEXT_PUBLIC_CONTENTSTACK_PERSONALIZE_PROJECT_UID || '';

// Resolved at runtime via resolvePersonalizeAuthToken() — prompts for login if needed
let AUTH_TOKEN = '';

const API_HOST_MAP = {
  US: 'api.contentstack.io',
  EU: 'eu-api.contentstack.com',
  AZURE_NA: 'azure-na-api.contentstack.com',
  AZURE_EU: 'azure-eu-api.contentstack.com',
  GCP_NA: 'gcp-na-api.contentstack.com',
};

const CMS_BASE = `https://${API_HOST_MAP[REGION] || API_HOST_MAP.US}/v3`;
const PERSONALIZE_BASE = 'https://personalize-api.contentstack.com';

// ============================================================================
// API Helpers
// ============================================================================

async function cmsApi(method, path, body = null, extraHeaders = {}) {
  const url = `${CMS_BASE}${path}`;
  const headers = {
    api_key: API_KEY,
    authorization: MANAGEMENT_TOKEN,
    'Content-Type': 'application/json',
    ...extraHeaders,
  };
  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);

  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(`CMS API ${method} ${path} -> ${response.status}: ${JSON.stringify(data).slice(0, 300)}`);
  }
  return data;
}

async function personalizeApi(method, path) {
  const url = `${PERSONALIZE_BASE}${path}`;
  const headers = {
    authtoken: AUTH_TOKEN,
    'x-project-uid': PROJECT_UID,
    'Content-Type': 'application/json',
  };
  const response = await fetch(url, { method, headers });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(`Personalize ${response.status}: ${JSON.stringify(data).slice(0, 200)}`);
  }
  return data;
}

// ============================================================================
// Target Experiences & Page Transforms
//
// *** AGENT: Customize for your industry. ***
//
// TARGET_EXPERIENCES: Which existing experiences to extend to new pages.
//   - name: Must match the experience name from setup-personalize.js
//   - variants: Map of short UID -> variant name (from Personalize dashboard)
//
// TRANSFORMS: Nested map of Experience -> Variant -> Page URL -> transform fn
//   Each transform receives the base page's page_sections and returns modified copy.
// ============================================================================

const TARGET_EXPERIENCES = [
  {
    name: 'Audience Steering',
    variants: {
      '0': 'Segment A',
      '1': 'Segment B',
    },
  },
];

// AGENT: Define transforms per experience/variant/page URL
const TRANSFORMS = {
  'Audience Steering': {
    'Segment A': {
      '/products': (sections) => {
        return sections.map((s) => {
          if (s.hero_block) {
            return {
              hero_block: {
                ...s.hero_block,
                headline: 'REPLACE: Products page headline for Segment A',
              },
            };
          }
          return s;
        });
      },
    },
    'Segment B': {
      '/products': (sections) => {
        return sections.map((s) => {
          if (s.hero_block) {
            return {
              hero_block: {
                ...s.hero_block,
                headline: 'REPLACE: Products page headline for Segment B',
              },
            };
          }
          return s;
        });
      },
    },
  },
};

// ============================================================================
// Main
// ============================================================================

async function main() {
  console.log('=== Add Page Variants ===\n');
  if (DRY_RUN) console.log('  *** DRY RUN — no changes will be written ***\n');

  AUTH_TOKEN = await resolvePersonalizeAuthToken({ region: REGION });

  // Step 1: Get variant UIDs from Personalize API
  console.log('Step 1: Looking up experiences from Personalize...');
  const experiences = await personalizeApi('GET', '/experiences');
  const expList = Array.isArray(experiences) ? experiences : experiences.experiences || [];

  for (const target of TARGET_EXPERIENCES) {
    const exp = expList.find((e) => e.name === target.name);
    if (!exp) {
      console.error(`  Experience "${target.name}" not found. Run setup-personalize.js first.`);
      continue;
    }

    const variantGroupUid = exp._cms?.variantGroup;
    const cmsVariants = exp._cms?.variants || {};
    console.log(`  ${target.name}: group=${variantGroupUid}, variants=${JSON.stringify(cmsVariants)}`);

    // Step 2: Link variant group to `page` content type
    console.log('\n  Linking variant group to `page` content type...');
    if (!DRY_RUN) {
      const existing = await apiRequest('GET', '/variant_groups');
      const group = existing?.variant_groups?.find((g) => g.uid === variantGroupUid);
      const alreadyLinked = group?.content_types?.some((ct) => ct.uid === 'page');

      if (!alreadyLinked) {
        const linkedTypes = (group?.content_types || []).map((ct) => ({
          uid: ct.uid,
          status: 'linked',
        }));
        linkedTypes.push({ uid: 'page', status: 'linked' });

        await fetch(`${CMS_BASE}/variant_groups/${variantGroupUid}`, {
          method: 'PUT',
          headers: {
            api_key: API_KEY,
            authorization: MANAGEMENT_TOKEN,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: target.name,
            content_types: linkedTypes,
          }),
        });
        console.log(`    Linked: ${target.name} -> page`);
      } else {
        console.log(`    Already linked to page`);
      }
    }

    // Step 3: Get transforms for this experience
    const expTransforms = TRANSFORMS[target.name] || {};

    for (const [shortUid, variantName] of Object.entries(target.variants)) {
      const variantUid = cmsVariants[shortUid];
      if (!variantUid) {
        console.error(`  No CMS UID for variant "${variantName}" (short: ${shortUid})`);
        continue;
      }

      const variantTransforms = expTransforms[variantName] || {};

      for (const [pageUrl, transformFn] of Object.entries(variantTransforms)) {
        console.log(`\n  Creating variant "${variantName}" on ${pageUrl}...`);

        // Fetch the base page entry
        const pageRes = await apiRequest('GET', `/content_types/page/entries?query={"url":"${pageUrl}"}`);
        const pageEntry = pageRes?.entries?.[0];

        if (!pageEntry) {
          console.error(`    Page not found: ${pageUrl}`);
          continue;
        }

        const baseSections = pageEntry.page_sections || [];
        const transformedSections = transformFn(baseSections);
        const delta = buildVariantDelta(baseSections, transformedSections);

        console.log(`    Changed fields: ${delta._change_set.length}`);

        if (!DRY_RUN) {
          // Create variant
          await cmsApi(
            'PUT',
            `/content_types/page/entries/${pageEntry.uid}/variants/${variantUid}`,
            {
              entry: {
                page_sections: delta.page_sections,
                _variant: { _change_set: delta._change_set },
              },
            }
          );
          console.log(`    Saved.`);
          await delay(500);

          // Publish variant
          await cmsApi(
            'POST',
            `/content_types/page/entries/${pageEntry.uid}/publish`,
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
          console.log(`    Published.`);
          await delay(1000);
        } else {
          console.log(`    Would save ${delta._change_set.length} field changes`);
        }
      }
    }
  }

  console.log('\n=== Page Variants Complete ===');
}

main().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});
