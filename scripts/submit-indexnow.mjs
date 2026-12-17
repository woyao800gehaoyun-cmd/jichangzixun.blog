import fs from 'node:fs';
import path from 'node:path';

const HOST = 'jichangzixun.blog';
const KEY = process.env.INDEXNOW_KEY || 'jczx2026b8f4a9e1c3d7056a2e8f94b1';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const DRY_RUN = process.argv.includes('--dry-run');

function collectUrlsFromDist() {
  const statusCsv = path.resolve('seo/indexing-log/index-status.csv');
  if (!fs.existsSync(statusCsv)) return [];
  const lines = fs.readFileSync(statusCsv, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).slice(1);
  return lines
    .map(l => l.split(',')[0]?.replace(/^"|"$/g, ''))
    .filter(u => u && u.startsWith(`https://${HOST}`));
}

async function main() {
  const urlList = collectUrlsFromDist();
  if (urlList.length === 0) {
    console.error('No built URLs found. Run npm run build first.');
    process.exit(1);
  }

  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  };

  const logPath = path.resolve('seo/indexing-log/indexnow-submissions.log');
  if (DRY_RUN) {
    console.log(`[DRY-RUN] Ready to submit ${urlList.length} URLs to ${ENDPOINT}`);
    console.log(`Key location: ${KEY_LOCATION}`);
    fs.appendFileSync(logPath, `${new Date().toISOString()} DRY-RUN urls=${urlList.length}\n`, 'utf8');
    return;
  }

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  const body = await res.text();
  const entry = `${new Date().toISOString()} HTTP=${res.status} urls=${urlList.length} body=${body.slice(0, 200)}\n`;
  fs.appendFileSync(logPath, entry, 'utf8');
  console.log(entry.trim());
  if (!res.ok) process.exit(1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
