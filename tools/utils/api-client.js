/**
 * Universal Contentstack Management API Client
 *
 * Shared utility for all CMS automation tools. Provides:
 * - Framework-agnostic env var detection (Next.js, Vite, bare)
 * - Rate-limited, retry-capable API requests
 * - Hardened content type helpers that enforce correct field metadata
 * - Taxonomy API methods
 *
 * Usage: const { apiRequest, createPageContentType, ... } = require('./utils/api-client');
 */

require('dotenv').config({ path: '.env.local' });

// ============================================================================
// Environment Detection (framework-agnostic)
// ============================================================================

function envVar(name) {
  return (
    process.env[`NEXT_PUBLIC_CONTENTSTACK_${name}`] ||
    process.env[`VITE_CONTENTSTACK_${name}`] ||
    process.env[`CONTENTSTACK_${name}`]
  );
}

const API_KEY = envVar('API_KEY');
const MANAGEMENT_TOKEN =
  process.env.CONTENTSTACK_MANAGEMENT_TOKEN ||
  process.env.VITE_CONTENTSTACK_MANAGEMENT_TOKEN;
const REGION = envVar('REGION') || 'US';
const ENVIRONMENT = envVar('ENVIRONMENT') || 'production';

const API_HOST_MAP = {
  US: 'api.contentstack.io',
  EU: 'eu-api.contentstack.com',
  AZURE_NA: 'azure-na-api.contentstack.com',
  AZURE_EU: 'azure-eu-api.contentstack.com',
  GCP_NA: 'gcp-na-api.contentstack.com',
};

const BASE_URL = `https://${API_HOST_MAP[REGION] || API_HOST_MAP.US}/v3`;

// ============================================================================
// Core Utilities
// ============================================================================

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiRequest(method, path, body = null, retries = 3) {
  const url = `${BASE_URL}${path}`;
  const headers = {
    api_key: API_KEY,
    authorization: MANAGEMENT_TOKEN,
    'Content-Type': 'application/json',
  };

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const options = { method, headers };
      if (body) options.body = JSON.stringify(body);

      const response = await fetch(url, options);
      const data = await response.json();

      if (response.status === 429) {
        const waitTime = Math.min(1000 * attempt, 5000);
        console.log(`  Rate limited, waiting ${waitTime}ms...`);
        await delay(waitTime);
        continue;
      }

      if (!response.ok) {
        const isAlreadyExists =
          (data.error_message && data.error_message.includes('already exists')) ||
          (data.error_message && data.error_message.includes('Only single entry')) ||
          (data.errors && data.errors.title && JSON.stringify(data.errors.title).includes('unique')) ||
          (data.errors && data.errors.url && JSON.stringify(data.errors.url).includes('unique')) ||
          (data.errors && data.errors.uid && JSON.stringify(data.errors.uid).includes('single entry')) ||
          (data.errors && data.errors.menu_id && JSON.stringify(data.errors.menu_id).includes('unique')) ||
          // Global field "title is not unique" comes at data.title, not data.errors.title
          (data.title && Array.isArray(data.title) && JSON.stringify(data.title).includes('unique'));
        if (isAlreadyExists) {
          console.log(`  Already exists, skipping.`);
          return { alreadyExists: true, data };
        }
        throw new Error(`API Error ${response.status}: ${JSON.stringify(data)}`);
      }

      return data;
    } catch (error) {
      if (attempt === retries) throw error;
      console.log(`  Retry ${attempt}/${retries}...`);
      await delay(1000 * attempt);
    }
  }
}

// ============================================================================
// Content Type CRUD
// ============================================================================

async function createContentType(contentType) {
  console.log(`Creating content type: ${contentType.content_type.uid}`);
  const result = await apiRequest('POST', '/content_types', contentType);
  await delay(500);
  return result;
}

async function updateContentType(uid, contentType) {
  console.log(`Updating content type: ${uid}`);
  const result = await apiRequest('PUT', `/content_types/${uid}`, contentType);
  await delay(500);
  return result;
}

async function getContentTypes() {
  return apiRequest('GET', '/content_types');
}

// ============================================================================
// Entry CRUD
// ============================================================================

async function createEntry(contentTypeUid, entry) {
  console.log(`Creating entry in ${contentTypeUid}: ${entry.entry.title}`);
  const result = await apiRequest('POST', `/content_types/${contentTypeUid}/entries`, entry);
  await delay(400);
  return result;
}

async function publishEntry(contentTypeUid, entryUid) {
  const body = {
    entry: {
      environments: [ENVIRONMENT],
      locales: ['en-us'],
    },
  };
  console.log(`  Publishing ${contentTypeUid}/${entryUid}...`);
  const result = await apiRequest(
    'POST',
    `/content_types/${contentTypeUid}/entries/${entryUid}/publish`,
    body
  );
  await delay(400);
  return result;
}

async function createAndPublishEntry(contentTypeUid, entryData) {
  const result = await createEntry(contentTypeUid, { entry: entryData });
  if (result?.alreadyExists) {
    try {
      const existing = await getEntries(contentTypeUid);
      const entries = existing?.entries || [];
      const match = entries.find((e) => e.title === entryData.title);
      if (match && match.uid) {
        await publishEntry(contentTypeUid, match.uid).catch(() => {
          console.log(`  Already published or cannot publish.`);
        });
      }
    } catch (e) {
      // Ignore - just skip publishing
    }
    return result;
  }
  const uid = result?.entry?.uid;
  if (uid) {
    await publishEntry(contentTypeUid, uid);
  }
  return result;
}

async function getEntries(contentTypeUid) {
  return apiRequest('GET', `/content_types/${contentTypeUid}/entries`);
}

// ============================================================================
// Global Field CRUD
// ============================================================================

async function createGlobalField(globalField) {
  console.log(`Creating global field: ${globalField.global_field.uid}`);
  const result = await apiRequest('POST', '/global_fields', globalField);
  await delay(500);
  return result;
}

async function updateGlobalField(uid, globalField) {
  console.log(`Updating global field: ${uid}`);
  const result = await apiRequest('PUT', `/global_fields/${uid}`, globalField);
  await delay(500);
  return result;
}

async function getGlobalFields() {
  return apiRequest('GET', '/global_fields');
}

// ============================================================================
// Taxonomy CRUD
// ============================================================================

async function createTaxonomy(taxonomy) {
  console.log(`Creating taxonomy: ${taxonomy.taxonomy.uid}`);
  const result = await apiRequest('POST', '/taxonomies', { taxonomy: taxonomy.taxonomy });
  await delay(500);
  return result;
}

async function createTaxonomyTerm(taxonomyUid, term) {
  console.log(`  Creating term: ${term.uid} in ${taxonomyUid}`);
  const result = await apiRequest('POST', `/taxonomies/${taxonomyUid}/terms`, { term });
  await delay(300);
  return result;
}

async function getTaxonomies() {
  return apiRequest('GET', '/taxonomies');
}

// ============================================================================
// Hardened Field Helpers
// ============================================================================

/**
 * Title field with _default: true for Visual Builder recognition.
 * Use on EVERY content type.
 */
function createTitleField() {
  return {
    data_type: 'text',
    display_name: 'Title',
    uid: 'title',
    field_metadata: { _default: true },
    mandatory: true,
    unique: true,
  };
}

/**
 * URL field for page content types ONLY.
 * MUST ONLY be used on content types with is_page: true.
 * Non-page content types that need a URL-like identifier should use 'slug' instead.
 */
function createUrlField() {
  return {
    data_type: 'text',
    display_name: 'URL',
    uid: 'url',
    field_metadata: { _default: true },
    mandatory: true,
    unique: true,
  };
}

/** UID of the reusable SEO global field — created by `create-global-fields.js` before content types. */
const SEO_GLOBAL_FIELD_UID = 'page_seo';

/**
 * Single source of truth for SEO field definitions (meta title, description, OG image, etc.).
 * Used by the `page_seo` global field and by the deprecated inline `createSEOGroup()` helper.
 */
function getSEOGlobalFieldSchema() {
  return [
    { data_type: 'text', display_name: 'Meta Title', uid: 'meta_title' },
    { data_type: 'text', display_name: 'Meta Description', uid: 'meta_description', field_metadata: { multiline: true } },
    {
      data_type: 'text',
      display_name: 'Meta Keywords',
      uid: 'meta_keywords',
      field_metadata: { description: 'Comma-separated keywords for SEO', multiline: true },
    },
    { data_type: 'file', display_name: 'OG Image', uid: 'og_image' },
    { data_type: 'text', display_name: 'Canonical URL', uid: 'canonical_url' },
    { data_type: 'boolean', display_name: 'No Index', uid: 'no_index' },
  ];
}

/**
 * Reference the Page SEO global field on a content type (field uid on entries defaults to `seo`).
 * All page types and `site_settings` should use this instead of duplicating an inline SEO group.
 *
 * @param {string} [fieldUid='seo']
 * @param {string} [displayName='SEO']
 */
function createSEOGlobalFieldReference(fieldUid = 'seo', displayName = 'SEO') {
  return {
    data_type: 'global_field',
    display_name: displayName,
    uid: fieldUid,
    reference_to: SEO_GLOBAL_FIELD_UID,
  };
}

/**
 * @deprecated Prefer `createSEOGlobalFieldReference()` so SEO is managed from one global field (`page_seo`).
 * Kept for legacy stacks / manual migrations only.
 */
function createSEOGroup() {
  return {
    data_type: 'group',
    display_name: 'SEO',
    uid: 'seo',
    schema: getSEOGlobalFieldSchema(),
  };
}

/**
 * Standard CTA group field.
 */
function createCTAGroup(uid = 'cta', displayName = 'CTA') {
  return {
    data_type: 'group',
    display_name: displayName,
    uid: uid,
    schema: [
      { data_type: 'text', display_name: 'Text', uid: 'text' },
      { data_type: 'text', display_name: 'URL', uid: 'url' },
      {
        data_type: 'text',
        display_name: 'Style',
        uid: 'style',
        display_type: 'dropdown',
        field_metadata: { instruction: '' },
        enum: { choices: [{ value: 'primary' }, { value: 'secondary' }, { value: 'outline' }, { value: 'ghost' }] },
      },
    ],
  };
}

/**
 * Builds the modular blocks (page_sections) field from an array of global field UIDs.
 */
function createPageSectionsField(blockRefs) {
  return {
    data_type: 'blocks',
    display_name: 'Page Sections',
    uid: 'page_sections',
    multiple: true,
    field_metadata: {
      instruction: '',
      description: '',
    },
    blocks: blockRefs.map((uid) => ({
      title: uid
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .replace(/ Block$/, ''),
      uid,
      reference_to: uid,
    })),
  };
}

/**
 * Standard background style dropdown field.
 */
function createBackgroundStyleField(choices) {
  const defaultChoices = ['white', 'light', 'dark', 'gradient', 'primary'];
  return {
    data_type: 'text',
    display_name: 'Background Style',
    uid: 'background_style',
    display_type: 'dropdown',
    field_metadata: { instruction: '' },
    enum: { choices: (choices || defaultChoices).map((v) => ({ value: v })) },
  };
}

/**
 * Taxonomy field definition.
 */
/**
 * Taxonomy field definition.
 * CRITICAL: The UID is always forced to 'taxonomies' — Contentstack requires this
 * specific UID for taxonomy data_type fields. Using any other UID will silently fail.
 * The first parameter is accepted for backwards compatibility but ignored.
 */
function createTaxonomyField(_uid, displayName, taxonomyUid, options = {}) {
  return {
    data_type: 'taxonomy',
    display_name: displayName,
    uid: 'taxonomies',
    taxonomies: [{ taxonomy_uid: taxonomyUid, max_terms: options.maxTerms || 5 }],
    multiple: true,
    mandatory: options.mandatory || false,
  };
}

// ============================================================================
// Hardened Content Type Builders
// ============================================================================

/**
 * Creates a page content type with enforced correct structure:
 * - Always includes title (with _default: true) + url + page_sections + SEO (global field ref)
 * - Always sets is_page: true
 * - Extra fields inserted between url and page_sections
 *
 * @param {string} uid - Content type UID
 * @param {string} title - Content type display name
 * @param {Array} extraFields - Additional fields to insert between url and page_sections
 * @param {Array} blockRefs - Array of global field UIDs for page_sections
 * @param {Object} pageOptions - Additional options (url_pattern, url_prefix, singleton, etc.)
 * @returns {Object} Complete { content_type: { ... } } object ready for API
 */
function createPageContentType(uid, title, extraFields = [], blockRefs = [], pageOptions = {}) {
  return {
    content_type: {
      uid,
      title,
      schema: [
        createTitleField(),
        createUrlField(),
        ...extraFields,
        createPageSectionsField(blockRefs),
        createSEOGlobalFieldReference(),
      ],
      options: {
        is_page: true,
        url_pattern: '/:title',
        url_prefix: '/',
        ...pageOptions,
      },
    },
  };
}

/**
 * Creates a component content type (non-page):
 * - Always includes title (with _default: true)
 * - NEVER includes url field
 * - No is_page in options
 */
function createComponentContentType(uid, title, fields = [], options = {}) {
  return {
    content_type: {
      uid,
      title,
      schema: [
        createTitleField(),
        ...fields,
      ],
      options,
    },
  };
}

/**
 * Creates a singleton content type:
 * - Same as component but adds singleton: true
 */
function createSingletonContentType(uid, title, fields = [], options = {}) {
  return createComponentContentType(uid, title, fields, { singleton: true, ...options });
}

// ============================================================================
// Entry Variant Helpers
// ============================================================================

/**
 * Strip file/asset fields down to just the UID string so the Management API
 * accepts them on write. The API returns full asset objects but only wants
 * the plain UID string when writing.
 */
function stripFileFields(obj) {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(stripFileFields);
  if (typeof obj !== 'object') return obj;

  // Asset object -> reduce to uid string
  if (obj.uid && obj.url && obj.filename && obj.content_type) {
    return obj.uid;
  }

  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    result[key] = stripFileFields(value);
  }
  return result;
}

/**
 * Build a minimal variant delta by comparing base entry sections with
 * transformed sections. Returns only the changed blocks/fields and a
 * granular _change_set array, matching the format Contentstack UI uses.
 *
 * The UI-created variant format uses:
 *   _change_set: ["page_sections.{block_type}.{block_instance_uid}.{field}"]
 *   page_sections: [{ block_type: { _metadata: { uid }, ...changed_fields_only } }]
 *
 * @param {Array} baseSections - The base entry's page_sections array
 * @param {Array} transformedSections - The full transformed page_sections array
 * @returns {{ page_sections: Array, _change_set: string[] }}
 */
function buildVariantDelta(baseSections, transformedSections) {
  const changedBlocks = [];
  const changeSet = [];

  for (let i = 0; i < baseSections.length; i++) {
    const baseSection = baseSections[i];
    const variantSection = transformedSections[i];

    const blockType = Object.keys(baseSection).find((k) => k.endsWith('_block'));
    if (!blockType) continue;

    const baseBlock = baseSection[blockType];
    const variantBlock = variantSection[blockType];

    // Get the block instance UID from _metadata
    const blockUid = baseBlock._metadata?.uid;
    if (!blockUid) {
      console.warn(`  Warning: Block ${blockType} at index ${i} has no _metadata.uid — falling back to full block`);
      // Fall back: include the entire block if we can't identify it
      if (JSON.stringify(baseBlock) !== JSON.stringify(variantBlock)) {
        changedBlocks.push({ [blockType]: stripFileFields(variantBlock) });
        changeSet.push(`page_sections`);
      }
      continue;
    }

    // Find which top-level fields within the block changed
    const changedFields = {};
    let hasChanges = false;

    for (const key of Object.keys(variantBlock)) {
      if (key === '_metadata') continue;

      const baseVal = JSON.stringify(stripFileFields(baseBlock[key]));
      const variantVal = JSON.stringify(stripFileFields(variantBlock[key]));

      if (baseVal !== variantVal) {
        changedFields[key] = stripFileFields(variantBlock[key]);
        changeSet.push(`page_sections.${blockType}.${blockUid}.${key}`);
        hasChanges = true;
      }
    }

    if (hasChanges) {
      changedBlocks.push({
        [blockType]: {
          _metadata: { uid: blockUid },
          ...changedFields,
        },
      });
    }
  }

  return {
    page_sections: changedBlocks,
    _change_set: changeSet,
  };
}

// ============================================================================
// Exports
// ============================================================================

module.exports = {
  // Core
  delay,
  apiRequest,
  // Content Types
  createContentType,
  updateContentType,
  getContentTypes,
  // Entries
  createEntry,
  publishEntry,
  createAndPublishEntry,
  getEntries,
  // Global Fields
  createGlobalField,
  updateGlobalField,
  getGlobalFields,
  // Taxonomies
  createTaxonomy,
  createTaxonomyTerm,
  getTaxonomies,
  // Field Helpers
  createTitleField,
  createUrlField,
  SEO_GLOBAL_FIELD_UID,
  getSEOGlobalFieldSchema,
  createSEOGlobalFieldReference,
  createSEOGroup,
  createCTAGroup,
  createPageSectionsField,
  createBackgroundStyleField,
  createTaxonomyField,
  // Content Type Builders
  createPageContentType,
  createComponentContentType,
  createSingletonContentType,
  // Variant Helpers
  stripFileFields,
  buildVariantDelta,
  // Config
  BASE_URL,
  API_KEY,
  MANAGEMENT_TOKEN,
  ENVIRONMENT,
  REGION,
};
