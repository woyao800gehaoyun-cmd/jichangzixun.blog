---
title: "Quantumult X使用教程：配置文件、资源解析器与分流策略实战｜机场资讯"
h1: "Quantumult X使用教程"
description: "面向 iOS/iPadOS 进阶用户的 Quantumult X（圈 X）使用教程，系统讲解配置文件六大区块、资源解析器转换主流订阅、策略组与分流规则配置、MitM 证书安装及常见报错排障。"
answerFirst: "Quantumult X（圈 X）的核心优势在于精细策略组、脚本重写与极高的自定义自由度。新手正确上手的关键是：先导入一套结构规范的基础配置文件，再通过“资源解析器（Parser）”自动将机场通用/Clash 订阅转换为 QX 原生节点，最后配置远程分流规则与定时更新。"
category: "客户端教程"
tags: ["Quantumult X", "圈X教程", "资源解析器", "iOS进阶代理"]
publishedAt: "2026-12-17"
updatedAt: "2026-12-17"
readingMinutes: 12
featured: false
schemaType: "HowTo"
faqs:
  - q: "Quantumult X 和 Shadowrocket 相比，适合什么人群？"
    a: "如果你只需要“导入订阅 -> 选节点 -> 国内外分流”的省心体验，Shadowrocket 上手更快；如果你需要高度定制的多层策略组、图标美化、Task 定时脚本、HTTP 重写（Rewrite）以及精细的网络抓包调试，Quantumult X 的可玩性与扩展能力明显更强。"
  - q: "机场没有专门提供 Quantumult X 订阅链接，圈 X 还能用吗？"
    a: "可以。Quantumult X 独有的“资源解析器（resource_parser_url）”可以在本地实时把机场的通用 Base64 订阅或 Clash YAML 订阅转换成 QX 原生节点格式，无需依赖第三方在线订阅转换网站，更安全也更省心。"
  - q: "Quantumult X 图标变成灰色或提示某些节点不支持怎么办？"
    a: "QX 对新协议（如部分 VLESS Reality 参数或 Hysteria2 特性）的支持进度取决于应用版本与解析器版本。请确保在 App Store 将 Quantumult X 更新至最新版，并在资源解析器中核对是否过滤或正确映射了对应协议字段。"
relatedSlugs: ["shadowrocket-tutorial", "stash-ios-mac-tutorial", "airport-subscription-update-failed", "airport-protocols-encyclopedia"]
---

## 一、Quantumult X（圈 X）的核心架构理解

**Quantumult X（简称 QX / 圈 X）** 是 iOS/iPadOS 平台极具代表性的进阶网络调试与代理工具。很多初次接触它的用户容易被密密麻麻的设置项劝退，其实只要把它的配置文件拆成 **6 个核心区块**，逻辑就会瞬间清晰：

1. **`[general]`**：全局运行参数，包括测速 URL、资源解析器地址、排除路由、网络切换模式等。
2. **`[dns]`**：本地 DNS 解析策略，支持 DoH、国内外分流解析与强制屏蔽广告域名。
3. **`[policy]`**：策略组定义，决定你可以按地区（香港、日本、美国）、按用途（AI、流媒体、开发）或按测速结果（`url-latency-benchmark`）如何调度节点。
4. **`[server_remote]`**：远程机场订阅列表（支持绑定资源解析器自动转格式）。
5. **`[filter_remote]` & `[filter_local]`**：远程与本地分流规则（决定哪些域名/IP 走代理、直连或拒绝）。
6. **`[rewrite_remote]` & `[mitm]`**：可选进阶模块，用于 HTTP 重定向、去广告或响应体改写。

---

## 二、分步骤操作清单：从零完成 Quantumult X 配置

### 第 1 步：确认正版安装与备份默认配置
- 使用非国区 Apple ID 在 App Store 购买并下载正版 **Quantumult X**（开发者：Cross Utility Limited）。
- 首次打开后点击右下角“风车”图标进入设置，先在 **“配置文件 -> 下载/编辑”** 中熟悉默认 `quantumult.conf` 结构，建议不要盲目套用来源不明、塞满上百条重写脚本的“懒人全能配置”，以免引发内存溢出或隐私风险。

### 第 2 步：添加机场远程订阅（节点资源）
1. 进入右下角 **风车设置 -> 节点 -> 引用（订阅）**，点击右上角 **`+`**。
2. **资源标签**：填写便于区分的机场名（例如本站核验目录中任一已购品牌：[光年梯](/brands/guangnianti/)、[极连云](/brands/jilianyun/)、[边缘节点](/brands/bianyuanjiedian/)、[快狸](/brands/kuaili/)、[速界](/brands/sujie/)、[可信云](/brands/kexinyun/)）。
3. **资源路径**：粘贴机场提供的订阅链接（占位示例：`https://example-sub.invalid/subscribe?token=YOUR_TOKEN`）。
4. **若机场直接提供 QX 专属订阅**：保持“资源解析器”关闭即可直接点右上角 **`✓`** 保存。
5. **若机场仅提供 Clash / 通用 Base64 订阅**：先完成第 3 步配置资源解析器，再在此页面打开 **“资源解析器”** 开关。

### 第 3 步：配置本地资源解析器（Parser）
1. 进入风车设置 -> 下滑找到 **“其他设置 -> 资源解析器”**。
2. 填入开源社区维护且经过核验的本地解析器脚本地址（或在 `[general]` 区块配置 `resource_parser_url`）。
3. 回到“节点 -> 引用”，打开对应订阅的“资源解析器”开关并下拉刷新。QX 会在本地自动完成格式转换、节点名清洗与去重，**你的订阅 Token 不会经过任何第三方在线转换服务器**。

### 第 4 步：设置分流规则与策略组
1. 进入风车设置 -> **“分流 -> 引用”**，按需添加精简的国内外分流规则（如广告屏蔽、AI 服务、海外常用服务、国内直连）。
2. 为每条远程分流规则指定 **“策略偏好”**（例如 AI 规则指向 `AI专用`，国内规则指向 `direct`，广告规则指向 `reject`）。
3. 在 **“策略”** 页检查 `final`（兜底策略）与各地区自动测速组是否成功匹配到刚导入的节点（通过正则 `server-tag-regex` 筛选，如香港组匹配 `香港|HK`）。

### 第 5 步：切换运行模式并执行测速
1. 返回首页，长按右下角风车图标，确认当前运行模式为 **“分流（Rule）”**（彩色风车图标；灰色为全部直连，纯色为全部代理）。
2. 在首页策略组右侧点击闪电图标测试节点延迟。
3. 打开右上角总开关，允许添加 VPN 配置，确认顶部状态栏出现 `VPN` 标识。

### 第 6 步：核查网络活动日志（验证分流生效）
点击底部 **“网络活动（Network Activity）”**（类似雷达/波形图标），打开任意国内和海外网站，在记录中逐条核对：
- 命中的规则名称（Rule）；
- 实际出站策略（Policy / Node）；
- 耗时与状态码。这是排查 QX 规则是否写错最直观的手段。

---

## 三、Quantumult X 核心配置模板（精简高可用版）

以下是一套精简、低内存占用的 `quantumult.conf` 核心片段，兼顾 DNS 防泄漏、按地区筛选策略组与国内外精准分流：

```ini
[general]
server_check_url = http://www.gstatic.com/generate_204
geo_location_checker = http://ip-api.com/json/?lang=zh-CN
network_check_url = http://www.baidu.com/
# 排除局域网与常见私有网段
excluded_routes = 192.168.0.0/16, 10.0.0.0/8, 172.16.0.0/12, 100.64.0.0/10, 127.0.0.0/8
# 避免部分国内金融或局域网应用异常
fallback_udp_policy = direct

[dns]
no-system
no-ipv6
server = 223.5.5.5
server = 119.29.29.29
doh-server = https://dns.alidns.com/dns-query

[policy]
# 主入口策略：可手工切换自动优选或各地区分组
static = 节点选择, 自动优选, 香港节点, 日本节点, 美国节点, direct
# 自动测速优选组（每 300 秒检测，容差 50ms）
url-latency-benchmark = 自动优选, server-tag-regex=香港|新加坡|日本|HK|SG|JP, check-interval=300, tolerance=50
# 按地区正则筛选节点
static = 香港节点, server-tag-regex=香港|HK|Hong Kong
static = 日本节点, server-tag-regex=日本|JP|Japan
static = 美国节点, server-tag-regex=美国|US|United States
# AI 专用固定策略组（避免频繁切 IP 触发风控）
static = AI专用, 美国节点, 日本节点, 节点选择

[server_remote]
# 替换为你的真实订阅链接；若需要解析器转换，将 opt-parser=true
https://example-sub.invalid/subscribe?token=YOUR_TOKEN, tag=主力机场, update-interval=86400, opt-parser=true, enabled=true

[filter_local]
# 1. 局域网与苹果核心服务直连
ip-cidr, 192.168.0.0/16, direct
ip-cidr, 10.0.0.0/8, direct
host-suffix, icloud.com, direct
host-suffix, mzstatic.com, direct

# 2. AI 与开发者核心域名指定走 AI专用 / 节点选择
host-suffix, openai.com, AI专用
host-suffix, chatgpt.com, AI专用
host-suffix, claude.ai, AI专用
host-suffix, anthropic.com, AI专用
host-suffix, github.com, 节点选择

# 3. 国内 IP 兜底直连，其余走主节点选择
geoip, cn, direct
final, 节点选择
```

---

## 四、关于 MitM 与重写（Rewrite）的安全提醒

很多教程一上来就教新手安装 MitM 自签名证书并导入几十条重写脚本，但在实际运维中需要注意：
1. **仅按需启用 MitM**：如果只需要科学上网与精准分流，**完全不需要开启 MitM**，也不需要信任任何本地根证书。
2. **保护金融与支付域名**：即使开启了 MitM，也务必不要把银行、支付、网银域名写入 `[mitm] hostname`，否则会导致证书固定（SSL Pinning）校验失败而无法登录。
3. **控制规则与脚本总量**：iOS NetworkExtension 有严格内存上限，重写与分流规则越精简，后台运行越稳、耗电越低。

---

## 五、Quantumult X 常见报错对照表

| 报错现象 / 日志提示 | 原因分析 | 排查与修复方案 |
| :--- | :--- | :--- |
| 导入订阅后节点列表为空 | 机场返回的是 Clash/Base64 格式，但未开启 `opt-parser=true` 或未配置解析器 | 在 `[general]` 配置 `resource_parser_url`，并在该订阅项打开“资源解析器”后刷新 |
| 策略组下显示“无可用节点” | `server-tag-regex` 正则表达式与机场节点命名不匹配 | 查看导入后的实际节点名（如机场用 `HONGKONG` 而非 `香港`），同步修改正则 |
| 更新订阅报错 `Resource update failed` | 订阅域名被本地干扰，或当前正处于断网的无效节点下 | 临时长按风车切到直连试一次；若直连被墙则切回可用节点后重试，详见 [订阅更新失败排查指南](/articles/airport-subscription-update-failed/) |
| 部分节点显示不支持或无法连接 | 机场启用了新版协议参数（如特定 Reality/Hysteria2 扩展），本地 QX 版本过旧 | 更新 Quantumult X 到 App Store 最新版，或检查机场是否同时提供 Trojan/SS 节点 |
| 代理开启但所有网页加载转圈 | `[dns]` 填了无法直连的海外 DNS，或误把所有流量指向了无效策略组 | 将 `[dns]` 恢复为 `223.5.5.5` / `119.29.29.29`，通过“网络活动”定位具体卡死的域名 |

---

## 六、参考资料与站内延伸阅读

- **参考依据**：Quantumult X 官方配置示例（`sample.conf`）及资源解析器规范。
- **站内相关文章**：
  - [Shadowrocket使用教程](/articles/shadowrocket-tutorial/)：更轻量、开箱即用的 iOS 代理客户端方案
  - [Stash使用教程](/articles/stash-ios-mac-tutorial/)：原生兼容 Clash/Mihomo 配置文件的 iOS/macOS 客户端
  - [机场连接成功无法上网排查指南](/articles/airport-connected-no-internet/)：深度排查 DNS 与分流环路故障
