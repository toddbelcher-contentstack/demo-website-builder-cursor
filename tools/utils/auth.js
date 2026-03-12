/**
 * auth.js — Personalize auth token resolver
 *
 * Resolves the PERSONALIZE_AUTH_TOKEN needed for the Personalize API.
 * If the env var is set, uses it. Otherwise, prompts for Contentstack
 * credentials and calls the user-session API to get a session authtoken.
 * Optionally saves the token to .env.local for future runs.
 */

const { createInterface } = require('readline');
const fs = require('fs');
const path = require('path');

const API_HOST_MAP = {
  US: 'api.contentstack.io',
  EU: 'eu-api.contentstack.com',
  AZURE_NA: 'azure-na-api.contentstack.com',
  AZURE_EU: 'azure-eu-api.contentstack.com',
  GCP_NA: 'gcp-na-api.contentstack.com',
};

/**
 * Resolve the Personalize auth token.
 *
 * 1. If PERSONALIZE_AUTH_TOKEN is set in env, returns it immediately.
 * 2. Otherwise, prompts for Contentstack email/password, calls
 *    the user-session API, and returns the session authtoken.
 * 3. Optionally appends the token to .env.local.
 *
 * @param {object} [options]
 * @param {string} [options.region] - Contentstack region (default: from env)
 * @param {boolean} [options.saveToEnv] - Save token to .env.local (default: true)
 * @returns {Promise<string>} The authtoken (starts with "blt")
 */
async function resolvePersonalizeAuthToken(options = {}) {
  // 1. Check env var
  const envToken = process.env.PERSONALIZE_AUTH_TOKEN;
  if (envToken) return envToken;

  const region =
    options.region ||
    process.env.NEXT_PUBLIC_CONTENTSTACK_REGION ||
    process.env.CONTENTSTACK_REGION ||
    'US';

  const apiHost = API_HOST_MAP[region] || API_HOST_MAP.US;
  const saveToEnv = options.saveToEnv !== false;

  // 2. Prompt for credentials
  console.log('\n  PERSONALIZE_AUTH_TOKEN not found in .env.local.');
  console.log('  Logging in to Contentstack to get a session token...\n');

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q) => new Promise((resolve) => rl.question(q, resolve));

  const email = await ask('  Contentstack email: ');
  const password = await ask('  Contentstack password: ');

  // 3. Call user-session API
  let data;
  try {
    const response = await fetch(`https://${apiHost}/v3/user-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: { email, password } }),
    });
    data = await response.json();

    // Handle 2FA challenge
    if (data.error_code === 294 || data.error_message?.includes('two-factor')) {
      const tfaToken = await ask('  2FA code: ');
      const tfaResponse = await fetch(`https://${apiHost}/v3/user-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: { email, password, tfa_token: tfaToken } }),
      });
      data = await tfaResponse.json();
    }
  } finally {
    rl.close();
  }

  const authtoken = data?.user?.authtoken;
  if (!authtoken) {
    const msg = data?.error_message || data?.message || JSON.stringify(data).slice(0, 200);
    throw new Error(`Login failed: ${msg}`);
  }

  console.log(`\n  Logged in as ${data.user.email}`);

  // 4. Save to .env.local
  if (saveToEnv) {
    const envPath = path.resolve(process.cwd(), '.env.local');
    try {
      let envContent = '';
      if (fs.existsSync(envPath)) {
        envContent = fs.readFileSync(envPath, 'utf8');
      }

      if (envContent.includes('PERSONALIZE_AUTH_TOKEN=')) {
        // Replace existing (possibly empty) value
        envContent = envContent.replace(
          /PERSONALIZE_AUTH_TOKEN=.*/,
          `PERSONALIZE_AUTH_TOKEN=${authtoken}`
        );
      } else {
        // Append
        envContent += `\n# Auto-saved by setup-personalize.js\nPERSONALIZE_AUTH_TOKEN=${authtoken}\n`;
      }

      fs.writeFileSync(envPath, envContent, 'utf8');
      console.log('  Token saved to .env.local');
    } catch (err) {
      console.log(`  Could not save to .env.local: ${err.message}`);
      console.log(`  Set manually: PERSONALIZE_AUTH_TOKEN=${authtoken}`);
    }
  }

  return authtoken;
}

module.exports = { resolvePersonalizeAuthToken };
