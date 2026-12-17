import fs from 'node:fs';
import path from 'node:path';

const EXPECTED = {
  guangnianti: { name: '光年梯', rank: 1, code: 'GNT80', url: 'https://gnt001.gntvipaff.cc/#/?code=3Nq3FpHu' },
  jilianyun: { name: '极连云', rank: 2, code: 'JLY888', url: 'https://haozevpn02.jlyvipaff.com/#/?code=6aTAi9bW' },
  kuaili: { name: '快狸', rank: 3, code: 'kl888', url: 'https://aolaiyun01.kuailiaff.com/#/?code=AFR8PsiY' },
  sujie: { name: '速界', rank: 4, code: 'sujie888', url: 'https://pygllc.speedworldaff.cc/#/?code=7s0EsI7w' },
  bianyuanjiedian: { name: '边缘节点', rank: 5, code: 'xk808', url: 'https://wep.edgenovaaff.com/#/?code=4wmwcLDL' },
  kexinyun: { name: '可信云', rank: 6, code: 'kxy80', url: 'https://everett7623.kosingaff.com//#/?code=4PQnpXx6' },
};

const issues = [];

// 1. Check brand JSONs
for (const [slug, exp] of Object.entries(EXPECTED)) {
  const j = JSON.parse(fs.readFileSync(path.join('src/data/airports/entries', slug + '.json'), 'utf8'));
  if (j.official_url !== exp.url) issues.push(`JSON official_url mismatch: ${slug} -> ${j.official_url}`);
  if (j.register_url !== exp.url) issues.push(`JSON register_url mismatch: ${slug} -> ${j.register_url}`);
  if (j.promo_code !== exp.code) issues.push(`JSON promo_code mismatch: ${slug} -> ${j.promo_code}`);
  if (j.display_order !== exp.rank) issues.push(`JSON display_order mismatch: ${slug} -> ${j.display_order}`);
  if (j.objective_rank !== exp.rank) issues.push(`JSON objective_rank mismatch: ${slug} -> ${j.objective_rank}`);
}

// 2. Scan all 53 articles
const artDir = 'src/content/articles';
const mdFiles = fs.readdirSync(artDir).filter((f) => f.endsWith('.md')).sort();
const urlCounts = {};
const suspiciousUrls = [];
const trialpickHits = [];
const aiClicheHits = [];
const badFrontmatter = [];

const allowedAffUrls = new Set(Object.values(EXPECTED).map((e) => e.url));
const aiCliches = ['综上所述', '总而言之', '值得注意的是', '不可否认的是', '不难发现'];

for (const f of mdFiles) {
  const txt = fs.readFileSync(path.join(artDir, f), 'utf8');
  if (!txt.startsWith('---')) badFrontmatter.push(f);
  if (/trialpick/i.test(txt)) trialpickHits.push(f);

  const body = txt.replace(/^---[\s\S]*?---/, '');
  for (const c of aiCliches) {
    if (body.includes(c)) aiClicheHits.push(`${f}: ${c}`);
  }

  const urls = txt.match(/https?:\/\/[^\s\)\]>\"'\u4e00-\u9fa5`]+/g) || [];
  for (const rawU of urls) {
    const u = rawU.replace(/[.,;:`]+$/, '');
    urlCounts[u] = (urlCounts[u] || 0) + 1;
    if (/aff\.|kosing|edgenova|speedworld|kuaili|jlyvip|gntvip/i.test(u)) {
      if (!allowedAffUrls.has(u)) {
        suspiciousUrls.push({ file: f, url: u });
      }
    }
  }
}

// 3. Check all built HTML files for any broken or mismatched affiliate URLs
function walkHtml(dir, list = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'pagefind' || e.name === '_astro') continue;
      walkHtml(full, list);
    } else if (e.name.endsWith('.html')) list.push(full);
  }
  return list;
}

const htmlFiles = walkHtml('dist');
const htmlAffIssues = [];
for (const hf of htmlFiles) {
  const html = fs.readFileSync(hf, 'utf8');
  const hrefs = [...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
  for (const h of hrefs) {
    if (h.startsWith('https://jichangzixun.blog')) continue;
    if (/aff\.|kosing|edgenova|speedworld|kuaili|jlyvip|gntvip/i.test(h)) {
      if (!allowedAffUrls.has(h)) {
        htmlAffIssues.push({ file: hf, href: h });
      }
    }
  }
}

// 4. Check dist SEO files
const distArtifacts = [
  'dist/sitemap-index.xml',
  'dist/sitemap-0.xml',
  'dist/robots.txt',
  'dist/jczx2026b8f4a9e1c3d7056a2e8f94b1.txt',
  'dist/_headers',
];
const artifactStatus = {};
for (const a of distArtifacts) {
  artifactStatus[a] = fs.existsSync(a) ? `${fs.statSync(a).size} bytes` : 'MISSING';
}

const sitemapXml = fs.existsSync('dist/sitemap-0.xml') ? fs.readFileSync('dist/sitemap-0.xml', 'utf8') : '';
const sitemapUrlCount = (sitemapXml.match(/<loc>/g) || []).length;

console.log('=== PRE-DEPLOY VERIFICATION REPORT ===');
console.log('Brand JSON mismatches        :', issues.length, issues);
console.log('Bad frontmatter              :', badFrontmatter.length, badFrontmatter);
console.log('Trialpick leaks              :', trialpickHits.length, trialpickHits);
console.log('AI cliche hits (53 articles) :', aiClicheHits.length, aiClicheHits.slice(0, 10));
console.log('Mismatched aff URLs (MD)     :', suspiciousUrls.length, suspiciousUrls);
console.log('Mismatched aff URLs (HTML)   :', htmlAffIssues.length, htmlAffIssues);
console.log('Sitemap URL count            :', sitemapUrlCount);
console.log('Dist artifacts               :', artifactStatus);
console.log('\nVerified affiliate link counts across 53 articles:');
for (const [slug, exp] of Object.entries(EXPECTED)) {
  console.log(`  #${exp.rank} ${exp.name} (${exp.code}): ${urlCounts[exp.url] || 0} occurrences -> ${exp.url}`);
}
