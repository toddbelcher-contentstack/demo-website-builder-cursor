/**
 * Content Inventory
 *
 * Dynamically fetches ALL content types and counts entries for each.
 * Groups by category: pages, singletons, and component types.
 * No hardcoded content type list.
 *
 * Usage: node tools/inventory.js
 */
const { apiRequest } = require('./utils/api-client');

async function main() {
  console.log('=== Content Inventory ===\n');

  const result = await apiRequest('GET', '/content_types');
  const contentTypes = result?.content_types || [];

  if (contentTypes.length === 0) {
    console.log('No content types found in this stack.');
    return;
  }

  const pages = [];
  const singletons = [];
  const components = [];

  for (const ct of contentTypes) {
    if (ct.options?.is_page) {
      pages.push(ct);
    } else if (ct.options?.singleton) {
      singletons.push(ct);
    } else {
      components.push(ct);
    }
  }

  let totalEntries = 0;

  async function printSection(label, types) {
    if (types.length === 0) return;
    console.log(`--- ${label} ---`);
    for (const ct of types) {
      try {
        const entriesResult = await apiRequest('GET', `/content_types/${ct.uid}/entries?count=true`);
        const count = entriesResult?.entries || 0;
        totalEntries += count;
        console.log(`  ${ct.title} (${ct.uid}): ${count} entries`);
      } catch (e) {
        console.log(`  ${ct.title} (${ct.uid}): error fetching count`);
      }
    }
    console.log('');
  }

  await printSection('Page Types', pages);
  await printSection('Singletons', singletons);
  await printSection('Component Types', components);

  // Global Fields
  try {
    const gfResult = await apiRequest('GET', '/global_fields');
    const gf = gfResult?.global_fields || [];
    console.log(`--- Global Fields ---`);
    console.log(`  ${gf.length} global fields registered\n`);
  } catch (e) {
    // skip
  }

  // Taxonomies
  try {
    const txResult = await apiRequest('GET', '/taxonomies');
    const taxonomies = txResult?.taxonomies || [];
    if (taxonomies.length > 0) {
      console.log(`--- Taxonomies ---`);
      for (const tx of taxonomies) {
        console.log(`  ${tx.name} (${tx.uid})`);
      }
      console.log('');
    }
  } catch (e) {
    // skip
  }

  console.log(`=== Total: ${contentTypes.length} content types, ${totalEntries} entries ===`);
}

main().catch(console.error);
