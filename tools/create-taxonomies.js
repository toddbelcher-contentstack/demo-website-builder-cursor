/**
 * Create Taxonomies
 *
 * Creates standard taxonomies and terms for every demo project.
 * The agent customizes the TAXONOMIES array with industry-appropriate
 * terms before running.
 *
 * Usage: node tools/create-taxonomies.js
 */
const {
  createTaxonomy,
  createTaxonomyTerm,
  getTaxonomies,
  delay,
} = require('./utils/api-client');

// ===== Standard Taxonomies =====
// Agent should customize terms per industry before running.

const TAXONOMIES = [
  {
    taxonomy: {
      uid: 'blog_categories',
      name: 'Blog Categories',
      description: 'Categories for blog posts and articles',
    },
    terms: [
      { uid: 'industry-insights', name: 'Industry Insights' },
      { uid: 'product-updates', name: 'Product Updates' },
      { uid: 'how-to-guides', name: 'How-To Guides' },
      { uid: 'company-news', name: 'Company News' },
      { uid: 'thought-leadership', name: 'Thought Leadership' },
    ],
  },
  {
    taxonomy: {
      uid: 'tags',
      name: 'Tags',
      description: 'Flat tag taxonomy for cross-content classification',
    },
    terms: [
      { uid: 'featured', name: 'Featured' },
      { uid: 'trending', name: 'Trending' },
      { uid: 'new', name: 'New' },
      { uid: 'popular', name: 'Popular' },
    ],
  },
  {
    taxonomy: {
      uid: 'product_categories',
      name: 'Product Categories',
      description: 'Hierarchical product or service taxonomy',
    },
    terms: [
      // Agent fills in industry-specific terms with parent_uid for hierarchy
    ],
  },
];

// ===== Main =====

async function main() {
  console.log('=== Creating Taxonomies ===\n');

  // Check existing taxonomies
  let existingUids = new Set();
  try {
    const existing = await getTaxonomies();
    existingUids = new Set((existing?.taxonomies || []).map((t) => t.uid));
  } catch (e) {
    // May not support taxonomies
  }

  for (const taxDef of TAXONOMIES) {
    const { taxonomy, terms } = taxDef;

    // Create taxonomy
    if (existingUids.has(taxonomy.uid)) {
      console.log(`Taxonomy "${taxonomy.uid}" already exists, skipping creation.`);
    } else {
      try {
        await createTaxonomy({ taxonomy });
        console.log(`Created taxonomy: ${taxonomy.uid}`);
      } catch (error) {
        if (error.message && error.message.includes('already exists')) {
          console.log(`Taxonomy "${taxonomy.uid}" already exists.`);
        } else {
          console.error(`Failed to create taxonomy "${taxonomy.uid}": ${error.message}`);
          continue;
        }
      }
    }

    // Create terms (parent terms first, then children)
    const parentTerms = terms.filter((t) => !t.parent_uid);
    const childTerms = terms.filter((t) => t.parent_uid);

    for (const term of parentTerms) {
      try {
        await createTaxonomyTerm(taxonomy.uid, term);
      } catch (error) {
        if (error.message && error.message.includes('already exists')) {
          console.log(`    Term "${term.uid}" already exists.`);
        } else {
          console.error(`    Failed: "${term.uid}": ${error.message}`);
        }
      }
    }

    for (const term of childTerms) {
      try {
        await createTaxonomyTerm(taxonomy.uid, term);
      } catch (error) {
        if (error.message && error.message.includes('already exists')) {
          console.log(`    Term "${term.uid}" already exists.`);
        } else {
          console.error(`    Failed: "${term.uid}": ${error.message}`);
        }
      }
    }

    console.log(`  ${terms.length} terms processed for "${taxonomy.uid}"\n`);
    await delay(300);
  }

  console.log('=== Taxonomy Creation Complete ===');
}

module.exports = { TAXONOMIES };

main().catch((err) => {
  console.error('Script failed:', err.message);
  process.exit(1);
});
