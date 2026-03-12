/**
 * Test Contentstack Connection
 *
 * Verifies API credentials and lists existing content types, taxonomies,
 * and global fields. Run this first before any other tool.
 *
 * Usage: node tools/test-connection.js
 */
const {
  apiRequest,
  getContentTypes,
  getGlobalFields,
  getTaxonomies,
  API_KEY,
  MANAGEMENT_TOKEN,
  BASE_URL,
  ENVIRONMENT,
  REGION,
} = require('./utils/api-client');

async function main() {
  console.log('=== Testing Contentstack Connection ===\n');
  console.log(`Region:     ${REGION}`);
  console.log(`Base URL:   ${BASE_URL}`);
  console.log(`Env:        ${ENVIRONMENT}`);
  console.log(`API Key:    ${API_KEY ? API_KEY.substring(0, 10) + '...' : 'MISSING'}`);
  console.log(`Mgmt Token: ${MANAGEMENT_TOKEN ? MANAGEMENT_TOKEN.substring(0, 10) + '...' : 'MISSING'}\n`);

  if (!API_KEY || !MANAGEMENT_TOKEN) {
    console.error('Missing required credentials. Check .env.local for:');
    console.error('  - NEXT_PUBLIC_CONTENTSTACK_API_KEY (or VITE_CONTENTSTACK_API_KEY)');
    console.error('  - CONTENTSTACK_MANAGEMENT_TOKEN (or VITE_CONTENTSTACK_MANAGEMENT_TOKEN)');
    process.exit(1);
  }

  try {
    // Content Types
    const ctResult = await getContentTypes();
    const types = ctResult?.content_types || [];
    console.log(`Content Types: ${types.length}`);
    if (types.length > 0) {
      types.forEach((ct) => {
        const flags = [];
        if (ct.options?.is_page) flags.push('page');
        if (ct.options?.singleton) flags.push('singleton');
        const suffix = flags.length ? ` [${flags.join(', ')}]` : '';
        console.log(`  - ${ct.uid} (${ct.title})${suffix}`);
      });
    }

    // Global Fields
    console.log('');
    const gfResult = await getGlobalFields();
    const fields = gfResult?.global_fields || [];
    console.log(`Global Fields: ${fields.length}`);
    if (fields.length > 0) {
      fields.forEach((gf) => console.log(`  - ${gf.uid} (${gf.title})`));
    }

    // Taxonomies
    console.log('');
    try {
      const txResult = await getTaxonomies();
      const taxonomies = txResult?.taxonomies || [];
      console.log(`Taxonomies: ${taxonomies.length}`);
      if (taxonomies.length > 0) {
        taxonomies.forEach((tx) => console.log(`  - ${tx.uid} (${tx.name})`));
      }
    } catch (e) {
      console.log('Taxonomies: (could not fetch - may not be available in this plan)');
    }

    // Environments
    console.log('');
    try {
      const envRes = await apiRequest('GET', '/environments');
      const envNames = (envRes?.environments || []).map((e) => e.name);
      console.log(`Environments: ${envNames.join(', ')}`);
      const configuredEnv = ENVIRONMENT;
      if (!envNames.includes(configuredEnv)) {
        console.warn(`\n  WARNING: Configured environment "${configuredEnv}" not found!`);
        console.warn(`  Available: ${envNames.join(', ')}`);
        console.warn('  Update NEXT_PUBLIC_CONTENTSTACK_ENVIRONMENT in .env.local to match.\n');
      } else {
        console.log(`  Configured: "${configuredEnv}" ✓`);
      }
    } catch (e) {
      console.log('Environments: (could not fetch)');
    }

    console.log('\nConnection successful. Ready to proceed.');
  } catch (error) {
    console.error('Connection failed:', error.message);
    console.error('\nPlease check your .env.local credentials.');
    process.exit(1);
  }
}

main();
