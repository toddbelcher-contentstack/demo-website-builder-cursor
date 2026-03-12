/**
 * Test Delivery API
 *
 * Verifies that published content is accessible via the Contentstack Delivery API.
 * Accepts content type UIDs as CLI arguments, or tests all page types automatically.
 *
 * Usage:
 *   node tools/test-delivery-api.js                     # Auto-detect page types
 *   node tools/test-delivery-api.js page home_page blog_post  # Specific types
 *
 * Requires: npm install contentstack
 */

require('dotenv').config({ path: '.env.local' });

function envVar(name) {
  return (
    process.env[`NEXT_PUBLIC_CONTENTSTACK_${name}`] ||
    process.env[`VITE_CONTENTSTACK_${name}`] ||
    process.env[`CONTENTSTACK_${name}`]
  );
}

const apiKey = envVar('API_KEY');
const deliveryToken = envVar('DELIVERY_TOKEN');
const environment = envVar('ENVIRONMENT') || 'production';
const region = envVar('REGION') || 'US';

async function main() {
  console.log('=== Testing Delivery API ===\n');
  console.log(`Environment:    ${environment}`);
  console.log(`Region:         ${region}`);
  console.log(`API Key:        ${apiKey ? apiKey.substring(0, 10) + '...' : 'MISSING'}`);
  console.log(`Delivery Token: ${deliveryToken ? deliveryToken.substring(0, 10) + '...' : 'MISSING'}\n`);

  if (!apiKey || !deliveryToken) {
    console.error('Missing delivery credentials. Check .env.local for:');
    console.error('  - NEXT_PUBLIC_CONTENTSTACK_API_KEY (or VITE_ prefix)');
    console.error('  - NEXT_PUBLIC_CONTENTSTACK_DELIVERY_TOKEN (or VITE_ prefix)');
    process.exit(1);
  }

  let Contentstack;
  try {
    Contentstack = require('contentstack');
  } catch (e) {
    console.error('The "contentstack" package is required. Run: npm install contentstack');
    process.exit(1);
  }

  const Stack = Contentstack.Stack({
    api_key: apiKey,
    delivery_token: deliveryToken,
    environment,
    region: Contentstack.Region[region] || Contentstack.Region.US,
  });

  // Determine which content types to test
  let typesToTest = process.argv.slice(2).filter((a) => !a.startsWith('-'));

  if (typesToTest.length === 0) {
    // Auto-detect page content types via Management API
    const { getContentTypes } = require('./utils/api-client');
    try {
      const result = await getContentTypes();
      const types = result?.content_types || [];
      typesToTest = types
        .filter((ct) => ct.options?.is_page)
        .map((ct) => ct.uid);
      console.log(`Auto-detected page types: ${typesToTest.join(', ')}\n`);
    } catch (e) {
      console.log('Could not auto-detect. Testing common types...\n');
      typesToTest = ['page', 'home_page', 'blog_post'];
    }
  }

  let passed = 0;
  let failed = 0;

  for (const ctUid of typesToTest) {
    try {
      const result = await Stack.ContentType(ctUid).Query().find();
      const entries = result[0] || [];
      console.log(`${ctUid}: ${entries.length} entries found`);
      entries.forEach((entry) => {
        const url = entry.url || entry.slug || '';
        console.log(`  - ${entry.title}${url ? ` (${url})` : ''}`);
      });
      if (entries.length === 0) {
        console.log('  WARNING: No entries found. May not be published.');
      }
      passed++;
    } catch (error) {
      console.log(`${ctUid}: FAILED - ${error.message || error.error_message || 'Unknown error'}`);
      failed++;
    }
    console.log('');
  }

  console.log('=== Delivery API Test Complete ===');
  console.log(`  Passed: ${passed}`);
  console.log(`  Failed: ${failed}`);

  if (failed > 0) {
    process.exit(1);
  }
}

main();
