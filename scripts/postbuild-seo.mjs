import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
const LOG_DIR = path.resolve('seo/indexing-log');
fs.mkdirSync(LOG_DIR, { recursive: true });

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

const files = walkHtml(DIST);
const rows = ['url,canonical,updated_at,sitemap_status,indexnow_status,bing_status,google_status,notes'];
const builtPaths = new Set();

for (const f of files) {
  const rel = path.relative(DIST, f).replace(/\\/g, '/');
  if (rel === '404/index.html' || rel === '404.html') continue;
  const route = rel === 'index.html' ? '/' : '/' + rel.replace(/index\.html$/, '');
  builtPaths.add(route);
  const html = fs.readFileSync(f, 'utf8');
  const canonical = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i)?.[1] || '';
  const url = `https://jichangzixun.blog${route}`;
  rows.push([
    url,
    canonical,
    '2026-12-17',
    '已生成至sitemap',
    '未提交（需部署上线后触发）',
    '未知（未授权Bing账号）',
    '未知（未授权GSC账号）',
    '静态构建已就绪'
  ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
}

fs.writeFileSync(path.join(LOG_DIR, 'index-status.csv'), '\uFEFF' + rows.join('\n'), 'utf8');

// Update keyword-master.csv statuses
const kwPath = path.resolve('seo/keyword-master.csv');
if (fs.existsSync(kwPath)) {
  const lines = fs.readFileSync(kwPath, 'utf8').split(/\r?\n/);
  const updated = lines.map((line, i) => {
    if (i === 0 || !line.trim()) return line;
    const cols = line.split(',');
    const targetUrl = cols[5];
    if (targetUrl && builtPaths.has(targetUrl)) {
      cols[9] = 'published';
    }
    return cols.join(',');
  });
  fs.writeFileSync(kwPath, updated.join('\n'), 'utf8');
}

console.log(`Postbuild SEO complete: ${builtPaths.size} indexable URLs logged to seo/indexing-log/index-status.csv`);
