---
title: "Shadowrocket使用教程：小火箭安装、订阅导入与分流全攻略｜机场资讯"
h1: "Shadowrocket使用教程"
description: "超详细 Shadowrocket（小火箭）iOS/iPadOS 使用教程，涵盖非国区 App Store 正版安装注意事项、订阅导入与定时更新、路由模式选择、模块化配置、按需连接及常见报错排查。"
answerFirst: "Shadowrocket（小火箭）正确上手只需五步：通过非国区 Apple ID 在 App Store 下载正版客户端、在首页右上角导入机场订阅、将延迟测试方法切换为 CONNECT 真连接测试、把全局路由设为“配置（Config）”实现国内外分流、最后在设置中开启“按需连接”保证锁屏与切网不掉线。"
category: "客户端教程"
tags: ["Shadowrocket教程", "小火箭使用教程", "iOS分流", "按需连接"]
publishedAt: "2026-12-17"
updatedAt: "2026-12-17"
readingMinutes: 11
featured: true
schemaType: "HowTo"
faqs:
  - q: "如何辨别 App Store 里的 Shadowrocket 是不是正版？"
    a: "正版 Shadowrocket 的开发者名称固定为 Shadow Launch Technology Limited，售价通常为 2.99 美元（美区），应用图标为蓝色背景白色小火箭。切勿下载名称相似、免费但内购昂贵的山寨套壳应用。"
  - q: "小火箭的“全局路由”里：配置、代理、直连、场景四个选项分别怎么用？"
    a: "日常 95% 的时间请选择“配置（Config）”，它会严格按照国内外规则分流，国内网站直连、海外走代理；“代理（Proxy）”是强制全局代理，仅用于排查规则是否漏判；“直连（Direct）”用于临时关闭代理；“场景（Scene）”用于针对不同 Wi-Fi 或蜂窝网络自动切换不同配置或节点。"
  - q: "为什么用非国区账号下载完小火箭，切回自己国区 Apple ID 后更新不了？"
    a: "iOS 应用与购买它的 Apple ID 绑定。下载完成后可以安全切回国区账号日常使用，不影响小火箭运行；仅当需要更新小火箭版本时，在 App Store 重新登录当初购买它的外区账号点一次更新即可，切记永远只在 App Store 内切换，不要在系统“设置 -> iCloud”中登录他人账号。"
relatedSlugs: ["shadowrocket-airport-recommendation", "stash-ios-mac-tutorial", "quantumult-x-tutorial", "airport-subscription-update-failed"]
---

## 一、Shadowrocket 简介与安装前安全须知

**Shadowrocket（小火箭）** 是 iOS、iPadOS 以及 Apple Silicon Mac 上最经典、兼容性极广的网络代理客户端，完整支持 Shadowsocks（含 AEAD / 2022）、VMess、VLESS（含 Reality / Vision）、Trojan、Hysteria2、TUIC、AnyTLS 等主流协议。

在下载安装前，请务必牢记三条账号安全底线：
1. **只在 App Store 内切换外区 Apple ID**：打开 App Store -> 右上角头像 -> 拉到底部点“退出登录” -> 登录美区/港区等非国区 Apple ID。**绝对不要**在 iPhone 系统“设置 -> 顶部 Apple ID（iCloud）”里登录任何共享或陌生账号，否则存在设备被锁风险。
2. **核对开发者信息**：搜索 `Shadowrocket`，认准开发者 **Shadow Launch Technology Limited**，避免误下高仿山寨软件。
3. **准备好机场订阅链接**：客户端本身不含节点，你需要先从已购服务商（例如本站 [品牌核验目录](/brands/) 中的 [光年梯](/brands/guangnianti/)、[极连云](/brands/jilianyun/)、[边缘节点](/brands/bianyuanjiedian/)、[快狸](/brands/kuaili/)、[速界](/brands/sujie/)、[可信云](/brands/kexinyun/)）后台复制订阅 URL。

---

## 二、分步骤操作清单：小火箭从零配置到稳定联网

### 第 1 步：导入机场订阅
1. 打开 Shadowrocket，点击首页右上角的 **`+`** 号。
2. 第一行 **“类型（Type）”** 点击切换为 **`Subscribe`（订阅）**。
3. 在 **“URL”** 一栏粘贴你的机场订阅地址（占位示例：`https://example-sub.invalid/api/v1/client/subscribe?token=YOUR_TOKEN`）。
4. 在 **“备注（Remark）”** 填写易于识别的名称（如“主力订阅”）。
5. 点击右上角 **“完成”**，小火箭会自动拉取节点列表。若首次允许添加 VPN 配置，点击 **“允许（Allow）”** 并验证 Face ID / 锁屏密码。

### 第 2 步：开启订阅自动更新
机场会不定期维护入口 IP 或新增线路，手动更新很容易忘记：
1. 点击底部导航栏 **“设置（Settings）” -> “订阅（Subscribe）”**。
2. 开启 **“打开时更新”** 与 **“自动后台更新”**。
3. 开启 **“更新时使用节点”**（可选：当你的订阅域名在直连环境下经常被阻断时，开启此项能让小火箭借用当前节点拉取更新）。

### 第 3 步：切换真连接测速并挑选节点
小火箭默认使用 TCP Ping，但 TCP 握手快不代表出口可用。
1. 进入底部 **“设置” -> “延迟测试方法（Delay Test Method）”**，选择 **`CONNECT`**。
2. 返回 **“首页（Home）”**，点击 **“连通性测试（Connectivity Test）”**。
3. 稍等数秒，每个节点右侧会显示绿色毫秒数（如 `86 ms`）或红色 `Timeout`。点击选中一个延迟低、倍率合理的绿色节点（节点左侧出现黄色小圆点即代表选中）。

### 第 4 步：配置全局路由与开启连接
1. 在首页找到 **“全局路由（Global Routing）”**，点击进入并选择 **“配置（Config）”**。
   - **切勿长期选择“代理”**：否则微信、淘宝、高德地图、国内银行 App 全部绕道海外，既耗流量又慢。
2. 打开首页最顶部的总开关，等待状态栏右侧出现 **`VPN`** 图标，即可开始分流上网。

### 第 5 步：配置“按需连接（On Demand）”防止锁屏断流
很多 iPhone 用户反馈“锁屏一会再打开就断网”，这是因为 iOS 休眠机制断开连接后未自动拉起：
1. 进入 **“设置” -> “按需连接（On Demand）”**。
2. 打开 **“按需连接”** 总开关。
3. 若你在公司内网或特定家庭 Wi-Fi 下不需要代理，可在“排除 Wi-Fi SSID”中填入对应网络名；否则留空即可实现蜂窝与 Wi-Fi 无缝自动保活。

### 第 6 步：开启故障转移与自动测速（可选进阶）
如果你不想在某个节点临时波动时手动切换：
1. 进入首页 -> 点击 **“全局路由”** 上方的 **“设置” -> “节点”** 或在订阅分组右侧点感叹号 `i`。
2. 开启 **“故障转移（Failover）”** 或 **“URL 测试（URL Test）”**，小火箭会在当前节点连续超时后自动切换到同订阅内响应最快的健康节点。

---

## 三、实用分流配置与模块化（Module）覆写技巧

小火箭支持两种维护规则的方式：直接编辑主配置文件（`.conf`），或叠加轻量的 **模块（`.sgmodule`）**。推荐使用**精简主配置 + 按需模块**，既能避免触发 iOS NetworkExtension 50MB 内存上限，又方便随时开关某项规则。

### 1. 主配置文件关键段落示例（`default.conf` 优化版）
在底部 **“配置（Config）”** 页，点击当前生效配置文件右侧的 `i` -> **“编辑纯文本”**，核对以下核心参数：

```ini
[General]
bypass-system = true
skip-proxy = 192.168.0.0/16, 10.0.0.0/8, 172.16.0.0/12, localhost, *.local, captive.apple.com, e.crashlytics.com
bypass-tun = 10.0.0.0/8, 100.64.0.0/10, 127.0.0.0/8, 169.254.0.0/16, 172.16.0.0/12, 192.0.0.0/24, 192.168.0.0/16, 224.0.0.0/4, 255.255.255.255/32
dns-server = https://dns.alidns.com/dns-query, https://doh.pub/dns-query
fallback-dns-server = system
ipv6 = false
prefer-ipv6 = false
icmp-auto-reply = true
private-ip-answer = true

[Rule]
# 局域网与常见系统服务直连
IP-CIDR,192.168.0.0/16,DIRECT,no-resolve
IP-CIDR,10.0.0.0/8,DIRECT,no-resolve
DOMAIN-SUFFIX,apple.com,DIRECT
DOMAIN-SUFFIX,icloud.com,DIRECT

# AI 与开发者核心服务走代理
DOMAIN-SUFFIX,openai.com,PROXY
DOMAIN-SUFFIX,chatgpt.com,PROXY
DOMAIN-SUFFIX,claude.ai,PROXY
DOMAIN-SUFFIX,anthropic.com,PROXY
DOMAIN-SUFFIX,github.com,PROXY
DOMAIN-SUFFIX,githubusercontent.com,PROXY

# 国内 IP 直连兜底，其余未命中走代理
GEOIP,CN,DIRECT
FINAL,PROXY
```

### 2. 自定义模块示例（专门隔离特定域名）
进入 **“配置” -> “模块（Module）” -> 右上角 `+` -> 新建本地模块**，例如创建一个 `ai-direct-check.sgmodule` 用于把特定域名强制指向代理或直连，无需反复改动主配置：

```ini
#!name=自定义分流补充模块
#!desc=强制指定开发文档与内网域名路由策略

[Rule]
DOMAIN-SUFFIX,stackoverflow.com,PROXY
DOMAIN-SUFFIX,npmjs.org,PROXY
DOMAIN-SUFFIX,pypi.org,PROXY
DOMAIN-SUFFIX,internal.company.local,DIRECT
```

---

## 四、局域网共享代理（给同 Wi-Fi 的电脑、电视或游戏机用）

有时手头只有 iPhone 装了小火箭，想临时让同一 Wi-Fi 下的 Windows 电脑、Switch 或 Apple TV 共享代理：
1. 进入小火箭 **“设置” -> “代理（Proxy）” -> “代理共享（Proxy Share）”**。
2. 打开 **“启用共享（Enable Share）”**，记录页面显示的本机局域网 IP（例如 `192.168.1.25`）与端口（默认 `1082`）。
3. 在同一 Wi-Fi 下的目标设备网络设置中，手动配置 HTTP 代理服务器为 `192.168.1.25`，端口为 `1082`。
4. **安全提醒**：使用完毕务必关闭“代理共享”，避免在公共 Wi-Fi 下暴露本地代理端口。

---

## 五、Shadowrocket 常见报错对照表

| 报错提示 / 异常情况 | 常见原因 | 对应排查方案 |
| :--- | :--- | :--- |
| 点击连通性测试所有节点都显示 `Timeout` | 手机系统时间不准、机场流量用尽、或测速 URL 被干扰 | 检查“设置 -> 通用 -> 日期与时间”是否开启自动设置；将测速 URL 确认为 `http://www.gstatic.com/generate_204`；详见 [机场节点超时排查指南](/articles/airport-node-timeout-fix/) |
| 添加订阅报错 `Invalid URL` / `解析失败` | 订阅链接包含多余中文、换行符，或被服务端强制输出为非小火箭格式 | 删除前后空格与文字；在机场后台复制“通用订阅”而非纯 Clash YAML；详见 [订阅更新失败排查指南](/articles/airport-subscription-update-failed/) |
| 顶部 `VPN` 图标反复消失重连 | 加载了超大规则集或开启了大量 HTTPS 解密脚本，超出 iOS 50MB 内存上限 | 在“配置”页关闭多余模块，关闭非必要的“HTTPS 解密（MitM）”，换回精简配置 |
| 开启小火箭后苹果 App Store 无法下载应用 | 代理节点 IP 被苹果 CDN 限速，或 `mzstatic.com` / `apple.com` 被误分流到慢速节点 | 在 `[Rule]` 中添加 `DOMAIN-SUFFIX,mzstatic.com,DIRECT` 与 `DOMAIN-SUFFIX,apple.com,DIRECT` |
| 连上代理后国内 App 卡顿、海外也打不开 | 本地 DNS 缓存异常或开启了冲突的其他 VPN/广告拦截描述文件 | 彻底关闭其他 VPN 工具，在“设置 -> 通用 -> VPN 与设备管理”中清理冲突配置，详见 [连接成功无法上网排查指南](/articles/airport-connected-no-internet/) |

---

## 六、日常省电与隐私优化清单

1. **非必要不开启 HTTPS 解密（MitM）**：MitM 会在本地安装自签名根证书并解密重加密流量，既增加电量消耗，也会在配置不当时影响银行、支付类 App 的证书校验。
2. **关闭 IPv6 优先**：在移动蜂窝网络开启 IPv6 但机场落地不支持 IPv6 时，会导致首包等待超时，建议在 `[General]` 中保持 `ipv6 = false`。
3. **定期更新 GeoIP 数据库**：进入 **“设置” -> “GEOIP”** 点击手动更新，确保新增的国内 IP 段能准确直连，避免误耗代理流量。

---

## 七、参考资料与站内延伸阅读

- **参考依据**：Shadowrocket 官方文档（配置语法、模块与按需连接机制）及 Apple iOS NetworkExtension 技术规范。
- **站内相关文章**：
  - [小火箭机场推荐](/articles/shadowrocket-airport-recommendation/)：了解如何筛选最适配 iPhone 5G 与小火箭的机场服务
  - [Stash使用教程](/articles/stash-ios-mac-tutorial/)：适合已有完整 Clash/Mihomo 订阅并希望无缝同步到 iOS 的用户
  - [机场协议百科：主流代理协议对比](/articles/airport-protocols-encyclopedia/)：了解小火箭支持的各类协议在弱网下的表现差异
