---
title: "Clash Verge Rev使用教程：安装、导入订阅与TUN配置全攻略｜机场资讯"
h1: "Clash Verge Rev使用教程"
description: "保姆级 Clash Verge Rev 使用教程，涵盖 Windows/macOS/Linux 安装要点、Mihomo 内核切换、订阅导入、服务模式与 TUN 虚拟网卡开启、全局覆写分流配置及常见报错排查。"
answerFirst: "Clash Verge Rev 是目前桌面端最活跃的 Clash/Mihomo 图形客户端。正确上手只需四步：安装匹配系统架构的版本并确认内核为 Mihomo、在“订阅”页粘贴机场订阅链接并选中激活、按需开启系统代理或安装服务模式后启用 TUN、最后用规则模式验证国内外分流。"
category: "客户端教程"
tags: ["Clash Verge Rev", "Mihomo", "TUN模式", "桌面代理教程"]
publishedAt: "2026-12-17"
updatedAt: "2026-12-17"
readingMinutes: 11
featured: true
schemaType: "HowTo"
faqs:
  - q: "Clash Verge Rev 的“系统代理”和“TUN 模式”有什么区别，应该开哪一个？"
    a: "系统代理只接管遵循操作系统代理设置的软件（如 Chrome、Edge、Safari 等浏览器），对终端命令（git、curl、pip）、游戏或部分桌面客户端无效；TUN 模式会创建虚拟网卡，接管整机三层网络流量。日常纯网页浏览开系统代理即可，开发者或需要全局接管桌面应用时建议安装服务模式并开启 TUN。"
  - q: "开启 TUN 模式时按钮是灰色的或者提示权限不足怎么办？"
    a: "这是因为没有安装系统服务（Service Mode）。进入 Clash Verge Rev 的“设置” -> “Clash 设置”，点击“服务模式”右侧的盾牌图标完成安装并重启客户端，即可在普通用户权限下正常开关 TUN 模式。"
  - q: "更新订阅后，我自己修改的分流规则被覆盖了怎么解决？"
    a: "不要直接修改订阅生成的配置文件。请使用“订阅”页的“全局扩展配置（Merge）”或右键单条订阅选择“编辑扩展脚本 / 覆写”，这样每次拉取机场最新节点时，你的自定义分流和 DNS 规则都会自动保留并合并生效。"
relatedSlugs: ["clash-airport-recommendation", "clash-meta-mihomo-tutorial", "airport-connected-no-internet", "airport-subscription-update-failed"]
---

## 一、Clash Verge Rev 简介与安装前准备

随着原版 Clash 与 Clash for Windows 停止维护，基于 Tauri（Rust + WebView）构建、默认内置 **Mihomo（原 Clash Meta）** 内核的 **Clash Verge Rev** 成为 Windows、macOS 与 Linux 桌面端的主流选择。它内存占用更低、原生支持 VLESS Reality / Hysteria2 / TUIC / Shadowsocks 2022 等现代协议，并提供了完善的**服务模式（Service Mode）**与**配置覆写（Merge / Script）**机制。

在开始安装前，请先确认以下三项准备：
1. **核对系统架构**：
   - Windows 常规电脑选择 `x64-setup.exe`；ARM 笔记本选择 `arm64-setup.exe`。
   - macOS（M1/M2/M3/M4 芯片）选择 `aarch64.dmg`；旧款 Intel Mac 选择 `x64.dmg`。
   - Linux（Ubuntu/Debian）优先选择 `.deb` 或 `.AppImage`（详见 [Linux机场客户端指南](/articles/linux-airport-client-guide/)）。
2. **退出其他同类代理工具**：安装前请关闭并退出 v2rayN、Shadowrocket 桌面版或其他 VPN 客户端，避免 7897/7890 混合端口冲突与系统代理互相抢占。
3. **准备好标准 Clash 订阅链接**：可从你已购买的服务商（例如本站核验目录中的 [光年梯](/brands/guangnianti/)、[极连云](/brands/jilianyun/)、[边缘节点](/brands/bianyuanjiedian/)、[快狸](/brands/kuaili/)、[速界](/brands/sujie/)、[可信云](/brands/kexinyun/)）后台复制“Clash 订阅地址”。

---

## 二、分步骤操作清单：从零完成配置与联网

### 第 1 步：安装客户端与核对内核版本
- **Windows**：双击安装包完成安装；若弹出 Windows Defender SmartScreen 提示，核对安装包来自官方 GitHub Release 后点击“更多信息 -> 仍要运行”。
- **macOS**：将应用拖入 `Applications` 文件夹。若首次打开提示“已损坏”或“无法验证开发者”，在终端执行 `sudo xattr -r -d com.apple.quarantine "/Applications/Clash Verge.app"` 后重新打开。
- 进入左侧菜单 **“设置” -> “Clash 设置” -> “Clash 内核”**，确认当前选中的是 **Clash Meta（Mihomo）** 最新稳定版（不要切换为旧版停更内核）。

### 第 2 步：导入机场订阅并激活
1. 点击左侧 **“订阅（Profiles）”** 菜单。
2. 在顶部输入框粘贴你的机场订阅 URL（示例占位符：`https://example-sub.invalid/subscribe?token=YOUR_TOKEN`）。
3. 点击右侧 **“导入（Import）”**。导入成功后，下方会出现一张新的配置卡片，显示流量使用情况与过期时间。
4. **单击该卡片使其高亮（出现选中边框）**——仅导入不点击选中，配置不会生效。
5. 建议右键卡片 -> “编辑信息”，将 **“更新间隔（分钟）”** 设为 `1440`（每 24 小时自动同步一次节点变化）。

### 第 3 步：选择代理模式与测试节点
1. 切换到左侧 **“代理（Proxies）”** 页面。
2. 顶部模式选择 **“规则（Rule）”**（国内直连、海外走代理；日常不建议长期开“全局 Global”，否则访问国内网站会绕路变慢）。
3. 在主策略组（通常名为 `节点选择`、`Proxy` 或机场自定义分组）下方，点击右上角闪电图标执行**真连接测速**。
4. 选择延迟稳定（一般香港/新加坡/日本 30–120ms，美国 140–220ms）且倍率合适的节点。

### 第 4 步：开启系统代理或 TUN 模式
- **仅浏览器上网（推荐新手默认方式）**：
  进入左侧 **“设置”** -> 打开 **“系统代理（System Proxy）”** 开关。此时 Chrome、Edge、Safari 等浏览器即刻开始按规则分流。
- **需要接管终端、IDE、桌面 AI 软件或游戏**：
  1. 进入 **“设置” -> “Clash 设置”**，找到 **“服务模式（Service Mode）”**，点击右侧盾牌图标并授予管理员权限完成安装。
  2. 服务安装成功后，图标变为绿色状态；此时返回顶部打开 **“虚拟网卡模式（TUN Mode）”** 开关。
  3. 开启 TUN 后，建议将“系统代理”保持关闭或按需保留（两者同时开启在部分环境下没问题，但纯 TUN 模式更干净，能避免部分软件双重代理）。

### 第 5 步：验证分流与开机自启
1. 打开左侧 **“连接（Connections）”** 面板，分别访问一个国内网站与一个海外网站，观察连接列表中的“规则（Rule）”与“链路（Chains）”列：国内站点应显示 `DIRECT`，海外站点应显示你选中的代理节点。
2. 如需日常无感使用，在 **“设置” -> “系统设置”** 中开启 **“开机自启”** 与 **“静默启动”**。

---

## 三、实用进阶：使用全局扩展配置（Merge）接管 DNS 与自定义分流

直接修改订阅文件会在下次更新订阅时被清空。Clash Verge Rev 提供了 **“全局扩展配置（Merge）”** 功能，可以将你的自定义规则、TUN 参数与 DNS 防泄漏策略无损合并到任何机场订阅中。

操作路径：**“订阅”页 -> 右下角或侧栏找到“全局扩展配置” -> 编辑**，粘贴以下实用 YAML 片段：

```yaml
# Clash Verge Rev 全局扩展配置（Merge）实用模板
dns:
  enable: true
  ipv6: false
  enhanced-mode: fake-ip
  fake-ip-range: 198.18.0.1/16
  fake-ip-filter:
    - "*.lan"
    - "*.local"
    - "localhost.ptlogin2.qq.com"
    - "+.msftconnecttest.com"
    - "+.msftncsi.com"
    - "ntp.*.com"
    - "+.ntp.org"
    - "time.*.com"
    - "+.stun.*.*"
    - "+.stun.*.*.*"
  default-nameserver:
    - 223.5.5.5
    - 119.29.29.29
  nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query
  nameserver-policy:
    "geosite:cn,private":
      - https://dns.alidns.com/dns-query
      - https://doh.pub/dns-query
    "geosite:geolocation-!cn":
      - "https://1.1.1.1/dns-query#节点选择"
      - "https://8.8.8.8/dns-query#节点选择"

tun:
  enable: true
  stack: mixed
  dns-hijack:
    - "any:53"
    - "tcp://any:53"
  auto-route: true
  auto-detect-interface: true

prepend-rules:
  # 强制指定开发与 AI 常用域名走节点选择（策略组名请按你的订阅实际名称调整）
  - DOMAIN-SUFFIX,openai.com,节点选择
  - DOMAIN-SUFFIX,chatgpt.com,节点选择
  - DOMAIN-SUFFIX,claude.ai,节点选择
  - DOMAIN-SUFFIX,anthropic.com,节点选择
  - DOMAIN-SUFFIX,github.com,节点选择
  # 强制公司内网或本地 NAS 直连
  - IP-CIDR,10.0.0.0/8,DIRECT,no-resolve
  - IP-CIDR,192.168.0.0/16,DIRECT,no-resolve
```

> **提示**：上述 `prepend-rules` 中的 `节点选择` 必须与你当前订阅里的实际策略组名称完全一致（例如有的机场叫 `PROXY` 或 `🚀 节点选择`），否则保存时会报策略组不存在错误。如果你希望自动适配不同机场的策略组名，可以使用 **扩展脚本（JavaScript）** 动态读取 `config["proxy-groups"][0].name`。

---

## 四、Clash Verge Rev 常见报错对照表

| 报错信息 / 异常现象 | 触发原因 | 对应解决方法 |
| :--- | :--- | :--- |
| `Failed to fetch profile` / 导入订阅超时 | 订阅域名在直连环境下被屏蔽，或当前系统残留了失效代理 | 先关闭系统代理直连试一次；若仍失败，勾选订阅设置中的“使用系统代理更新”或参考 [订阅更新失败排查指南](/articles/airport-subscription-update-failed/) |
| TUN 开关打开后立即自动弹回关闭 | 未安装 Service Mode，或缺少管理员权限，或与其他 VPN 虚拟网卡冲突 | 安装并重启“服务模式”；在网络适配器中卸载残留的其他 TUN 驱动 |
| 系统代理开启后浏览器报 `ERR_PROXY_CONNECTION_FAILED` | Clash 内核未成功启动（常见于端口 7897 被占用或 YAML 配置报错） | 打开“日志（Logs）”查看红色报错行，修复 Merge 语法或在“设置”中更换混合端口（如改为 `7899`） |
| 节点测速正常，但所有网站打不开 | Fake-IP 缓存污染、浏览器启用了私有 DoH，或防火墙拦截了 `verge-mihomo.exe` | 清除 Fake-IP 缓存、关闭浏览器安全 DNS，详见 [连接成功无法上网排查指南](/articles/airport-connected-no-internet/) |
| 退出软件后电脑完全无法上网 | 异常强制关闭导致 Windows/macOS 系统代理设置未自动还原 | 重新打开 Clash Verge Rev 并手动关闭“系统代理”，或到系统网络设置中手动关闭代理服务器 |
| 节点全部显示 `Timeout` | 本地系统时钟与标准时间偏差过大，或机场套餐已过期 | 校准操作系统 NTP 时间并检查流量余量，详见 [机场节点超时排查指南](/articles/airport-node-timeout-fix/) |

---

## 五、日常运维与安全使用习惯

1. **定期清理连接与日志级别**：日常将日志级别设为 `info` 或 `warning`，排查故障时再临时改为 `debug`，避免大量磁盘 I/O。
2. **谨慎开启“允许局域网连接”**：仅在家庭内网需要给电视、Switch 或手机共享代理时开启；在咖啡厅、机场、酒店等公共 Wi-Fi 下务必关闭，防止同网段陌生设备蹭用代理端口。
3. **保持内核与客户端同步更新**：每隔 1–2 个月检查一次官方 Release 更新，既能获得最新协议支持（如 AnyTLS / Mihomo 性能优化），也能修复已知的 DNS 或路由表 Bug。

---

## 六、参考资料与站内延伸阅读

- **参考依据**：Clash Verge Rev 官方文档（Tauri 架构与 Service Mode 说明）及 MetaCubeX Mihomo 配置规范。
- **站内相关教程**：
  - [Clash机场推荐](/articles/clash-airport-recommendation/)：了解如何筛选原生兼容 Mihomo 的优质订阅
  - [Clash Meta（Mihomo）配置教程](/articles/clash-meta-mihomo-tutorial/)：深入掌握规则集、Sniffer 嗅探与策略组编写
  - [机场连接成功无法上网排查指南](/articles/airport-connected-no-internet/)：系统化解决 Fake-IP 与端口冲突问题
