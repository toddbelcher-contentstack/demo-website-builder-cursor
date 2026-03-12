/**
 * Seed Component Content
 *
 * Seeds entries for TOP-LEVEL content types only: site_settings, navigation_menu,
 * announcement_banner, and any industry-specific referenced types (e.g., product,
 * credit_card, etc.).
 *
 * NOTE: Testimonials, trust badges, features, team members, stats, and FAQ items
 * are inline groups within modular block global fields — NOT standalone content types.
 * All inline block data is seeded in seed-pages.js as part of page_sections.
 *
 * Usage: node tools/seed-content.js
 */
const { createAndPublishEntry, delay } = require('./utils/api-client');

// ===== Content to Seed =====
// Agent customizes this per industry. Each key is a content type UID,
// each value is an array of entry objects.
//
// ONLY include content types that exist as top-level types created in
// create-content-types.js. Do NOT add testimonial, trust_badge, feature_item,
// or team_member here — those are inline block data seeded in seed-pages.js.

const CONTENT = {
  // Site Settings (singleton)
  // site_settings: [
  //   {
  //     title: 'Site Settings',
  //     site_name: 'Company Name',
  //     tagline: 'Your compelling tagline here',
  //     contact_info: { email: 'hello@company.com', phone: '(555) 123-4567' },
  //     social_links: { linkedin: 'https://linkedin.com/company/...', twitter: 'https://twitter.com/...' },
  //     seo: { meta_title: 'Company Name', meta_description: 'Your SEO description.' },
  //   },
  // ],

  // Navigation Menu (header)
  // navigation_menu: [
  //   {
  //     title: 'Main Navigation',
  //     menu_id: 'main-nav',
  //     menu_location: 'header',
  //     menu_items: [
  //       { label: 'Home', path: '/', active: true },
  //       { label: 'Products', path: '/products', active: true },
  //       { label: 'About', path: '/about', active: true },
  //       { label: 'Contact', path: '/contact', active: true },
  //     ],
  //   },
  // ],

  // Agent adds industry-specific content types here:
  // product: [ ... ],
  // credit_card: [ ... ],
};

// ===== Main =====

async function main() {
  console.log('=== Seeding Component Content ===\n');

  let totalCreated = 0;

  for (const [contentTypeUid, entries] of Object.entries(CONTENT)) {
    if (entries.length === 0) {
      console.log(`${contentTypeUid}: no entries configured (agent should customize)\n`);
      continue;
    }

    console.log(`Creating ${entries.length} ${contentTypeUid} entries...`);
    for (const entry of entries) {
      await createAndPublishEntry(contentTypeUid, entry);
      totalCreated++;
      await delay(400);
    }
    console.log('');
  }

  console.log(`=== Seeding Complete: ${totalCreated} entries created ===`);
}

module.exports = { CONTENT };

main().catch(console.error);
