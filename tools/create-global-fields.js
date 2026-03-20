/**
 * Create Global Fields (Page SEO + Modular Blocks)
 *
 * Single source of truth for shared CMS field groups.
 * - **Page SEO** (`page_seo`) — meta tags reused by all page types + `site_settings`
 * - **Modular blocks** — hero, features, etc.; content types reference via `page_sections`
 *
 * Agents can extend with industry-specific blocks via EXTRA_BLOCKS.
 *
 * Run BEFORE create-content-types.js:
 *   node tools/create-global-fields.js
 *   node tools/create-content-types.js
 */
const {
  apiRequest,
  createGlobalField,
  updateGlobalField,
  createCTAGroup,
  createBackgroundStyleField,
  delay,
  SEO_GLOBAL_FIELD_UID,
  getSEOGlobalFieldSchema,
} = require('./utils/api-client');

// ===== Marketplace Extension Discovery =====

const ICON_EXTENSION_TITLE = 'Lucide React Icon Selector';

/**
 * Dynamically discover the Lucide React Icon Selector extension UID by name.
 * This survives marketplace app reinstalls (GUID changes).
 * Returns null if extension is not installed (blocks will use plain text icon fields).
 */
async function getIconExtensionUid() {
  try {
    const res = await apiRequest('GET', '/extensions?include_marketplace_extensions=true');
    const ext = (res.extensions || []).find(
      (e) => e.title === ICON_EXTENSION_TITLE && e.type === 'field'
    );
    if (ext) return ext.uid;
  } catch (e) {
    // Extension API may not be available
  }
  console.log(
    `  Note: "${ICON_EXTENSION_TITLE}" extension not found. Icon fields will be plain text.\n` +
    '  Install it from the Contentstack Marketplace for a visual icon picker.\n'
  );
  return null;
}

// ===== Shared Field Helpers =====

function cta(uid, displayName) {
  return createCTAGroup(uid, displayName);
}

function bg() {
  return createBackgroundStyleField();
}

/**
 * Create an icon field — uses marketplace extension if available, plain text otherwise.
 */
function iconField(extensionUid) {
  if (extensionUid) {
    return {
      data_type: 'text',
      display_name: 'Icon',
      uid: 'icon',
      extension_uid: extensionUid,
      field_metadata: { extension: true },
      mandatory: false,
      non_localizable: false,
      unique: false,
      config: {},
      multiple: false,
    };
  }
  return {
    data_type: 'text',
    display_name: 'Icon',
    uid: 'icon',
    field_metadata: { description: 'Lucide icon name (PascalCase, e.g. Shield, TrendingUp)' },
  };
}

// ===== Schema Normalization for Global Fields API =====

function normalizeSchema(schema) {
  return schema.map((field) => {
    const f = { ...field };
    if (f.enum) {
      f.enum = { advanced: false, ...f.enum };
    }
    if (f.field_metadata?.allow_rich_text) {
      f.field_metadata = { ...f.field_metadata, rich_text_type: 'standard' };
    }
    if (f.schema) {
      f.schema = normalizeSchema(f.schema);
    }
    return f;
  });
}

// ===== Universal Block Definitions (12 standard) =====

function buildUniversalBlocks(extensionUid) {
  return [
    // 1. Hero Block
    {
      title: 'Hero Block',
      uid: 'hero_block',
      schema: [
        {
          data_type: 'text', display_name: 'Variant', uid: 'variant',
          display_type: 'dropdown', field_metadata: { instruction: '' },
          enum: { choices: [{ value: 'centered' }, { value: 'split' }, { value: 'gradient' }, { value: 'image_bg' }, { value: 'minimal' }, { value: 'video' }] },
        },
        { data_type: 'text', display_name: 'Headline', uid: 'headline', mandatory: true },
        { data_type: 'text', display_name: 'Subheadline', uid: 'subheadline', field_metadata: { multiline: true } },
        { data_type: 'text', display_name: 'Description', uid: 'description', field_metadata: { multiline: true } },
        { data_type: 'file', display_name: 'Hero Image', uid: 'hero_image' },
        cta('primary_cta', 'Primary CTA'),
        cta('secondary_cta', 'Secondary CTA'),
        bg(),
      ],
    },

    // 2. How It Works Block
    {
      title: 'How It Works Block',
      uid: 'how_it_works_block',
      schema: [
        { data_type: 'text', display_name: 'Section Title', uid: 'section_title', mandatory: true },
        { data_type: 'text', display_name: 'Section Description', uid: 'section_description', field_metadata: { multiline: true } },
        {
          data_type: 'group', display_name: 'Steps', uid: 'steps', multiple: true,
          schema: [
            { data_type: 'text', display_name: 'Step Number', uid: 'step_number' },
            { data_type: 'text', display_name: 'Title', uid: 'title' },
            { data_type: 'text', display_name: 'Description', uid: 'description', field_metadata: { multiline: true } },
            iconField(extensionUid),
          ],
        },
        cta('cta', 'CTA'),
        bg(),
      ],
    },

    // 3. Testimonials Block
    {
      title: 'Testimonials Block',
      uid: 'testimonials_block',
      schema: [
        { data_type: 'text', display_name: 'Section Title', uid: 'section_title', mandatory: true },
        { data_type: 'text', display_name: 'Section Description', uid: 'section_description', field_metadata: { multiline: true } },
        {
          data_type: 'group', display_name: 'Testimonials', uid: 'testimonials', multiple: true,
          schema: [
            { data_type: 'text', display_name: 'Customer Name', uid: 'customer_name' },
            { data_type: 'text', display_name: 'Quote', uid: 'quote', field_metadata: { multiline: true } },
            { data_type: 'number', display_name: 'Rating', uid: 'rating' },
            { data_type: 'text', display_name: 'Company', uid: 'company' },
            { data_type: 'text', display_name: 'Role', uid: 'role' },
            { data_type: 'file', display_name: 'Avatar', uid: 'avatar' },
          ],
        },
        {
          data_type: 'text', display_name: 'Layout', uid: 'layout',
          display_type: 'dropdown', field_metadata: { instruction: '' },
          enum: { choices: [{ value: 'grid' }, { value: 'carousel' }, { value: 'featured' }] },
        },
        bg(),
      ],
    },

    // 4. Stats Block
    {
      title: 'Stats Block',
      uid: 'stats_block',
      schema: [
        { data_type: 'text', display_name: 'Section Title', uid: 'section_title' },
        { data_type: 'text', display_name: 'Section Description', uid: 'section_description', field_metadata: { multiline: true } },
        {
          data_type: 'group', display_name: 'Stats', uid: 'stats', multiple: true,
          schema: [
            { data_type: 'text', display_name: 'Value', uid: 'value' },
            { data_type: 'text', display_name: 'Label', uid: 'label' },
            iconField(extensionUid),
          ],
        },
        bg(),
      ],
    },

    // 5. CTA Block
    {
      title: 'CTA Block',
      uid: 'cta_block',
      schema: [
        {
          data_type: 'text', display_name: 'Variant', uid: 'variant',
          display_type: 'dropdown', field_metadata: { instruction: '' },
          enum: { choices: [{ value: 'centered' }, { value: 'split' }, { value: 'banner' }, { value: 'minimal' }] },
        },
        { data_type: 'text', display_name: 'Headline', uid: 'headline', mandatory: true },
        { data_type: 'text', display_name: 'Description', uid: 'description', field_metadata: { multiline: true } },
        cta('primary_cta', 'Primary CTA'),
        cta('secondary_cta', 'Secondary CTA'),
        { data_type: 'file', display_name: 'Background Image', uid: 'background_image' },
        bg(),
      ],
    },

    // 6. Features Block
    {
      title: 'Features Block',
      uid: 'features_block',
      schema: [
        { data_type: 'text', display_name: 'Section Title', uid: 'section_title', mandatory: true },
        { data_type: 'text', display_name: 'Section Description', uid: 'section_description', field_metadata: { multiline: true } },
        {
          data_type: 'group', display_name: 'Features', uid: 'features', multiple: true,
          schema: [
            { data_type: 'text', display_name: 'Title', uid: 'title' },
            { data_type: 'text', display_name: 'Description', uid: 'description', field_metadata: { multiline: true } },
            iconField(extensionUid),
            { data_type: 'file', display_name: 'Image', uid: 'image' },
          ],
        },
        {
          data_type: 'text', display_name: 'Layout', uid: 'layout',
          display_type: 'dropdown', field_metadata: { instruction: '' },
          enum: { choices: [{ value: 'grid' }, { value: 'list' }, { value: 'alternating' }] },
        },
        { data_type: 'number', display_name: 'Columns', uid: 'columns' },
        bg(),
      ],
    },

    // 7. Trust Badges Block
    {
      title: 'Trust Badges Block',
      uid: 'trust_badges_block',
      schema: [
        { data_type: 'text', display_name: 'Section Title', uid: 'section_title' },
        { data_type: 'text', display_name: 'Section Description', uid: 'section_description', field_metadata: { multiline: true } },
        {
          data_type: 'group', display_name: 'Badges', uid: 'badges', multiple: true,
          schema: [
            { data_type: 'text', display_name: 'Title', uid: 'title' },
            { data_type: 'text', display_name: 'Description', uid: 'description' },
            iconField(extensionUid),
          ],
        },
        {
          data_type: 'text', display_name: 'Layout', uid: 'layout',
          display_type: 'dropdown', field_metadata: { instruction: '' },
          enum: { choices: [{ value: 'row' }, { value: 'grid' }] },
        },
        bg(),
      ],
    },

    // 8. FAQ Block
    {
      title: 'FAQ Block',
      uid: 'faq_block',
      schema: [
        { data_type: 'text', display_name: 'Section Title', uid: 'section_title', mandatory: true },
        { data_type: 'text', display_name: 'Section Description', uid: 'section_description', field_metadata: { multiline: true } },
        {
          data_type: 'group', display_name: 'FAQs', uid: 'faqs', multiple: true,
          schema: [
            { data_type: 'text', display_name: 'Question', uid: 'question' },
            { data_type: 'text', display_name: 'Answer', uid: 'answer', field_metadata: { multiline: true } },
          ],
        },
        {
          data_type: 'text', display_name: 'Layout', uid: 'layout',
          display_type: 'dropdown', field_metadata: { instruction: '' },
          enum: { choices: [{ value: 'accordion' }, { value: 'two_column' }] },
        },
        bg(),
      ],
    },

    // 9. Text Content Block
    {
      title: 'Text Content Block',
      uid: 'text_content_block',
      schema: [
        { data_type: 'text', display_name: 'Section Title', uid: 'section_title' },
        { data_type: 'text', display_name: 'Body', uid: 'body', field_metadata: { multiline: true, allow_rich_text: true } },
        {
          data_type: 'text', display_name: 'Layout', uid: 'layout',
          display_type: 'dropdown', field_metadata: { instruction: '' },
          enum: { choices: [{ value: 'centered' }, { value: 'left' }, { value: 'full' }, { value: 'narrow' }, { value: 'two_column' }] },
        },
        bg(),
      ],
    },

    // 10. Pricing Block
    {
      title: 'Pricing Block',
      uid: 'pricing_block',
      schema: [
        { data_type: 'text', display_name: 'Section Title', uid: 'section_title', mandatory: true },
        { data_type: 'text', display_name: 'Section Description', uid: 'section_description', field_metadata: { multiline: true } },
        {
          data_type: 'group', display_name: 'Tiers', uid: 'tiers', multiple: true,
          schema: [
            { data_type: 'text', display_name: 'Name', uid: 'name' },
            { data_type: 'text', display_name: 'Price', uid: 'price' },
            { data_type: 'text', display_name: 'Price Period', uid: 'price_period' },
            { data_type: 'text', display_name: 'Description', uid: 'description', field_metadata: { multiline: true } },
            {
              data_type: 'group', display_name: 'Features', uid: 'features', multiple: true,
              schema: [
                { data_type: 'text', display_name: 'Feature', uid: 'feature' },
              ],
            },
            cta('cta', 'CTA'),
            { data_type: 'boolean', display_name: 'Is Popular', uid: 'is_popular' },
          ],
        },
        { data_type: 'text', display_name: 'Footnote', uid: 'footnote' },
        bg(),
      ],
    },

    // 11. Team Spotlight Block
    {
      title: 'Team Spotlight Block',
      uid: 'team_spotlight_block',
      schema: [
        { data_type: 'text', display_name: 'Section Title', uid: 'section_title', mandatory: true },
        { data_type: 'text', display_name: 'Section Description', uid: 'section_description', field_metadata: { multiline: true } },
        {
          data_type: 'group', display_name: 'Members', uid: 'members', multiple: true,
          schema: [
            { data_type: 'text', display_name: 'Name', uid: 'name' },
            { data_type: 'text', display_name: 'Role', uid: 'role' },
            { data_type: 'text', display_name: 'Specialty', uid: 'specialty' },
            { data_type: 'text', display_name: 'Bio', uid: 'bio', field_metadata: { multiline: true } },
            { data_type: 'file', display_name: 'Photo', uid: 'photo' },
          ],
        },
        {
          data_type: 'text', display_name: 'Layout', uid: 'layout',
          display_type: 'dropdown', field_metadata: { instruction: '' },
          enum: { choices: [{ value: 'grid' }, { value: 'carousel' }] },
        },
        cta('cta', 'CTA'),
        bg(),
      ],
    },

    // 12. Blog Highlights Block
    {
      title: 'Blog Highlights Block',
      uid: 'blog_highlights_block',
      schema: [
        { data_type: 'text', display_name: 'Section Title', uid: 'section_title' },
        { data_type: 'text', display_name: 'Section Description', uid: 'section_description', field_metadata: { multiline: true } },
        {
          data_type: 'text', display_name: 'Layout', uid: 'layout',
          display_type: 'dropdown', field_metadata: { instruction: '' },
          enum: { choices: [{ value: 'grid' }, { value: 'featured' }, { value: 'carousel' }] },
        },
        { data_type: 'number', display_name: 'Number of Posts', uid: 'number_of_posts' },
        { data_type: 'boolean', display_name: 'Show Featured Only', uid: 'show_featured_only' },
        cta('cta', 'CTA'),
        bg(),
      ],
    },
  ];
}

// ===== Extra Blocks (agent extends this array with industry-specific blocks) =====

const EXTRA_BLOCKS = [];

/**
 * Build a custom block definition for industry-specific needs.
 * Push the result into EXTRA_BLOCKS before running main().
 */
function buildBlock(definition) {
  return definition;
}

// ===== Page SEO (global field) =====

async function ensurePageSEOGlobalField() {
  console.log('--- Page SEO global field ---\n');
  const schema = normalizeSchema(getSEOGlobalFieldSchema());
  const payload = {
    global_field: {
      title: 'Page SEO',
      uid: SEO_GLOBAL_FIELD_UID,
      schema,
    },
  };
  try {
    const result = await createGlobalField(payload);
    if (result?.alreadyExists) {
      try {
        await updateGlobalField(SEO_GLOBAL_FIELD_UID, payload);
        console.log(`  Updated: ${SEO_GLOBAL_FIELD_UID}\n`);
      } catch (e) {
        console.log(`  Exists: ${SEO_GLOBAL_FIELD_UID} (update skipped: ${e.message})\n`);
      }
    } else {
      console.log(`  Created: ${SEO_GLOBAL_FIELD_UID}\n`);
    }
  } catch (error) {
    console.error(`  Failed: ${SEO_GLOBAL_FIELD_UID}: ${error.message}\n`);
  }
  await delay(300);
}

// ===== Main =====

async function main() {
  console.log('=== Creating Global Fields (Page SEO + Modular Blocks) ===\n');

  await ensurePageSEOGlobalField();

  // Discover the icon extension UID dynamically
  console.log(`Looking up "${ICON_EXTENSION_TITLE}" extension...`);
  const extensionUid = await getIconExtensionUid();
  if (extensionUid) {
    console.log(`  Found: ${extensionUid}\n`);
  }

  const BLOCKS = [...buildUniversalBlocks(extensionUid), ...EXTRA_BLOCKS];

  let created = 0;
  let skipped = 0;
  let updated = 0;

  for (const block of BLOCKS) {
    try {
      const normalizedSchema = normalizeSchema(block.schema);
      const result = await createGlobalField({
        global_field: {
          title: block.title,
          uid: block.uid,
          schema: normalizedSchema,
        },
      });

      if (result?.alreadyExists) {
        try {
          await updateGlobalField(block.uid, {
            global_field: {
              title: block.title,
              uid: block.uid,
              schema: normalizedSchema,
            },
          });
          console.log(`  Updated: ${block.uid}\n`);
          updated++;
        } catch (updateErr) {
          console.log(`  Exists: ${block.uid} (update skipped: ${updateErr.message})\n`);
          skipped++;
        }
      } else {
        console.log(`  Created: ${block.uid}\n`);
        created++;
      }
    } catch (error) {
      console.error(`  Failed: ${block.uid}: ${error.message}\n`);
    }
    await delay(300);
  }

  console.log('\n=== Global Field Creation Complete ===');
  console.log(`  Page SEO global field: ${SEO_GLOBAL_FIELD_UID} (created/updated above)`);
  console.log(`  Modular blocks — Created: ${created}, Updated: ${updated}, Skipped: ${skipped}, Total: ${BLOCKS.length}`);
}

module.exports = { buildUniversalBlocks, buildBlock, EXTRA_BLOCKS, normalizeSchema };

main().catch((err) => {
  console.error('Script failed:', err.message);
  process.exit(1);
});
