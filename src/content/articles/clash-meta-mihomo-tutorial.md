---
title: "Clash Meta（Mihomo）配置教程：DNS、Sniffer与规则集实战｜机场资讯"
h1: "Clash Meta（Mihomo）配置教程"
description: "深入讲解 Clash Meta（现更名为 Mihomo）内核的核心 YAML 架构，涵盖 Fake-IP 与 DNS 分流防泄漏、Sniffer 域名嗅探、GeoSite/Rule-Providers 规则集、TUN 堆栈与常见报错排查。"
answerFirst: "Mihomo（原 Clash Meta）是当前 Clash 生态的事实标准内核。一套高可用的 Mihomo 配置必须做好四件事：用 nameserver-policy 实现国内外 DNS 精确分流、开启 sniffer 修复纯 IP 连接分流、采用 rule-providers（MRS 二进制规则集）降低内存占用、以及根据系统选择 mixed 或 gvisor TUN 堆栈。"
category: "客户端教程"
tags: ["Clash Meta", "Mihomo配置", "Fake-IP", "Rule-Providers"]
publishedAt: "2026-12-17"
updatedAt: "2026-12-17"
readingMinutes: 12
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

## 一、为什么必须理解 Mihomo 的底层配置逻辑

很多用户习惯直接导入机场订阅后不再过问内部细节，但只要遇到以下任意一种情况，理解 **Mihomo（原 Clash Meta）** 的配置结构就能立刻省下数小时盲目试错：
- 浏览器访问国内网站变慢，怀疑 DNS 走歪或国内 CDN 被解析到海外节点；
- 开启 TUN 模式后，局域网打印机、NAS、校园网认证页面或微信语音异常；
- 订阅了多家机场（例如在 [光年梯](/brands/guangnianti/)、[极连云](/brands/jilianyun/)、[边缘节点](/brands/bianyuanjiedian/)、[速界](/brands/sujie/) 中做主备组合），想按地区与 AI/流媒体场景做精细化策略分流；
- 需要在 Linux 服务器或软路由上无界面运行 Mihomo 内核。

下面我们按模块拆解一套生产级 Mihomo 配置的完整编写方法。

---

## 二、分步骤操作清单：从零构建一套高可用 Mihomo 配置

### 第 1 步：基础运行参数与端口规划
统一使用 `mixed-port` 同时监听 HTTP 与 SOCKS5 协议，开启 `unified-delay` 让测速结果更贴近真实握手延迟，并启用 `tcp-concurrent` 并发拨号以缩短建连耗时。

```yaml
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

profile:
  store-selected: true
  store-fake-ip: true
```

> **参数说明**：`global-client-fingerprint: chrome` 会为支持 uTLS 的节点统一模拟 Chrome 浏览器 TLS 指纹，减少被中间设备特征识别的概率；`store-selected: true` 确保重启内核后记住你上次手动选择的节点。

### 第 2 步：配置域名嗅探（Sniffer）
在 TUN 模式或部分直接通过 IP 发起连接的客户端中，Mihomo 如果只看到目标 IP，就无法命中基于域名的分流规则。开启 `sniffer` 后，内核会从 TLS ClientHello（SNI）或 HTTP Host 头中还原真实域名，重新进行规则匹配。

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
```

### 第 3 步：配置 DNS 防泄漏与国内外分离解析
DNS 是 Mihomo 配置中最容易踩坑的部分。核心原则有三点：
1. `default-nameserver` 必须填**纯 IP**，专门用于解析下方 DoH/DoT 域名服务器自身的地址。
2. `respect-rules: true` 配合 `proxy-server-nameserver`，确保解析机场节点域名本身时走国内纯净 DNS，避免死循环。
3. 使用 `nameserver-policy` 按 GeoSite 或规则集将国内域名交给阿里/腾讯 DoH，海外域名交给通过代理出站的 Cloudflare/Google DoH。

```yaml
dns:
  enable: true
  listen: 0.0.0.0:1053
  ipv6: false
  respect-rules: true
  enhanced-mode: fake-ip
  fake-ip-range: 198.18.0.1/16
  fake-ip-filter-mode: blacklist
  fake-ip-filter:
    - "+.lan"
    - "+.local"
    - "time.*.com"
    - "+.ntp.org"
    - "+.msftconnecttest.com"
    - "+.msftncsi.com"
    - "localhost.ptlogin2.qq.com"
    - "+.stun.*.*"
    - "+.stun.*.*.*"
  proxy-server-nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query
  default-nameserver:
    - 223.5.5.5
    - 119.29.29.29
  nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query
  nameserver-policy:
    "rule-set:cn_domain,private_domain":
      - https://dns.alidns.com/dns-query
      - https://doh.pub/dns-query
    "rule-set:geolocation-!cn":
      - "https://1.1.1.1/dns-query#节点选择"
      - "https://8.8.8.8/dns-query#节点选择"
```

### 第 4 步：配置 TUN 虚拟网卡与协议栈选择
Mihomo 支持三种 TUN 协议栈：
- **`system`**：依赖操作系统原生网络栈，吞吐最高、CPU 占用低，但极少数 Windows 防火墙环境可能出现兼容问题。
- **`gvisor`**：纯用户态网络栈，兼容性最强、不依赖系统底层特性，但高并发大流量时内存略高。
- **`mixed`**（推荐默认）：TCP 走 `system` 保证吞吐，UDP 走 `gvisor` 保证兼容。

```yaml
tun:
  enable: true
  stack: mixed
  auto-route: true
  auto-redirect: true   # Linux 下可自动利用 nftables 提升转发效率
  auto-detect-interface: true
  strict-route: true
  dns-hijack:
    - "any:53"
    - "tcp://any:53"
  route-exclude-address:
    - 192.168.0.0/16
    - 10.0.0.0/8
    - fc00::/7
```

### 第 5 步：使用 MRS 二进制规则集（Rule-Providers）实现高性能分流
相比把几万行域名直接塞进 `rules`，使用 `rule-providers` 远程拉取编译好的 `.mrs` 文件既清爽又省内存：

```yaml
rule-anchor:
  ip: &ip { type: http, interval: 86400, behavior: ipcidr, format: mrs }
  domain: &domain { type: http, interval: 86400, behavior: domain, format: mrs }

rule-providers:
  private_domain:
    <<: *domain
    url: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/private.mrs"
  cn_domain:
    <<: *domain
    url: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/cn.mrs"
  geolocation-!cn:
    <<: *domain
    url: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/geolocation-!cn.mrs"
  openai_domain:
    <<: *domain
    url: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/openai.mrs"
  cn_ip:
    <<: *ip
    url: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/cn.mrs"

rules:
  - RULE-SET,private_domain,DIRECT
  - RULE-SET,openai_domain,AI专用
  - RULE-SET,cn_domain,DIRECT
  - RULE-SET,geolocation-!cn,节点选择
  - RULE-SET,cn_ip,DIRECT,no-resolve
  - MATCH,节点选择
```

### 第 6 步：命令行预检配置语法
在正式加载或重启服务前，务必使用 Mihomo 内核自带的 `-t` 参数做静态语法与规则校验（Windows/macOS/Linux 通用）：

```bash
mihomo -t -d /path/to/mihomo-config-dir -f /path/to/config.yaml
```

若终端输出 `configuration file ... test is successful`，则表示 YAML 结构、代理组引用、DNS 策略与规则集均无致命错误。

---

## 三、策略组（Proxy-Groups）进阶设计模式

合理组合 `select`、`url-test`、`fallback` 与 `load-balance`，可以让多节点订阅发挥最大价值：

| 策略组类型 | 工作机制 | 适用场景 | 避坑提示 |
| :--- | :--- | :--- | :--- |
| `select` | 手动指定节点或子策略组 | 主入口、AI 专用组、流媒体专用组 | 适合需要固定出口 IP 的场景（如银行、AI 账号） |
| `url-test` | 定时测速并自动切换到延迟最低节点 | 日常高速浏览、自动优选同地区节点 | 务必设置 `tolerance: 50`（毫秒），避免频繁抖动切节点 |
| `fallback` | 按列表顺序优先使用第一个可用节点，失效才顺延 | 主力机场 + 备用机场自动容灾 | 将主力放首位、备用放次位，避免备用流量被无故消耗 |
| `load-balance` | 按哈希将连接分散到多个节点 | 多线程下载、大并发爬虫 | 严禁用于登录态敏感网站，需配置 `strategy: consistent-hashing` |

---

## 四、Mihomo 常见配置报错对照表

| 报错关键词 | 根因分析 | 排查与修复方案 |
| :--- | :--- | :--- |
| `proxy group [xxx] not found` | `rules` 或 `nameserver-policy` 中引用的策略组名与 `proxy-groups` 定义不一致 | 严格核对大小写、空格与 Emoji 字符，确保完全匹配 |
| `dns.respect-rules requires proxy-server-nameserver` | 开启了 `respect-rules: true` 但未指定解析代理服务器域名的 DNS | 在 `dns` 区块补充 `proxy-server-nameserver`（填国内可靠 DoH 或 IP） |
| `rule-provider ... download failed` | 首次启动时 GitHub 直连不通，导致 `.mrs` 规则集无法拉取 | 在规则集 URL 前使用稳定加速源，或先通过临时代理拉取到本地缓存目录 |
| `tun: operation not permitted` | 运行 Mihomo 的进程缺少管理员/root 权限或缺少 `CAP_NET_ADMIN` | Windows/macOS 使用 Service Mode；Linux 为二进制授予 `setcap cap_net_admin,cap_net_bind_service=+ep` |
| 国内 App 偶发提示“无网络连接” | Fake-IP 网段被部分本地软件拒绝，或缺少 `fake-ip-filter` 放行 | 将对应域名加入 `fake-ip-filter`，并确认 `cn_ip` 规则带有 `no-resolve` 标记 |

---

## 五、性能调优与安全建议

1. **善用 `no-resolve` 减少无谓 DNS 查询**：在所有 `IP-CIDR` 与 `GEOIP` / `RULE-SET`（IP 类型）规则末尾加上 `no-resolve`，可以避免 Mihomo 对纯域名规则未命中的请求提前在本地做多余的 DNS 解析。
2. **保护 External Controller 接口**：如果开启了 `external-controller: 127.0.0.1:9090` 供面板（如 Metacubexd、Zashboard）连接，务必同时配置 `secret: "复杂随机密码"`，且非必要不监听 `0.0.0.0`。
3. **分离敏感订阅信息**：在多端同步配置文件时，建议通过 `proxy-providers` 单独存放订阅路径，主配置模板可放心做版本管理而不泄露机场 Token。

---

## 六、参考资料与站内延伸阅读

- **技术规范参考**：MetaCubeX Mihomo 官方 Wiki（DNS、Sniffer、TUN、Rule-Providers 章节）与 `meta-rules-dat` 规则仓库。
- **站内相关文章**：
  - [Clash Verge Rev使用教程](/articles/clash-verge-rev-tutorial/)：在图形界面中通过 Merge 应用本文配置
  - [Linux机场客户端指南](/articles/linux-airport-client-guide/)：在 Linux 环境下以 systemd 守护进程运行 Mihomo
  - [机场协议百科：主流代理协议对比](/articles/airport-protocols-encyclopedia/)：了解 Mihomo 支持的各类底层传输协议差异
