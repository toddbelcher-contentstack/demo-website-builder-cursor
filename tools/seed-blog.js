/**
 * Seed Blog Posts
 *
 * Creates blog post entries with JSON RTE bodies from the start.
 * No HTML RTE migration needed — uses json-rte-builders.js directly.
 *
 * The agent customizes the BLOG_POSTS array with industry-appropriate content.
 *
 * Usage: node tools/seed-blog.js
 */
const { createAndPublishEntry, delay } = require('./utils/api-client');
const {
  doc,
  heading,
  paragraph,
  bold,
  italic,
  plain,
  blockquote,
  orderedList,
  unorderedList,
  hr,
  link,
} = require('./utils/json-rte-builders');

// ===== Blog Post Definitions =====
// Agent customizes this per industry. Each post includes a JSON RTE body
// built with the json-rte-builders utility functions.

const BLOG_POSTS = [
  // Example blog post — agent replaces with industry-specific content
  // {
  //   title: 'Getting Started with Our Platform',
  //   url: '/blog/getting-started',
  //   slug: 'getting-started',
  //   author: 'Jane Smith',
  //   author_role: 'Content Lead',
  //   publish_date: '2026-01-15T10:00:00.000Z',
  //   // categories: taxonomy terms assigned via Contentstack UI or API
  //   article_tags: ['getting-started', 'tutorial'],
  //   excerpt: 'Everything you need to know to get up and running with our platform in under 10 minutes.',
  //   body: doc([
  //     heading(2, 'Welcome'),
  //     paragraph([
  //       plain('This guide walks you through the '),
  //       bold('essential steps'),
  //       plain(' to get started with our platform.'),
  //     ]),
  //     heading(2, 'Step 1: Create Your Account'),
  //     paragraph('Sign up at our website and verify your email address.'),
  //     heading(2, 'Step 2: Configure Your Settings'),
  //     paragraph('Navigate to the settings page and customize your preferences.'),
  //     orderedList([
  //       'Choose your notification preferences',
  //       'Set up your profile',
  //       'Connect your integrations',
  //     ]),
  //     blockquote('Pro tip: Start with the basics and add complexity as you grow.'),
  //     hr(),
  //     paragraph([
  //       plain('Ready to dive deeper? Check out our '),
  //       bold('advanced guides'),
  //       plain(' for more detailed walkthroughs.'),
  //     ]),
  //   ]),
  //   read_time: 5,
  //   is_featured: true,
  //   article_cta: {
  //     text: 'Start Your Free Trial',
  //     url: '/signup',
  //     style: 'primary',
  //   },
  //   seo: {
  //     meta_title: 'Getting Started | Company Blog',
  //     meta_description: 'Learn how to get started with our platform in this comprehensive beginner guide.',
  //   },
  // },
];

// ===== Main =====

async function main() {
  console.log('=== Seeding Blog Posts (JSON RTE) ===\n');

  if (BLOG_POSTS.length === 0) {
    console.log('No blog posts configured. Agent should customize the BLOG_POSTS array.\n');
    console.log('Blog posts use JSON RTE for the body field — see the commented examples.');
    console.log('Available builders: doc, heading, paragraph, bold, italic, plain,');
    console.log('  blockquote, orderedList, unorderedList, hr, link, image, codeBlock');
    return;
  }

  let created = 0;
  for (const post of BLOG_POSTS) {
    console.log(`Creating blog post: "${post.title}"...`);
    try {
      await createAndPublishEntry('blog_post', post);
      created++;
      console.log(`  Done.\n`);
    } catch (error) {
      console.error(`  Failed: ${error.message}\n`);
    }
    await delay(500);
  }

  console.log(`=== Blog Seeding Complete: ${created}/${BLOG_POSTS.length} posts ===`);
}

module.exports = { BLOG_POSTS };

main().catch(console.error);
