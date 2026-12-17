---
title: "Stash使用教程：iOS/macOS原生Clash客户端配置与覆写攻略｜机场资讯"
h1: "Stash使用教程"
description: "全面讲解 Stash 在 iOS、iPadOS 与 macOS 上的配置教程，涵盖 Clash/Mihomo YAML 订阅直接导入、覆写（Override）语法、Tile 仪表盘、macOS 增强模式及常见问题排查。"
answerFirst: "Stash 是苹果生态（iOS/iPadOS/macOS/tvOS）中对 Clash/Mihomo 规范兼容性极高的商业客户端。上手流程非常简洁：导入机场标准 Clash 订阅、开启 iCloud 同步实现苹果全家桶配置共享、按需通过覆写（Override）定制 DNS 与分流规则、在 macOS 上启用增强模式接管终端流量。"
category: "客户端教程"
tags: ["Stash教程", "iOS Clash客户端", "macOS代理", "Override覆写"]
publishedAt: "2026-12-17"
updatedAt: "2026-12-17"
readingMinutes: 10
featured: false
schemaType: "HowTo"
faqs:
  - q: "Stash 和 Shadowrocket、Quantumult X 最大的区别是什么？"
    a: "Stash 原生采用 Clash（及 Mihomo 扩展）YAML 配置体系。如果你的主力电脑已经在使用 Clash Verge Rev 或 Mihomo，或者机场主要维护高质量的 Clash 订阅，用 Stash 可以做到零转换直接导入，并且直接复用已有的策略组与分流逻辑。"
  - q: "Stash 的 iOS 版和 macOS 版需要分别购买吗？"
    a: "Stash 在非国区 App Store 通常按 iOS/iPadOS/tvOS 与 macOS 分别提供购买或捆绑包，具体以购买时 App Store 商品页标注为准。两端支持通过 iCloud 自动同步订阅配置与覆写文件。"
  - q: "在 Stash 里修改机场分流规则，更新订阅后会被重置吗？"
    a: "如果直接改订阅文件，下次更新确实会被覆盖；正确做法是使用 Stash 内置的“覆写（Override）”功能，将自定义规则、DNS 或协议选项写成独立覆写模块，无论订阅怎么更新都会自动叠加生效。"
relatedSlugs: ["clash-airport-recommendation", "clash-verge-rev-tutorial", "shadowrocket-tutorial", "airport-connected-no-internet"]
---

## 一、为什么选择 Stash：苹果全家桶的 Clash 延伸

如果你在 Windows 或 macOS 上已经习惯了 **Clash Verge Rev / Mihomo** 的策略组与 YAML 分流体验，换到 iPhone 或 iPad 时往往会觉得传统 Base64 客户端不够顺手。**Stash** 正是为解决这一痛点而生：
- **原生解析 Clash / Mihomo YAML**：无需任何在线转换，直接粘贴机场 Clash 订阅即可保留完整的地区分组、`url-test` 自动测速、`fallback` 故障转移与 `rule-providers`。
- **支持现代协议栈**：完整支持 Shadowsocks（含 2022）、VMess、VLESS（含 Reality）、Trojan、Hysteria2、TUIC、WireGuard、Snell 等主流协议。
- **独立覆写（Override）与 Tile 磁贴**：既能无损叠加个人分流规则，又能在首页直观展示流量余量、节点延迟、出口 IP 风险检测等信息。
- **全平台 iCloud 同步**：在 iPhone 上配好订阅和覆写，iPad、Mac、Apple TV 可一键同步，省去重复折腾。

---

## 二、分步骤操作清单：iOS 与 macOS 端 Stash 快速上手

### 第 1 步：安装与权限初始化
- **iOS / iPadOS**：使用非国区 Apple ID 在 App Store 下载正版 Stash（开发者：Stash Networks）。
- **macOS**：从 App Store 或官方渠道安装 Stash for macOS。首次启动后授予系统代理权限；如需使用增强模式（TUN 虚拟网卡），按提示安装辅助工具（Helper）。

### 第 2 步：导入机场 Clash 订阅
1. 打开 Stash，点击首页底部的 **“设置（Settings）”** 或顶部当前配置名称进入 **“配置文件（Profiles）”**。
2. 点击 **“从 URL 下载（Download from URL）”**。
3. 粘贴你的机场 Clash 订阅链接（例如本站 [品牌核验目录](/brands/) 中已购品牌如 [光年梯](/brands/guangnianti/)、[极连云](/brands/jilianyun/)、[边缘节点](/brands/bianyuanjiedian/)、[快狸](/brands/kuaili/)、[速界](/brands/sujie/)、[可信云](/brands/kexinyun/) 提供的标准 Clash 订阅；占位示例：`https://example-sub.invalid/api/v1/client/subscribe?token=YOUR_TOKEN`）。
4. 设置 **自动更新间隔**（建议 `24 小时`），点击保存并选中该配置文件激活。

### 第 3 步：确认运行模式与节点测速
1. 返回 **“首页（Home）”**，点击 **“出站模式（Outbound Mode）”**，确认为 **“规则模式（Rule）”**。
2. 进入 **“策略（Strategies）”** 页，找到主策略组（如 `节点选择`、`Proxy`）或地区分组，点击右上角闪电图标进行延迟测试。
3. 选中延迟低、稳定性好的节点，回到首页点击 **“启动（Start）”**（首次在 iOS 上会弹窗请求添加 VPN 配置，点“允许”即可）。

### 第 4 步：开启按需连接（iOS）与增强模式（macOS）
- **iOS 端保活**：进入 **“设置” -> “按需连接（On Demand）”** 开启自动连接，确保锁屏或 Wi-Fi/5G 切换后自动拉起不断流。
- **macOS 端全流量接管**：
  - 仅浏览器使用：打开顶部菜单栏的 **“设为系统代理（Set as System Proxy）”**。
  - 需要终端（Terminal、Git、Homebrew、Python、Docker）与桌面 AI 软件走分流：在菜单栏开启 **“增强模式（Enhanced Mode）”**，Stash 会接管系统 DNS 并创建虚拟网卡处理三层流量。

### 第 5 步：通过“连接”与“仪表盘”验证分流
点击底部 **“请求（Requests）”** 或 **“连接（Connections）”** 标签，访问国内外测试页面，确认国内域名命中 `DIRECT`、海外域名命中对应策略组，且无异常循环请求。

---

## 三、Stash 覆写（Override）实用配置片段

Stash 的 **Override（覆写）** 语法与 Mihomo Merge 高度相似，但支持独有的 `rules` 前置叠加（`rules:` 配合 `prepend` 或通过 Stash 覆写专用结构）以及 `tiles`、`http` 重写。

你可以在 **“覆写（Overrides）” -> 新建本地覆写** 中创建一份 `my-rules.stoverride`，解决绝大多数机场默认配置 DNS 混乱或缺少 AI 分流的问题：

```yaml
name: "自定义 DNS 与 AI 分流覆写"
desc: "统一国内外 DNS 解析，将 AI 与开发常用域名固定路由，不随订阅更新丢失"

dns:
  default-nameserver:
    - 223.5.5.5
    - 119.29.29.29
  nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query
  fake-ip-filter:
    - "*.lan"
    - "*.local"
    - "localhost.ptlogin2.qq.com"
    - "+.msftconnecttest.com"
    - "+.msftncsi.com"
    - "time.*.com"
    - "+.ntp.org"

# 在机场原有规则最前面插入自定义规则
rules:
  # 局域网与常见内网段强制直连
  - IP-CIDR,192.168.0.0/16,DIRECT,no-resolve
  - IP-CIDR,10.0.0.0/8,DIRECT,no-resolve
  # 苹果服务直连以保证 iCloud / App Store 满速
  - DOMAIN-SUFFIX,icloud.com,DIRECT
  - DOMAIN-SUFFIX,mzstatic.com,DIRECT
  # AI 与开发者核心域名指定走主策略组（请将“节点选择”替换为你的订阅策略组名）
  - DOMAIN-SUFFIX,openai.com,节点选择
  - DOMAIN-SUFFIX,chatgpt.com,节点选择
  - DOMAIN-SUFFIX,claude.ai,节点选择
  - DOMAIN-SUFFIX,anthropic.com,节点选择
  - DOMAIN-SUFFIX,github.com,节点选择
```

如果同时在 macOS 上开发并需要排除局域网 SSH/数据库端口走假 IP，还可以在覆写中补充：

```yaml
tun:
  include-all-networks: false
  exclude-routes:
    - 192.168.0.0/16
    - 10.0.0.0/8
    - 172.16.0.0/12
```

---

## 四、Stash 常见报错对照表

| 报错提示 / 异常表现 | 常见原因 | 对应排查方案 |
| :--- | :--- | :--- |
| 下载订阅提示 `YAML 格式错误` 或 `解析失败` | 粘贴了非 Clash 格式的纯 Base64 链接，或订阅被本地劫持返回了 HTML 页面 | 在机场后台明确复制 **Clash 订阅链接**；若直连受阻请先切换网络或参考 [订阅更新失败排查指南](/articles/airport-subscription-update-failed/) |
| 覆写保存成功但生效时报错 `Strategy not found` | 覆写里写的策略组名（如 `节点选择`）与当前机场 YAML 中的实际名称不一致 | 打开当前订阅查看主 `proxy-groups` 的准确名称（含空格/Emoji），修改覆写中的策略名 |
| macOS 开启增强模式后部分国内 App 无法联网 | Fake-IP 与系统原生 DNS 缓存冲突，或内网域名未加入 `fake-ip-filter` | 将对应域名加入 `fake-ip-filter`，在终端执行 `sudo killall -HUP mDNSResponder` 刷新缓存 |
| iOS 后台运行一段时间后 VPN 自动断开 | 机场订阅内嵌了超大规模远程 `rule-providers`，导致内存逼近 iOS 50MB 上限 | 在 Stash 中精简非必要的广告/覆写规则，减少同时开启的远程规则集数量 |
| 节点延迟正常但网页加载极慢 | 开启了 IPv6 导致双栈回退等待，或浏览器启用了私有安全 DNS | 在设置中关闭 IPv6，并检查 [连接成功无法上网排查指南](/articles/airport-connected-no-internet/) |

---

## 五、参考资料与站内延伸阅读

- **参考依据**：Stash 官方文档（Configuration、Override 与 Enhanced Mode 章节）及 Clash/Mihomo YAML 规范。
- **站内相关文章**：
  - [Clash机场推荐](/articles/clash-airport-recommendation/)：挑选原生下发高质量 Clash YAML 的机场
  - [Clash Verge Rev使用教程](/articles/clash-verge-rev-tutorial/)：Windows/Linux 桌面端与 Stash 保持一致的体验
  - [Shadowrocket使用教程](/articles/shadowrocket-tutorial/)：对比小火箭与 Stash 的操作差异
