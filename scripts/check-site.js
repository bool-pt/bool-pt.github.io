#!/usr/bin/env node
/*
 * SEO and accessibility checks for the static site. No dependencies.
 *
 *   node scripts/check-site.js [folder]     (default: the repository root)
 *
 * Exits with code 1 if:
 *   - sitemap.xml is missing, invalid, or lists a page that does not exist
 *   - a page in the sitemap has no title, no meta description (max 160
 *     characters) or not exactly one <h1>
 *   - any page has an empty heading
 *   - any page has an <img> without alt, or with alt="" and no
 *     aria-hidden="true" on the image itself
 *   - a case study card in portfolio/index.html and its page in
 *     portfolio/<slug>/ have a different summary, category or image, or one
 *     of the two is missing
 *
 * .githooks/pre-push runs it before every push to master.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const SITE = 'https://bool.pt/';
const MAX_DESCRIPTION = 160;
// Not part of the site's own pages: local drafts, and the static Code for All_ copy.
const SKIP = new Set(['.git', 'node_modules', 'construcao', 'slides', 'outsystems-courses']);

const errors = [];
const fail = (file, message) => errors.push(`${file}: ${message}`);

const listPages = (dir, found = []) => {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP.has(entry.name)) listPages(rel, found);
    } else if (entry.name.endsWith('.html')) found.push(rel);
  }
  return found;
};

const decode = (text) =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&[a-z]+;/gi, '_')
    .trim();

// Comments, scripts and styles can contain text that looks like tags.
const readHtml = (rel) =>
  fs
    .readFileSync(path.join(ROOT, rel), 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|template)\b[\s\S]*?<\/\1\s*>/gi, '');

const attributes = (tag) => {
  const result = {};
  const body = tag.replace(/^<[a-z0-9]+/i, '').replace(/\/?>$/, '');
  for (const m of body.matchAll(/([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g))
    result[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  return result;
};
const tags = (html, name) =>
  [...html.matchAll(new RegExp(`<${name}\\b(?:"[^"]*"|'[^']*'|[^>"'])*>`, 'gi'))].map((m) => attributes(m[0]));

const checkSitemap = () => {
  const file = path.join(ROOT, 'sitemap.xml');
  if (!fs.existsSync(file)) return fail('sitemap.xml', 'file not found'), [];
  const xml = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '').trim();
  const shape =
    /^(?:<\?xml[^>]*\?>\s*)?<urlset\s+xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"\s*>\s*((?:<url>(?:\s*<(loc|lastmod|changefreq|priority)>[^<>]+<\/\2>)+\s*<\/url>\s*)+)<\/urlset>$/;
  const match = xml.match(shape);
  if (!match || /&(?!amp;|lt;|gt;|quot;|apos;|#)/.test(xml)) return fail('sitemap.xml', 'not a valid sitemap'), [];

  const pages = [];
  for (const [block] of match[1].matchAll(/<url>[\s\S]*?<\/url>/g)) {
    const locs = [...block.matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/g)].map((m) => m[1]);
    const lastmod = (block.match(/<lastmod>\s*([^<]*?)\s*<\/lastmod>/) || [])[1];
    if (locs.length !== 1) { fail('sitemap.xml', 'a <url> needs exactly one <loc>'); continue; }
    const loc = locs[0];
    if (lastmod !== undefined && Number.isNaN(Date.parse(lastmod))) fail('sitemap.xml', `invalid lastmod for ${loc}`);
    if (!loc.startsWith(SITE)) { fail('sitemap.xml', `${loc} is not under ${SITE}`); continue; }
    let rel = decodeURIComponent(loc.slice(SITE.length));
    if (rel === '' || rel.endsWith('/')) rel += 'index.html';
    if (pages.includes(rel)) fail('sitemap.xml', `${loc} is listed twice`);
    else if (!fs.existsSync(path.join(ROOT, rel))) fail('sitemap.xml', `${loc} does not exist (${rel})`);
    else pages.push(rel);
  }
  return pages;
};

const checkSitemapPage = (rel) => {
  const html = readHtml(rel);
  const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  if (!title || !decode(title[1])) fail(rel, 'no <title>');

  const meta = tags(html, 'meta').find((a) => (a.name || '').toLowerCase() === 'description');
  const description = meta ? decode(meta.content || '') : '';
  if (!description) fail(rel, 'no meta description');
  else if (description.length > MAX_DESCRIPTION)
    fail(rel, `meta description has ${description.length} characters (max ${MAX_DESCRIPTION})`);

  const h1 = tags(html, 'h1').length;
  if (h1 !== 1) fail(rel, `${h1} <h1> elements (must be exactly 1)`);
};

const checkEveryPage = (rel) => {
  const html = readHtml(rel);
  for (const m of html.matchAll(/<(h[1-6])\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi)) {
    const text = decode(m[3].replace(/<[^>]+>/g, ''));
    const imageText = tags(m[3], 'img').some((a) => (a.alt || '').trim());
    if (!text && !imageText) fail(rel, `empty <${m[1].toLowerCase()}${m[2].replace(/\s+/g, ' ')}>`);
  }
  for (const a of tags(html, 'img')) {
    if (a.alt === undefined) fail(rel, `<img src="${a.src}"> has no alt attribute`);
    else if (!a.alt.trim() && a['aria-hidden'] !== 'true')
      fail(rel, `<img src="${a.src}"> has an empty alt but no aria-hidden="true"`);
  }
};

// Each case summary is written twice: on the Portfolio card and on the case page.
const checkCases = (pages) => {
  const list = 'portfolio/index.html';
  if (!fs.existsSync(path.join(ROOT, list))) return;
  const text = (html, pattern) => decode(((html.match(pattern) || [])[1] || '').replace(/\s+/g, ' '));
  const image = (html, cls) =>
    path.posix.basename((tags(html, 'img').find((a) => (a.class || '').split(' ').includes(cls)) || {}).src || '');
  const linked = new Set();
  for (const card of readHtml(list).split(/<div\s+class="flip-card__flip-card"/).slice(1)) {
    const slug = (card.match(/<a href="([a-z0-9-]+)\/index\.html" class="flip-card__back-cta"/) || [])[1];
    const rel = `portfolio/${slug}/index.html`;
    if (!slug || !pages.includes(rel)) { fail(list, `a case card has no page (${slug || 'no link'})`); continue; }
    linked.add(rel);
    const html = readHtml(rel);
    const same = (what, a, b) => { if (!a || a !== b) fail(rel, `${what} is different from the card in ${list}`); };
    same('summary', text(card, /flip-card__back-benefits">([\s\S]*?)<\/p>/), text(html, /case-modal__benefits">([\s\S]*?)<\/p>/));
    const category = text(card, /flip-card__back-tag">([\s\S]*?)<\/span>/);
    same('category', category, text(html, /case-modal__category">([\s\S]*?)<\/span>/));
    same('filter industry', (card.match(/data-f0="([^"]*)"/) || [])[1], category.split(' · ')[0]);
    same('image', image(card, 'flip-card__front-image'), image(html, 'case-modal__image'));
  }
  for (const rel of pages)
    if (/^portfolio\/[^/]+\/index\.html$/.test(rel) && !linked.has(rel)) fail(rel, `no card in ${list} links to this case`);
};

const sitemapPages = checkSitemap();
const allPages = listPages('.');
sitemapPages.forEach(checkSitemapPage);
allPages.forEach(checkEveryPage);
checkCases(allPages);

if (errors.length) {
  console.error(`Site check failed, ${errors.length} problem(s):\n`);
  errors.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}
console.log(`Site check passed: ${allPages.length} pages, ${sitemapPages.length} in the sitemap.`);
