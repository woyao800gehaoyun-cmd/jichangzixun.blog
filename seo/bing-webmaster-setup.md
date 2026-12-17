# Bing Webmaster Tools 与 Google Search Console 接入清单

> 状态说明：当前环境未接入用户 Bing / Google 账号授权，以下仅完成站内技术就绪项，账号验证与后台提交需在域名上线后由人工完成。

## 1. 站内已就绪项

- **XML Sitemap**：构建后自动生成 `https://jichangzixun.blog/sitemap-index.xml` 与子地图，含真实 `lastmod`。
- **Robots.txt**：位于 `https://jichangzixun.blog/robots.txt`，放行 `bingbot` 与 `Googlebot` 并指向 Sitemap。
- **IndexNow 密钥文件**：位于 `https://jichangzixun.blog/jczx2026b8f4a9e1c3d7056a2e8f94b1.txt`，配套 `npm run indexnow` 与 `--dry-run` 校验脚本。
- **索引日志表**：`seo/indexing-log/index-status.csv` 追踪每页 URL、Canonical、Sitemap、IndexNow、Bing 与 Google 收录状态。

## 2. 上线后需人工授权执行的步骤

1. 在 Cloudflare Pages 绑定 GitHub 仓库与自定义域名 `jichangzixun.blog`（构建命令 `npm run build`，输出目录 `dist`）。
2. 登录 Bing Webmaster Tools 添加 `https://jichangzixun.blog/`，通过 DNS TXT 或 meta 标签完成站点所有权验证。
3. 在 Bing 与 Google Search Console 提交 `https://jichangzixun.blog/sitemap-index.xml`。
4. 域名解析生效后，在本地或 CI 中执行 `npm run indexnow` 推送首批 URL，并定期复核索引覆盖率与抓取错误。
