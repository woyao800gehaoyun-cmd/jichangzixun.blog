import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
const ARTICLES_DIR = path.resolve('src/content/articles');

function walkHtml(dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'pagefind' || entry.name === '_astro') continue;
      walkHtml(full, list);
    } else if (entry.name.endsWith('.html')) {
      list.push(full);
    }
  }
  return list;
}

const errors = [];
const warnings = [];

const htmlFiles = walkHtml(DIST);
const titles = new Map();
const descs = new Map();
const h1s = new Map();
const routeSet = new Set();

for (const f of htmlFiles) {
  const rel = path.relative(DIST, f).replace(/\\/g, '/');
  const route = rel === 'index.html' ? '/' : '/' + rel.replace(/index\.html$/, '');
  routeSet.add(route);
}

let jsonLdPages = 0;
let breadcrumbPages = 0;
let brokenLinks = 0;
let missingAlt = 0;

for (const f of htmlFiles) {
  const rel = path.relative(DIST, f).replace(/\\/g, '/');
  const route = rel === 'index.html' ? '/' : '/' + rel.replace(/index\.html$/, '');
  const html = fs.readFileSync(f, 'utf8');

  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() || '';
  const desc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1]?.trim() || '';
  const h1Matches = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
  const canonical = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i)?.[1] || '';

  if (!title) errors.push(`[${route}] Missing <title>`);
  else if (titles.has(title)) errors.push(`[${route}] Duplicate <title>: "${title}" (also on ${titles.get(title)})`);
  else titles.set(title, route);

  if (!desc) errors.push(`[${route}] Missing meta description`);
  else if (descs.has(desc)) errors.push(`[${route}] Duplicate meta description (also on ${descs.get(desc)})`);
  else descs.set(desc, route);

  if (h1Matches.length !== 1) errors.push(`[${route}] Expected 1 <h1>, found ${h1Matches.length}`);
  else {
    const h1 = h1Matches[0];
    if (h1s.has(h1)) warnings.push(`[${route}] Shared H1 "${h1}" with ${h1s.get(h1)}`);
    else h1s.set(h1, route);
  }

  if (!canonical.startsWith('https://jichangzixun.blog')) {
    errors.push(`[${route}] Invalid canonical: ${canonical}`);
  }

  const ldBlocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  if (ldBlocks.length > 0) jsonLdPages++;
  let hasBc = false;
  for (const lb of ldBlocks) {
    try {
      const obj = JSON.parse(lb[1]);
      if (obj['@type'] === 'BreadcrumbList') hasBc = true;
    } catch {
      errors.push(`[${route}] Invalid JSON-LD syntax`);
    }
  }
  if (hasBc) breadcrumbPages++;

  // Check img alts
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)];
  for (const im of imgs) {
    const alt = im[0].match(/alt=["']([^"']*)["']/i)?.[1];
    if (!alt || !alt.trim()) {
      missingAlt++;
      errors.push(`[${route}] Image missing alt: ${im[0].slice(0, 80)}`);
    }
  }

  // Check internal links (ignore <script> template literals)
  const htmlNoScript = html.replace(/<script[\s\S]*?<\/script>/gi, '');
  const links = [...htmlNoScript.matchAll(/<a[^>]+href=["'](\/[^"'#?]+)["']/gi)];
  for (const lk of links) {
    const raw = lk[1];
    if (raw.startsWith('/logos/') || raw.endsWith('.xml') || raw.endsWith('.svg') || raw.endsWith('.txt')) continue;
    const norm = raw.endsWith('/') ? raw : `${raw}/`;
    if (!routeSet.has(norm) && !routeSet.has(raw)) {
      brokenLinks++;
      errors.push(`[${route}] Broken internal link: ${raw}`);
    }
  }
}

// Check required build artifacts
const requiredArtifacts = [
  'sitemap-index.xml',
  'robots.txt',
  'jczx2026b8f4a9e1c3d7056a2e8f94b1.txt',
  'pagefind/pagefind.js',
  '404.html',
];
for (const a of requiredArtifacts) {
  if (!fs.existsSync(path.join(DIST, a))) {
    errors.push(`Missing required build artifact: dist/${a}`);
  }
}

// Article word count check
const mdFiles = fs.existsSync(ARTICLES_DIR)
  ? fs.readdirSync(ARTICLES_DIR).filter(f => f.endsWith('.md')).sort()
  : [];

const wordReport = [];
let totalChars = 0;
for (const mf of mdFiles) {
  const raw = fs.readFileSync(path.join(ARTICLES_DIR, mf), 'utf8');
  const body = raw.replace(/^---[\s\S]*?---/, '').trim();
  const cjk = (body.match(/[\u4e00-\u9fa5]/g) || []).length;
  const nonWs = body.replace(/\s+/g, '').length;
  totalChars += cjk;
  wordReport.push({ file: mf, cjk, nonWs });
}

console.log('=== jichangzixun.blog Automated SEO & Quality Audit ===');
console.log(`Total HTML pages built : ${htmlFiles.length}`);
console.log(`Unique Titles          : ${titles.size}/${htmlFiles.length}`);
console.log(`Unique Descriptions    : ${descs.size}/${htmlFiles.length}`);
console.log(`Pages with JSON-LD     : ${jsonLdPages}/${htmlFiles.length}`);
console.log(`Pages with Breadcrumb  : ${breadcrumbPages}/${htmlFiles.length}`);
console.log(`Broken internal links  : ${brokenLinks}`);
console.log(`Images missing Alt     : ${missingAlt}`);
console.log(`Total Articles (.md)   : ${mdFiles.length} (Total CJK chars: ${totalChars})`);
console.log(`Errors                 : ${errors.length}`);
console.log(`Warnings               : ${warnings.length}`);

if (warnings.length > 0) {
  console.log('\nWarnings:');
  warnings.forEach(w => console.log('  WARN:', w));
}
if (errors.length > 0) {
  console.log('\nErrors:');
  errors.forEach(e => console.log('  ERR:', e));
  process.exit(1);
}

fs.writeFileSync(
  path.resolve('seo/indexing-log/word-counts.json'),
  JSON.stringify({ totalArticles: mdFiles.length, totalCjkChars: totalChars, articles: wordReport }, null, 2),
  'utf8'
);
console.log('\nAUDIT PASSED! Word count report saved to seo/indexing-log/word-counts.json');
