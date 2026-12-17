---
title: "机场协议百科：SS、VMess、VLESS Reality、Trojan与Hysteria2全对比｜机场资讯"
h1: "机场协议百科：主流代理协议对比"
description: "硬核代理协议技术百科，系统解析 Shadowsocks (AEAD/2022)、VMess、VLESS + XTLS-Vision + Reality、Trojan、Hysteria2 (QUIC)、TUIC v5 与 AnyTLS 的底层传输机制、抗探测能力、QoS 影响与客户端内核支持矩阵。"
answerFirst: "选择代理协议没有“唯一最强”，只有场景最优解：追求低开销高吞吐且走优质中转专线，选 Shadowsocks 2022 或 Trojan；追求直连环境下极强抗主动探测与免证书伪装，选 VLESS + XTLS-Vision + Reality；面对跨网高丢包弱网环境，选基于 QUIC 的 Hysteria2 或 TUIC v5（前提是当地运营商无严重 UDP QoS）。"
category: "协议百科"
tags: ["代理协议对比", "VLESS Reality", "Hysteria2", "Trojan", "Shadowsocks 2022"]
publishedAt: "2026-12-17"
updatedAt: "2026-12-17"
readingMinutes: 14
featured: true
schemaType: "Article"
faqs:
  - q: "现在买机场，协议是越新越好（比如非 Hysteria2 / VLESS Reality 不买）吗？"
    a: "并非如此。线路质量（入口中转、跨境带宽、落地纯净度）对实际网速的影响通常远大于协议本身。在拥有高质量中转专线的机场上，经典的 Shadowsocks AEAD / 2022 或 Trojan 反而因为加密开销极低、无 UDP QoS 限制而拥有最稳定的低延迟体验；新协议的优势主要体现在直连抗封锁和弱网抗丢包场景。"
  - q: "为什么 Hysteria2 测速能跑满千兆，但在有些地方晚上却直接断流？"
    a: "Hysteria2 底层运行在 UDP（QUIC）之上，并通过激进的拥塞控制算法抵抗丢包。但国内部分省市运营商在晚高峰会对跨境大流量 UDP 实施严格的 QoS 限速甚至直接丢弃 UDP 数据包，同时部分企业/校园网防火墙默认禁用了出站 UDP。因此最佳实践是主备同时保留 TCP 类协议（Trojan/VLESS/SS）与 QUIC 类协议。"
  - q: "VMess 为什么越来越少见了，它是不是已经不安全了？"
    a: "VMess 启用 AEAD 后在加密强度上并不弱，但它强依赖客户端与服务端 UTC 系统时间同步（误差超 90 秒即断流）、协议头开销相对较大，且在主流社区中已被更轻量、无状态、配合 XTLS-Vision/Reality 的 VLESS 逐步取代。"
relatedSlugs: ["clash-meta-mihomo-tutorial", "v2rayn-airport-recommendation", "airport-node-timeout-fix", "clash-airport-recommendation"]
---

## 一、为什么要读懂代理协议：决定速度的 30% 与决定稳定性的 70%

在浏览机场参数或调试 Clash Verge Rev、Shadowrocket、v2rayN、Stash 时，你一定会频繁看到一连串英文缩写：**SS、SS-2022、VMess、VLESS、Reality、Trojan、Hysteria2、TUIC、AnyTLS、Snell**。

很多用户误以为“换个新协议就能让垃圾线路起死回生”，这其实是一种误区。从网络工程角度看：
- **底层线路（入口中转、跨境海缆/专线、落地机房）** 决定了理论带宽上限、物理 RTT 延迟和晚高峰拥塞程度；
- **代理协议（传输层 + 加密伪装层）** 决定了**握手耗时、CPU/电量开销、抗主动探测能力、弱网丢包恢复效率，以及是否容易被企业防火墙或运营商 QoS 误伤**。

理解这些协议的工作原理，能让你在遇到晚高峰卡顿、校园网连不上、手机耗电快或配置内核报错时，一眼选出最匹配当前环境的节点与客户端。

---

## 二、主流代理协议全景对比矩阵

| 协议名称 | 底层传输 | 加密与伪装特征 | 握手开销 | 弱网抗丢包 | UDP QoS 风险 | 核心适用场景 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Shadowsocks (AEAD)** | TCP / UDP | 纯流式 AEAD 加密，无显式 TLS 握手特征 | 极低（1 RTT） | 一般 | 低（TCP 为主） | 中转/专线机场主力协议，极省电高吞吐 |
| **Shadowsocks 2022** | TCP / UDP | 改进型 AEAD + 严格重放防护与低延迟协议头 | 极低 | 一般 | 低 | 现代中转/专线首选，抗重放更强、性能极佳 |
| **VMess (AEAD)** | TCP / WS / gRPC | 自有认证协议头（依赖系统时钟），常套 TLS | 中等 | 一般 | 低 | 传统兼容型机场节点，正逐步向 VLESS 迁移 |
| **Trojan** | TCP + TLS 1.3 | 完整标准 HTTPS/TLS 流量特征，主动探测回落伪装站 | 中等（TLS 握手） | 一般 | 极低 | 企业内网、校园网 443 端口高穿透场景 |
| **VLESS + Vision + Reality** | TCP + TLS 1.3 | 借用真实外部网站公钥完成 TLS 伪装，消除 TLS-in-TLS 特征 | 较快 | 较好 | 极低 | 直连高抗封锁、追求极致隐蔽与低额外开销 |
| **Hysteria2** | UDP (QUIC) | QUIC + Brutal 激进拥塞控制，伪装 HTTP/3 流量 | 极快（0/1 RTT） | **极强** | **高** | 跨网高丢包、移动 5G 弱网、直连大吞吐拉流 |
| **TUIC v5** | UDP (QUIC) | 标准 QUIC 多路复用 + 0-RTT + BBR 拥塞控制 | 极快（0-RTT） | 强 | **高** | 低延迟交互、对标准 BBR 友好度要求高的 UDP 场景 |
| **AnyTLS** | TCP + TLS | 动态填充（Padding）缓解 TLS-in-TLS 包长时序特征 | 中等 | 一般 | 极低 | 针对新一代流量指纹识别的现代 TLS 演进方案 |

---

## 三、八大主流协议深度技术拆解

### 1. Shadowsocks（AEAD 与 Shadowsocks 2022）
- **核心机制**：最早以轻量 SOCKS5 加密转发闻名。早期的流加密（如 RC4、CFB）早已被淘汰，目前机场与客户端广泛使用的是 **AEAD（如 `aes-128-gcm`、`aes-256-gcm`、`chacha20-ietf-poly1305`）** 以及新一代 **Shadowsocks 2022（如 `2022-blake3-aes-128-gcm`）**。
- **优势**：加解密可充分调用现代 CPU（x86 AES-NI 与 ARMv8 加密指令集）硬件加速，**吞吐极高、内存和手机电量消耗最低**。Shadowsocks 2022 进一步修复了旧版协议的重放攻击与包长特征问题。
- **局限**：原生不带 TLS 伪装，在直连公网环境下容易因纯随机熵流量特征被识别；但在**拥有正规入口中转或专线的机场架构中**，它依然是稳定性和性价比最高的主力协议之一。

### 2. Trojan
- **核心机制**：设计哲学非常优雅——“不发明新加密，直接伪装成最普通的 HTTPS 网站”。客户端通过标准 TLS 1.3（通常走 443 端口）连接服务端，首包携带密码哈希；合法请求被转发至目标网络，非法探测请求则被服务端无缝回落（Fallback）到真实的 Nginx/Web 页面。
- **优势**：因为外层就是 100% 标准的 HTTPS 443 流量，在**公司防火墙、酒店 Wi-Fi、校园网**等严格限制非常规端口的环境中穿透率极高。
- **局限**：当代理内部承载 HTTPS 流量时，会产生“TLS 套 TLS（TLS-in-TLS）”的轻微双层加密与包长特征；需要服务端持有并定期维护真实域名与有效 TLS 证书。

### 3. VMess（含 WebSocket / gRPC + TLS）
- **核心机制**：V2Ray 时代的标志性协议，使用 UUID 作为身份认证，内置动态认证机制。早期常搭配 `WebSocket + TLS + CDN` 实现“免直连中转”或救活被封 IP。
- **优势**：生态兼容性极其广泛，几乎从 5 年前的旧版客户端到最新的多核客户端全部支持。
- **局限**：**强依赖客户端与服务端 UTC 时间误差在 90 秒以内**（这也是新手最常踩的 [节点全 Timeout 坑](/articles/airport-node-timeout-fix/)）；相比 VLESS 与 SS-2022，协议开销略高。

### 4. VLESS + XTLS-Vision + Reality（当前 TCP 抗探测标杆）
- **核心机制**：
  - **VLESS**：剥离了 VMess 冗余的内置加密与时间戳强校验，把安全完全交给外层 TLS，结构极其轻盈。
  - **XTLS-Vision**：通过智能流控与数据填充，消除内部 TLS 握手特征，彻底缓解“TLS-in-TLS”指纹识别问题。
  - **Reality**：无需服务端自己购买域名或申请 TLS 证书，直接“借用”目标真实大型网站（如常见 TLS 1.3 + H2 站点）的证书链向探测者回应，仅对持有正确私钥/ShortID 的合法客户端建立加密隧道。
- **优势**：抗主动探测能力处于当前 TCP 协议梯队顶尖水平，无需担心证书过期问题，且在直连线路上表现尤为出色。
- **局限**：客户端配置字段较多（需核对 `public-key`、`short-id`、`sni`、`client-fingerprint`、`flow: xtls-rprx-vision`），停更的旧版 Clash 内核不支持，必须使用 **Mihomo / Xray-core / sing-box / Shadowrocket / Stash**。

### 5. Hysteria2（基于 QUIC 的弱网吞吐怪兽）
- **核心机制**：运行在 **UDP（QUIC）** 之上，外层伪装为标准 HTTP/3 服务，核心特色是内置了激进的 **Brutal 拥塞控制算法**（按设定带宽强行发包并快速重传，而不是像传统 TCP 那样遇到一点丢包就把发送窗口砍半）。
- **优势**：在跨运营商直连、国际出口丢包率高达 5%–15%、或者移动 5G 信号边缘的弱网环境下，TCP 协议可能卡成幻灯片，而 Hysteria2 往往依然能跑出极高的单线程吞吐速度。
- **局限**：
  1. 高度受制于本地运营商的 **UDP QoS 限速策略**（部分地区晚高峰 UDP 会被直接掐断或限速到 1Mbps）；
  2. 激进发包在极少数共享带宽机房可能触发上游限流，且移动端持续满速发包时耗电略高于 TCP。

### 6. TUIC v5
- **核心机制**：同样基于 **UDP（QUIC）**，但设计理念偏向克制与优雅：原生支持真正的 **0-RTT 握手**、QUIC 多路复用（减少队头阻塞）以及标准的 **BBR 拥塞控制**，并在 UDP 转发上支持 `native`（原生 QUIC 数据报）与 `quic` 两种中继模式。
- **优势**：首包响应极快，特别适合频繁建立短连接的网页浏览与轻量实时游戏/语音转发，对机房网络更友好。
- **局限**：与 Hysteria2 相同，在禁 UDP 的校园网/企业网或晚高峰强 UDP QoS 地区会失效。

### 7. AnyTLS 与 Snell（细分生态协议）
- **AnyTLS**：较新的轻量化 TLS 代理协议，通过在连接建立与数据流中引入灵活的 Padding（填充）策略与会话复用，专门针对 TLS-in-TLS 流量分析做防御，目前 Mihomo、sing-box、Shadowrocket 均已快速跟进支持。
- **Snell**：由 Surge 团队设计的轻量高效协议（常见 v4），在中转场景下低延迟表现极佳，主要流行于苹果生态（Surge / Stash / Shadowrocket）以及部分支持的桌面内核。

---

## 四、客户端与内核协议支持矩阵（2026–2027 现状）

选择机场时，一定要核对你的主力客户端内核是否原生支持该机场下发的协议。本站 [品牌核验目录](/brands/) 中的核验品牌（[光年梯](/brands/guangnianti/)、[极连云](/brands/jilianyun/)、[边缘节点](/brands/bianyuanjiedian/)、[快狸](/brands/kuaili/)、[速界](/brands/sujie/)、[可信云](/brands/kexinyun/)）均优先面向主流跨平台客户端适配。

| 客户端 / 核心 | SS / SS-2022 | VMess | Trojan | VLESS Reality | Hysteria2 | TUIC v5 | AnyTLS |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Clash Verge Rev (Mihomo)** | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| **sing-box / SFI / SFA** | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| **v2rayN (Xray + sing-box 双核)** | 支持 | 支持 | 支持 | 支持 | 支持（sing-box） | 支持（sing-box） | 支持（sing-box） |
| **v2rayNG (Android)** | 支持 | 支持 | 支持 | 支持 | 支持（新版组件） | 视内核版本 | 视内核版本 |
| **Shadowrocket (iOS)** | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| **Stash (iOS / macOS)** | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| **Quantumult X (iOS)** | 支持 | 支持 | 支持 | 部分/随版本更新 | 随版本更新 | 随版本更新 | 暂以主流为主 |
| **原版停更 Clash / CFW** | 仅旧 AEAD | 支持 | 支持 | **不支持** | **不支持** | **不支持** | **不支持** |

---

## 五、实用配置示例：在 Mihomo 中识别并区分 TCP 与 QUIC 协议节点

当同一份订阅里同时混合了 TCP 类（Trojan / VLESS / SS）与 UDP/QUIC 类（Hysteria2 / TUIC）节点时，建议用 Mihomo 策略组将它们分开放置——日常办公走稳定的 TCP 组，遇到弱网或需要高吞吐拉流时再一键切到 QUIC 组：

```yaml
# 在 Mihomo 中按协议/线路名称分离 TCP 主力组与 QUIC 弱网组示例
proxy-groups:
  - name: "节点选择"
    type: select
    proxies:
      - "主力TCP优选"
      - "弱网QUIC专用"
      - DIRECT

  - name: "主力TCP优选"
    type: url-test
    use:
      - my_airport
    # 排除名称中包含 Hy2/Hysteria/TUIC 的 UDP 节点，防止晚高峰 UDP QoS 误伤
    exclude-filter: "(?i)(hy2|hysteria|tuic|udp)"
    url: "https://www.gstatic.com/generate_204"
    interval: 300
    tolerance: 50

  - name: "弱网QUIC专用"
    type: url-test
    use:
      - my_airport
    # 仅筛选 Hysteria2 / TUIC 节点，用于高丢包环境
    filter: "(?i)(hy2|hysteria|tuic)"
    url: "https://www.gstatic.com/generate_204"
    interval: 300
    tolerance: 80
```

---

## 六、协议相关的常见误区与故障对照表

| 常见困惑 / 故障现象 | 协议层真相 | 正确应对策略 |
| :--- | :--- | :--- |
| 导入新机场订阅后提示 `unsupported proxy type: vless / hysteria2` | 仍在使用停更的原版 Clash 内核 | 立即迁移至内置 **Mihomo** 的 [Clash Verge Rev](/articles/clash-verge-rev-tutorial/) 或 [Stash](/articles/stash-ios-mac-tutorial/) |
| 同一家机场，Hysteria2 白天跑满 500Mbps，晚上 9 点完全连不上 | 运营商晚高峰触发跨境 UDP QoS 限流 | 切换为同机场的 Trojan / VLESS Reality / SS-2022 等 TCP 节点 |
| 电脑时间慢了 3 分钟，VMess 节点全红超时，SS 节点却正常 | VMess 协议层强依赖客户端与服务端 UTC 时间差不超过 90 秒 | 开启系统自动 NTP 时间同步，详见 [机场节点超时排查指南](/articles/airport-node-timeout-fix/) |
| 校园网 / 公司内网下 SS 节点连不上，Trojan 443 节点秒连 | 企业防火墙白名单仅放行标准 80/443 HTTPS TLS 流量 | 优先选用 443 端口的 Trojan 或 VLESS Reality 节点 |
| 同样速度下，iPhone 连 Hysteria2 比连 Shadowsocks 2022 更耗电 | UDP 激进重传与用户态 QUIC 协议栈的 CPU 唤醒频率高于硬件加速的 TCP SS-2022 | 日常轻度文字/网页优先用 SS-2022 / Trojan，仅在弱网看高清视频时切 Hysteria2 |

---

## 七、参考资料与站内延伸阅读

- **协议标准与开源文档**：RFC 9000（QUIC）、RFC 8446（TLS 1.3）、Shadowsocks 2022 规范、Project X（XTLS-Vision & Reality）、Aperture（Hysteria2）及 MetaCubeX Mihomo 官方文档。
- **站内延伸阅读**：
  - [Clash Meta（Mihomo）配置教程](/articles/clash-meta-mihomo-tutorial/)：在 Mihomo 中精细配置 DNS、Sniffer 与多协议策略组
  - [v2rayN机场推荐与使用教程](/articles/v2rayn-airport-recommendation/)：利用 Xray 与 sing-box 双核通吃全协议
  - [机场节点超时排查指南](/articles/airport-node-timeout-fix/)：按协议与网络层精准定位超时故障
