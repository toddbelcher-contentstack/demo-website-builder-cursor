#!/usr/bin/env node
/**
 * sync-variant-heroes.js
 *
 * Syncs hero block fields (hero_image, variant style) from the base homepage
 * entry to all entry variants. Needed because once a field is in a variant's
 * _change_set, changes to that field on the base entry do NOT flow through
 * to the variant.
 *
 * Common use case: You add a hero_image to the base entry after creating
 * variants. This script copies the image and style to all variants.
 *
 * *** AGENT: Adjust the target fields and styles for your industry. ***
 *
 * Usage:
 *   node tools/sync-variant-heroes.js
 *   node tools/sync-variant-heroes.js --dry-run   # Preview without writing
 */

require('dotenv').config({ path: '.env.local' });

const { stripFileFields } = require('./utils/api-client');
const { resolvePersonalizeAuthToken } = require('./utils/auth');

const DRY_RUN = process.argv.includes('--dry-run');

// ── Config ───────────────────────────────────────────────────────────────────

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

// ── API helpers ──────────────────────────────────────────────────────────────

async function personalizeApi(method, path) {
  const url = `${PERSONALIZE_BASE}${path}`;
  const headers = {
    authtoken: AUTH_TOKEN,
    'x-project-uid': PROJECT_UID,
    'Content-Type': 'application/json',
  };
  const response = await fetch(url, { method, headers });
  const data = await response.json();
  if (!response.ok) throw new Error(`Personalize ${response.status}: ${JSON.stringify(data).slice(0, 200)}`);
  return data;
}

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

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  // AGENT: Change this description and target style for your industry
  console.log('Sync Variant Heroes — Sync hero_image + style to all variants\n');
  if (DRY_RUN) console.log('  *** DRY RUN — no changes will be written ***\n');

  AUTH_TOKEN = await resolvePersonalizeAuthToken({ region: REGION });

  // 1. Get the base homepage entry
  console.log('Step 1: Fetching base homepage entry...');
  const entriesRes = await cmsApi('GET', '/content_types/home_page/entries?include_count=true');
  const entries = entriesRes.entries || [];

  if (entries.length === 0) {
    console.error('  No home_page entries found!');
    process.exit(1);
  }

  const homepage = entries[0];
  const entryUid = homepage.uid;
  console.log(`  Found: "${homepage.title}" (${entryUid})`);

  // 2. Find the hero_block in the base entry's page_sections
  const baseSections = homepage.page_sections || [];
  const heroIdx = baseSections.findIndex((s) => s.hero_block);

  if (heroIdx === -1) {
    console.error('  No hero_block found in base entry page_sections!');
    process.exit(1);
  }

  const baseHero = baseSections[heroIdx].hero_block;
  const heroImage = baseHero.hero_image;
  const heroBlockUid = baseHero._metadata?.uid;

  console.log(`  Base hero variant style: "${baseHero.variant || 'centered'}"`);
  console.log(`  Base hero_image: ${heroImage?.url ? heroImage.url.slice(0, 80) + '...' : 'NONE'}`);

  if (!heroImage?.url) {
    console.error('\n  The base entry has no hero_image set. Upload an image to the base entry first.');
    process.exit(1);
  }

  if (!heroBlockUid) {
    console.error('\n  Base hero_block has no _metadata.uid. Entries may not be fetched correctly.');
    process.exit(1);
  }

  // 3. Get all variant UIDs from Personalize experiences
  console.log('\nStep 2: Finding all homepage variants from Personalize...');
  const experiences = await personalizeApi('GET', '/experiences');
  const expList = Array.isArray(experiences) ? experiences : experiences.experiences || [];

  const variantUids = [];
  for (const exp of expList) {
    if (exp.status !== 'ACTIVE') continue;
    const variants = exp._cms?.variants || {};
    for (const [key, uid] of Object.entries(variants)) {
      variantUids.push({
        uid,
        name: `${exp.name} / variant ${key}`,
        experienceName: exp.name,
      });
    }
  }

  if (variantUids.length === 0) {
    console.error('  No active variant UIDs found!');
    process.exit(1);
  }

  console.log(`  Total variants: ${variantUids.length}`);
  for (const v of variantUids) {
    console.log(`    - ${v.name} (${v.uid})`);
  }

  // 4. For each variant, fetch its page_sections, update the hero_block, PUT back
  // AGENT: Adjust the target style (e.g., 'image_bg', 'gradient', 'split')
  const TARGET_STYLE = 'image_bg';

  console.log(`\nStep 3: Updating hero_block in each variant (style: "${TARGET_STYLE}")...`);

  let updated = 0;
  let skipped = 0;

  for (const v of variantUids) {
    console.log(`\n  Variant: "${v.name}" (${v.uid})`);

    let variantEntry;
    try {
      const varRes = await cmsApi(
        'GET',
        `/content_types/home_page/entries/${entryUid}/variants/${v.uid}`
      );
      variantEntry = varRes.entry;
    } catch (err) {
      console.log(`    SKIP — could not fetch variant: ${err.message.slice(0, 100)}`);
      skipped++;
      continue;
    }

    const existingChangeSet = variantEntry?._variant?._change_set || [];
    const variantSections = variantEntry?.page_sections || [];

    const vHeroIdx = variantSections.findIndex((s) => s.hero_block);
    const currentHero = vHeroIdx !== -1 ? variantSections[vHeroIdx].hero_block : baseHero;

    // Check if already correct
    if (currentHero.variant === TARGET_STYLE && currentHero.hero_image?.url === heroImage.url) {
      console.log(`    Already correct — ${TARGET_STYLE} with matching image`);
      skipped++;
      continue;
    }

    console.log(`    Current style: "${currentHero.variant || 'centered'}", image: ${currentHero.hero_image?.url ? 'YES' : 'NONE'}`);

    if (DRY_RUN) {
      console.log(`    Would update -> variant: "${TARGET_STYLE}", hero_image applied`);
      updated++;
      continue;
    }

    // Build updated sections
    const updatedSections = [...variantSections];
    const heroEntry = {
      hero_block: {
        _metadata: { uid: heroBlockUid },
        ...(vHeroIdx !== -1 ? currentHero : {}),
        variant: TARGET_STYLE,
        hero_image: stripFileFields(heroImage),
      },
    };
    // Ensure _metadata is set correctly
    delete heroEntry.hero_block._metadata;
    heroEntry.hero_block._metadata = { uid: heroBlockUid };

    if (vHeroIdx !== -1) {
      updatedSections[vHeroIdx] = heroEntry;
    } else {
      updatedSections.unshift(heroEntry);
    }

    // Merge change set — preserve existing + add new field paths
    const newPaths = [
      `page_sections.hero_block.${heroBlockUid}.variant`,
      `page_sections.hero_block.${heroBlockUid}.hero_image`,
    ];
    const mergedChangeSet = [...new Set([...existingChangeSet, ...newPaths])];

    await cmsApi(
      'PUT',
      `/content_types/home_page/entries/${entryUid}/variants/${v.uid}`,
      {
        entry: {
          page_sections: updatedSections,
          _variant: { _change_set: mergedChangeSet },
        },
      }
    );
    console.log(`    Updated -> variant: "${TARGET_STYLE}", hero_image applied`);
    console.log(`    Change set: ${mergedChangeSet.length} paths`);
    updated++;
    await delay(500);
  }

  // 5. Republish base + all variants
  if (!DRY_RUN && updated > 0) {
    console.log('\nStep 4: Republishing base entry + all updated variants...');

    // Republish base
    await cmsApi(
      'POST',
      `/content_types/home_page/entries/${entryUid}/publish`,
      {
        entry: {
          environments: [ENVIRONMENT],
          locales: ['en-us'],
        },
      }
    );
    console.log('  Base entry republished.');
    await delay(1000);

    // Republish each variant
    for (const v of variantUids) {
      await cmsApi(
        'POST',
        `/content_types/home_page/entries/${entryUid}/publish`,
        {
          entry: {
            environments: [ENVIRONMENT],
            locales: ['en-us'],
            variant_rules: {
              publish_latest_base: false,
              publish_latest_base_conditionally: true,
            },
            variants: [{ uid: v.uid }],
          },
          locale: 'en-us',
          version: 1,
        },
        { api_version: '3.2' }
      );
      console.log(`  Published variant: ${v.name}`);
      await delay(500);
    }
  }

  console.log(`\n=== Done. Updated: ${updated}, Skipped: ${skipped} ===`);
}

main().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});
