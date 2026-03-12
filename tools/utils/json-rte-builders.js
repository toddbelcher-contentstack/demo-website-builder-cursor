/**
 * JSON RTE Node Builders
 *
 * Utility functions for constructing Contentstack JSON Rich Text Editor
 * document nodes. Used by blog seeding scripts and any content that needs
 * structured rich text from the start (no HTML RTE migration needed).
 *
 * Usage:
 *   const { doc, heading, paragraph, bold, plain } = require('./utils/json-rte-builders');
 *   const body = doc([
 *     heading(2, 'My Title'),
 *     paragraph([bold('Hello'), plain(' world')]),
 *   ]);
 */

let uidCounter = 0;

/**
 * Generate a unique ID for each RTE node.
 */
function uid() {
  return `rte_${Date.now()}_${++uidCounter}`;
}

/**
 * Root document node — wraps all content.
 */
function doc(children) {
  return { type: 'doc', uid: uid(), attrs: {}, children };
}

/**
 * Heading node (h1-h6).
 */
function heading(level, text) {
  return { type: `h${level}`, uid: uid(), attrs: {}, children: [{ text }] };
}

/**
 * Paragraph node. Accepts a string or array of inline nodes.
 */
function paragraph(children) {
  if (typeof children === 'string') children = [{ text: children }];
  return { type: 'p', uid: uid(), attrs: {}, children };
}

/**
 * Bold inline text node.
 */
function bold(text) {
  return { text, bold: true };
}

/**
 * Italic inline text node.
 */
function italic(text) {
  return { text, italic: true };
}

/**
 * Underline inline text node.
 */
function underline(text) {
  return { text, underline: true };
}

/**
 * Plain (unstyled) inline text node.
 */
function plain(text) {
  return { text };
}

/**
 * Blockquote node. Accepts a string or array of paragraph nodes.
 */
function blockquote(children) {
  if (typeof children === 'string') children = [paragraph(children)];
  return { type: 'blockquote', uid: uid(), attrs: {}, children };
}

/**
 * List item node. Accepts a string or array of paragraph nodes.
 */
function listItem(children) {
  if (typeof children === 'string') children = [paragraph(children)];
  return { type: 'li', uid: uid(), attrs: {}, children };
}

/**
 * Ordered list node. Items can be strings or arrays of nodes.
 */
function orderedList(items) {
  return { type: 'ol', uid: uid(), attrs: {}, children: items.map((i) => listItem(i)) };
}

/**
 * Unordered list node. Items can be strings or arrays of nodes.
 */
function unorderedList(items) {
  return { type: 'ul', uid: uid(), attrs: {}, children: items.map((i) => listItem(i)) };
}

/**
 * Horizontal rule node.
 */
function hr() {
  return { type: 'hr', uid: uid(), attrs: {}, children: [{ text: '' }] };
}

/**
 * Inline hyperlink node.
 */
function link(text, href) {
  return {
    type: 'a',
    uid: uid(),
    attrs: { url: href, target: '_blank' },
    children: [{ text }],
  };
}

/**
 * Embedded image node.
 */
function image(src, alt) {
  return {
    type: 'img',
    uid: uid(),
    attrs: { src, alt: alt || '', width: null, height: null },
    children: [{ text: '' }],
  };
}

/**
 * Code block node.
 */
function codeBlock(code, language) {
  return {
    type: 'code',
    uid: uid(),
    attrs: { class: language ? `language-${language}` : '' },
    children: [{ text: code }],
  };
}

module.exports = {
  uid,
  doc,
  heading,
  paragraph,
  bold,
  italic,
  underline,
  plain,
  blockquote,
  listItem,
  orderedList,
  unorderedList,
  hr,
  link,
  image,
  codeBlock,
};
