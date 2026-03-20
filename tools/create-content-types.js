/**
 * Create Content Types
 *
 * Creates all standard content types using hardened helper functions
 * that enforce correct field metadata for Visual Builder compatibility.
 *
 * Uses createPageContentType() for pages (with url + is_page)
 * and createComponentContentType() / createSingletonContentType() for non-pages.
 *
 * Run AFTER create-global-fields.js:
 *   node tools/create-global-fields.js
 *   node tools/create-content-types.js
 */
const {
  createContentType,
  updateContentType,
  delay,
  createTitleField,
  createSEOGlobalFieldReference,
  createCTAGroup,
  createPageSectionsField,
  createPageContentType,
  createComponentContentType,
  createSingletonContentType,
  createTaxonomyField,
} = require('./utils/api-client');

// ===== Global Field References =====
// These must match the UIDs created by create-global-fields.js

const STANDARD_BLOCK_REFS = [
  'hero_block',
  'how_it_works_block',
  'testimonials_block',
  'stats_block',
  'cta_block',
  'features_block',
  'trust_badges_block',
  'faq_block',
  'text_content_block',
  'pricing_block',
  'team_spotlight_block',
  'blog_highlights_block',
];

// Agent can extend this with industry-specific block UIDs
const EXTRA_BLOCK_REFS = [];

function getAllBlockRefs() {
  return [...STANDARD_BLOCK_REFS, ...EXTRA_BLOCK_REFS];
}

// ===== Content Type Definitions =====

function buildContentTypes() {
  const blockRefs = getAllBlockRefs();

  return [
    // --- Singletons ---
    createSingletonContentType('site_settings', 'Site Settings', [
      { data_type: 'text', display_name: 'Site Name', uid: 'site_name', mandatory: true },
      { data_type: 'text', display_name: 'Tagline', uid: 'tagline' },
      { data_type: 'file', display_name: 'Logo', uid: 'logo' },
      { data_type: 'file', display_name: 'Favicon', uid: 'favicon' },
      {
        data_type: 'group', display_name: 'Contact Info', uid: 'contact_info',
        schema: [
          { data_type: 'text', display_name: 'Email', uid: 'email' },
          { data_type: 'text', display_name: 'Phone', uid: 'phone' },
          { data_type: 'text', display_name: 'Address', uid: 'address' },
        ],
      },
      {
        data_type: 'group', display_name: 'Social Links', uid: 'social_links',
        schema: [
          { data_type: 'text', display_name: 'Facebook', uid: 'facebook' },
          { data_type: 'text', display_name: 'Twitter', uid: 'twitter' },
          { data_type: 'text', display_name: 'Instagram', uid: 'instagram' },
          { data_type: 'text', display_name: 'LinkedIn', uid: 'linkedin' },
          { data_type: 'text', display_name: 'TikTok', uid: 'tiktok' },
        ],
      },
      createSEOGlobalFieldReference(),
    ]),

    // --- Component Types (no URL field) ---
    createComponentContentType('navigation_menu', 'Navigation Menu', [
      { data_type: 'text', display_name: 'Menu ID', uid: 'menu_id', mandatory: true, unique: true },
      {
        data_type: 'text', display_name: 'Menu Location', uid: 'menu_location',
        display_type: 'dropdown', field_metadata: { instruction: '' },
        enum: { choices: [{ value: 'header' }, { value: 'footer' }, { value: 'mobile' }] },
      },
      {
        data_type: 'group', display_name: 'Menu Items', uid: 'menu_items', multiple: true,
        schema: [
          { data_type: 'text', display_name: 'Label', uid: 'label', mandatory: true },
          { data_type: 'text', display_name: 'Path', uid: 'path', mandatory: true },
          { data_type: 'text', display_name: 'Icon', uid: 'icon' },
          { data_type: 'boolean', display_name: 'Highlight', uid: 'highlight' },
          { data_type: 'boolean', display_name: 'Active', uid: 'active' },
          {
            data_type: 'group', display_name: 'Submenu', uid: 'submenu', multiple: true,
            schema: [
              { data_type: 'text', display_name: 'Label', uid: 'label' },
              { data_type: 'text', display_name: 'Path', uid: 'path' },
              { data_type: 'boolean', display_name: 'Active', uid: 'active' },
            ],
          },
        ],
      },
    ]),

    createComponentContentType('announcement_banner', 'Announcement Banner', [
      { data_type: 'boolean', display_name: 'Enabled', uid: 'enabled' },
      { data_type: 'text', display_name: 'Message', uid: 'message', mandatory: true },
      { data_type: 'text', display_name: 'Link Text', uid: 'link_text' },
      { data_type: 'text', display_name: 'Link URL', uid: 'link_url' },
      {
        data_type: 'text', display_name: 'Style', uid: 'style',
        display_type: 'dropdown', field_metadata: { instruction: '' },
        enum: { choices: [{ value: 'info' }, { value: 'promo' }, { value: 'urgent' }, { value: 'warning' }] },
      },
      { data_type: 'boolean', display_name: 'Dismissible', uid: 'dismissible' },
    ]),

    // --- Page Types (with URL field + is_page) ---
    createPageContentType('home_page', 'Home Page', [], blockRefs, { singleton: true }),

    createPageContentType('page', 'Page', [], blockRefs),

    // Blog Post — body is JSON RTE from day one (never HTML RTE)
    createPageContentType('blog_post', 'Blog Post', [
      { data_type: 'text', display_name: 'Slug', uid: 'slug', mandatory: true, unique: true },
      { data_type: 'text', display_name: 'Author', uid: 'author', mandatory: true },
      { data_type: 'text', display_name: 'Author Role', uid: 'author_role' },
      { data_type: 'isodate', display_name: 'Publish Date', uid: 'publish_date', mandatory: true },
      // Category uses taxonomy instead of hardcoded enum
      createTaxonomyField('taxonomies', 'Categories', 'blog_categories'),
      { data_type: 'text', display_name: 'Article Tags', uid: 'article_tags', multiple: true },
      { data_type: 'file', display_name: 'Featured Image', uid: 'featured_image' },
      { data_type: 'text', display_name: 'Excerpt', uid: 'excerpt', mandatory: true, field_metadata: { multiline: true } },
      // JSON RTE body field — NOT HTML RTE
      {
        data_type: 'json',
        display_name: 'Body',
        uid: 'body',
        field_metadata: {
          allow_json_rte: true,
          rich_text_type: 'advanced',
          multiline: false,
          embed_entry: false,
          description: '',
        },
      },
      { data_type: 'number', display_name: 'Read Time (minutes)', uid: 'read_time' },
      { data_type: 'boolean', display_name: 'Is Featured', uid: 'is_featured' },
      createCTAGroup('article_cta', 'Article CTA'),
    ], blockRefs, { url_prefix: '/blog/' }),
  ];
}

// Content types that should be updated when they already exist
const UPDATE_ON_EXISTS = new Set(['site_settings', 'home_page', 'page', 'blog_post']);

async function main() {
  console.log('=== Creating Content Types ===\n');

  const CONTENT_TYPES = buildContentTypes();

  for (const ct of CONTENT_TYPES) {
    const uid = ct.content_type.uid;
    try {
      const result = await createContentType(ct);
      if (result?.alreadyExists && UPDATE_ON_EXISTS.has(uid)) {
        console.log(`  Updating ${uid} to latest schema...`);
        await updateContentType(uid, ct);
        console.log(`  Updated: ${uid}\n`);
      } else {
        console.log(`  Created: ${uid}\n`);
      }
    } catch (error) {
      console.error(`  Failed: ${uid}: ${error.message}\n`);
    }
    await delay(500);
  }

  console.log('\n=== Content Type Creation Complete ===');
}

module.exports = { STANDARD_BLOCK_REFS, EXTRA_BLOCK_REFS, buildContentTypes };

main();
