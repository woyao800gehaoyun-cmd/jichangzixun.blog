# 机场资讯（jichangzixun.blog）

> 2026–2027年机场推荐与机场选购平台 · 消费决策杂志 × 机场选购目录 × 价格比较平台

## 技术栈

- **框架**：Astro 5 + TypeScript
- **全文检索**：Pagefind（支持中文搜索与 `Ctrl + K` 快捷呼出）
- **部署**：GitHub + Cloudflare Pages（构建命令 `npm run build`，输出目录 `dist`）

## 本地开发与验收命令

```bash
npm install
npm run check      # Astro + TypeScript 静态类型检查
npm run build      # 静态构建 + Pagefind 全文索引 + SEO 索引日志生成
npm run audit      # 自动化 SEO / 内链 / Alt / Schema / 字数全站验收
npm run indexnow -- --dry-run  # IndexNow 推送演练
```

## 动态扩容新品牌

在 `src/data/airports/entries/` 中复制 `_template.json` 为 `<slug>.json` 并填入已核验品牌档案，重新执行 `npm run build` 即可自动进入首页梯队榜、品牌评测库、套餐对比器与独立品牌详情页。
