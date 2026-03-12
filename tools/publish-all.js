/**
 * Bulk Publish All Entries
 *
 * Dynamically fetches all content types and publishes all unpublished entries.
 * No hardcoded content type list.
 *
 * Usage:
 *   node tools/publish-all.js                # Publish all
 *   node tools/publish-all.js --type page    # Publish specific type(s)
 *   node tools/publish-all.js --type page --type blog_post
 */
const { getContentTypes, getEntries, publishEntry, delay } = require('./utils/api-client');

async function main() {
  console.log('=== Bulk Publish All Entries ===\n');

  // Parse --type flags
  const args = process.argv.slice(2);
  const typeFilter = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--type' && args[i + 1]) {
      typeFilter.push(args[++i]);
    }
  }

  let contentTypes;
  if (typeFilter.length > 0) {
    console.log(`Filtering to types: ${typeFilter.join(', ')}\n`);
    contentTypes = typeFilter.map((uid) => ({ uid, title: uid }));
  } else {
    const result = await getContentTypes();
    contentTypes = result?.content_types || [];
  }

  let totalPublished = 0;
  let totalFailed = 0;

  for (const ct of contentTypes) {
    console.log(`--- ${ct.title || ct.uid} (${ct.uid}) ---`);
    try {
      const result = await getEntries(ct.uid);
      const entries = result?.entries || [];
      console.log(`  Found ${entries.length} entries`);

      for (const entry of entries) {
        try {
          await publishEntry(ct.uid, entry.uid);
          totalPublished++;
        } catch (err) {
          console.log(`  Could not publish "${entry.title}": ${err.message}`);
          totalFailed++;
        }
        await delay(300);
      }
    } catch (err) {
      console.log(`  Error fetching entries: ${err.message}`);
    }
    console.log('');
  }

  console.log('=== Publishing Complete ===');
  console.log(`  Published: ${totalPublished}`);
  console.log(`  Failed:    ${totalFailed}`);

  if (totalFailed > 0) {
    process.exit(1);
  }
}

main();
