import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const BASE = 'http://127.0.0.1:4329';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SHOT_DIR = 'C:\\Users\\asus\\.gemini\\antigravity\\brain\\99086d9e-e985-479b-82f2-809ef6533d6d\\screenshots';
const USER_DATA = 'C:\\Users\\asus\\.gemini\\antigravity\\brain\\99086d9e-e985-479b-82f2-809ef6533d6d\\scratch\\chrome-profile';
fs.mkdirSync(SHOT_DIR, { recursive: true });
fs.mkdirSync(USER_DATA, { recursive: true });

const PORT = 9229;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForCdp() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(250);
  }
  throw new Error('CDP did not become ready');
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 1;
    this.pending = new Map();
    this.consoleErrors = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.consoleErrors.push(msg.params?.exceptionDetails?.text || 'JS Exception');
      } else if (msg.method === 'Log.entryAdded' && msg.params?.entry?.level === 'error') {
        this.consoleErrors.push(msg.params.entry.text);
      }
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.id++;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    return res?.result?.value;
  }

  async navigate(url, width = 1440, height = 900) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width <= 430,
    });
    await this.send('Page.navigate', { url });
    await sleep(700);
  }

  async screenshot(filename) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    const outPath = path.join(SHOT_DIR, filename);
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
    return outPath;
  }

  close() {
    this.ws.close();
  }
}

async function main() {
  const proc = spawn(
    CHROME,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${USER_DATA}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  try {
    const wsUrl = await waitForCdp();
    const cdp = new CdpClient(wsUrl);
    await cdp.ready;
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');

    const report = {
      screenshots: {},
      viewports: [],
      interactive: {},
      vitals: {},
      consoleErrors: [],
    };

    // 1. Desktop screenshots of 8 core pages
    const desktopPages = [
      ['home-desktop.png', '/'],
      ['rankings-desktop.png', '/rankings/'],
      ['cheap-desktop.png', '/cheap/'],
      ['free-trial-desktop.png', '/free-trial/'],
      ['brands-desktop.png', '/brands/'],
      ['compare-desktop.png', '/compare/'],
      ['clients-desktop.png', '/clients/'],
      ['article-desktop.png', '/articles/airport-recommendation-2026-2027/'],
    ];

    for (const [file, route] of desktopPages) {
      await cdp.navigate(`${BASE}${route}`, 1440, 900);
      if (route === '/brands/') {
        // Test expanding brand drawer
        const expanded = await cdp.eval(`(() => {
          const btn = document.querySelector('[data-expand-btn]');
          if (!btn) return false;
          btn.click();
          return btn.getAttribute('aria-expanded') === 'true';
        })()`);
        report.interactive.brandDrawerExpand = expanded;
        await sleep(200);
      }
      if (route === '/compare/') {
        // Test traffic estimator & multiplier comparator
        const cmpResult = await cdp.eval(`(() => {
          const vid = document.querySelector('[data-est-video]');
          const mult = document.querySelector('[data-cmp-mult]');
          if (!vid || !mult) return null;
          vid.value = '3';
          vid.dispatchEvent(new Event('input', { bubbles: true }));
          mult.value = '2';
          mult.dispatchEvent(new Event('change', { bubbles: true }));
          return {
            estText: document.querySelector('[data-est-result]')?.textContent?.trim(),
            rowCount: document.querySelectorAll('[data-cmp-tbody] tr').length,
          };
        })()`);
        report.interactive.comparatorAndEstimator = cmpResult;
        await sleep(200);
      }
      if (route === '/') {
        // Measure basic navigation timing / CLS proxy
        report.vitals = await cdp.eval(`(() => {
          const nav = performance.getEntriesByType('navigation')[0];
          const fcp = performance.getEntriesByName('first-contentful-paint')[0];
          return {
            domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
            loadEventMs: nav ? Math.round(nav.loadEventEnd) : null,
            fcpMs: fcp ? Math.round(fcp.startTime) : null,
          };
        })()`);
        // Test Pagefind search modal
        const searchTest = await cdp.eval(`(async () => {
          document.getElementById('open-search-btn')?.click();
          const input = document.getElementById('site-search-input');
          if (!input) return { ok: false };
          input.value = '光年梯';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          await new Promise(r => setTimeout(r, 600));
          const count = document.querySelectorAll('#search-results a').length;
          const status = document.getElementById('search-status')?.textContent?.trim();
          document.getElementById('close-search-btn')?.click();
          return { ok: count > 0, count, status };
        })()`);
        report.interactive.pagefindSearch = searchTest;
        await sleep(200);
      }
      report.screenshots[file] = await cdp.screenshot(file);
    }

    // 2. Test all 10 viewports for horizontal overflow on homepage
    const widths = [320, 360, 375, 390, 414, 768, 1024, 1280, 1440, 1920];
    for (const w of widths) {
      await cdp.navigate(`${BASE}/`, w, w <= 430 ? 812 : 900);
      const ov = await cdp.eval(`({
        width: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        overflow: document.documentElement.scrollWidth > window.innerWidth
      })`);
      report.viewports.push(ov);
      if (w === 375) {
        // Test mobile menu drawer toggle
        const mobMenu = await cdp.eval(`(() => {
          const btn = document.getElementById('mobile-menu-toggle');
          const drawer = document.getElementById('mobile-drawer');
          if (!btn || !drawer) return false;
          btn.click();
          const opened = drawer.classList.contains('is-open');
          btn.click();
          return opened;
        })()`);
        report.interactive.mobileMenu = mobMenu;
        await sleep(150);
        report.screenshots['home-mobile-375.png'] = await cdp.screenshot('home-mobile-375.png');
      }
    }

    report.consoleErrors = cdp.consoleErrors;
    cdp.close();
    console.log(JSON.stringify(report, null, 2));
  } finally {
    proc.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
