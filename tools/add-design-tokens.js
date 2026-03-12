/**
 * Add Design Tokens to Site Settings
 *
 * Adds a comprehensive design token system to the site_settings content type.
 * Enables CMS-driven theming (colors, typography, borders, shadows, header/footer).
 *
 * Default values are neutral (grays/blues) — agent customizes per project branding.
 *
 * Usage: node tools/add-design-tokens.js
 */
const { apiRequest, delay } = require('./utils/api-client');

// ============================================================================
// Design Token Fields Schema
// ============================================================================

const designTokensGroup = {
  data_type: 'group',
  display_name: 'Design Tokens',
  uid: 'design_tokens',
  field_metadata: {
    description: 'Site-wide design tokens for theming. Changes here affect the entire site.',
    instruction: 'These settings control colors, typography, and styling across all pages.',
  },
  schema: [
    // ----- Brand Colors -----
    {
      data_type: 'group',
      display_name: 'Brand Colors',
      uid: 'brand_colors',
      field_metadata: {
        description: 'Primary brand color palette',
        instruction: 'Use hex codes (e.g., #0284c7) or CSS color names',
      },
      schema: [
        {
          data_type: 'text', display_name: 'Primary Color', uid: 'primary',
          field_metadata: { description: 'Main brand color used for buttons, links, and accents', default_value: '#0284c7', instruction: 'Hex code (e.g., #0284c7)' },
        },
        {
          data_type: 'text', display_name: 'Primary Hover', uid: 'primary_hover',
          field_metadata: { description: 'Darker shade for hover states', default_value: '#0369a1', instruction: 'Hex code (e.g., #0369a1)' },
        },
        {
          data_type: 'text', display_name: 'Primary Light', uid: 'primary_light',
          field_metadata: { description: 'Lighter shade for backgrounds and focus rings', default_value: '#e0f2fe', instruction: 'Hex code (e.g., #e0f2fe)' },
        },
        {
          data_type: 'text', display_name: 'Secondary Color', uid: 'secondary',
          field_metadata: { description: 'Secondary accent color', default_value: '#10b981', instruction: 'Hex code (e.g., #10b981)' },
        },
        {
          data_type: 'text', display_name: 'Accent Color', uid: 'accent',
          field_metadata: { description: 'Accent color for highlights and badges', default_value: '#f59e0b', instruction: 'Hex code (e.g., #f59e0b)' },
        },
      ],
    },

    // ----- Text Colors -----
    {
      data_type: 'group',
      display_name: 'Text Colors',
      uid: 'text_colors',
      field_metadata: { description: 'Typography color settings', instruction: '' },
      schema: [
        {
          data_type: 'text', display_name: 'Heading Color', uid: 'heading',
          field_metadata: { description: 'Color for headings (h1-h6)', default_value: '#111827', instruction: 'Hex code' },
        },
        {
          data_type: 'text', display_name: 'Body Text Color', uid: 'body',
          field_metadata: { description: 'Color for body text', default_value: '#374151', instruction: 'Hex code' },
        },
        {
          data_type: 'text', display_name: 'Muted Text Color', uid: 'muted',
          field_metadata: { description: 'Color for secondary/muted text', default_value: '#6b7280', instruction: 'Hex code' },
        },
      ],
    },

    // ----- Typography -----
    {
      data_type: 'group',
      display_name: 'Typography',
      uid: 'typography',
      field_metadata: { description: 'Font family and size settings', instruction: '' },
      schema: [
        {
          data_type: 'text', display_name: 'Heading Font', uid: 'heading_font',
          display_type: 'dropdown',
          enum: { advanced: false, choices: [{ value: 'Inter' }, { value: 'Lexend' }, { value: 'Poppins' }, { value: 'Montserrat' }, { value: 'Playfair Display' }, { value: 'Roboto' }, { value: 'Open Sans' }] },
          field_metadata: { description: 'Font family for headings', default_value: 'Inter', instruction: '' },
        },
        {
          data_type: 'text', display_name: 'Body Font', uid: 'body_font',
          display_type: 'dropdown',
          enum: { advanced: false, choices: [{ value: 'Inter' }, { value: 'Roboto' }, { value: 'Open Sans' }, { value: 'Lato' }, { value: 'Source Sans Pro' }, { value: 'Nunito' }] },
          field_metadata: { description: 'Font family for body text', default_value: 'Inter', instruction: '' },
        },
        {
          data_type: 'text', display_name: 'Base Font Size', uid: 'base_font_size',
          display_type: 'dropdown',
          enum: { advanced: false, choices: [{ value: '14px' }, { value: '15px' }, { value: '16px' }, { value: '17px' }, { value: '18px' }] },
          field_metadata: { description: 'Base font size for body text', default_value: '16px', instruction: '' },
        },
      ],
    },

    // ----- Borders & Corners -----
    {
      data_type: 'group',
      display_name: 'Borders & Corners',
      uid: 'borders',
      field_metadata: { description: 'Border radius and styling options', instruction: '' },
      schema: [
        {
          data_type: 'text', display_name: 'Border Radius Style', uid: 'radius_style',
          display_type: 'dropdown',
          enum: { advanced: false, choices: [{ value: 'sharp' }, { value: 'rounded' }, { value: 'pill' }] },
          field_metadata: { description: 'Overall border radius style (sharp=0, rounded=8px, pill=9999px)', default_value: 'rounded', instruction: '' },
        },
        {
          data_type: 'text', display_name: 'Button Radius', uid: 'button_radius',
          field_metadata: { description: 'Border radius for buttons', default_value: '0.5rem', instruction: 'CSS value (e.g., 8px, 0.5rem)' },
        },
        {
          data_type: 'text', display_name: 'Card Radius', uid: 'card_radius',
          field_metadata: { description: 'Border radius for cards', default_value: '0.75rem', instruction: 'CSS value' },
        },
        {
          data_type: 'text', display_name: 'Input Radius', uid: 'input_radius',
          field_metadata: { description: 'Border radius for form inputs', default_value: '0.5rem', instruction: 'CSS value' },
        },
      ],
    },

    // ----- Shadows -----
    {
      data_type: 'group',
      display_name: 'Shadows',
      uid: 'shadows',
      field_metadata: { description: 'Shadow intensity settings', instruction: '' },
      schema: [
        {
          data_type: 'text', display_name: 'Shadow Style', uid: 'shadow_style',
          display_type: 'dropdown',
          enum: { advanced: false, choices: [{ value: 'none' }, { value: 'subtle' }, { value: 'medium' }, { value: 'strong' }] },
          field_metadata: { description: 'Overall shadow intensity for cards and elevated elements', default_value: 'medium', instruction: '' },
        },
      ],
    },

    // ----- Header -----
    {
      data_type: 'group',
      display_name: 'Header',
      uid: 'header',
      field_metadata: { description: 'Header/navigation styling', instruction: '' },
      schema: [
        {
          data_type: 'text', display_name: 'Header Background', uid: 'background',
          field_metadata: { description: 'Header background color', default_value: '#ffffff', instruction: 'Hex code' },
        },
        {
          data_type: 'text', display_name: 'Header Text Color', uid: 'text_color',
          field_metadata: { description: 'Header navigation text color', default_value: '#374151', instruction: 'Hex code' },
        },
        {
          data_type: 'boolean', display_name: 'Header Shadow', uid: 'shadow',
          field_metadata: { description: 'Show shadow under header', default_value: true, instruction: '' },
        },
        {
          data_type: 'boolean', display_name: 'Sticky Header', uid: 'sticky',
          field_metadata: { description: 'Make header stick to top on scroll', default_value: true, instruction: '' },
        },
      ],
    },

    // ----- Footer -----
    {
      data_type: 'group',
      display_name: 'Footer',
      uid: 'footer',
      field_metadata: { description: 'Footer styling', instruction: '' },
      schema: [
        {
          data_type: 'text', display_name: 'Footer Background', uid: 'background',
          field_metadata: { description: 'Footer background color', default_value: '#111827', instruction: 'Hex code' },
        },
        {
          data_type: 'text', display_name: 'Footer Text Color', uid: 'text_color',
          field_metadata: { description: 'Footer text color', default_value: '#9ca3af', instruction: 'Hex code' },
        },
        {
          data_type: 'text', display_name: 'Footer Heading Color', uid: 'heading_color',
          field_metadata: { description: 'Footer heading/link color', default_value: '#ffffff', instruction: 'Hex code' },
        },
      ],
    },
  ],
};

// ============================================================================
// Main
// ============================================================================

async function main() {
  console.log('=== Adding Design Tokens to Site Settings ===\n');

  // Step 1: Fetch current site_settings content type
  console.log('1. Fetching site_settings content type...');
  let contentType;
  try {
    const result = await apiRequest('GET', '/content_types/site_settings');
    contentType = result.content_type;
    console.log('   Found.\n');
  } catch (error) {
    console.error(`   Failed: ${error.message}`);
    console.error('   Run create-content-types.js first.');
    process.exit(1);
  }

  // Step 2: Check if design_tokens already exists
  const hasDesignTokens = contentType.schema.some((field) => field.uid === 'design_tokens');
  if (hasDesignTokens) {
    console.log('2. Design tokens field already exists — skipping.\n');
    return;
  }

  // Step 3: Add design_tokens to schema
  console.log('2. Adding design_tokens field...');
  contentType.schema.push(designTokensGroup);

  // Step 4: Update the content type
  console.log('3. Updating content type...');
  try {
    await apiRequest('PUT', '/content_types/site_settings', {
      content_type: {
        title: contentType.title,
        uid: contentType.uid,
        schema: contentType.schema,
        options: contentType.options,
      },
    });
    console.log('   Updated successfully.\n');
  } catch (error) {
    console.error(`   Failed: ${error.message}`);
    process.exit(1);
  }

  console.log('Design tokens added to site_settings.\n');
  console.log('Next steps:');
  console.log('  1. Open Contentstack and edit the Site Settings entry');
  console.log('  2. Configure design tokens (colors, fonts, etc.)');
  console.log('  3. The ThemeProvider will apply them site-wide');
}

main().catch(console.error);
