# 参考网站 SEO 技术架构诊断（trialpick.my）

> 抓取日期：2026-12-17 ｜ 抓取成功：66/66

## 1. Robots.txt 与 Sitemap 现状

- `robots.txt` HTTP 状态：200，明确放行 Googlebot、bingbot、Baiduspider 等主流爬虫，并声明 Sitemap 索引。
- `sitemap.xml` HTTP 状态：200，共发现 66 个 URL。

## 2. 结构化数据（JSON-LD）覆盖统计

| Schema Type | 出现页面数 |
| --- | --- |
| Organization | 66 |
| BreadcrumbList | 66 |
| TechArticle | 42 |
| Article | 12 |
| FAQPage | 8 |
| CollectionPage | 6 |
| ItemList | 3 |
| WebSite | 1 |
| HowTo | 1 |

## 3. 元信息与内链密度

- 具备独立 Canonical 的页面：66/66
- 具备 Open Graph 标题的页面：66/66
- 平均每页 H2 目录节点数：9.1
- 平均每页站内链接数：43.6

## 4. 机场资讯（jichangzixun.blog）SEO 超越方案

1. **严格遵循 Bing Webmaster Guidelines & Google SEO**：全站唯一 Title / Description / H1 / Canonical，精准 `lastmod`，语义化 HTML5。
2. **完整 Schema 矩阵**：按页面类型精准输出 `Organization`、`WebSite`、`BreadcrumbList`、`Article`/`BlogPosting`、`ItemList`、`FAQPage`、`HowTo`。
3. **IndexNow + Pagefind**：构建时自动生成 Pagefind 中文全文索引，并配置 IndexNow 推送脚本与 `seo/indexing-log/` 状态追踪。
4. **零品牌污染**：完全隔离参考站所有推荐品牌，仅基于自有核验档案提供客观对比与动态计算器。