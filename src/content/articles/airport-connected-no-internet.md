---
title: "机场连接成功无法上网排查指南：DNS、Fake-IP与端口冲突全解｜机场资讯"
h1: "机场连接成功无法上网排查指南"
description: "深度排查机场节点测速正常、代理显示已连接，但浏览器打不开网页（ERR_PROXY_CONNECTION_FAILED / DNS_PROBE_FINISHED）的 7 大核心原因，提供分步修复命令、TUN/DNS 模板与报错对照表。"
answerFirst: "节点测速有绿色延迟、客户端显示已连接却完全无法打开网页，说明机场节点本身是通的，故障出在“本机流量没正确送到代理内核”或“DNS 解析在本地卡死”。按顺序排查：系统代理端口残留与浏览器插件冲突、Fake-IP 缓存污染、浏览器私有安全 DNS（DoH）绕过分流、TUN 路由表冲突以及 IPv6 回退阻塞，95% 的断网问题可在 5 分钟内恢复。"
category: "故障与避坑"
tags: ["连接成功无法上网", "DNS污染", "Fake-IP故障", "ERR_PROXY_CONNECTION_FAILED"]
publishedAt: "2026-12-17"
updatedAt: "2026-12-17"
readingMinutes: 12
featured: false
schemaType: "HowTo"
faqs:
  - q: "浏览器提示 ERR_PROXY_CONNECTION_FAILED，关掉代理后也打不开国内网页怎么办？"
    a: "这是因为代理软件异常退出或端口更换后，Windows/macOS 系统的“手动代理服务器”开关还停留在旧端口（例如 7890 或 10809）上，所有浏览器请求全指向了一个没人监听的空端口。进入系统网络设置关闭“使用代理服务器”，或重新启动客户端再正常关闭系统代理开关即可立刻恢复。"
  - q: "为什么开启代理后，微信和 QQ 能发消息，但 Chrome/Edge 浏览器完全打不开网页？"
    a: "这是典型的“浏览器专属代理接管”或“浏览器安全 DNS（DoH）”冲突。先检查 Chrome/Edge 是否安装了 SwitchyOmega、ZeroOmega 或广告拦截/VPN 扩展覆盖了系统代理；再进入浏览器“设置 -> 隐私和安全 -> 安全 -> 使用安全 DNS”将其关闭，交给代理客户端统一接管 DNS。"
  - q: "开启 Clash/v2rayN 的 TUN 模式后，连接成功却全网断流，关闭 TUN 又恢复正常是什么原因？"
    a: "常见原因有三：一是电脑同时安装了其他 VPN（如公司内网 VPN、WireGuard、游戏加速器）导致多块虚拟网卡抢占默认路由；二是 TUN 堆栈（system）与本地杀毒软件防火墙冲突，切换为 mixed 或 gvisor 即可恢复；三是开启了 strict-route 但宿主机 DNS 配置存在回环。"
relatedSlugs: ["airport-node-timeout-fix", "airport-subscription-update-failed", "clash-verge-rev-tutorial", "clash-meta-mihomo-tutorial"]
---

## 一、故障定性：为什么“节点测速正常”不等于“网页能打开”

在排障逻辑中，**“机场连接成功无法上网”** 与 **“节点全超时”** 是完全不同的两类问题：
- **节点测速有绿色延迟（例如 75ms）**：证明你的代理内核（Mihomo / Xray / sing-box）本身能够顺利连到机场入口并完成跨境握手。
- **浏览器或 App 打不开网页**：证明**流量在从应用程序交到代理内核的半路上丢失了**，或者 **DNS 解析返回了错误/不可达的 IP**。

一条完整的本机请求链路是：
`浏览器/App -> 浏览器扩展/安全DNS -> 操作系统代理或TUN虚拟网卡 -> 本地监听端口 -> 代理内核分流与DNS模块 -> 机场节点`。

只要沿着这条链路从前到后逐环检查，任何疑难杂症都能迅速水落石出。

---

## 二、分步骤排障清单：7 步定位并修复“连上却无网”

### 第 1 步：核对浏览器错误代码，秒分“端口问题”还是“DNS 问题”
打开 Chrome 或 Edge 访问任意海外和国内站点，看清页面底部的灰色错误代码：
- **`ERR_PROXY_CONNECTION_FAILED`**：系统代理指向的端口无人监听（客户端未启动、端口改了、或者内核启动失败崩溃）。
- **`DNS_PROBE_FINISHED_NXDOMAIN` / `ERR_NAME_NOT_RESOLVED`**：本地 DNS 解析完全失败（常见于 Fake-IP 缓存残留、浏览器 DoH 冲突或 `dns` 区块配置了不可达的上游服务器）。
- **`ERR_CONNECTION_RESET` / `ERR_SSL_PROTOCOL_ERROR`**：流量走偏到了直连被拦截、或者触发了本机安全软件 HTTPS 扫描冲突。
- **`ERR_TIMED_OUT`**：规则误判、IPv6 黑洞等待，或选中了实际已失效的假活节点。

### 第 2 步：排查系统代理残留与浏览器代理扩展冲突
1. **检查客户端是否真的开启了接管**：在 Clash Verge Rev / v2rayN 中，仅仅点击“选中节点”并不会接管浏览器流量，必须打开 **“系统代理（System Proxy）”** 或 **“TUN 模式”** 二者之一。
2. **核对监听端口一致性**：
   - Windows 打开 **设置 -> 网络和 Internet -> 代理 -> 手动设置代理**，确认里面显示的端口（例如 `127.0.0.1:7897`）与客户端设置里的混合端口完全一致。
   - 若端口不一致，先关闭系统代理再重新在客户端开启。
3. **禁用浏览器代理插件**：打开 Chrome/Edge 扩展管理页（`chrome://extensions/`），暂时关闭 `Proxy SwitchyOmega`、`ZeroOmega`、免费浏览器 VPN 插件等，因为浏览器扩展的优先级**高于**操作系统代理。

### 第 3 步：关闭浏览器“安全 DNS（DoH）”与系统“私人 DNS”
现代浏览器（Chrome、Edge、Firefox）和手机系统（Android 私人 DNS、iOS iCloud 专用代理）默认可能开启加密 DNS。这会导致浏览器绕过 Clash/v2rayN 的本地 DNS 劫持，直接拿去解析被污染或不支持分流的 IP，从而出现“连着代理却打不开网页”的诡异现象。
- **Chrome / Edge**：设置 -> 隐私和安全 -> 安全 -> 关闭 **“使用安全 DNS”**。
- **Firefox**：设置 -> 隐私与安全 -> 仅在 DNS over HTTPS 中选择 **“关闭”**。
- **Android**：系统设置 -> 网络和互联网 -> 私人 DNS -> 设为 **“关闭”**。
- **iOS**：系统设置 -> Apple ID -> iCloud -> 关闭 **“专用代理（Private Relay）”**。

### 第 4 步：清理 Fake-IP 与系统 DNS 缓存（核心高发根因）
当你开启过 Clash/Mihomo 的 Fake-IP 模式后突然切换代理工具或异常断电，系统 DNS 缓存里可能残留着 `198.18.x.x` 的假 IP，导致新连接全部发往黑洞。
1. **在客户端内清除缓存**：Clash Verge Rev 可在“设置 -> Clash 设置”或面板中清理 `Fake-IP Cache`。
2. **刷新操作系统 DNS 缓存**：
   - **Windows（管理员 PowerShell）**：
     ```powershell
     ipconfig /flushdns
     netsh winsock reset
     ```
     （执行 `winsock reset` 后建议重启电脑以彻底重置套接字栈）
   - **macOS（终端）**：
     ```bash
     sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder
     ```
   - **Linux（systemd-resolved）**：
     ```bash
     sudo resolvectl flush-caches
     ```

### 第 5 步：排查 TUN 虚拟网卡冲突与堆栈切换
如果你开启了 TUN 模式后断网，而仅开系统代理时浏览器正常：
1. **检查多虚拟网卡冲突**：退出所有公司内网 VPN（EasyConnect / FortiClient / Cisco AnyConnect）、Tailscale、ZeroTier 或网游加速器；打开 Windows“网络连接（`ncpa.cpl`）”，确认没有多余的幽灵虚拟网卡抢占默认网关。
2. **切换 TUN 堆栈**：在 Clash Verge Rev / Mihomo 或 v2rayN 的 TUN 设置中，将 `stack` 从 `system` 改为 **`mixed`** 或 **`gvisor`** 后重启内核。
3. **检查 MTU 值**：在 PPPoE 宽带或部分校园网环境下，将 TUN 的 MTU 从 `9000` 调低至 `1500` 或 `1280`，可解决“能 ping 通但网页加载一半卡死”的分片丢包问题。

### 第 6 步：关闭 IPv6 防止双栈超时阻塞
如今国内家庭宽带与 5G 普遍下发了原生 IPv6 地址，但许多机场落地节点或本地 TUN 配置并未完善支持 IPv6。浏览器优先尝试连接 AAAA（IPv6）记录并长时间等待超时，表现为“每个网页都要转圈 20 秒或直接失败”。
- 在代理客户端设置中将 **`ipv6`** 设为 **`false`**（Mihomo 需在根配置与 `dns` 区块同时设 `ipv6: false`；Shadowrocket 在 `[General]` 设 `ipv6 = false`）。

### 第 7 步：用终端验证代理端口是否真实可用（隔离浏览器故障）
打开终端，直接向代理端口发起一次测试请求（以 Mihomo 默认 `7897` 端口为例，v2rayN 默认 HTTP 端口为 `10809`）：

```powershell
# Windows PowerShell（使用 curl.exe 而非 PowerShell 内置别名）
curl.exe -v -x http://127.0.0.1:7897 https://www.gstatic.com/generate_204
```

```bash
# macOS / Linux
curl -v -x http://127.0.0.1:7897 https://www.gstatic.com/generate_204
```

- **如果返回 `HTTP/2 204`**：100% 证明代理内核和机场节点都完全健康！问题严格锁定在 **浏览器代理设置、浏览器扩展、或系统 TUN 路由**。
- **如果返回 `Failed to connect to 127.0.0.1 port 7897`**：代理内核未启动或监听了其他端口。
- **如果返回 `Proxy CONNECT aborted` 或超时**：请查看客户端“日志（Logs）”面板的红色报错，并结合 [机场节点超时排查指南](/articles/airport-node-timeout-fix/) 排查节点出站状态。

---

## 三、实用修复配置：一套零冲突的 Mihomo DNS + TUN 救火模板

如果你的机场订阅（无论是你正在使用的 [光年梯](/brands/guangnianti/)、[极连云](/brands/jilianyun/)、[边缘节点](/brands/bianyuanjiedian/)、[快狸](/brands/kuaili/)、[速界](/brands/sujie/)、[可信云](/brands/kexinyun/) 还是其他自备订阅）自带的 DNS 配置在你的网络环境下水土不服，可以直接将以下救火片段粘贴进 Clash Verge Rev 的 **全局扩展配置（Merge）** 中立即接管：

```yaml
# 解决“连上无网 / DNS 解析失败 / Fake-IP 冲突 / IPv6 阻塞”的 Mihomo 救火模板
ipv6: false

dns:
  enable: true
  ipv6: false
  listen: 0.0.0.0:1053
  enhanced-mode: fake-ip
  fake-ip-range: 198.18.0.1/16
  fake-ip-filter:
    - "*.lan"
    - "*.local"
    - "+.msftconnecttest.com"
    - "+.msftncsi.com"
    - "localhost.ptlogin2.qq.com"
    - "time.*.com"
    - "+.ntp.org"
    - "+.stun.*.*"
    - "+.stun.*.*.*"
  default-nameserver:
    - 223.5.5.5
    - 119.29.29.29
  proxy-server-nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query
  nameserver:
    - https://dns.alidns.com/dns-query
    - https://doh.pub/dns-query
  fallback:
    - https://1.1.1.1/dns-query
    - https://8.8.8.8/dns-query
  fallback-filter:
    geoip: true
    geoip-code: CN
    ipcidr:
      - 240.0.0.0/4

tun:
  enable: true
  stack: mixed
  mtu: 1500
  auto-route: true
  auto-detect-interface: true
  dns-hijack:
    - "any:53"
    - "tcp://any:53"
  route-exclude-address:
    - 192.168.0.0/16
    - 10.0.0.0/8
    - 172.16.0.0/12
```

---

## 四、连接成功无法上网常见报错对照表

| 报错现象 / 浏览器代码 | 典型原因 | 立即修复方法 |
| :--- | :--- | :--- |
| `ERR_PROXY_CONNECTION_FAILED` | 系统代理指向旧端口，或客户端内核崩溃未监听端口 | 重新启动客户端检查日志报错；或到系统网络设置关闭残留代理 |
| `DNS_PROBE_FINISHED_NXDOMAIN` | Fake-IP 缓存污染、浏览器启用了私有 DoH 或 DNS 配置错误 | 关闭浏览器“安全 DNS”，执行 `ipconfig /flushdns`，使用上文救火 DNS 模板 |
| 国内网站正常、海外全部 `ERR_TIMED_OUT` | 客户端处于“直连模式（Direct）”，或规则集未命中导致海外走了直连 | 切换为“规则模式（Rule）”，在“连接”面板查看该域名命中的规则与出口 |
| 开启 TUN 后整机断网，关 TUN 恢复 | 存在其他 VPN 虚拟网卡冲突，或 `system` 堆栈被安全软件拦截 | 退出其他 VPN/加速器；将 TUN `stack` 改为 `gvisor` 或 `mixed` |
| 仅电脑某一个软件（如 Git / Python / Steam）无网 | 该软件不遵循系统 HTTP 代理，且当前未开启 TUN 模式 | 安装服务模式并开启 TUN，或按需为该工具单独配置 `http_proxy` 环境变量 |
| 网页能打开但图片裂开、视频转圈 | 开启了 IPv6 导致双栈回退卡死，或 MTU 分片丢包 | 全局关闭 `ipv6: false`，并将 TUN 的 `mtu` 降至 `1500` 或 `1280` |

---

## 五、参考资料与站内延伸阅读

- **技术原理参考**：RFC 8484（DNS over HTTPS）、Windows Winsock 与 macOS mDNSResponder 缓存机制及 Mihomo TUN/DNS 官方文档。
- **站内延伸排障**：
  - [机场节点超时排查指南](/articles/airport-node-timeout-fix/)：节点本身测速全红时的底层排查
  - [机场订阅更新失败排查指南](/articles/airport-subscription-update-failed/)：订阅拉取报错 403/SSL/YAML 解析失败处理
  - [Clash Verge Rev使用教程](/articles/clash-verge-rev-tutorial/)：正确安装 Service Mode 与配置 Merge 覆写
