/**
 * Migrate Icon Fields to Lucide React Icon Selector
 *
 * Dynamically discovers the extension UID by title (not hardcoded GUID)
 * so this script works even after the marketplace app is reinstalled.
 *
 * Recursively finds all plain-text icon fields across global fields and
 * content types, converts them to extension-backed custom fields.
 *
 * Usage: node tools/migrate-icon-fields.js
 */
const { apiRequest, delay, getContentTypes } = require('./utils/api-client');

const EXTENSION_TITLE = 'Lucide React Icon Selector';
const EXTENSION_TYPE = 'field';

async function getIconExtensionUid() {
  const res = await apiRequest('GET', '/extensions?include_marketplace_extensions=true');
  const ext = (res.extensions || []).find(
    (e) => e.title === EXTENSION_TITLE && e.type === EXTENSION_TYPE
  );
  if (!ext) {
    throw new Error(
      `Marketplace app "${EXTENSION_TITLE}" (type: ${EXTENSION_TYPE}) not found. ` +
      'Please install it from the Contentstack Marketplace first.'
    );
  }
  return ext.uid;
}

/**
 * Recursively find and migrate all plain-text icon fields (uid === 'icon')
 * within a schema array.
 */
function findAndMigrateIconFields(schema, extensionUid, path = '') {
  let changed = 0;

  for (const field of schema) {
    const fieldPath = path ? `${path}.${field.uid}` : field.uid;

    // Direct icon field — plain text, not yet an extension
    if (
      field.uid === 'icon' &&
      field.data_type === 'text' &&
      !field.extension_uid
    ) {
      field.extension_uid = extensionUid;
      field.field_metadata = {
        ...(field.field_metadata || {}),
        extension: true,
      };
      delete field.display_type;
      delete field.enum;
      console.log(`    Migrated: ${fieldPath}`);
      changed++;
    }

    // Recurse into group fields
    if (field.schema && Array.isArray(field.schema)) {
      changed += findAndMigrateIconFields(field.schema, extensionUid, fieldPath);
    }

    // Recurse into modular blocks
    if (field.blocks && Array.isArray(field.blocks)) {
      for (const block of field.blocks) {
        if (block.schema && Array.isArray(block.schema)) {
          changed += findAndMigrateIconFields(
            block.schema,
            extensionUid,
            `${fieldPath}.${block.uid}`
          );
        }
      }
    }
  }

  return changed;
}

async function main() {
  console.log('=== Migrate Icon Fields to Lucide React Icon Selector ===\n');

  // Step 1: Discover the extension UID dynamically
  console.log(`Looking up "${EXTENSION_TITLE}" extension...`);
  const extensionUid = await getIconExtensionUid();
  console.log(`  Found: ${extensionUid}\n`);

  let totalMigrated = 0;
  let totalUpdated = 0;

  // Step 2: Migrate global fields
  console.log('--- Global Fields ---\n');
  const gfResult = await apiRequest('GET', '/global_fields?limit=50');
  const globalFields = gfResult.global_fields || [];

  for (const gf of globalFields) {
    const fullGf = await apiRequest('GET', `/global_fields/${gf.uid}`);
    const schema = fullGf.global_field.schema;

    console.log(`Checking ${gf.uid}...`);
    const changed = findAndMigrateIconFields(schema, extensionUid);

    if (changed > 0) {
      await apiRequest('PUT', `/global_fields/${gf.uid}`, {
        global_field: {
          title: fullGf.global_field.title,
          uid: fullGf.global_field.uid,
          schema,
        },
      });
      console.log(`  Updated ${gf.uid} (${changed} field${changed > 1 ? 's' : ''})\n`);
      totalMigrated += changed;
      totalUpdated++;
      await delay(500);
    } else {
      console.log('  (no plain-text icon fields)\n');
    }
  }

  // Step 3: Migrate content types
  console.log('--- Content Types ---\n');
  const result = await getContentTypes();
  const contentTypes = result.content_types || [];

  for (const ct of contentTypes) {
    const fullCt = await apiRequest('GET', `/content_types/${ct.uid}`);
    const schema = fullCt.content_type.schema;

    console.log(`Checking ${ct.uid}...`);
    const changed = findAndMigrateIconFields(schema, extensionUid);

    if (changed > 0) {
      await apiRequest('PUT', `/content_types/${ct.uid}`, {
        content_type: {
          title: fullCt.content_type.title,
          uid: fullCt.content_type.uid,
          schema,
          options: fullCt.content_type.options,
        },
      });
      console.log(`  Updated ${ct.uid} (${changed} field${changed > 1 ? 's' : ''})\n`);
      totalMigrated += changed;
      totalUpdated++;
      await delay(500);
    } else {
      console.log('  (no plain-text icon fields)\n');
    }
  }

  console.log('=== Done ===');
  console.log(`Migrated ${totalMigrated} icon field(s) across ${totalUpdated} global field(s)/content type(s).`);
}

main().catch((e) => {
  console.error('Error:', e.message);
  process.exit(1);
});
