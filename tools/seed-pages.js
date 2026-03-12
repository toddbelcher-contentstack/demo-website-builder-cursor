/**
 * Seed Pages
 *
 * Creates page entries with modular block compositions.
 * The agent customizes the PAGES array with industry-appropriate content before running.
 *
 * IMPORTANT: Before generating page content, the agent MUST read create-global-fields.js
 * to verify the exact field UIDs, enum values, and inline array structures for each block.
 *
 * Key field name rules (from create-global-fields.js):
 *   - hero_block uses 'variant' dropdown (centered, split, gradient, image_bg, minimal, video)
 *   - features_block, testimonials_block, trust_badges_block, faq_block, team_spotlight_block
 *     use 'layout' dropdown (NOT 'variant')
 *   - faq_block layout values: 'accordion', 'two_column' (NOT 'two-column')
 *   - background_style values: 'white', 'light', 'dark', 'gradient', 'primary' (NOT 'gray')
 *   - All inline data arrays MUST be included (features, testimonials, badges, members, etc.)
 *
 * Supports: home_page, page, and any custom page content types.
 *
 * Usage: node tools/seed-pages.js
 */
const { createAndPublishEntry, delay } = require('./utils/api-client');

// ===== Page Definitions =====
// Agent customizes this per industry. Each entry specifies the content type
// and the full entry data including modular block compositions.
//
// All testimonials, features, trust badges, team members, stats, and FAQ items
// are seeded INLINE here as part of each block — NOT as separate entries.

const PAGES = [
  // Example homepage — agent replaces with industry-specific content
  // {
  //   contentType: 'home_page',
  //   entry: {
  //     title: 'Homepage',
  //     url: '/',
  //     page_sections: [
  //       {
  //         hero_block: {
  //           variant: 'gradient',  // hero uses 'variant' (not 'layout')
  //           headline: 'Your Main Headline Here',
  //           subheadline: 'Compelling tagline that describes your value proposition.',
  //           primary_cta: { text: 'Get Started', url: '/signup', style: 'primary' },
  //           secondary_cta: { text: 'Learn More', url: '/about', style: 'outline' },
  //           background_style: 'gradient',
  //         },
  //       },
  //       {
  //         stats_block: {
  //           section_title: 'By the Numbers',
  //           stats: [
  //             { value: '10K+', label: 'Happy Customers', icon: 'Users' },
  //             { value: '99%', label: 'Satisfaction Rate', icon: 'TrendingUp' },
  //           ],
  //           background_style: 'primary',
  //         },
  //       },
  //       {
  //         features_block: {
  //           section_title: 'Why Choose Us',
  //           section_description: 'Everything you need to succeed.',
  //           features: [  // REQUIRED inline array
  //             { title: 'Fast & Reliable', description: 'Built for performance.', icon: 'Zap' },
  //             { title: 'Secure by Default', description: 'Enterprise-grade security.', icon: 'Shield' },
  //             { title: 'Easy to Use', description: 'Intuitive interface.', icon: 'Sparkles' },
  //           ],
  //           layout: 'grid',  // features uses 'layout' (not 'variant')
  //           background_style: 'white',
  //         },
  //       },
  //       {
  //         testimonials_block: {
  //           section_title: 'What Our Customers Say',
  //           testimonials: [  // REQUIRED inline array
  //             { customer_name: 'Jane Smith', quote: 'Outstanding service.', rating: 5, company: 'Acme Corp', role: 'CEO' },
  //             { customer_name: 'John Doe', quote: 'Transformed our workflow.', rating: 5, company: 'TechCo', role: 'CTO' },
  //           ],
  //           layout: 'grid',  // testimonials uses 'layout' (not 'variant')
  //           background_style: 'light',  // NOT 'gray'
  //         },
  //       },
  //       {
  //         trust_badges_block: {
  //           section_title: 'Trusted & Secure',
  //           badges: [  // REQUIRED inline array
  //             { title: 'Industry Certified', description: 'Fully certified and compliant.', icon: 'Shield' },
  //             { title: '99.9% Uptime', description: 'Enterprise reliability.', icon: 'TrendingUp' },
  //           ],
  //           layout: 'row',  // trust_badges uses 'layout' (not 'variant')
  //           background_style: 'white',
  //         },
  //       },
  //       {
  //         faq_block: {
  //           section_title: 'Frequently Asked Questions',
  //           faqs: [  // REQUIRED inline array
  //             { question: 'How does it work?', answer: 'Simple setup in under 5 minutes.' },
  //             { question: 'Is there a free trial?', answer: 'Yes, 14 days free.' },
  //           ],
  //           layout: 'accordion',  // faq uses 'layout'; values: 'accordion', 'two_column'
  //           background_style: 'light',
  //         },
  //       },
  //       {
  //         cta_block: {
  //           headline: 'Ready to Get Started?',
  //           description: 'Join thousands of satisfied customers today.',
  //           primary_cta: { text: 'Sign Up Free', url: '/signup', style: 'primary' },
  //           background_style: 'gradient',
  //         },
  //       },
  //     ],
  //     seo: {
  //       meta_title: 'Company Name | Your Tagline',
  //       meta_description: 'Compelling description in 155-160 characters.',
  //     },
  //   },
  // },
];

// ===== Main =====

async function main() {
  console.log('=== Seeding Pages ===\n');

  if (PAGES.length === 0) {
    console.log('No pages configured. Agent should customize the PAGES array.\n');
    console.log('See the commented examples in this file for the expected format.');
    return;
  }

  for (const pageDef of PAGES) {
    const { contentType, entry } = pageDef;
    console.log(`Creating ${contentType}: "${entry.title}" (${entry.url})...`);
    try {
      await createAndPublishEntry(contentType, entry);
      console.log(`  Done.\n`);
    } catch (error) {
      console.error(`  Failed: ${error.message}\n`);
    }
    await delay(1000);
  }

  console.log(`=== Page Seeding Complete: ${PAGES.length} pages ===`);
}

module.exports = { PAGES };

main().catch(console.error);
