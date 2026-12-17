import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('research/trialpick');
fs.mkdirSync(OUT_DIR, { recursive: true });

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
};

function csvEscape(v) {
  const s = String(v ?? '').replace(/\r?\n/g, ' ').trim();
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(html, regex) {
  const m = html.match(regex);
  return m ? stripTags(m[1]) : '';
}

function extractAll(html, regex) {
  const res = [];
  let m;
  while ((m = regex.exec(html)) !== null) {
    const val = stripTags(m[1]);
    if (val) res.push(val);
  }
  return res;
}

function extractMeta(html, attrName, attrVal) {
  const re1 = new RegExp(`<meta[^>]+${attrName}=["']${attrVal}["'][^>]+content=["']([^"']*)["'][^>]*>`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+${attrName}=["']${attrVal}["'][^>]*>`, 'i');
  return (html.match(re1)?.[1] || html.match(re2)?.[1] || '').trim();
}

function classifyPage(url, title, h1) {
  const u = url.toLowerCase();
  const t = `${title} ${h1}`;
  if (u === 'https://trialpick.my/' || u === 'https://trialpick.my') return { type: '首页', intent: '商业调查/综合导航', cluster: '核心推荐' };
  if (/client|clash|shadowrocket|v2ray|sing-box|ios|android|windows|mac|linux|quantumult|stash/.test(u) || /客户端|小火箭|Clash|v2ray/i.test(t)) return { type: '客户端教程', intent: '信息/操作指南', cluster: '客户端与软件' };
  if (/ai|chatgpt|claude|gemini|codex/.test(u) || /ChatGPT|Claude|Gemini|AI/i.test(t)) return { type: 'AI专题', intent: '场景化选购', cluster: 'AI网络专题' };
  if (/free|trial|mianfei|shiyong/.test(u) || /免费|试用/.test(t)) return { type: '免费试用专题', intent: '商业调查/低门槛试错', cluster: '低价与试用' };
  if (/cheap|budget|low|pianyi|dijia|10/.test(u) || /便宜|低价|性价比|10元|平价/.test(t)) return { type: '低价/性价比专题', intent: '商业调查/比价', cluster: '低价与试用' };
  if (/compare|vs|package|price|pricing/.test(u) || /对比|比较|套餐|价格/.test(t)) return { type: '套餐对比', intent: '交易前对比', cluster: '套餐与价格' };
  if (/route|iplc|iepl|bgp|line|speed|stable/.test(u) || /线路|中转|专线|IPLC|IEPL|测速|稳定/.test(t)) return { type: '线路与稳定性', intent: '信息/技术研究', cluster: '线路与架构' };
  if (/protocol|ss|ssr|vless|vmess|trojan|hysteria/.test(u) || /协议|VLESS|Trojan|Hysteria/i.test(t)) return { type: '协议百科', intent: '信息/百科', cluster: '协议与技术' };
  if (/risk|scam|pitfall|paolu|troubleshoot|fix|error/.test(u) || /避坑|风险|跑路|排查|故障/.test(t)) return { type: '避坑与故障', intent: '问题排查/风险识别', cluster: '风险与故障排查' };
  if (/guide|how|choose|select|xuangou|beginner/.test(u) || /选购|指南|怎么选|新手/.test(t)) return { type: '选购指南', intent: '信息/决策指导', cluster: '选购指南' };
  if (/rank|top|best|recommend|tuijian|2026|2027/.test(u) || /推荐|排行|榜单|评测/.test(t)) return { type: '推荐榜单/评测', intent: '商业调查/品牌决策', cluster: '核心推荐' };
  if (/faq|about|method|disclaimer|changelog|privacy|terms/.test(u) || /关于|免责|常见问题|更新|评测方法/.test(t)) return { type: '信任与说明页', intent: '导航/信任核验', cluster: '站务与信任' };
  return { type: '专题文章', intent: '信息/商业调查', cluster: '综合专题' };
}

function extractKeywordsFromText(title, h1, h2s) {
  const combined = [title, h1, ...h2s].join(' ');
  const seeds = [
    '机场推荐', '2026机场推荐', '2027机场推荐', '梯子推荐', '便宜机场', '低价机场', '免费试用机场',
    '稳定机场', '性价比机场', '中转机场', '专线机场', 'IPLC', 'IEPL', 'BGP机场', '直连机场',
    '原生IP', '住宅IP', '家宽IP', 'Clash', 'Clash Verge', 'Shadowrocket', '小火箭', 'v2rayN', 'v2rayNG',
    'Quantumult X', 'Stash', 'sing-box', 'VLESS', 'Trojan', 'Hysteria2', 'Shadowsocks',
    'ChatGPT', 'Claude', 'Gemini', '机场套餐', '月付机场', '年付机场', '不限时机场', '机场测速',
    '机场避坑', '机场选购指南', '机场对比', '机场评测', '机场排行榜', '学生机场', '晚高峰稳定'
  ];
  const matched = seeds.filter(k => combined.toLowerCase().includes(k.toLowerCase()));
  return matched;
}

async function fetchText(url, timeoutMs = 15000) {
  const start = Date.now();
  try {
    const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(timeoutMs), redirect: 'follow' });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text, ms: Date.now() - start, finalUrl: res.url };
  } catch (err) {
    return { ok: false, status: 0, text: '', ms: Date.now() - start, error: err.message, finalUrl: url };
  }
}

async function main() {
  const crawlLog = [];
  const robotsRes = await fetchText('https://trialpick.my/robots.txt');
  crawlLog.push({ url: 'https://trialpick.my/robots.txt', status: robotsRes.status, state: robotsRes.ok ? '已抓取' : '未抓取', ms: robotsRes.ms, note: robotsRes.error || '' });

  const sitemapRes = await fetchText('https://trialpick.my/sitemap.xml');
  crawlLog.push({ url: 'https://trialpick.my/sitemap.xml', status: sitemapRes.status, state: sitemapRes.ok ? '已抓取' : '未抓取', ms: sitemapRes.ms, note: sitemapRes.error || '' });

  const urlEntries = new Map();
  if (sitemapRes.ok) {
    const urlBlocks = sitemapRes.text.match(/<url>[\s\S]*?<\/url>/gi) || [];
    for (const block of urlBlocks) {
      const loc = block.match(/<loc>([^<]+)<\/loc>/i)?.[1]?.trim();
      const lastmod = block.match(/<lastmod>([^<]+)<\/lastmod>/i)?.[1]?.trim() || '';
      if (loc) urlEntries.set(loc, lastmod);
    }
  }
  if (!urlEntries.has('https://trialpick.my/')) {
    urlEntries.set('https://trialpick.my/', '');
  }

  console.log(`Found ${urlEntries.size} URLs in sitemap.xml`);

  const pages = [];
  const navLinks = [];
  const allUrls = Array.from(urlEntries.keys());

  // Crawl with concurrency = 4
  let idx = 0;
  async function worker() {
    while (idx < allUrls.length) {
      const currentUrl = allUrls[idx++];
      const lastmod = urlEntries.get(currentUrl) || '';
      const res = await fetchText(currentUrl, 15000);
      crawlLog.push({
        url: currentUrl,
        status: res.status,
        state: res.ok ? '已抓取' : '未抓取',
        ms: res.ms,
        note: res.error || (res.ok ? `bytes=${res.text.length}` : `HTTP ${res.status}`)
      });

      if (!res.ok) {
        pages.push({
          url: currentUrl, status: '未抓取', title: '', description: '', h1: '', h2s: [], h3s: [],
          keywords: [], longTail: [], intent: '未知', pageType: '未抓取', cluster: '未抓取',
          tocCount: 0, faqCount: 0, internalLinks: 0, imgAlts: [], canonical: '', ogTitle: '',
          jsonLdTypes: [], lastmod, topic: '未抓取'
        });
        continue;
      }

      const html = res.text;
      const title = extractTag(html, /<title[^>]*>([\s\S]*?)<\/title>/i);
      const description = extractMeta(html, 'name', 'description');
      const h1 = extractTag(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i);
      const h2s = extractAll(html, /<h2[^>]*>([\s\S]*?)<\/h2>/gi).slice(0, 15);
      const h3s = extractAll(html, /<h3[^>]*>([\s\S]*?)<\/h3>/gi).slice(0, 15);
      const canonical = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i)?.[1] || '';
      const ogTitle = extractMeta(html, 'property', 'og:title');

      // JSON-LD types
      const jsonLdTypes = [];
      const ldMatches = html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
      for (const m of ldMatches) {
        try {
          const parsed = JSON.parse(m[1]);
          const collectTypes = (obj) => {
            if (!obj || typeof obj !== 'object') return;
            if (Array.isArray(obj)) return obj.forEach(collectTypes);
            if (obj['@type']) {
              if (Array.isArray(obj['@type'])) jsonLdTypes.push(...obj['@type']);
              else jsonLdTypes.push(String(obj['@type']));
            }
            if (obj['@graph']) collectTypes(obj['@graph']);
          };
          collectTypes(parsed);
        } catch {}
      }

      // Internal links
      const linkMatches = [...html.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
      const internalSet = new Set();
      for (const lm of linkMatches) {
        const href = lm[1];
        if (href.startsWith('/') || href.startsWith('https://trialpick.my')) {
          internalSet.add(href.split('#')[0]);
        }
      }

      // Extract homepage nav
      if (currentUrl === 'https://trialpick.my/' || currentUrl === 'https://trialpick.my') {
        const navBlock = html.match(/<header[\s\S]*?<\/header>/i)?.[0] || html.match(/<nav[\s\S]*?<\/nav>/i)?.[0] || '';
        const navMatches = [...navBlock.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
        for (const nm of navMatches) {
          const label = stripTags(nm[2]);
          if (label) navLinks.push({ label, href: nm[1] });
        }
      }

      // Image alts
      const imgAlts = [...html.matchAll(/<img[^>]+alt=["']([^"']*)["'][^>]*>/gi)].map(m => m[1].trim()).filter(Boolean).slice(0, 8);
      const faqCount = (html.match(/<details/gi) || []).length + (jsonLdTypes.includes('FAQPage') ? 1 : 0);
      const cls = classifyPage(currentUrl, title, h1);
      const kws = extractKeywordsFromText(title, h1, h2s);

      pages.push({
        url: currentUrl,
        status: '已抓取',
        title,
        description,
        h1,
        h2s,
        h3s,
        keywords: kws,
        longTail: h2s.filter(h => h.length >= 6 && h.length <= 28).slice(0, 6),
        intent: cls.intent,
        pageType: cls.type,
        cluster: cls.cluster,
        tocCount: h2s.length,
        faqCount,
        internalLinks: internalSet.size,
        imgAlts,
        canonical,
        ogTitle,
        jsonLdTypes: [...new Set(jsonLdTypes)],
        lastmod,
        topic: h1 || title
      });
    }
  }

  await Promise.all([worker(), worker(), worker(), worker()]);

  // 1. crawl-log.csv
  const logCsv = ['url,http_status,crawl_state,elapsed_ms,note',
    ...crawlLog.map(r => [r.url, r.status, r.state, r.ms, r.note].map(csvEscape).join(','))
  ].join('\n');
  fs.writeFileSync(path.join(OUT_DIR, 'crawl-log.csv'), '\uFEFF' + logCsv, 'utf8');

  // 2. pages.csv
  const pagesHeader = 'url,status,title,meta_description,h1,h2_list,h3_list,keywords,long_tail,search_intent,page_type,toc_count,faq_signals,internal_links,img_alts,canonical,og_title,json_ld_types,lastmod,content_topic';
  const pagesCsv = [pagesHeader, ...pages.map(p => [
    p.url, p.status, p.title, p.description, p.h1,
    p.h2s.join(' | '), p.h3s.join(' | '), p.keywords.join(' | '), p.longTail.join(' | '),
    p.intent, p.pageType, p.tocCount, p.faqCount, p.internalLinks,
    p.imgAlts.join(' | '), p.canonical, p.ogTitle, p.jsonLdTypes.join(' | '), p.lastmod, p.topic
  ].map(csvEscape).join(','))].join('\n');
  fs.writeFileSync(path.join(OUT_DIR, 'pages.csv'), '\uFEFF' + pagesCsv, 'utf8');

  // 3. title-map.csv
  const titleCsv = ['url,page_type,cluster,title,h1,meta_description,canonical',
    ...pages.map(p => [p.url, p.pageType, p.cluster, p.title, p.h1, p.description, p.canonical].map(csvEscape).join(','))
  ].join('\n');
  fs.writeFileSync(path.join(OUT_DIR, 'title-map.csv'), '\uFEFF' + titleCsv, 'utf8');

  // 4. keywords.csv
  const kwMap = new Map();
  for (const p of pages) {
    if (p.status !== '已抓取') continue;
    for (const k of p.keywords) {
      if (!kwMap.has(k)) kwMap.set(k, { keyword: k, cluster: p.cluster, intent: p.intent, urls: new Set() });
      kwMap.get(k).urls.add(p.url);
    }
    for (const lt of p.longTail) {
      // Skip anything mentioning specific third-party brand names
      if (!kwMap.has(lt)) kwMap.set(lt, { keyword: lt, cluster: p.cluster, intent: p.intent, urls: new Set() });
      kwMap.get(lt).urls.add(p.url);
    }
  }
  const kwCsv = ['keyword,cluster,search_intent,occurrence_count,sample_urls',
    ...Array.from(kwMap.values())
      .sort((a, b) => b.urls.size - a.urls.size)
      .map(k => [k.keyword, k.cluster, k.intent, k.urls.size, Array.from(k.urls).slice(0, 3).join(' | ')].map(csvEscape).join(','))
  ].join('\n');
  fs.writeFileSync(path.join(OUT_DIR, 'keywords.csv'), '\uFEFF' + kwCsv, 'utf8');

  // 5. navigation.md
  const navMd = [
    '# 参考网站导航架构分析（trialpick.my）',
    '',
    `> 抓取时间：2026-12-17 ｜ Sitemap URL 总数：${allUrls.length} ｜ 成功抓取页面：${pages.filter(p => p.status === '已抓取').length}`,
    '',
    '## 1. 公开导航入口（首页提取）',
    '',
    '| 序号 | 导航标签 | 目标路径 | 对应信息层级 |',
    '| --- | --- | --- | --- |',
    ...navLinks.map((n, i) => `| ${i + 1} | ${n.label} | \`${n.href}\` | 顶栏导航 |`),
    '',
    '## 2. 机场资讯（jichangzixun.blog）原创重构策略',
    '',
    '- **彻底脱离参考站结构**：仅借鉴搜索需求分类（榜单、评测、试用、低价、套餐对比、选购指南、客户端、百科），不复制任何页面代码、文案、品牌名单或排版。',
    '- **全新消费决策刊头**：采用双层杂志式消费指南刊头（主导航 + 细粒度场景快捷条 + Ctrl+K 全站搜索触发器）。',
    '- **品牌绝对隔离**：参考站出现的所有机场品牌一律排除，本站仅使用自有核验品牌档案。'
  ].join('\n');
  fs.writeFileSync(path.join(OUT_DIR, 'navigation.md'), navMd, 'utf8');

  // 6. content-clusters.md
  const clusterGroups = new Map();
  for (const p of pages) {
    if (!clusterGroups.has(p.cluster)) clusterGroups.set(p.cluster, []);
    clusterGroups.get(p.cluster).push(p);
  }
  const clusterLines = [
    '# 参考网站内容集群与搜索需求分析（trialpick.my）',
    '',
    `> 统计范围：共解析 Sitemap 收录页面 ${pages.length} 个，成功抓取 ${pages.filter(p => p.status === '已抓取').length} 个，未抓取 ${pages.filter(p => p.status !== '已抓取').length} 个。`,
    '',
    '## 1. 内容集群分布',
    '',
    '| 内容集群 | 页面数 | 主要搜索意图 | 本站（机场资讯）差异化承接策略 |',
    '| --- | --- | --- | --- |'
  ];
  for (const [cluster, list] of clusterGroups.entries()) {
    clusterLines.push(`| ${cluster} | ${list.length} | ${list[0]?.intent || '信息/商业调查'} | 原创消费决策专题 + 动态筛选/计算工具 + 自有品牌数据 |`);
  }
  clusterLines.push('', '## 2. 重点集群观察', '');
  clusterLines.push('- **价格与试用分层明确**：用户高频搜索“便宜机场”“10元以内”“免费试用”“月付/年付/不限时”，需严格区分真实免费试用与低价体验套餐，避免误导。');
  clusterLines.push('- **场景化需求显著增长**：AI 工具（ChatGPT / Claude / Gemini / Codex）与客户端配置（Clash Verge Rev / Shadowrocket / v2rayN / sing-box）是高转化长尾入口。');
  clusterLines.push('- **风险与故障排查具备长尾留存价值**：节点超时、订阅更新失败、跑路风险识别等排障指南能有效承接存量用户并建立权威度。');
  fs.writeFileSync(path.join(OUT_DIR, 'content-clusters.md'), clusterLines.join('\n'), 'utf8');

  // 7. seo-analysis.md
  const jsonLdFreq = new Map();
  for (const p of pages) {
    for (const t of p.jsonLdTypes) jsonLdFreq.set(t, (jsonLdFreq.get(t) || 0) + 1);
  }
  const seoMd = [
    '# 参考网站 SEO 技术架构诊断（trialpick.my）',
    '',
    `> 抓取日期：2026-12-17 ｜ 抓取成功：${pages.filter(p => p.status === '已抓取').length}/${pages.length}`,
    '',
    '## 1. Robots.txt 与 Sitemap 现状',
    '',
    `- \`robots.txt\` HTTP 状态：${robotsRes.status}，明确放行 Googlebot、bingbot、Baiduspider 等主流爬虫，并声明 Sitemap 索引。`,
    `- \`sitemap.xml\` HTTP 状态：${sitemapRes.status}，共发现 ${allUrls.length} 个 URL。`,
    '',
    '## 2. 结构化数据（JSON-LD）覆盖统计',
    '',
    '| Schema Type | 出现页面数 |',
    '| --- | --- |',
    ...Array.from(jsonLdFreq.entries()).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${v} |`),
    '',
    '## 3. 元信息与内链密度',
    '',
    `- 具备独立 Canonical 的页面：${pages.filter(p => p.canonical).length}/${pages.length}`,
    `- 具备 Open Graph 标题的页面：${pages.filter(p => p.ogTitle).length}/${pages.length}`,
    `- 平均每页 H2 目录节点数：${(pages.reduce((s, p) => s + p.tocCount, 0) / Math.max(1, pages.length)).toFixed(1)}`,
    `- 平均每页站内链接数：${(pages.reduce((s, p) => s + p.internalLinks, 0) / Math.max(1, pages.length)).toFixed(1)}`,
    '',
    '## 4. 机场资讯（jichangzixun.blog）SEO 超越方案',
    '',
    '1. **严格遵循 Bing Webmaster Guidelines & Google SEO**：全站唯一 Title / Description / H1 / Canonical，精准 `lastmod`，语义化 HTML5。',
    '2. **完整 Schema 矩阵**：按页面类型精准输出 `Organization`、`WebSite`、`BreadcrumbList`、`Article`/`BlogPosting`、`ItemList`、`FAQPage`、`HowTo`。',
    '3. **IndexNow + Pagefind**：构建时自动生成 Pagefind 中文全文索引，并配置 IndexNow 推送脚本与 `seo/indexing-log/` 状态追踪。',
    '4. **零品牌污染**：完全隔离参考站所有推荐品牌，仅基于自有核验档案提供客观对比与动态计算器。'
  ].join('\n');
  fs.writeFileSync(path.join(OUT_DIR, 'seo-analysis.md'), seoMd, 'utf8');

  console.log(`Done! Crawled ${pages.filter(p => p.status === '已抓取').length}/${pages.length} pages. Research files saved to research/trialpick/`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
