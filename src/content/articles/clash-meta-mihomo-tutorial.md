---
title: "Clash Meta（Mihomo）配置教程：DNS、Sniffer与规则集实战｜机场资讯"
h1: "Clash Meta（Mihomo）配置教程"
description: "以长期折腾桌面端与软路由代理的老玩家视角，彻底拆解 Clash Meta（现更名 Mihomo）内核的完整 YAML 配置架构，涵盖 Fake-IP 与国内外 DNS 零泄漏分流、Sniffer 域名嗅探、TUN 混合协议栈、MRS 二进制规则集、多机场 proxy-providers 主备容灾与高频报错急救。"
answerFirst: "Mihomo（原 Clash Meta）是当前 Clash 生态的事实标准内核，也是 Clash Verge Rev、FlClash、OpenClash 的底层引擎。写好一套长期免维护的 Mihomo 配置，核心在于抓牢五件事：用 nameserver-policy 配合 respect-rules 实现国内外 DNS 彻底分离、开启 sniffer 还原纯 IP 连接域名、采用 MRS 二进制规则集大幅降低内存占用、用 mixed TUN 堆栈兼顾吞吐与兼容，以及通过 proxy-providers 把主力与备用机场聚合成自动容灾架构。"
category: "客户端教程"
tags: ["Clash Meta", "Mihomo配置", "Fake-IP", "Rule-Providers"]
publishedAt: "2026-12-17"
updatedAt: "2026-12-17"
readingMinutes: 35
featured: false
schemaType: "HowTo"
faqs:
  - q: "Clash Meta 和 Mihomo 是同一个东西吗？"
    a: "是的。原 Clash Meta 项目在后续演进中正式更名为 Mihomo（隶属 MetaCubeX 组织），二者完全一脉相承。目前 Clash Verge Rev、FlClash、Clash Nyanpasu、OpenClash 等主流前端内置的都是 Mihomo 内核。"
  - q: "DNS 模式应该选 fake-ip 还是 redir-host？"
    a: "绝大多数日常用户优先选择 fake-ip。它在本地直接返回一个保留网段（如 198.18.0.1/16）的虚拟 IP，省去本地解析海外域名的等待时间，能彻底防止本地 DNS 泄漏；只有在极少数需要真实 IP 参与特殊路由（如部分企业内网 VPN 叠加或特定 P2P 游戏）时，才需要通过 fake-ip-filter 放行特定域名或切回 redir-host。"
  - q: "MRS 格式规则集和传统 YAML/Text 规则集有什么区别？"
    a: "MRS（Mihomo Rule Set）是 Mihomo 内核专用的二进制编译规则格式。相比传统文本规则，MRS 文件体积小 70% 以上，加载速度极快且内存占用显著降低，非常适合在路由器（OpenWrt）或低内存设备上加载数十万条域名/IP 规则。"
relatedSlugs: ["clash-verge-rev-tutorial", "clash-airport-recommendation", "linux-airport-client-guide", "airport-protocols-encyclopedia"]
---

大多数人用 Clash Verge Rev 或 OpenClash 时，习惯把机场给的订阅链接往里一粘就完事了。平时刷刷网页确实够用，可只要你用得稍微深入一点，迟早会撞上下面这些让人抓狂的小毛病：
- 开着代理刷 B 站、淘宝或者下载国内软件，速度莫名其妙变慢，一查发现国内域名被解析到了海外 CDN 绕了一大圈；
- 开启 TUN 模式后，家里的 NAS、路由器后台（`192.168.1.1`）、局域网打印机失联，微信语音打不通，Windows 任务栏右下角还天天挂着一个“无 Internet 连接”的小地球；
- 用 ChatGPT、Claude、Gemini 或 Codex 写代码，机场自带的规则要么把关键 API 域名漏进了香港，要么把 AI 放进了自动测速组，思考到第 40 秒突然切节点直接断流；
- 手里同时买了一主一备两家机场，想把它们融进同一套配置里实现“主力挂了自动切备用、AI 单独锁美日、香港专供高速浏览”，却不知道怎么写 `proxy-providers` 和正则筛选；
- 需要在 Linux 服务器、树莓派或者 OpenWrt 软路由上无界面裸跑 Mihomo，对着几百行 YAML 报红完全无从下手。

一旦你真正看懂了 **Mihomo（原 Clash Meta）** 这颗内核的底层工作逻辑，上面这些毛病全都能在十分钟内自己动手彻底根治。今天这篇实战教程不搞枯燥的官方文档翻译，我按自己这几年在 Windows、macOS、Linux 和软路由上反复打磨出来的生产级配置，一个模块一个模块拆开讲透，代码全都是实测能直接落地的硬货。

---

## 一、先看懂全局地图：一个数据包在 Mihomo 里怎么走？

很多人改 Mihomo 配置越改越乱，比如明明在 `rules` 里写了国内网站直连，打开却还是很慢；或者改了 `dns` 却发现海外网站依然打不开。根源在于没搞清楚数据包进入 Mihomo 后的**先后处理顺序**。

你可以把 Mihomo 想象成一座高效运转的智能物流分拣中心，每个网络请求进来都要依次经过六道关卡：
1. **入站接收（Inbound）**：流量通过本地混合端口（`mixed-port: 7897`，供系统代理和终端环境变量使用）或者 **TUN 虚拟网卡**（接管整机三层流量）进入 Mihomo。
2. **域名解析（DNS 模块）**：如果请求来的时候是个域名，Mihomo 的内置 DNS 先决定怎么处理它——在 `fake-ip` 模式下，它会毫秒级返回一个 `198.18.x.x` 的假 IP 给操作系统，同时在内存里偷偷记住“这个假 IP 对应哪个真实域名”，压根不等外部 DNS 慢慢查，从而把海外域名解析延迟降到近乎为零，也从根源上掐死了本地 DNS 泄漏。
3. **域名嗅探（Sniffer 模块）**：如果某些软件（比如手机 App、游戏或直连 IP 的工具）不走域名查询，直接拿着目标 IP 往外发包，规则表里的域名规则本来就废了。这时候 `sniffer` 会从 TLS 握手的 SNI 字段或 HTTP 请求头里把真实域名“抠”出来，重新送去匹配规则。
4. **规则匹配（Rules & Rule-Providers）**：Mihomo 拿着真实域名和目标 IP，从上到下逐行扫描 `rules` 列表（包括远程加载的 `.mrs` 二进制规则集），**命中第一条就立刻拍板停止往下看**。所以规则的先后顺序就是生死线。
5. **策略决策（Proxy-Groups）**：规则说“这条流量归 `AI专用` 组管”或者“归 `故障转移` 组管”，策略组再根据类型（手动 `select`、自动测速 `url-test`、主备 `fallback`、负载均衡 `load-balance`）挑出最终执行任务的那一条具体节点。
6. **出站转发（Outbound）**：如果目标走 `DIRECT`，内核才真正用国内 DNS 解析真实 IP 从你家宽带直连出去；如果目标走海外代理节点，Mihomo 直接把域名原封不动装进加密隧道发给海外落地服务器，由海外落地机在当地就近解析真实 IP——既快，又绝对不漏你的国内位置。

看懂了这条流水线，下面每一块 YAML 参数你都不会再死记硬背，一眼就能明白为什么必须这么写。

---

## 二、第 1 步：基础运行参数与底层性能调优

先搭骨架。下面这段基础配置是我自己在桌面端和 Linux 软路由上常年跑的稳定底盘，参数少而精，每一行都有明确用处：

```yaml
# 基础运行参数（Mihomo 稳定通用底盘）
mixed-port: 7897
allow-lan: false
bind-address: "*"
mode: rule
log-level: info
ipv6: false
unified-delay: true
tcp-concurrent: true
find-process-mode: strict
global-client-fingerprint: chrome
keep-alive-idle: 15
keep-alive-interval: 15

# Web 控制台接口（按需开启，务必设置强密码 secret）
external-controller: 127.0.0.1:9090
secret: "请替换为32位随机强密码"

# 持久化用户选择与 Fake-IP 映射，防止重启丢失
profile:
  store-selected: true
  store-fake-ip: true

# 启用高性能 GeoData 匹配
geodata-mode: true
geox-url:
  geoip: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geoip.dat"
  geosite: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geosite.dat"
  mmdb: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/country.mmdb"
```

**老玩家逐行避坑注释**：
- **`mixed-port: 7897`**：一个端口同时吃下 HTTP 和 SOCKS5 协议，不用再分别写 `port` 和 `socks-port`。和 Clash Verge Rev 默认端口保持一致，少记一个数字。
- **`allow-lan: false`**：笔记本出门连公共 Wi-Fi 时必须保持 `false`；只有在家里固定台式机或软路由需要给电视、Switch、WSL2 NAT 共享代理时才改成 `true`。
- **`ipv6: false`**：强烈建议绝大多数桌面用户默认关掉 IPv6。国内家庭宽带普遍带公网 IPv6，但很多机场落地机不支持 IPv6 出站，硬开反而容易触发浏览器先走原生 IPv6 撞墙超时 8 秒再回退 IPv4，甚至发生 IPv6 泄漏导致 Gemini/ChatGPT 识破你的国内位置。
- **`unified-delay: true` + `tcp-concurrent: true`**：前者让延迟测速剥离不同代理协议的握手差异，数字更贴近真实打开网页的体感；后者允许内核对多 IP 域名并发发起 TCP 建连，谁先通就用谁，网页秒开感提升明显。
- **`global-client-fingerprint: chrome`**：给支持 uTLS 的现代协议节点（如 VLESS Reality、Trojan）统一伪装 Chrome 浏览器 TLS 指纹，减少被中间设备识别干扰的概率。
- **`keep-alive-idle: 15` + `keep-alive-interval: 15`**：针对 AI 编程长连接（Codex / Claude Code / AI Studio）非常实用，能帮助维持 TCP 长连接活性，减少被运营商 NAT 网关静默回收的概率。
- **`store-selected: true` + `store-fake-ip: true`**：重启电脑或重载内核后，自动记住你上次手动选中的节点，且保留 Fake-IP 缓存避免已打开的网页和应用瞬间断线。

---

## 三、第 2 步：DNS 架构深潜（彻底根治国内变慢、DNS 泄漏与 Fake-IP 冲突）

实话实说，Mihomo 配置里 **80% 的翻车都出在 `dns` 这一块**。很多人从网上东拼西凑抄了一段 DNS 配置，结果要么国内大站被解析到新加坡 CDN 慢如蜗牛，要么一开代理就 DNS 泄漏，要么启动直接报错 `respect-rules requires proxy-server-nameserver`。

### 1. 先做单选题：`fake-ip` 还是 `redir-host`？
- **`fake-ip`（95% 用户的绝对首选）**：请求发来瞬间返回 `198.18.0.1/16` 虚拟地址，零等待、彻底杜绝本地运营商 DNS 污染和海外域名泄漏，而且几乎不额外消耗路由器算力。它的唯一小代价是极少数老旧软件、局域网设备或 P2P 联机工具不认 `198.18.x.x` 假地址——但这只要用 `fake-ip-filter` 把那几个特定域名放行成真实 IP 就能完美解决。
- **`redir-host`（仅限极少数特殊场景）**：每次请求都老老实实先去查真实 IP 再匹配规则，海外域名解析本身就会多一轮往返耗时，且如果分流 DNS 没写严密极易泄漏。除非你在跑某些极特殊的企业双层 VPN 叠加环境且 `fake-ip-filter` 实在绕不开，否则不要轻易切回 `redir-host`。

### 2. 彻底分清 Mihomo DNS 里的五个核心字段（再也不写混）
很多人把所有 DNS 服务器一股脑全塞进 `nameserver` 里，结果阿里 DNS 和 Cloudflare 1.1.1.1 在里面大乱斗。记住这五个字段各自的分工，逻辑清晰得像白纸：
1. **`default-nameserver`（必须是纯 IP！）**：专门用来解析你下面写的加密 DNS 域名（比如 `dns.alidns.com` 和 `doh.pub` 本身对应的 IP 是多少）。这里**绝对不能写域名**，否则陷入“先有鸡还是先有蛋”的死循环。填 `223.5.5.5` 和 `119.29.29.29` 最稳。
2. **`proxy-server-nameserver`**：专门用来解析**机场订阅节点服务器本身的域名**（比如 `hk01.xxx.com`）。只要你开启了 `respect-rules: true`，Mihomo 就强制要求配这一项——因为连机场节点之前必须先通过国内纯净 DNS 拿到节点入口的真实 IP，绝不能让节点域名反过来走代理去查。
3. **`direct-nameserver`**：专门用于处理已经命中 `DIRECT` 规则的直连域名，填国内大厂 DoH（阿里/腾讯）确保国内网站拿到离你家最近的本地 CDN IP，下载满速。
4. **`nameserver`**：兜底默认解析器。配合下面的 `nameserver-policy`，未明确归类的海外域名可以通过代理走海外纯净加密 DNS。
5. **`nameserver-policy`（灵魂所在）**：按 `rule-set`（MRS 规则集）或域名精确指定不同域名的专属 DNS！国内和私有域名死死交给阿里/腾讯 DoH，海外域名通过 `#节点选择` 走代理发往 Cloudflare `1.1.1.1` 或 Google `8.8.8.8` DoH——**国内外解析井水不犯河水，零污染、零泄漏、国内 CDN 百分百精准**。

### 3. 直接抄作业的生产级 DNS 配置
```yaml
dns:
  enable: true
  listen: 0.0.0.0:1053
  ipv6: false
  respect-rules: true
  enhanced-mode: fake-ip
  fake-ip-range: 198.18.0.1/16
  fake-ip-filter-mode: blacklist
  # 下面这些放行项能一次性治好局域网、NAS、小地球、时间同步、QQ登录与微信语音
  fake-ip-filter:
    - "rule-set:private_domain"
    - "+.lan"
    - "+.local"
    - "+.home.arpa"
    - "time.*.com"
    - "time.*.gov"
    - "time.*.edu.cn"
    - "ntp.*.com"
    - "+.ntp.org"
    - "+.msftconnecttest.com"
    - "+.msftncsi.com"
    - "localhost.ptlogin2.qq.com"
    - "localhost.sec.qq.com"
    - "+.stun.*.*"
    - "+.stun.*.*.*"
    - "+.stun.*.*.*.*"
    - "+.stun.*.*.*.*.*"
    - "lens.l.google.com"
    - "+.xboxlive.com"
    - "proxy.golang.org"
  # 必须纯 IP，仅用于解析下方 DoH 服务器域名本身
  default-nameserver:
    - 223.5.5.5
    - 119.29.29.29
  # 专门解析机场节点域名，防止开启 respect-rules 后死循环
  proxy-server-nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query
  # 直连域名专用国内加密 DNS，保障国内网站拿到最优本地 CDN
  direct-nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query
  # 默认海外 DNS（跟随规则经代理出站）
  nameserver:
    - "https://1.1.1.1/dns-query#节点选择"
    - "https://8.8.8.8/dns-query#节点选择"
  # 精细分流策略：国内外域名彻底隔离解析
  nameserver-policy:
    "rule-set:cn_domain,private_domain":
      - https://dns.alidns.com/dns-query
      - https://doh.pub/dns-query
    "rule-set:geolocation-!cn":
      - "https://1.1.1.1/dns-query#节点选择"
      - "https://8.8.8.8/dns-query#节点选择"
```

> **防错提醒**：上面写着的 `#节点选择` 必须和你后面 `proxy-groups` 里定义的主代理组名字一字不差（包括大小写和 Emoji），否则预检时会报 `proxy group not found`。

---

## 四、第 3 步：Sniffer 域名嗅探与 TUN 虚拟网卡协议栈选型

DNS 配严实后，紧接着配好 `sniffer` 和 `tun`，你的桌面开发机、终端 CLI 和软路由就能真正实现“全流量精准无感接管”。

### 1. Sniffer 域名嗅探：救回“纯 IP 连接”的域名分流
很多时候你明明在规则里写了某个域名走代理或直连，可软件（比如某些手机 App、Electron 客户端或者用了缓存 IP 的程序）压根没发 DNS 请求，直接拿目标 IP 建连。不开 `sniffer` 的话，Mihomo 根本不知道这个 IP 对应什么域名，域名规则全部跳过，直接掉进最底下的 `MATCH` 兜底规则。

开启 `sniffer` 后，Mihomo 会在握手瞬间从 TLS ClientHello 的 SNI 字段、HTTP 的 Host 头以及 QUIC 包里还原出真实域名，再送回规则引擎精准分流：

```yaml
sniffer:
  enable: true
  force-dns-mapping: true
  parse-pure-ip: true
  override-destination: false
  sniff:
    HTTP:
      ports: [80, 8080-8880]
      override-destination: true
    TLS:
      ports: [443, 8443]
    QUIC:
      ports: [443, 8443]
  skip-domain:
    - "Mijia Cloud"
    - "+.push.apple.com"
    - "+.oray.com"
    - "+.orayimg.com"
```

**两个关键参数别瞎改**：
- **`override-destination: false`（全局保持 `false`，仅 HTTP 设 `true`）**：如果你全局把 `override-destination` 改成 `true`，有些做端口转发、非标 TLS 证书或者 CDN 优选 IP 的场景会被强行覆盖目标地址导致连接异常；保持全局 `false` 只用嗅探结果参与规则匹配是最稳妥的做法。
- **`skip-domain`**：米家云（`Mijia Cloud`）、苹果推送（`+.push.apple.com`）和向日葵远程（`+.oray.com`）这类使用自定义协议或双向证书校验的服务，放进跳过嗅探名单里，能彻底避免智能家居离线或手机收不到推送的怪毛病。

### 2. TUN 虚拟网卡与三大协议栈（`system` / `gvisor` / `mixed`）对比
TUN 模式会在操作系统底层创建一张虚拟网卡，把整机所有进程（终端 `git`/`curl`/`codex`、IDE、Docker、游戏）的三层数据包全部吸进 Mihomo。选对 `stack`（网络协议栈）非常关键：
- **`system`**：直接借用操作系统原生 TCP/IP 协议栈，吞吐量最高、CPU 和内存开销最低；但在极少数精简版 Windows 或装了强干预型安全软件的电脑上，偶尔会出现兼容蓝屏或 UDP 丢包。
- **`gvisor`**：Google 开源的纯用户态网络协议栈，完全不依赖宿主机底层怪癖，兼容性拉满；缺点是在千兆满速下载或高并发 BT/PT 时，CPU 和内存占用会比 `system` 高一截。
- **`mixed`（95% 用户的默认最优解）**：取长补短的混合栈——TCP 流量走原生 `system` 保证满速低延迟，UDP 流量走用户态 `gvisor` 保证高兼容性，平时闭眼选 `mixed` 就对了。

```yaml
tun:
  enable: true
  stack: mixed
  auto-route: true
  auto-redirect: true        # Linux / OpenWrt 下自动利用 nftables 提速，Windows/macOS 会自动忽略
  auto-detect-interface: true
  strict-route: true
  dns-hijack:
    - "any:53"
    - "tcp://any:53"
  # 坚决排除局域网私有网段，保住路由器后台、NAS、公司内网与本机调试服务
  route-exclude-address:
    - 192.168.0.0/16
    - 10.0.0.0/8
    - 172.16.0.0/12
    - fc00::/7
```

**小贴士**：`dns-hijack` 里同时写 `"any:53"` 和 `"tcp://any:53"`，可以把系统里某些顽固软件（比如写死 `8.8.8.8:53` 的客户端或游戏）发出的明文 DNS 请求一把劫持回 Mihomo 的内置 DNS，彻底堵死明文 DNS 泄漏。

### 3. 顺手了解：Mihomo 对现代代理协议的支持与选线小细节
很多人之所以从老版原核坚定迁到 Mihomo，很大一部分原因就是它原生通吃目前市面上全部主流新协议——包括 **Shadowsocks 2022、Trojan、VLESS Reality、Hysteria2、TUIC、WireGuard** 等等，导入像光年梯、极连云、快狸、速界这类现代机场订阅时，几乎不会出现“内核不认识该节点协议直接报错”的尴尬。

在实际挑选和测速节点时，记住一个小经验就行：**TCP 系协议（Trojan / VLESS Reality / SS）在公司内网、高校校园网和严格限速 UDP 的宽带下兼容性最稳，适合用来跑 AI 编程长连接和日常主力；而基于 UDP 的 Hysteria2 / TUIC 在晚高峰丢包严重的弱网环境下抗丢包提速效果突出，适合拿来救场看视频或拉大文件。** 你的 Mihomo 配置把这两类节点都装进对应的策略组里，平时用稳健的 TCP 节点当底盘，遇到特殊弱网环境随时切过去，进退自如。

---

## 五、第 4 步：MRS 二进制规则集（Rule-Providers）与规则排序铁律

早年玩 Clash 的老玩家都经历过“打开一个 YAML 文件发现足足有三万行域名规则，路由器内存瞬间飙红、启动一次卡半分钟”的痛苦。现在用 Mihomo，千万别再往 `rules:` 里硬塞几万行文本规则了——直接上 **MRS（Mihomo Rule Set）二进制规则集**！

MRS 是 MetaCubeX 官方预先把域名和 IP 段编译好的紧凑二进制文件：
- **体积小 70% 以上**，下载更新秒完成；
- **加载极快且内存占用砍半**，哪怕是只有 256MB 内存的老路由器，同时挂十几个大型 MRS 规则集依然轻快如飞；
- **配合 YAML 锚点（Anchor）**，十几行配置就能把全球数十万条域名和 IP 归类得清清楚楚。

### 1. 生产级 `rule-providers` 与 `rules` 模板
```yaml
# 定义 YAML 锚点，避免下面每个规则集重复写一堆相同参数
rule-anchor:
  ip: &ip { type: http, interval: 86400, behavior: ipcidr, format: mrs }
  domain: &domain { type: http, interval: 86400, behavior: domain, format: mrs }

rule-providers:
  private_domain:
    <<: *domain
    url: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/private.mrs"
  cn_domain:
    <<: *domain
    url: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/cn.mrs"
  geolocation-!cn:
    <<: *domain
    url: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/geolocation-!cn.mrs"
  openai_domain:
    <<: *domain
    url: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/openai.mrs"
  anthropic_domain:
    <<: *domain
    url: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/anthropic.mrs"
  google_gemini_domain:
    <<: *domain
    url: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/google-gemini.mrs"
  github_domain:
    <<: *domain
    url: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/github.mrs"
  cn_ip:
    <<: *ip
    url: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geoip/cn.mrs"
  private_ip:
    <<: *ip
    url: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geoip/private.mrs"

rules:
  # 第一梯队：局域网、本地回环与私有域名最高优先级直连
  - RULE-SET,private_domain,DIRECT
  - RULE-SET,private_ip,DIRECT,no-resolve

  # 第二梯队：可选，若发现 Gemini/YouTube 网页卡顿，取消下方注释强制 QUIC 回退 TCP
  # - AND,((NETWORK,UDP),(DST-PORT,443),(DOMAIN-SUFFIX,google.com)),REJECT
  # - AND,((NETWORK,UDP),(DST-PORT,443),(DOMAIN-SUFFIX,googleapis.com)),REJECT

  # 第三梯队：三大 AI 平台与开发工具独立锁死在非香港手动组（严防分流撕裂）
  - RULE-SET,openai_domain,AI专用
  - RULE-SET,anthropic_domain,AI专用
  - RULE-SET,google_gemini_domain,AI专用
  - DOMAIN-SUFFIX,aistudio.google.com,AI专用
  - DOMAIN-SUFFIX,generativelanguage.googleapis.com,AI专用
  - DOMAIN-SUFFIX,clients6.google.com,AI专用
  - DOMAIN-SUFFIX,cursor.sh,AI专用
  - DOMAIN-SUFFIX,cursor.com,AI专用
  - RULE-SET,github_domain,AI专用

  # 第四梯队：明确国内大站直连，明确海外站点走主代理组
  - RULE-SET,cn_domain,DIRECT
  - RULE-SET,geolocation-!cn,节点选择

  # 第五梯队：国内 IP 兜底直连（务必加 no-resolve！）
  - RULE-SET,cn_ip,DIRECT,no-resolve

  # 第六梯队：所有未命中名单的漏网流量统一走主代理组（白名单思路，防新海外小站打不开）
  - MATCH,节点选择
```

### 2. 为什么所有 IP 类规则末尾必须加 `no-resolve`？
这是新手最容易漏掉却极其重要的一笔。Mihomo 匹配规则是从上往下跑的：当一个未知海外域名一路没命中前面的域名规则，走到 `RULE-SET,cn_ip,DIRECT` 这一行时：
- **如果你没写 `no-resolve`**：Mihomo 为了判断这个域名对应的 IP 是不是中国 IP，会被迫**在本地提前发起一次 DNS 解析**！这不仅平白无故拖慢建连速度，还会把海外域名送给本地 DNS 查询，直接引发 DNS 泄漏；
- **加上 `no-resolve` 之后**：这一行规则只对原本就是纯 IP 的连接生效，遇到域名直接跳过交给后面的 `MATCH,节点选择`，把域名原封不动打包送到海外落地服务器去解析。速度又快，又绝对安全。

### 3. 白名单分流 vs 黑名单分流：为什么日常首选白名单？
上面模板里最后一行写的是 `MATCH,节点选择`，这就是圈内常说的**白名单模式（国内直连，其余全部走代理）**；反过来如果最后一行写 `MATCH,DIRECT`，就是**黑名单模式（只把明确列在名单里的海外网站走代理，其余默认直连）**。

这两种模式我都长期跑过，给你说句大实话：
- **白名单模式（90% 用户的最佳选择）**：只要 `cn_domain` 和 `cn_ip` 两个官方 MRS 规则集按天自动更新，国内 99.9% 的网站、App 和网盘都能稳稳直连，既不费流量也不拖慢速度；与此同时，每当外面冒出一个全新的小众 AI 工具站、冷门学术论文库或者刚注册的海外 API 域名，你根本不用手动往规则表里一条条补域名，直接就能丝滑打开。
- **黑名单模式（仅适合流量极度紧张或纯国内为主的环境）**：如果你买的是极小流量包、或者电脑上跑着大量未收录在 `cn_domain` 里的冷门国内企业私有域名，怕不小心偷跑代理流量，才考虑用黑名单兜底；但代价是经常要自己手动往规则里加新遇到的海外域名。

### 4. Mihomo 独门绝技：组合逻辑规则（`AND` / `OR` / `NOT`）与按进程分流
相比早已停更的原版 Clash，Mihomo 在规则表达式上强大得多，日常最实用的有三招：
1. **用 `AND` 精准点杀 Google QUIC（UDP 443），绝不误伤其他语音和游戏**：很多人为了治 Gemini 和 YouTube 网页端卡顿，直接把整机所有 UDP 443 全 `REJECT` 了，结果连带着某些需要 UDP 的视频会议和语音软件变卡。在 Mihomo 里用 `AND,((NETWORK,UDP),(DST-PORT,443),(DOMAIN-SUFFIX,google.com)),REJECT`，就能做到只逼 Google 回退 TCP/TLS 1.3，其他软件的 UDP 通道纹丝不动。
2. **用 `PROCESS-NAME` 堵住流量黑洞**：国内百度网盘、迅雷、阿里云盘、甚至某些游戏下载器偶尔会连海外统计或分发节点偷跑机场流量。只要在 `rules` 靠前位置加上 `- PROCESS-NAME,BaiduNetdisk.exe,DIRECT` 或 `- PROCESS-NAME,Thunder.exe,DIRECT`（macOS 填进程原名，可在连接面板直接复制），不管它访问什么域名统统走本地宽带直连。
3. **用 `DST-PORT` 与 `IN-TYPE` 做精细隔离**：比如把某些只需要直连的本地局域网端口、或者开发调试用的特定端口直接放行，避免影响本机微服务联调。

---

## 六、第 5 步：多机场聚合与高阶策略组实战（6 家自有品牌 1→6 搭配 + 完整 YAML）

理解完底层参数后，Mihomo 最爽的高阶玩法来了：**用 `proxy-providers` 把你手里的主力机场和备用机场融进同一套 YAML 里**！

先看懂四种核心策略组的脾气，别把它们用反了：

| 策略组类型 | 工作原理 | 最佳适用场景 | 老手避坑提醒 |
| :--- | :--- | :--- | :--- |
| **`select`** | 手动点选固定节点或子策略组 | 主入口 `节点选择`、`AI专用`（ChatGPT/Claude/Gemini）、银行/账号敏感业务 | **AI 和需要固定登录态的服务必须用 `select`**，绝不能自动乱跳 |
| **`url-test`** | 定时向测速地址发请求，自动切到延迟最低的节点 | 同地区高速浏览（如 `香港自动`、`日本自动`） | 务必加上 **`tolerance: 50`**（毫秒），否则延迟波动 5ms 就切节点，体验极差 |
| **`fallback`** | 严格按列表顺序排位：老大活着永远用老大，老大挂了才自动切老二顶上 | **主力机场 + 备用机场自动容灾** | 把主力放第一位、备用放第二位，平时 100% 不偷跑备用流量 |
| **`load-balance`** | 按哈希把并发连接分摊到多条节点上 | 极少数大并发多线程下载、无状态爬虫 | **严禁用于 AI、网银和登录态网站**，否则一秒多地 IP 登录直接触发风控 |

### 1. 给 Mihomo 配什么样的订阅源？6 家自有品牌 1→6 真实选型
写 `proxy-providers` 最舒服的一点，是你的主配置模板可以长年不变、甚至放进私有 Git 仓库备份，只需要往里面填标准 Clash/Mihomo 订阅链接即可。按本站核验的 1→6 真实排位，这 6 家自有品牌怎么往 Mihomo 里搭最划算：

1. **[光年梯](/brands/guangnianti/)**（排第 1｜优惠码 `GNT80`｜官网直达：[https://gnt001.gntvipaff.cc/#/?code=3Nq3FpHu](https://gnt001.gntvipaff.cc/#/?code=3Nq3FpHu)）
   - **架构角色：核心主力（放 `fallback` 第一顺位）**。稳、线路顺、速度快、客服处理快，下发的节点命名规范清晰，非常方便用正则自动分出香港、日本、美国、新加坡子组。
   - **怎么买值**：试水选 **基础 ¥18/120G**；长期主力直接上 **¥89/年（每月 50G）**；如果你打算拿它当不限时永久底盘或 AI 专属线路，**¥89/200G 不限时流量包** 闭眼冲。
2. **[极连云](/brands/jilianyun/)**（排第 2｜优惠码 `JLY888`｜官网直达：[https://haozevpn02.jlyvipaff.com/#/?code=6aTAi9bW](https://haozevpn02.jlyvipaff.com/#/?code=6aTAi9bW)）
   - **架构角色：高负载主力或一号容灾备胎（放 `fallback` 第二顺位）**。高负载稳速、线路顺、客服快，平时拉大镜像、看 4K 视频或者在主力入口临时维护时无缝顶上，稳得让人放心。
   - **怎么买值**：入门 **基础 ¥18/100G**；长期首选 **¥96/年（每月 60G）**；软路由全屋大流量用户直接看 **500G ¥60** 或 **1T ¥122**。
3. **[快狸](/brands/kuaili/)**（排第 3｜优惠码 `kl888`｜官网直达：[https://aolaiyun01.kuailiaff.com/#/?code=AFR8PsiY](https://aolaiyun01.kuailiaff.com/#/?code=AFR8PsiY)）
   - **架构角色：高性价比中大流量补充源**。**¥15/50G 起**，中度影音和学生党可选 **灵狸 ¥35/250G**，挂进 `proxy-providers` 做影音分流池很划算。
4. **[速界](/brands/sujie/)**（排第 4｜优惠码 `sujie888`｜官网直达：[https://pygllc.speedworldaff.cc/#/?code=7s0EsI7w](https://pygllc.speedworldaff.cc/#/?code=7s0EsI7w)）
   - **架构角色：灵活月付补充源**。**¥15/50G 起**，主力 **极速 ¥25/130G**，适合习惯按月按需插拔订阅的用户。
5. **[边缘节点](/brands/bianyuanjiedian/)**（排第 5｜优惠码 `xk808`｜官网直达：[https://wep.edgenovaaff.com/#/?code=4wmwcLDL](https://wep.edgenovaaff.com/#/?code=4wmwcLDL)）
   - **架构角色：独立上游冷备源**。**¥25/100G** 透明直白，适合多挂一家不同上游的冷备节点防单点波动。
6. **[可信云](/brands/kexinyun/)**（排第 6｜优惠码 `kxy80`｜官网直达：[https://everett7623.kosingaff.com//#/?code=4PQnpXx6](https://everett7623.kosingaff.com//#/?code=4PQnpXx6)）
   - **架构角色：低门槛试水或超大流量家庭池**。起步 **¥15/60G**，软路由多设备重度消耗可直接配 **旗舰 ¥200/1.2T**。

### 2. 直接抄作业：“光年梯 + 极连云”双机场自动容灾 + AI 自动剔除香港模板
把下面这段接在你的基础配置后面，填入你自己买好的两家订阅链接，Mihomo 会自动定时更新节点、自动剔除“剩余流量/到期时间”这类伪信息节点、自动把香港踢出 `AI专用` 组，同时实现主力挂了秒切备用：

```yaml
# 外部机场订阅集（把两家订阅地址替换为你自己的真实 Clash 订阅链接）
proxy-providers:
  guangnianti:
    type: http
    url: "替换为你的光年梯Clash订阅链接"
    interval: 86400
    path: ./providers/guangnianti.yaml
    health-check:
      enable: true
      url: https://www.gstatic.com/generate_204
      interval: 300
    override:
      additional-prefix: "[光年梯] "

  jilianyun:
    type: http
    url: "替换为你的极连云Clash订阅链接"
    interval: 86400
    path: ./providers/jilianyun.yaml
    health-check:
      enable: true
      url: https://www.gstatic.com/generate_204
      interval: 300
    override:
      additional-prefix: "[极连云] "

proxy-groups:
  # 1. 日常总入口：默认走双机场自动容灾，也可以随时手动切地区组
  - name: 节点选择
    type: select
    proxies:
      - 双机场容灾
      - 光年梯-自动优选
      - 极连云-自动优选
      - 香港高速
      - 日本低延迟
      - 美国节点
      - DIRECT

  # 2. AI 专属手动锁死组：自动把香港和信息提示行全部踢出去，只留合规节点
  - name: AI专用
    type: select
    include-all-providers: true
    exclude-filter: "(?i)香港|HK|Hong|剩余|流量|到期|官网|套餐|Traffic|Expire"

  # 3. 核心容灾组：平时只跑光年梯，光年梯万一临时波动立刻无感切极连云
  - name: 双机场容灾
    type: fallback
    url: https://www.gstatic.com/generate_204
    interval: 180
    proxies:
      - 光年梯-自动优选
      - 极连云-自动优选

  # 4. 光年梯内部优选（tolerance 设 50ms，避免频繁抖动切换）
  - name: 光年梯-自动优选
    type: url-test
    use: [guangnianti]
    exclude-filter: "(?i)剩余|流量|到期|官网|套餐|Traffic|Expire"
    url: https://www.gstatic.com/generate_204
    interval: 300
    tolerance: 50

  # 5. 极连云内部优选
  - name: 极连云-自动优选
    type: url-test
    use: [jilianyun]
    exclude-filter: "(?i)剩余|流量|到期|官网|套餐|Traffic|Expire"
    url: https://www.gstatic.com/generate_204
    interval: 300
    tolerance: 50

  # 6. 按地区聚合的子组（跨两家机场自动按名字归类）
  - name: 香港高速
    type: url-test
    include-all-providers: true
    filter: "(?i)香港|HK|Hong"
    url: https://www.gstatic.com/generate_204
    interval: 300
    tolerance: 50

  - name: 日本低延迟
    type: url-test
    include-all-providers: true
    filter: "(?i)日本|JP|Tokyo|Osaka"
    url: https://www.gstatic.com/generate_204
    interval: 300
    tolerance: 50

  - name: 美国节点
    type: select
    include-all-providers: true
    filter: "(?i)美国|US|America|Los Angeles|San Jose"
```

注意看 `additional-prefix: "[光年梯] "` 这个神级小技巧——两家机场经常都有叫 `香港 01`、`日本 02` 的同名节点，如果不加前缀，合并时直接冲突报错；加上前缀后，面板里清清楚楚显示 `[光年梯] 日本 02` 和 `[极连云] 日本 02`，一眼就能分清当前走的是哪家的线路！

### 3. 高阶玩家的杀手锏：`dialer-proxy` 链式代理（高速中转前置 + 独立干净落地）
如果你重度使用对出口 IP 纯净度有极高洁癖的服务（比如高价值 Claude 付费账号、海外电商运营店铺、或者需要固定静态住宅 IP 的远程办公后台），直连一台海外普通落地机往往晚高峰丢包严重、卡到怀疑人生；而如果直接用 Mihomo 的 **`dialer-proxy`** 字段，就可以把“高速稳定的国内中转机场”和“干净独立的海外静态落地”拼成一条既快又干净的双跳链式隧道！

以前老版 Clash 要写一个特别别扭的 `relay` 策略组，在 Mihomo 里已经彻底淘汰了那种繁琐写法。现在你只需要在你自己的那个落地节点配置下面，多加一行 **`dialer-proxy: 节点选择`**（或者指向专门的前置高速组，比如 `光年梯-自动优选`）：

```yaml
proxies:
  - name: "独享美西住宅落地"
    type: socks5
    server: 198.51.100.10
    port: 10800
    username: "your-user"
    password: "your-password"
    udp: true
    # 核心就这一行：让这条落地节点的流量先走光年梯/极连云的高速跨境隧道，再从独享静态IP出网！
    dialer-proxy: "光年梯-自动优选"
```

加完这一行之后，你再把 `独享美西住宅落地` 放进 `AI专用` 策略组里。以后你访问 Claude 或关键业务时，国内到海外这段最容易拥塞丢包的跨境路程，全由光年梯或极连云的高速稳线扛着，而目标网站最终看到的出口 IP 却是你独享不变的干净静态地址——既拿到了中转线路的低延迟零丢包，又守住了最高级别的账号风控安全，这正是 Mihomo 内核比普通客户端强出一大截的地方。

---

## 七、第 6 步：命令行预检、桌面端落地与 Linux/软路由无界面运维

写完 YAML 千万别直接往生产环境一扔就重启，万一少打了一个空格导致缩进错位，整台软路由或者远程服务器直接断网。

### 1. 必做的上线前语法体检（`-t` 参数）
无论 Windows、macOS 还是 Linux，Mihomo 内核都自带静态配置校验命令：

```bash
mihomo -t -d /etc/mihomo -f /etc/mihomo/config.yaml
```

只要终端最后干干净净打印出 `configuration file /etc/mihomo/config.yaml test is successful`，就证明你的缩进、DNS 策略、策略组引用、正则语法全部过关，可以放心重启加载；如果哪里写错了，它会精确告诉你第几行、哪个字段名不合法，一改即过。

### 2. 这套完整配置怎么放进 Clash Verge Rev 里跑？
如果你在 Windows/macOS 上用 Clash Verge Rev，根本不需要自己敲命令行守护进程：
1. 点左侧 **“订阅（Profiles）”** -> 点击右上角 **“新建（New）”** -> 类型选 **`Local`（本地配置）**，起名叫“我的双机场自建配置”；
2. 右键这张本地配置卡片 -> 点 **“编辑文件”**，把本文第二至第六节拼好的完整 YAML 粘进去保存；
3. 左键单击点亮这张卡片激活即可！以后两家机场的节点会按 `interval: 86400` 每天自动后台拉取更新，你的 DNS、TUN、AI 规则和主备容灾逻辑永远稳如泰山（桌面端完整操作见 [Clash Verge Rev使用教程](/articles/clash-verge-rev-tutorial/)）。

### 3. Linux 服务器与软路由部署的三条安全与运维铁律
在 Ubuntu / Debian / Arch 或 OpenWrt 上裸跑 Mihomo（详细 systemd 编写可参考 [Linux机场客户端指南](/articles/linux-airport-client-guide/)），记住这三条保命红线：
1. **给二进制授予最小必要权限，别总用 root 裸奔**：如果以普通用户身份运行 Mihomo 并开启 TUN 模式，需要用 `setcap` 赋予网卡操作权限：
   ```bash
   sudo setcap cap_net_admin,cap_net_bind_service=+ep /usr/local/bin/mihomo
   ```
2. **保护好 `external-controller` 面板接口，严防公网裸奔**：很多人为了在浏览器里打开 **Zashboard** 或 **Metacubexd** 可视化控制面板，随手把 `external-controller` 改成了 `0.0.0.0:9090` 还没设 `secret` 密码。如果这台机器有公网 IP 或在公司大局域网里，别人扫到 `9090` 端口就能直接把你的机场订阅链接和节点密码全拖走！务必设上 20 位以上随机 `secret`，桌面本机永远只监听 `127.0.0.1:9090`，局域网软路由则用防火墙把 `9090` 端口限制在仅内网段可访问。
3. **首次启动拉不动 GitHub `.mrs` 规则集怎么办？**：纯国内裸机第一次启动时，如果 `raw.githubusercontent.com` 直连不通，会导致 `rule-providers` 下载失败。本文模板里已经刻意换成了 `testingcf.jsdelivr.net` 加速源；如果还是偶尔抽风，先在自己有代理的电脑上把那几个 `.mrs` 文件下好传进 `/etc/mihomo/ruleset/` 目录，或者给 Mihomo 临时挂一条国内能直连的订阅拉完规则缓存，以后每天更新都会自动走代理通道，一劳永逸。

### 4. 用 Zashboard / Metacubexd Web 面板做日常可视化监控与排障
在软路由或 Linux 服务器上无界面运行 Mihomo 时，千万别觉得调节点、查故障就只能黑框敲命令。只要你在配置里开启了 `external-controller` 和 `secret`，在电脑或手机浏览器里打开开源的 **Zashboard** 或 **Metacubexd** 前端页面，填上软路由的内网 IP、端口 `9090` 和你的 `secret` 密码，立刻就能拥有一套比桌面客户端还顺手的实时控制台。

平时维护主要盯紧面板里的四个标签页就够了：
1. **代理（Proxies）**：直观看到光年梯、极连云以及各地区子组的实时延迟、当前 `fallback` 容灾组正在跑哪一家，以及手动点击 `AI专用` 切换固定美/日节点。
2. **连接（Connections）**：全网流量的 X 光透视镜。按“下载流量”倒序排列，一眼就能揪出家里哪台手机或电脑在偷偷走代理下大文件；按域名关键词搜索 `openai`、`google`、`claude`，立刻确认规则命中和代理链有没有分流撕裂；换完节点顺手点一下“断开所有连接”，旧长连接瞬间清干净。
3. **规则（Rules）与规则集（Rule Providers）**：可以看到每个 `.mrs` 二进制规则集里面当前加载了多少条规则、上次自动更新的时间，点一下刷新按钮就能手动强制同步最新规则。
4. **设置与日志（Settings & Logs）**：平时日志保持 `info` 省资源，遇到某个 App 死活打不开时，临时把面板日志切到 `debug` 抓 10 秒实时握手日志，看完立刻切回 `info`；如果怀疑 DNS 缓存串味，点一下面板里的 **“清除 Fake-IP 缓存”** 和 **“重载配置”**，两秒原地满血复活。

### 5. 软路由（OpenWrt）与低内存设备的专项瘦身建议
如果你打算把 Mihomo 装在只有 256MB 或 512MB 内存的 ARM 硬路由 / 旁路由上长期 7×24 小时开机运行，按下面三条做个轻量瘦身，机器跑一年都不会因为内存溢出（OOM）自动重启：
- **全面拥抱 `.mrs` 二进制规则集**：把所有传统 `.yaml` / `.list` 文本规则集全部换成 `.mrs`，仅这一项就能给路由器省下 50% 以上的常驻内存。
- **Linux 环境下坚决打开 `tun.auto-redirect: true`**：它会自动调用内核的 `nftables` 做硬件友好的转发加速，大幅减轻弱鸡路由器 CPU 的软中断压力，千兆宽带跑满速时 CPU 占用能低一大截。
- **合理拉长健康检查间隔与关掉无用日志**：把 `proxy-providers` 里的 `health-check.interval` 从默认 180 秒放宽到 `300` 或 `600` 秒，减少后台无谓的并发探活开销；日志级别设为 `warning` 或 `error`，避免把路由器娇贵的闪存（Flash）写坏。

### 6. 配置上线后的四步闭环验收（用证据确认零泄漏、零绕路）
配置通过 `mihomo -t` 校验并启动之后，别只打开一个百度和 Google 就觉得万事大吉。按我自己的习惯，每次大改完 Mihomo 配置都会花两分钟做四步闭环验收：
1. **验国内 CDN 没走歪**：打开国内测速站点或命令行 `nslookup www.taobao.com`，同时切到 Zashboard / Clash Verge Rev 的“连接”面板看一眼。确认国内大站全部稳稳命中 `DIRECT`，下载能直接跑满你家宽带下行上限，没有任何一条国内视频或网盘流量误闯代理组。
2. **验 DNS 与 IPv6 零泄漏**：在无痕浏览器里访问主流 DNS 泄漏测试页（如 `browserleaks.com/dns`），确认页面列出的解析出口全部是你所选海外节点或 Cloudflare/Google DNS 所在地区，**绝对不能混进你本地电信/联通/移动运营商的国内 DNS 地址**，也不要暴露你家宽带的真实 IPv6。
3. **验 AI 规则零撕裂**：终端敲一遍 `curl -s https://chatgpt.com/cdn-cgi/trace | grep loc=` 和 `generativelanguage.googleapis.com` 探测命令，确认出口稳稳落在你在 `AI专用` 组手动锁定的美/日/新/台节点，连接面板里不存在主站走美国、API 走香港的分裂现象。
4. **验 `fallback` 容灾真能切过去**：在面板里观察 `双机场容灾` 组当前确实跑在第一顺位的光年梯节点上，且极连云的流量统计纹丝不动（证明平时绝不偷跑备用流量）；如果心里想彻底踏实，可以临时手动把主力组切到一条不可达的假节点观察一次健康检查周期，看到它自动无缝跳到极连云顶上再切回正常，心里就彻底有底了。

### 7. 从三年前的老版 Clash 配置迁移到 Mihomo，这五处必须大换血
不少折腾过软路由的老玩家手里还留着以前 Clash for Windows 或原版 Clash 时代的旧模板，直接拿来给 Mihomo 跑虽然勉强能启动，但其实丢掉了新内核大半的精华，还容易埋下隐蔽 Bug。迁移时照着下面五条清一遍：
1. **彻底删掉老式 `fallback` + `fallback-filter` DNS 写法**：老内核当年没有 `nameserver-policy` 和 `respect-rules`，只能靠 `fallback-filter` 猜国内还是国外 IP，经常猜错导致国内网站解析到国外 CDN。在 Mihomo 里直接换成本文第三节的 `respect-rules: true` + `nameserver-policy` 按 MRS 规则集分流，干净利落。
2. **淘汰老旧的 `type: relay` 策略组，全面改用 `dialer-proxy`**：以前想做链式代理要专门建一个 `relay` 组，维护起来极度别扭；Mihomo 直接在节点属性里写一行 `dialer-proxy: "前置组名"`，可读性和灵活性强出十倍。
3. **把几万行内嵌域名和老旧 `GEOIP,CN` 升级为 MRS 二进制规则集**：既省内存又提速，特别是老路由器升级完之后体感流畅度肉眼可见地提升。
4. **补齐 `unified-delay: true` 与 `global-client-fingerprint: chrome`**：老配置里根本没有这两个字段，补上之后不仅测速准了，走 VLESS Reality、Trojan 等现代协议的稳定性也会明显提高。
5. **检查测速 URL 与 `tolerance` 阈值**：老配置里常用的某些第三方测速地址早就失效或被墙了，统一换成 `https://www.gstatic.com/generate_204`，并给每个 `url-test` 组补上 `tolerance: 50`，彻底治好延迟轻微波动就疯狂乱切节点的毛病。

---

## 八、Mihomo 常见配置报错与疑难杂症急救对照表

把下面这 10 个我攒了三年的真实报错坑收藏起来，以后日志一标红，直接按关键词秒定位：

| 日志报错关键词 / 异常症状 | 90% 的真实根因 | 现场最快修复动作 |
| :--- | :--- | :--- |
| **`proxy group [xxx] not found`** | `rules` 或 `nameserver-policy` 里引用的策略组名和 `proxy-groups` 里写的不一致（常差一个空格或 Emoji） | 全文搜索那个策略组名，严格统一大小写、空格与 Emoji 后重跑 `mihomo -t` |
| **`dns.respect-rules requires proxy-server-nameserver`** | 开启了 `respect-rules: true` 但漏写了 `proxy-server-nameserver` | 在 `dns` 区块补上国内可靠 DoH（`dns.alidns.com`、`doh.pub`） |
| **`duplicate proxy name`** | `proxy-providers` 合并两家机场时，两家都有同名节点（如都叫 `香港 01`） | 给每个 `proxy-provider` 加上 `override.additional-prefix` 品牌前缀 |
| **`rule-provider ... download failed`** | 裸机首次启动时 GitHub 直连不通，拉不到 `.mrs` 二进制文件 | 换用 `testingcf.jsdelivr.net` 镜像源，或手动下载 `.mrs` 放入本地缓存目录 |
| **`tun: operation not permitted`** | 进程缺少管理员权限或 Linux 缺少 `CAP_NET_ADMIN` 能力 | 桌面端安装 Service Mode；Linux 对内核执行 `setcap cap_net_admin,cap_net_bind_service=+ep` |
| **`yaml: line XX: did not find expected key`** | YAML 缩进用了 Tab 制表符、冒号后面漏了空格，或者引号没闭合 | **YAML 严禁使用 Tab**，统一用 2 个空格缩进，冒号后必须留 1 个空格 |
| **国内大站变慢、视频加载转圈** | `nameserver-policy` 没把 `cn_domain` 交给国内 DNS，导致国内域名拿到海外 CDN IP | 确认 `direct-nameserver` 和 `cn_domain` 策略均指向阿里/腾讯 DoH，并清理 DNS 缓存 |
| **微信语音打不通、NAS 或路由器后台进不去** | 缺少 `fake-ip-filter` 放行 STUN / 局域网，或 TUN 忘了写 `route-exclude-address` | 照抄本文第三、四节的 `fake-ip-filter` 与私有网段排除列表，重载内核立刻恢复 |
| **节点全绿，但 Chrome 打开海外网页全报超时** | 浏览器开启了自带的“安全 DNS（DoH）”，绕过了 Mihomo 的 Fake-IP 机制 | 进 Chrome/Edge 设置搜“DNS”，关闭“使用安全 DNS”，把解析权交还 Mihomo |
| **AI 聊天或写代码写到一半频频报断流** | AI 域名挂在了 `url-test` 自动测速组里被中途切节点，或者 `tolerance` 太小导致频繁抖动切换 | 把 AI 域名单独划入 `select` 手动锁定组；所有 `url-test` 组补上 `tolerance: 50` |

### 顺手养成的四个长期省心运维习惯
把 Mihomo 配顺之后，其实完全不需要天天折腾。我自己在家里软路由和主力电脑上常年只坚持下面四个小习惯，基本能做到半年甚至一年不用再动一行配置：
1. **稳定版内核优先，别追 Alpha 测试版**：很多发烧友喜欢把内核追到每天构建的 Alpha 分支，结果某天更新完突然引入一个新 Bug 导致 DNS 抽风或 TUN 崩溃。生产环境和主力工作机，认准 MetaCubeX 官方发布的 **Stable 正式版** 就足够了，除非真的需要某个刚合入的新协议特性，否则没必要当小白鼠。
2. **订阅链接和规则模板分离存放，保护好你的 Token**：如果你习惯用 Git 管理自己的 Mihomo 配置文件或者分享给朋友抄作业，千万别把包含真实订阅链接（带个人 Token）的 `config.yaml` 直接推到公开仓库！把 `proxy-providers` 里的订阅地址换成占位符，或者用本机独立的外部文件存放，避免订阅泄露导致流量被人一夜刷干。
3. **改大配置前先存副本、先跑 `mihomo -t`**：尤其在远程 SSH 改软路由配置时，习惯性先 `cp config.yaml config.yaml.bak` 留个底，改完新文件跑通 `mihomo -t` 零报错再重启服务。一旦新配置有任何不顺手，两秒回滚备份，绝不把自己锁在断网的门外。
4. **给主力订阅常备一条独立冷备**：哪怕光年梯平时稳得像水电煤，或者极连云高负载再能打，多一份独立上游的备用订阅放进 `fallback` 第二顺位，平时不花一分钱流量，关键时刻却能保你凌晨发版、开跨国会议或者赶论文绝不掉链子。把这四件事做到位，你这套 Mihomo 配置就真正从“每次坏了到处搜教程救火”进化成了“装好一年基本不用管、换电脑或换路由器直接复制就能跑”的个人底层网络资产。

---

## 九、参考资料与站内延伸阅读

1. **MetaCubeX Mihomo 官方文档（Wiki）**：关于 `dns.respect-rules`、`sniffer`、TUN `mixed/gvisor/system` 协议栈、`rule-providers` MRS 二进制格式及 `proxy-providers` 覆写规范的权威说明。
2. **MetaCubeX `meta-rules-dat` 开源规则库**：每日自动构建的 GeoSite 与 GeoIP `.mrs` 二进制规则集仓库。
3. **站内延伸教程**：
   - 图形客户端手把手装机与 Merge 实战：[Clash Verge Rev使用教程](/articles/clash-verge-rev-tutorial/)
   - 6 家自有核验品牌详细横评与选型：[Clash机场推荐](/articles/clash-airport-recommendation/)
   - Linux 桌面与无界面 systemd 守护进程教程：[Linux机场客户端指南](/articles/linux-airport-client-guide/)
   - 现代代理传输协议深度拆解：[机场协议百科：主流代理协议对比](/articles/airport-protocols-encyclopedia/)
   - AI 专项网络调优与报错急救：[Gemini网络指南](/articles/gemini-network-guide/)、[Codex网络指南](/articles/codex-ai-coding-network/)、[AI工具连接问题排查](/articles/ai-tools-connection-troubleshooting/)
