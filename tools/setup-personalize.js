/**
 * Setup Personalize Experiences
 *
 * Creates Personalize experiences via the Personalize API, links the auto-created
 * CMS variant groups to content types, creates entry variants with alternative
 * content, publishes them, and verifies delivery. Idempotent — safe to re-run.
 *
 * *** AGENT: Customize the EXPERIENCES array below for your industry. ***
 *
 * Flow:
 *   1. Create experiences via Personalize API (auto-creates CMS variant groups after ~5-10s)
 *   2. Configure versions with variants + activate via Personalize API
 *      - AB_TEST: ABTestVariant with trafficDistribution, metrics, variantSplit
 *      - SEGMENTED: SegmentedVariant — NO metrics, NO variantSplit
 *   3. Link auto-created CMS variant groups to home_page content type (CMS API)
 *   4. Create entry variants with modified page_sections using buildVariantDelta (CMS API)
 *   5. Publish variants with api_version: 3.2 header (CMS API)
 *   6. Verify delivery via CDN
 *
 * Auth:
 *   - PERSONALIZE_AUTH_TOKEN: If set in .env.local, used directly. Otherwise the
 *     script prompts for Contentstack email/password and logs in automatically.
 *   - CONTENTSTACK_MANAGEMENT_TOKEN: Used for CMS API calls (linking, variants, publishing)
 *
 * Requires:
 *   - Entries already seeded and published (run after seed-pages.js + publish-all.js)
 *   - NEXT_PUBLIC_CONTENTSTACK_PERSONALIZE_PROJECT_UID env var
 *
 * Usage:
 *   node tools/setup-personalize.js                        # Create all experiences
 *   node tools/setup-personalize.js --verify-only           # Verify delivery only
 *   node tools/setup-personalize.js --experience 2          # Run specific experience
 *   node tools/setup-personalize.js --skip-personalize-api  # Skip experience creation (entry variants only)
 */

const { apiRequest, delay, buildVariantDelta } = require('./utils/api-client');
const { resolvePersonalizeAuthToken } = require('./utils/auth');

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

const CDN_HOST_MAP = {
  US: 'cdn.contentstack.io',
  EU: 'eu-cdn.contentstack.com',
  AZURE_NA: 'azure-na-cdn.contentstack.com',
  AZURE_EU: 'azure-eu-cdn.contentstack.com',
  GCP_NA: 'gcp-na-cdn.contentstack.com',
};

const CMS_BASE = `https://${API_HOST_MAP[REGION] || API_HOST_MAP.US}/v3`;
const PERSONALIZE_BASE = 'https://personalize-api.contentstack.com';

// ============================================================================
// API Helpers
// ============================================================================

/** CMS Management API call with optional extra headers (e.g., api_version) */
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
    throw new Error(`CMS API ${response.status}: ${JSON.stringify(data)}`);
  }
  return data;
}

/** Personalize API call */
async function personalizeApi(method, path, body = null) {
  const url = `${PERSONALIZE_BASE}${path}`;
  const headers = {
    authtoken: AUTH_TOKEN,
    'x-project-uid': PROJECT_UID,
    'Content-Type': 'application/json',
  };
  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);

  const response = await fetch(url, options);
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};
  if (!response.ok) {
    throw new Error(`Personalize API ${response.status}: ${JSON.stringify(data)}`);
  }
  return data;
}

// ============================================================================
// Experience Definitions
//
// *** AGENT: Replace these with industry-appropriate experiences. ***
//
// Each experience has:
//   - id: Sequential number for --experience flag
//   - name: Human-readable name (becomes variant group name in CMS)
//   - type: 'AB_TEST' (random split) or 'SEGMENTED' (audience-matched)
//   - description: Explains the experience purpose
//   - variantNames: Array including 'Control' + named variants
//   - nonControlVariants: Array of { name, transform(sections) } objects
//
// Transform functions:
//   - Receive the base entry's page_sections array
//   - Return a modified copy using spread + override pattern
//   - Only change fields you want to personalize
//   - buildVariantDelta() will diff and produce minimal payload
// ============================================================================

const EXPERIENCES = [
  // ─── Experience 1: Homepage Hero Test (A/B) ───────────────────────────
  {
    id: 1,
    name: 'Homepage Hero Test',
    type: 'AB_TEST',
    description: 'A/B test on homepage hero section — tests different messaging approaches',
    variantNames: ['Control', 'Bold Messaging', 'Social Proof'],
    nonControlVariants: [
      {
        name: 'Bold Messaging',
        transform(sections) {
          // AGENT: Customize these overrides for your industry
          return sections.map((s) => {
            if (s.hero_block) {
              return {
                hero_block: {
                  ...s.hero_block,
                  headline: 'REPLACE: Bold headline for your industry',
                  subheadline: 'REPLACE: Compelling subheadline with a strong value proposition.',
                  primary_cta: {
                    ...(s.hero_block.primary_cta || {}),
                    text: 'REPLACE: CTA Text',
                    url: '/products',
                    style: 'primary',
                  },
                },
              };
            }
            if (s.cta_block) {
              return {
                cta_block: {
                  ...s.cta_block,
                  headline: 'REPLACE: Bold CTA headline',
                  description: 'REPLACE: Persuasive description that matches the bold messaging.',
                  primary_cta: {
                    ...(s.cta_block.primary_cta || {}),
                    text: 'REPLACE: CTA Text',
                    url: '/products',
                    style: 'primary',
                  },
                },
              };
            }
            return s;
          });
        },
      },
      {
        name: 'Social Proof',
        transform(sections) {
          // AGENT: Customize these overrides for your industry
          return sections.map((s) => {
            if (s.hero_block) {
              return {
                hero_block: {
                  ...s.hero_block,
                  headline: 'REPLACE: Social proof headline (e.g., "10,000+ Happy Customers")',
                  subheadline: 'REPLACE: Trust-building subheadline with ratings or review counts.',
                  primary_cta: {
                    ...(s.hero_block.primary_cta || {}),
                    text: 'REPLACE: CTA Text',
                    url: '/products',
                    style: 'primary',
                  },
                },
              };
            }
            if (s.testimonials_block) {
              return {
                testimonials_block: {
                  ...s.testimonials_block,
                  section_title: 'REPLACE: Social proof section title',
                },
              };
            }
            return s;
          });
        },
      },
    ],
  },

  // ─── Experience 2: Audience Steering (Segmented) ──────────────────────
  {
    id: 2,
    name: 'Audience Steering',
    type: 'SEGMENTED',
    description: 'Segmented experience — shows different content based on Lytics audience',
    variantNames: ['Control', 'Segment A', 'Segment B'],
    nonControlVariants: [
      {
        name: 'Segment A',
        transform(sections) {
          // AGENT: Customize for your first audience segment
          return sections.map((s) => {
            if (s.hero_block) {
              return {
                hero_block: {
                  ...s.hero_block,
                  headline: 'REPLACE: Headline for Segment A audience',
                  subheadline: 'REPLACE: Messaging tailored to Segment A.',
                },
              };
            }
            if (s.trust_badges_block) {
              return {
                trust_badges_block: {
                  ...s.trust_badges_block,
                  section_title: 'REPLACE: Trust section for Segment A',
                },
              };
            }
            return s;
          });
        },
      },
      {
        name: 'Segment B',
        transform(sections) {
          // AGENT: Customize for your second audience segment
          return sections.map((s) => {
            if (s.hero_block) {
              return {
                hero_block: {
                  ...s.hero_block,
                  headline: 'REPLACE: Headline for Segment B audience',
                  subheadline: 'REPLACE: Messaging tailored to Segment B.',
                },
              };
            }
            return s;
          });
        },
      },
    ],
  },
];

// ============================================================================
// Phase 1: Personalize API — Create & Activate Experiences
// ============================================================================

async function ensurePersonalizeExperience(experience) {
  console.log(`  Checking Personalize experience: "${experience.name}"...`);

  const existing = await personalizeApi('GET', '/experiences');
  const found = existing.find((e) => e.name === experience.name);

  if (found) {
    console.log(`  Already exists: ${found.uid} (${found.status}, type: ${found.__type || 'unknown'})`);

    const existingVariantCount = Object.keys(found._cms?.variants || {}).length;
    const expectedVariantCount = experience.variantNames.length;
    const expectedType = experience.type || 'AB_TEST';
    const typeMatches = found.__type === expectedType;
    const countMatches = existingVariantCount >= expectedVariantCount;

    if (!typeMatches || !countMatches) {
      console.log(`  Mismatch detected — deleting and recreating...`);
      await personalizeApi('DELETE', `/experiences/${found.uid}`);
      await delay(2000);
    } else {
      return found;
    }
  }

  // Create experience
  const expType = experience.type || 'AB_TEST';
  const exp = await personalizeApi('POST', '/experiences', {
    name: experience.name,
    description: experience.description,
    __type: expType,
  });
  console.log(`  Created: ${exp.uid} (type: ${expType})`);
  await delay(2000);

  // Get version UID
  const versions = await personalizeApi('GET', `/experiences/${exp.uid}/versions`);
  const versionUid = versions[0]?.uid;
  if (!versionUid) throw new Error(`No version found for experience ${exp.uid}`);

  // Configure variants and activate
  const isABTest = expType === 'AB_TEST';
  const distribution = Math.round(100 / experience.variantNames.length);
  const variants = experience.variantNames.map((name) => ({
    name,
    // AB_TEST uses ABTestVariant; SEGMENTED uses SegmentedVariant (NOT TargetedVariant)
    __type: isABTest ? 'ABTestVariant' : 'SegmentedVariant',
    ...(isABTest ? { trafficDistribution: distribution } : {}),
  }));

  // Build activation body — SEGMENTED experiences do NOT support metrics or variantSplit
  const activationBody = { status: 'ACTIVE', variants };

  if (isABTest) {
    // Get or create a primary metric event (AB_TEST only)
    const events = await personalizeApi('GET', '/events');
    let ctaEvent = events.find((e) => e.key === 'cta_clicked');
    if (!ctaEvent) {
      ctaEvent = await personalizeApi('POST', '/events', {
        key: 'cta_clicked',
        description: 'User clicked a CTA button on the page',
      });
    }

    activationBody.variantSplit = 'EQUALLY_SPLIT';
    activationBody.metrics = [
      { event: ctaEvent.uid, name: 'CTA Click Rate', __type: 'Primary' },
    ];
  }

  await personalizeApi('PUT', `/experiences/${exp.uid}/versions/${versionUid}`, activationBody);
  console.log(`  Activated with ${variants.length} variants`);

  // Wait for CMS sync
  let detail;
  for (let attempt = 1; attempt <= 10; attempt++) {
    await delay(3000);
    detail = await personalizeApi('GET', `/experiences/${exp.uid}`);
    const syncedCount = Object.keys(detail._cms?.variants || {}).length;
    if (syncedCount >= experience.variantNames.length) {
      console.log(`  CMS sync complete (${syncedCount} variants synced)`);
      break;
    }
    console.log(`  Waiting for CMS sync... (${syncedCount}/${experience.variantNames.length}, attempt ${attempt}/10)`);
  }
  return detail;
}

// ============================================================================
// Phase 2: Link CMS Variant Groups to home_page
// ============================================================================

async function linkVariantGroupToContentType(groupUid, groupName) {
  const existing = await apiRequest('GET', '/variant_groups');
  const allGroups = existing?.variant_groups || [];
  const group = allGroups.find((g) => g.uid === groupUid);

  if (group?.content_types?.some((ct) => ct.uid === 'home_page')) {
    console.log(`  Already linked: ${groupName} -> home_page`);
    return;
  }

  // Clean up stale variant groups with the same name but different UID
  const staleGroups = allGroups.filter((g) => g.name === groupName && g.uid !== groupUid);
  for (const stale of staleGroups) {
    console.log(`  Cleaning up stale variant group: ${stale.uid}`);
    try {
      await cmsApi('DELETE', `/variant_groups/${stale.uid}`);
      await delay(500);
    } catch (err) {
      console.log(`    Could not delete stale group: ${err.message}`);
    }
  }

  // Link — top-level body format (NOT wrapped in variant_group)
  const res = await fetch(`${CMS_BASE}/variant_groups/${groupUid}`, {
    method: 'PUT',
    headers: {
      api_key: API_KEY,
      authorization: MANAGEMENT_TOKEN,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: groupName,
      content_types: [{ uid: 'home_page', status: 'linked' }],
    }),
  });

  if (!res.ok) {
    const data = await res.json();
    throw new Error(`Failed to link ${groupName}: ${JSON.stringify(data)}`);
  }

  console.log(`  Linked: ${groupName} -> home_page`);
  await delay(300);
}

// ============================================================================
// Phase 3: Create Entry Variants
// ============================================================================

async function createEntryVariant(entryUid, variantUid, variantName, baseSections, transformFn) {
  console.log(`  Creating entry variant "${variantName}" (${variantUid})...`);

  const transformedSections = transformFn(baseSections);
  const delta = buildVariantDelta(baseSections, transformedSections);

  console.log(`    Changed fields: ${delta._change_set.length} (${delta._change_set.join(', ')})`);

  await cmsApi(
    'PUT',
    `/content_types/home_page/entries/${entryUid}/variants/${variantUid}`,
    {
      entry: {
        page_sections: delta.page_sections,
        _variant: { _change_set: delta._change_set },
      },
    }
  );
  console.log(`    Saved.`);
  await delay(500);
}

// ============================================================================
// Phase 4: Publish Variants (requires api_version: 3.2)
// ============================================================================

async function publishVariant(entryUid, variantUid, variantName) {
  console.log(`  Publishing "${variantName}"...`);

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
        variants: [{ uid: variantUid }],
      },
      locale: 'en-us',
      version: 1,
    },
    { api_version: '3.2' }
  );

  console.log(`    Published.`);
  await delay(1000);
}

// ============================================================================
// Phase 5: Verify Delivery
// ============================================================================

async function verifyVariantDelivery(variantUid, variantName) {
  const cdnHost = CDN_HOST_MAP[REGION] || CDN_HOST_MAP.US;
  const deliveryToken =
    process.env.NEXT_PUBLIC_CONTENTSTACK_DELIVERY_TOKEN ||
    process.env.CONTENTSTACK_DELIVERY_TOKEN;

  const cdnUrl = `https://${cdnHost}/v3/content_types/home_page/entries?environment=${ENVIRONMENT}`;

  const baseRes = await fetch(cdnUrl, {
    headers: { api_key: API_KEY, access_token: deliveryToken },
  });
  const baseData = await baseRes.json();
  const baseSections = baseData?.entries?.[0]?.page_sections || [];

  const variantRes = await fetch(cdnUrl, {
    headers: {
      api_key: API_KEY,
      access_token: deliveryToken,
      'x-cs-variant-uid': variantUid,
    },
  });
  const variantData = await variantRes.json();
  const variantSections = variantData?.entries?.[0]?.page_sections || [];

  // Check common blocks for differences
  const blockChecks = [
    { type: 'hero_block', field: 'headline' },
    { type: 'trust_badges_block', field: 'section_title' },
    { type: 'features_block', field: 'section_title' },
    { type: 'testimonials_block', field: 'section_title' },
    { type: 'cta_block', field: 'headline' },
  ];

  let changedBlocks = 0;
  for (const { type, field } of blockChecks) {
    const baseBlock = baseSections.find((s) => s[type])?.[type];
    const variantBlock = variantSections.find((s) => s[type])?.[type];
    if (!baseBlock || !variantBlock) continue;

    if (baseBlock[field] !== variantBlock[field]) {
      const shortType = type.replace('_block', '');
      console.log(`    ${shortType}: "${baseBlock[field]}" -> "${variantBlock[field]}"`);
      changedBlocks++;
    }
  }

  if (changedBlocks > 0) {
    console.log(`    "${variantName}": VERIFIED (${changedBlocks} block(s) changed)`);
    return true;
  } else {
    console.log(`    "${variantName}": PENDING (CDN propagation may need more time)`);
    return false;
  }
}

// ============================================================================
// Orchestrator
// ============================================================================

async function setupExperience(experience, entry, skipPersonalizeApi) {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`Experience ${experience.id}: ${experience.name}`);
  console.log(`${'='.repeat(70)}\n`);

  let cmsVariants = {};
  let variantGroupUid = null;
  let variantGroupName = '';

  if (!skipPersonalizeApi) {
    // Phase 1: Personalize API
    console.log('Phase 1: Personalize Experience');
    const exp = await ensurePersonalizeExperience(experience);
    cmsVariants = exp._cms?.variants || {};
    variantGroupUid = exp._cms?.variantGroup;
    variantGroupName = exp.name;

    if (!variantGroupUid) {
      console.error('  ERROR: No CMS variant group synced. Aborting this experience.');
      return null;
    }
    console.log(`  CMS variant group: ${variantGroupUid}`);
    console.log(`  CMS variants: ${JSON.stringify(cmsVariants)}\n`);

    // Phase 2: Link variant group
    console.log('Phase 2: Link Variant Group');
    await linkVariantGroupToContentType(variantGroupUid, variantGroupName);
    console.log('');
  } else {
    // When skipping Personalize API, look up existing variant groups
    console.log('Phase 1-2: Skipped (--skip-personalize-api)\n');
    const existing = await apiRequest('GET', '/variant_groups');
    const group = existing?.variant_groups?.find((g) => g.name === experience.name);
    if (!group) {
      console.error(`  ERROR: No variant group found for "${experience.name}". Run without --skip-personalize-api first.`);
      return null;
    }
    variantGroupUid = group.uid;
    variantGroupName = group.name;

    // GET /variant_groups/{uid} returns { variant_group: { variants: [...] } }
    const detail = await cmsApi('GET', `/variant_groups/${group.uid}`);
    const groupVariants = detail?.variant_group?.variants || detail?.variants || [];
    for (const v of groupVariants) {
      cmsVariants[v.name] = v.uid;
    }
    console.log(`  Found variant group: ${variantGroupUid}`);
    console.log(`  Variants: ${JSON.stringify(cmsVariants)}\n`);
  }

  // Phase 3: Create entry variants
  console.log('Phase 3: Entry Variants');
  const baseSections = entry.page_sections || [];
  const createdVariants = [];

  for (const v of experience.nonControlVariants) {
    let variantUid = cmsVariants[v.name];
    if (!variantUid) {
      // Try numeric short UID match (non-control starts at "1")
      const idx = experience.nonControlVariants.indexOf(v);
      variantUid = cmsVariants[String(idx + 1)];
    }

    if (!variantUid) {
      console.error(`  ERROR: Cannot find CMS variant UID for "${v.name}"`);
      console.error(`  Available: ${JSON.stringify(cmsVariants)}`);
      continue;
    }

    await createEntryVariant(entry.uid, variantUid, v.name, baseSections, v.transform);
    createdVariants.push({ name: v.name, uid: variantUid });
  }
  console.log('');

  // Phase 4: Publish
  console.log('Phase 4: Publish');
  for (const v of createdVariants) {
    await publishVariant(entry.uid, v.uid, v.name);
  }
  console.log('');

  // Phase 5: Verify
  await delay(2000);
  console.log('Phase 5: Verify Delivery');
  const results = {};
  for (const v of createdVariants) {
    results[v.name] = await verifyVariantDelivery(v.uid, v.name);
  }
  console.log('');

  return {
    groupUid: variantGroupUid,
    variants: createdVariants,
    verified: Object.values(results).every(Boolean),
  };
}

async function verifyAll() {
  console.log('=== Verifying All Personalize Experiences ===\n');

  const existing = await apiRequest('GET', '/variant_groups');
  const groups = existing?.variant_groups || [];

  if (groups.length === 0) {
    console.log('No variant groups found. Run without --verify-only first.');
    return;
  }

  for (const group of groups) {
    console.log(`  Group: "${group.name}" (${group.uid})`);
    const detail = await cmsApi('GET', `/variant_groups/${group.uid}`);
    const groupVariants = detail?.variant_group?.variants || detail?.variants || [];
    for (const variant of groupVariants) {
      if (variant.name === 'Control') continue;
      console.log(`    Variant: "${variant.name}" (${variant.uid})`);
      await verifyVariantDelivery(variant.uid, variant.name);
    }
    console.log('');
  }
}

// ============================================================================
// Main
// ============================================================================

async function main() {
  const verifyOnly = process.argv.includes('--verify-only');
  const skipPersonalizeApi = process.argv.includes('--skip-personalize-api');
  const expIdxArg = process.argv.indexOf('--experience');
  const experienceFilter = expIdxArg !== -1
    ? parseInt(process.argv[expIdxArg + 1], 10)
    : null;

  if (!verifyOnly && !skipPersonalizeApi) {
    AUTH_TOKEN = await resolvePersonalizeAuthToken({ region: REGION });
  }

  if (verifyOnly) {
    await verifyAll();
    return;
  }

  console.log('=== Setting Up Personalize Experiences ===\n');

  // Get homepage entry
  console.log('Finding homepage entry...');
  const result = await apiRequest('GET', '/content_types/home_page/entries');
  const entries = result?.entries || [];
  if (entries.length === 0) {
    throw new Error('No home_page entries found. Run seed-pages.js first.');
  }
  const entry = entries[0];
  console.log(`  Found: "${entry.title}" (${entry.uid})\n`);

  // Filter experiences
  const experiencesToRun = experienceFilter
    ? EXPERIENCES.filter((e) => e.id === experienceFilter)
    : EXPERIENCES;

  if (experiencesToRun.length === 0) {
    console.error(`No experience found with id ${experienceFilter}. Valid: 1-${EXPERIENCES.length}.`);
    process.exit(1);
  }

  const summary = [];

  for (const experience of experiencesToRun) {
    const result = await setupExperience(experience, entry, skipPersonalizeApi);
    if (result) {
      summary.push({ id: experience.id, name: experience.name, ...result });
    }
  }

  // Print summary
  console.log('='.repeat(70));
  console.log('SUMMARY');
  console.log('='.repeat(70) + '\n');

  for (const s of summary) {
    const status = s.verified ? 'VERIFIED' : 'PENDING';
    console.log(`  ${s.id}. ${s.name} — ${status}`);
    console.log(`     Group: ${s.groupUid}`);
    for (const v of s.variants) {
      console.log(`     Variant "${v.name}": ${v.uid}`);
    }
    console.log('');
  }

  console.log('=== Personalize Setup Complete ===\n');

  // AGENT: Update these audience definitions for your industry
  console.log('AUDIENCES TO CREATE IN LYTICS (for SEGMENTED experiences):');
  console.log('  1. "Segment A Audience"');
  console.log('     Rule: REPLACE with your audience rules');
  console.log('  2. "Segment B Audience"');
  console.log('     Rule: REPLACE with your audience rules');
  console.log('');
}

main().catch((err) => {
  console.error('Setup failed:', err.message);
  process.exit(1);
});
