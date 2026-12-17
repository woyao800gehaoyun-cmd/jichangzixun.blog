---
title: "Linux机场客户端指南：桌面图形与无头服务器全方案实战｜机场资讯"
h1: "Linux机场客户端指南"
description: "专为 Ubuntu、Debian、Arch、Fedora 及无头 Linux 服务器编写的机场客户端实战指南，涵盖 Clash Verge Rev 桌面端、Mihomo systemd 守护进程、sing-box TUN、systemd-resolved DNS 冲突、WSL2 互通以及终端/Docker/Git/APT 全套代理配置。"
answerFirst: "在 Linux 下接入机场分两大场景：桌面发行版（Ubuntu/Arch/Fedora）首选 Clash Verge Rev 或 FlClash，装好 Service Mode 即可一键 TUN；无头服务器或纯命令行环境（WSL2/开发机/构建机）首选原生 Mihomo 或 sing-box 配合 systemd 守护运行，同时按需单独配置 http_proxy 环境变量、APT 代理文件与 Docker daemon systemd 代理，避免出现浏览器能通但终端和容器全卡死的割裂状态。"
category: "客户端教程"
tags: ["Linux代理客户端", "Mihomo systemd", "Docker代理", "Clash Verge Rev Linux"]
publishedAt: "2026-12-17"
updatedAt: "2026-12-17"
readingMinutes: 26
featured: false
schemaType: "HowTo"
faqs:
  - q: "在 Linux 上配置了 http_proxy 环境变量，为什么 sudo apt update 或 docker pull 还是不走代理？"
    a: "原因有两个：一是 sudo 默认会重置用户环境变量，执行 apt 时需配置 /etc/apt/apt.conf.d/ 专用代理文件或加 sudo -E；二是 docker pull 实际由后台 root 权限的 dockerd 守护进程发起，而非当前 shell，必须通过 systemd drop-in 为 docker.service 单独配置 HTTP_PROXY。"
  - q: "Linux 无头服务器跑 Mihomo 怎么切换节点，没有图形界面怎么办？"
    a: "可以在 config.yaml 中开启 external-controller: 127.0.0.1:9090 并设置 secret，然后通过 SSH 本地端口转发（ssh -L 9090:127.0.0.1:9090 user@host）在自己电脑浏览器打开 Metacubexd 或 Zashboard 面板，安全、可视化地测速与切节点。"
  - q: "Ubuntu 桌面版安装了 Clash Verge Rev 后，为什么开启 TUN 模式还是打不开？"
    a: "常见原因包括未安装服务模式、系统缺少 /dev/net/tun 设备权限、或者与 systemd-resolved（监听 127.0.0.53:53）产生 DNS 端口冲突。下文提供了完整的 systemd 与 nftables 排查步骤。"
relatedSlugs: ["clash-verge-rev-tutorial", "clash-meta-mihomo-tutorial", "airport-connected-no-internet", "airport-subscription-update-failed"]
---

帮身边搞后端、跑深度学习、写嵌入式和折腾黑苹果换 Ubuntu 的朋友修过太多 Linux 代理故障之后，我发现大家刚切到 Linux 时，十个里有八个都会陷入同一个错觉：以为装个带图形界面的代理客户端、点亮一下开关，整台机器就跟 Windows 或 macOS 一样全自动畅通无阻了。

现实往往迎头泼一盆冷水。你在 Ubuntu 桌面点开了系统代理，Chrome 打开 GitHub 飞快，切回终端敲一句 `git clone` 直接卡在 `Cloning into...` 十分钟不动；好不容易查资料配了 `export http_proxy=http://127.0.0.1:7897`，结果一敲 `sudo apt update` 还是龟速报错；咬牙去拉个 PyTorch 或 PostgreSQL 的镜像，`docker pull` 压根不理你的终端变量，照样硬刚直连超时；更让人血压飙升的是，你一气之下打开 TUN 模式想来个“全局接管”，结果点完开关整个系统连国内网页和局域网 SSH 全断了。

其实 Linux 的网络架构一点都不玄学，它只是**诚实且边界清晰**。Windows 和 macOS 会由桌面系统替你包揽大量隐式代理继承，而 Linux 把桌面环境、用户态 Shell、root 提权命令、systemd 后台守护进程、容器网络命名空间拆得明明白白。只要把这几层关系理顺，Linux 反而比 Windows 更稳、更省内存，跑一年都不用重启一次客户端。这篇文章不讲空泛概念，直接按我平时给自己和朋友部署开发机、桌面机、无头构建机的真实流程，从选型、安装、守护进程、DNS 排雷、WSL2 互通到终端与 Docker 全链路打通，一步步拆给你看。

---

## 一、先理清 Linux 的三套流量入口：为什么“浏览器通了终端不通”是常态

在动手装软件之前，花两分钟把 Linux 里的流量流向看明白，后面遇到任何“半通不通”的怪毛病，你一眼就能知道病根在哪。

第一套入口叫**桌面环境系统代理**。GNOME、KDE Plasma、XFCE 这些桌面环境都有自己的代理配置中心（比如 GNOME 存在 `gsettings` 里，KDE 存在 `kioslaverc` 里）。当你点击客户端的“开启系统代理”时，客户端本质上只是帮你修改了这些桌面配置，并顺手往当前会话注入几个环境变量。Chrome、Firefox（默认跟随系统时）、部分 Electron 桌面应用会去读这套配置，所以浏览器立刻就能出国。但终端里单独拉起的脚本、后台跑的 `systemd` 服务、甚至你用 `tmux` 或 `screen` 提前开好的老终端窗口，压根不会动态感知桌面开关的变化。

第二套入口叫**进程环境变量代理**。也就是大家最眼熟的 `http_proxy`、`https_proxy`、`all_proxy`（以及全大写版本 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 和排除列表 `no_proxy`）。Linux 底下有意思的地方在于，不同语言和工具对大小写的挑剔程度完全不一样：`curl` 认小写 `http_proxy` 也认大写 `HTTPS_PROXY`，但部分 Go 程序、Python `requests` 库或者老版本工具只认大写或者只认小写；更有甚者，很多底层工具（比如 `ping`、原始 ICMP 探测、部分直连 TCP 的数据库驱动和 SSH 默认直连）天生就不读 HTTP 代理环境变量。如果你只靠环境变量，就得忍受“有的软件认、有的软件装瞎”的割裂感。

第三套入口叫**内核级虚拟网卡接管（TUN / TProxy）**。代理内核在系统里虚拟出一块网卡（通常叫 `Mihomo`、`utun` 或 `tun0`），再通过路由表（`ip route`）或策略路由（`ip rule` + `nftables` / `iptables`）把本机发出的所有三层 IP 数据包直接拽进代理内核里做分流。走 TUN 模式的好处非常直接：不管是 `curl`、`git`、`apt`、`pip`、`npm`、`cargo` 还是不守规矩的闭源二进制程序，只要发网络包就会被路由表兜住，根本不用一个个去配环境变量。代价则是它需要 `root` 权限或 `CAP_NET_ADMIN` 能力，而且一旦和系统自带的 `systemd-resolved`、Docker 桥接网段、公司内网 VPN 路由撞车，就会出现“开了 TUN 全网失联”的惨案。

理解了这三层，后面的配置思路就彻底清晰了：**桌面日常用“Clash Verge Rev + 服务模式 TUN”，嫌 TUN 影响局域网或 Docker 就改用“系统代理 + 精准终端/Docker 配置”；无头服务器和 WSL2 用“原生 Mihomo/sing-box + systemd 守护”，按需决定是只开本地混合端口给工具调用，还是开启精准排除网段的 TUN。**

---

## 二、Linux 代理客户端选型矩阵：别装那些早已停更的古董

Linux 下的代理客户端这几年换代非常快，不少老博客还在教人装早年停更的 Clash for Windows Linux 版或者古董版 Electron 壳子，不仅不支持现在机场普遍启用的 VLESS Reality、Hysteria2、TUIC v5、Shadowsocks 2022 等新协议，还会因为老内核报错把订阅直接拒之门外。按你手头的机器类型，直接对照下表选就行：

| 使用场景 | 首选方案 | 内核引擎 | 资源占用与核心特点 | 适用订阅格式 |
| :--- | :--- | :--- | :--- | :--- |
| **主流 Linux 桌面（Ubuntu / Debian / Arch / Fedora / Mint）** | **Clash Verge Rev** | Mihomo（原生内置，可切换 Alpha） | 图形界面成熟、支持一键安装 Service Mode 跑 TUN、支持全局覆写脚本与规则集，内存约 80–150MB | 标准 Clash / Mihomo YAML |
| **低配老笔记本桌面 / 喜欢极简跨端 UI** | **FlClash** | Mihomo | Flutter 编写，界面清爽、切换流畅，打包涵盖 AppImage 与 deb，适合轻量桌面 | 标准 Clash / Mihomo YAML |
| **无头服务器 / 云端开发机 / 树莓派 / WSL2** | **Mihomo 原生二进制 + systemd** | Mihomo | 零图形库依赖，常驻内存仅 20–45MB，极其稳定，搭配 SSH 端口转发用浏览器管面板 | 标准 Clash / Mihomo YAML |
| **网关 / 软路由 / 高并发透明代理 / 容器宿主机** | **sing-box（TUN / TProxy）** | sing-box | 新一代全协议栈，支持 `auto_redirect` 结合 nftables 高效转发，配置严谨 | sing-box JSON 或转换配置 |
| **习惯 Xray 核心或需要手动单节点调试的开发者** | **v2rayN（v7 Linux 版）** | Xray-core + sing-box 双核 | 界面逻辑与 Windows 版高度一致，支持单节点测真延迟、自定义路由与双核切换 | 通用 Base64 / V2Ray / 节点链接 |

这里顺便提醒一句我帮人排障时见过无数次的坑：**千万不要把早年停更的旧版 Clash 二进制和现在的 Mihomo 混为一谈**。如果你从某些老旧第三方镜像站下了一个 2023 年之前的内核，导入如今主流机场（比如 [光年梯](/brands/guangnianti/)、[极连云](/brands/jilianyun/)、[快狸](/brands/kuaili/) 等）的订阅，大概率直接报 `unsupported proxy type` 或者 `YAML parse error`。认准 **MetaCubeX/mihomo** 和 **SagerNet/sing-box** 官方 Release，能省掉一大半莫名其妙的报错。

---

## 三、方案一：Linux 桌面发行版安装与调教 Clash Verge Rev

如果你日常就在 Ubuntu、Pop!_OS、Debian 桌面版、Arch、Manjaro 或 Fedora 上写代码、查资料，直接上 **Clash Verge Rev** 是综合体验最省心的。

### 1. 按发行版正确安装（别被 AppImage 的 FUSE 坑了）

- **Ubuntu / Debian 系**：优先去官方 GitHub Release 下载 `.deb` 安装包，别用 `dpkg -i` 硬装（缺依赖会报错），直接用 `apt` 装本地包，系统会自动补齐依赖库：
  ```bash
  sudo apt update
  sudo apt install -y ./Clash.Verge_*_amd64.deb
  ```
  如果你偏要用 `.AppImage`，Ubuntu 24.04 之后默认移除了老版 `libfuse2`，双击或者终端运行会直接报 `dlopen(): error loading libfuse.so.2`。解决方法不是降级系统，而是安装新版兼容库再赋权：
  ```bash
  sudo apt install -y libfuse2t64
  chmod +x ./Clash.Verge_*.AppImage
  ./Clash.Verge_*.AppImage
  ```
- **Fedora / RHEL / openSUSE 系**：下载 `.rpm` 包后用 `dnf` 安装：
  ```bash
  sudo dnf install -y ./Clash.Verge_*.x86_64.rpm
  ```
- **Arch Linux / Manjaro / EndeavourOS**：直接从 AUR 装编译好的二进制包，省得本地编译 Rust 和 Node 环境把风扇吹起飞：
  ```bash
  yay -S clash-verge-rev-bin
  # 如果用 paru：
  paru -S clash-verge-rev-bin
  ```

### 2. Wayland 黑屏、托盘图标消失与字体模糊处理

Linux 桌面现在大部分默认切到了 Wayland（比如 Ubuntu 24.04 GNOME、Fedora Workstation、KDE Plasma 6）。如果你启动 Clash Verge Rev 后发现窗口白屏、黑屏闪烁、或者在 Nvidia 闭源驱动下直接段错误崩溃，别急着卸载，这是 WebKitGTK 在 Wayland 下的老毛病。先在终端里加环境变量启动测试一下：

```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 clash-verge
```

如果加上这句立刻正常显示，直接把这行环境变量写进 `~/.local/share/applications/clash-verge.desktop` 的 `Exec=` 前面（改成 `Exec=env WEBKIT_DISABLE_DMABUF_RENDERER=1 /usr/bin/clash-verge`），以后点桌面图标就能丝滑打开。

另一个高频小毛病是 GNOME 桌面右上角看不到托盘图标，关掉窗口后程序还在后台跑却找不到入口。这是因为原生 GNOME 默认屏蔽了 AppIndicator 托盘扩展。Ubuntu 默认装了，但纯 Debian 或 Fedora GNOME 需要装一下 `gnome-shell-extension-appindicator` 并在“扩展管理器”里打开，右上角小图标就回来了。

### 3. 导入订阅与 Service Mode（服务模式）TUN 实战

打开软件后的顺序不要乱：
1. 进入左侧 **“订阅”**，粘贴你的机场 Clash 订阅链接，点击导入并左键点亮激活该配置。
2. 先在 **“代理”** 页面点一下测速图标，确认节点有正常的绿色毫秒延迟（比如香港/日本节点 40ms–120ms）。如果这里全红超时，别开 TUN，先去排查本地时间或订阅本身。
3. 如果你只是浏览器查查资料，直接去 **“设置”** 打开 **“系统代理”** 就够了，轻量且绝不影响 Docker 和局域网。
4. 如果你希望终端、VS Code 扩展、JetBrains IDE、Go/Rust 编译器、Telegram 客户端全都无缝分流，就必须启用 **服务模式（Service Mode）**：
   - 进入 **“设置” -> “Clash 设置” -> “服务模式”**，点击右侧的小盾牌安装系统服务，按提示输入你的 `sudo` 密码授权。
   - 安装成功后，右下角小盾牌会变成绿色，表示 `clash-verge-service` 已经在 `systemd` 里以 root 权限待命。
   - 回到设置页打开 **“TUN 模式”**，并在 TUN 设置里确认堆栈选 **`mixed`**（兼顾性能与兼容性），把 **自动配置路由（Auto Route）** 和 **自动检测出口网卡（Auto Detect Interface）** 保持开启。

如果你点安装服务模式报错，可以直接在终端查后台服务状态定位原因：
```bash
systemctl status clash-verge-service
journalctl -u clash-verge-service -n 50 --no-pager
```
绝大多数安装失败都是因为你用了 `.AppImage` 运行（AppImage 每次挂载到 `/tmp/.mount_...` 临时路径，服务模式注册后重启路径就变了）。想稳稳用服务模式，桌面版强烈建议装 `.deb`、`.rpm` 或 AUR 原生包。

### 4. 轻量桌面备选：FlClash 与 v2rayN Linux 版的适用边界

不是每一台 Linux 桌面机都适合装 Clash Verge Rev。前阵子帮一个做嵌入式开发的哥们修他那台 8GB 内存的老 ThinkPad，跑着 Ubuntu XFCE 还要开着好几个交叉编译窗口，WebKit 渲染的界面一开就吃掉两三百兆内存，风扇嗡嗡响。这种场景下，**FlClash** 就顺手得多——它基于 Flutter 编写，没有浏览器渲染内核的包袱，列表滚动跟手，同样内置 Mihomo 内核，导入同一套机场 YAML 订阅就能用，日常内存控制比传统套壳桌面端友好一截。

而如果你的工作流偏底层调试，比如你习惯像在 Windows 上那样一条条看 VLESS Reality 的 `public-key`、`short-id`，或者同时需要对比 Xray-core 和 sing-box 两个内核对同一批节点的延迟表现，**v2rayN 的 v7 Linux 版**会更趁手。安装时注意下载对应架构的 `.deb` 或压缩包，解压后确认 `xray` 与 `sing-box` 两个核心文件都在 `bin` 目录下且有可执行权限（`chmod +x`），否则点启动核心时界面只会静默报错。

### 5. 桌面端同时连公司内网 VPN 怎么不打架

在公司用 Ubuntu 办公的朋友，十有八九还得连公司内网的 OpenVPN、WireGuard、Cisco AnyConnect 或 EasyConnect。很多人一开公司 VPN 再开机场 TUN，立刻两头一起断网。根因很简单：两块虚拟网卡都在抢 `0.0.0.0/0` 这条默认路由，谁后启动谁把路由表覆盖了。

最稳妥的和平共处办法有两条：
- **轻度解法**：连公司 VPN 时，把 Clash Verge Rev 的 **TUN 模式关掉**，只保留 **系统代理**。公司内网的 SSH、数据库连接、内部 GitLab 走公司虚拟网卡的三层路由，浏览器访问海外技术文档走系统代理的 `127.0.0.1:7897`，同时在“系统代理绕过列表”里把公司内网域名（比如 `*.corp.internal`）和内网 IP 段（`10.0.0.0/8;172.16.0.0/12;192.168.0.0/16`）写进去，互不干扰。
- **进阶解法**：非要双开 TUN，就在 Clash Verge Rev 的覆写配置里把公司内网的 CIDR 网段写进 `tun.route-exclude-address`，同时把公司内网域名写进 `dns.fake-ip-filter` 和 `rules` 里的 `DIRECT`，让代理内核彻底放手不管公司网段。

---

## 四、方案二：无头服务器 / 开发机 / WSL2 部署原生 Mihomo（systemd 守护）

对于没有桌面的构建机、实验室 GPU 服务器、树莓派，或者你自己在家搭的 Debian 开发环境，装图形客户端既浪费内存又没必要。直接跑原生 **Mihomo** 二进制文件，配一个标准的 `systemd` 守护单元，内存只占 30MB 左右，开机自启、挂了自动拉起、日志归入 `journald`，这才是 Linux 老玩家最舒服的姿势。

### 第 1 步：下载对应架构的 Mihomo 并赋权

先确认你机器的 CPU 架构（别把 `amd64` 装到树莓派 `arm64` 上了）：
```bash
uname -m
# x86_64 对应 linux-amd64（老 CPU 选 compatible 版本，现代 CPU 选 v3 版本）
# aarch64 对应 linux-arm64
```

创建配置目录，把解压出来的二进制放到 `/usr/local/bin/mihomo`：
```bash
sudo mkdir -p /etc/mihomo /usr/local/bin
# 假设你已经把下载好的 mihomo-linux-amd64-*.gz 传到了当前目录
gunzip mihomo-linux-amd64-*.gz
sudo mv mihomo-linux-amd64-* /usr/local/bin/mihomo
sudo chmod +x /usr/local/bin/mihomo

# 验证版本
/usr/local/bin/mihomo -v
```

如果你打算以非 root 普通用户运行 Mihomo 且未来可能需要开 TUN 网卡或监听 53 端口，顺手给它授予最小必要权限（Linux Capabilities），比直接裸奔 root 更安全：
```bash
sudo setcap cap_net_admin,cap_net_bind_service,cap_net_raw=+ep /usr/local/bin/mihomo
```

### 第 2 步：拉取机场订阅并做好基础加固

直接用 `curl` 模拟 Clash Verge 的 `User-Agent` 拉取机场订阅。很多新手直接敲 `curl "订阅链接"`，结果拉回来一坨 Base64 乱码，启动 Mihomo 直接报错，就是忘了带 `-A` 请求头：

```bash
# 请将下方占位链接替换为你自己的真实机场 Clash 订阅地址
sudo curl -fL -A "clash-verge/v2.2.0" \
  "https://example-sub.invalid/api/v1/client/subscribe?token=YOUR_TOKEN" \
  -o /etc/mihomo/config.yaml
```

拉完别急着启动，先跑一遍静态语法和 Geo 数据库检查：
```bash
/usr/local/bin/mihomo -t -d /etc/mihomo -f /etc/mihomo/config.yaml
```
如果提示找不到 `country.mmdb` 或 `geosite.dat` / `geoip.dat`，Mihomo 第一次启动时会尝试自动下载；如果服务器直连 GitHub 慢，可以提前在本地电脑下好放进 `/etc/mihomo/` 目录，或者在配置文件里把 `geodata-mode` 和自定义镜像地址写清楚。看到输出 `configuration file /etc/mihomo/config.yaml test is successful`，说明配置语法完全过关。

### 第 3 步：确认混合端口与外部控制面板配置

打开 `/etc/mihomo/config.yaml`，检查开头几行关键字段（如果没有就补上）：
```yaml
mixed-port: 7897
allow-lan: false
mode: rule
log-level: info
ipv6: false
external-controller: 127.0.0.1:9090
secret: "ChangeThisToARandomStrongPassword123!"
```

这里有三个血泪教训必须交代清楚：
1. **无头服务器绝对不要把 `external-controller` 写成 `0.0.0.0:9090` 还不设 `secret`**。公网扫描器每天都在扫 9090 端口，一旦被扫到，别人不仅能白嫖你的机场流量，还能通过接口修改配置甚至探测你的内网服务。永远只监听 `127.0.0.1:9090`，再配一个高强度随机密码。
2. **端口选 `7897` 或你自己习惯的冷门端口**，避开机器上已经跑着的服务端口。
3. **关闭 `ipv6: false`**，除非你非常清楚自己机房的 IPv6 路由和机场落地节点的双栈支持情况，否则国内校园网或部分双栈机房里，开着 IPv6 极容易出现 `curl` 先等 10 秒 IPv6 超时再回退 IPv4 的卡顿。

### 第 4 步：编写 systemd 守护服务并设置开机自启

创建 `/etc/systemd/system/mihomo.service`：

```ini
[Unit]
Description=Mihomo Proxy Core Daemon
Documentation=https://wiki.metacubex.one/
After=network-online.target nss-lookup.target
Wants=network-online.target

[Service]
Type=simple
ExecStartPre=/usr/local/bin/mihomo -t -d /etc/mihomo -f /etc/mihomo/config.yaml
ExecStart=/usr/local/bin/mihomo -d /etc/mihomo -f /etc/mihomo/config.yaml
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5s
LimitNOFILE=1048576

[Install]
WantedBy=multi-user.target
```

注意我加了一行 `ExecStartPre`，每次启动前先自动校验一次配置语法，防止你手滑改坏 YAML 后服务无限循环重启刷爆日志。接着重载并启动服务：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now mihomo
sudo systemctl status mihomo
```

马上用 `curl` 测试一下本地代理端口通不通：
```bash
curl -I --max-time 8 -x http://127.0.0.1:7897 https://www.google.com/generate_204
```
只要返回 `HTTP/1.1 204 No Content` 或 `HTTP/2 204`，你的无头 Linux 代理通道就已经彻底打通了。

### 第 5 步：通过 SSH 隧道优雅地用图形面板切节点、看流量

无头服务器没有浏览器，怎么测速和切节点？千万别去手动改 YAML 里的默认节点，最舒服的办法是 **SSH 本地端口转发**。

在你自己的 Windows / macOS 电脑终端里敲这一句：
```bash
ssh -N -L 19090:127.0.0.1:9090 youruser@your-linux-server-ip
```
保持这条 SSH 隧道开着，然后打开你自己电脑的浏览器，访问开源在线面板（如 Metacubexd 或 Zashboard 的官方静态页面，纯前端本地运行，不会上传你的数据）：
- 后端地址填：`http://127.0.0.1:19090`
- 密钥（Secret）填：你刚才在 `config.yaml` 里设的 `secret`

点连接，服务器里 Mihomo 的所有节点延迟、实时连接列表、规则命中记录、上下行流量曲线就全在你的本地浏览器里实时呈现了，测速、切日本/美国/新加坡节点、查哪个域名走了直连还是代理，跟桌面版一模一样顺手，而且全程走 SSH 加密通道，不向公网暴露任何端口。

### 第 6 步：给无头服务器加一个“定时自动更新订阅（带语法保护）”脚本

机场偶尔会调整中转入口 IP 或增减节点，无头服务器不能每次都手工 `curl`。但千万别直接用 `cron` 覆盖 `/etc/mihomo/config.yaml`——万一哪天拉订阅时网络抽风下回来一个空文件或者 HTML 报错页，直接覆盖就会把原本好端端的代理搞死。

写一个带校验与回滚保护的小脚本 `/usr/local/bin/update-mihomo-sub.sh`：
```bash
#!/usr/bin/env bash
set -euo pipefail

SUB_URL="https://example-sub.invalid/api/v1/client/subscribe?token=YOUR_TOKEN"
CONF_DIR="/etc/mihomo"
TMP_FILE="/tmp/mihomo-config.new.yaml"

# 先尝试通过当前正在运行的本地代理拉取，失败再回退直连
if ! curl -fsSL --max-time 20 -x http://127.0.0.1:7897 -A "clash-verge/v2.2.0" "$SUB_URL" -o "$TMP_FILE"; then
  curl -fsSL --max-time 20 -A "clash-verge/v2.2.0" "$SUB_URL" -o "$TMP_FILE"
fi

# 确认不是空文件且不是 HTML 页面
if ! grep -qE "^proxies:|^proxy-providers:" "$TMP_FILE"; then
  echo "拉取内容异常，疑似非 YAML 配置，放弃覆盖"
  rm -f "$TMP_FILE"
  exit 1
fi

# 注入你自己的固定控制端与端口参数（如果机场原配置没带）
# 静态语法校验通过后才原子替换并重载服务
if /usr/local/bin/mihomo -t -d "$CONF_DIR" -f "$TMP_FILE"; then
  cp "$CONF_DIR/config.yaml" "$CONF_DIR/config.yaml.bak"
  mv "$TMP_FILE" "$CONF_DIR/config.yaml"
  systemctl reload mihomo || systemctl restart mihomo
  echo "订阅更新并重载成功"
else
  echo "新配置语法校验失败，保留旧配置"
  rm -f "$TMP_FILE"
  exit 1
fi
```
赋权后丢进 `crontab -e` 每周凌晨四点跑一次，既能保持节点最新，又绝不会因为某次订阅接口抽风把服务器干断网。更进阶的做法是直接写一份本地主配置，用 Mihomo 的 `proxy-providers` 托管机场订阅，这样你的端口、DNS、自定义分流规则和 `secret` 永远不会被订阅覆盖。

### 第 7 步：内网离线环境初始化与多用户开发机权限隔离

实验室或公司机房的 GPU 服务器经常有一个特别折磨人的冷启动问题：机器本身完全连不上 GitHub，你千辛万苦把 `mihomo` 二进制和 `config.yaml` 通过 `scp` 传上去了，一启动却卡在 `Start initial GeoIP/GeoSite database...` 半天起不来，因为 Mihomo 启动时发现 `/etc/mihomo/` 目录下缺少 `country.mmdb`、`geoip.dat`、`geosite.dat`，试图直连 GitHub 去下载，结果直接卡死在第一步。

遇到这种冷启动死锁，别傻等，直接用你自己能联网的笔记本把最新版的 `country.mmdb`（或 `geoip.metadb`）、`geoip.dat`、`geosite.dat` 以及 `ASN.mmdb` 下载下来，一次性 `scp` 传到服务器的 `/etc/mihomo/` 目录里，再执行 `systemctl restart mihomo`，内核检测到本地已经有现成数据库文件，1 秒就能冷启动成功。

另外，如果是实验室十几个人共用的多卡 Linux 服务器，你自己在宿主机上跑了 Mihomo 监听在 `127.0.0.1:7897`，要清楚 Linux 本地回环端口默认是不区分用户的——同机其他账号只要知道端口 `7897`，也可以在自己的终端里 `export http_proxy=http://127.0.0.1:7897` 蹭你的机场流量。如果不想流量一夜之间被同门拉 200GB 数据集刷爆，只需要在 `config.yaml` 里加上一行身份认证：
```yaml
authentication:
  - "myuser:StrongRandomPass2026"
```
然后你自己用的时候写成 `export http_proxy="http://myuser:StrongRandomPass2026@127.0.0.1:7897"` 就行。记住一点：把带密码的环境变量写进自己用户目录的 `~/.bashrc` 时，顺手执行 `chmod 600 ~/.bashrc`，防止同机其他用户 `cat` 你的配置文件把密码看走。

---

## 五、方案三：sing-box TUN 与 nftables 透明代理（网关与高并发进阶）

如果你的机器是一台常年开机的 Debian 小主机、软路由、或者你需要在一台 Linux 宿主机上同时跑大量高并发爬虫/构建任务，对转发效率和内存控制要求更苛刻，**sing-box** 是非常值得上手的现代选择。

sing-box 在 Linux 下最大的杀手锏之一，是它在 1.10+ 版本中对 **TUN + `auto_redirect`** 的原生支持。传统 TUN 模式需要把所有数据包从内核态拷贝到用户态再写回内核态，跑千兆带宽时 CPU 占用会明显飙升；而在支持 `nftables` 的现代 Linux 发行版（Debian 12+、Ubuntu 22.04+、Arch、Fedora）上，sing-box 的 `auto_redirect: true` 可以自动下发 nftables 规则，把 TCP 流量通过内核级重定向高效导入，大幅降低 CPU 开销和延迟抖动。

一份极简但可直接作为骨架参考的 sing-box TUN 入站配置片段如下：
```json
{
  "inbounds": [
    {
      "type": "tun",
      "tag": "tun-in",
      "interface_name": "singtun0",
      "address": ["172.19.0.1/30"],
      "mtu": 1500,
      "auto_route": true,
      "auto_redirect": true,
      "strict_route": true,
      "route_exclude_address": [
        "10.0.0.0/8",
        "172.16.0.0/12",
        "192.168.0.0/16",
        "127.0.0.0/8"
      ],
      "stack": "mixed"
    }
  ]
}
```

这里有两个必须划重点的参数，也是无数人在服务器上开 TUN 把自己 SSH 踢掉线的罪魁祸首：
1. **`route_exclude_address` 必须把局域网和内网网段排除出去**。如果你是通过局域网 `192.168.x.x` 或公司内网 `10.x.x.x` SSH 连上这台机器的，不把内网段排除，或者把 Docker 默认桥接网段 `172.17.0.0/16` 也吸进了 TUN，轻则容器互相连不通，重则你敲完回车 SSH 窗口直接卡死，只能跑去机房插显示器救机。
2. **如果你在云服务器（公网 IP）上折腾 TUN**，千万不要盲目开 `auto_route` 接管默认路由，否则你连服务器的公网回程包会被吸进 TUN 隧道，瞬间失联。云服务器优先老老实实只开本地 HTTP/SOCKS5 混合端口（`mixed` 入站），或者把自己的管理源 IP 加进策略路由豁免表里再试。

### 把闲置 Linux 小主机变成局域网透明代理旁路由

手里有闲置的 N100 小主机、树莓派或者旧笔记本装了 Debian 12 的朋友，常想干一件事：能不能让这台 Linux 当局域网里的透明网关，家里手机、电视、Switch、PS5 只要把默认网关和 DNS 指向这台 Linux 的局域网 IP，不用装任何客户端就全部自动分流？

完全可以，而且比刷各种来路不明的魔改软路由固件干净得多。核心就三步：
1. **开启内核 IP 转发**：在 `/etc/sysctl.d/99-proxy-forward.conf` 写入：
   ```ini
   net.ipv4.ip_forward = 1
   net.ipv6.conf.all.forwarding = 1
   ```
   执行 `sudo sysctl --system` 生效。不改这一步，局域网其他设备把数据包发到这台 Linux 后会被内核直接丢弃。
2. **放行防火墙转发与 DNS 端口**：Ubuntu 默认的 `ufw` 或者 Fedora/Rocky 的 `firewalld` 默认会拦截外来设备的转发包。如果用 `ufw`，需要把 `/etc/default/ufw` 里的 `DEFAULT_FORWARD_POLICY` 改成 `"ACCEPT"`，并对局域网网段放行 53 端口和你的代理端口（例如 `sudo ufw allow from 192.168.1.0/24`），千万别对公网全开。
3. **在 sing-box（或 Mihomo）里开启 TUN 接管并配置正确的 DNS 监听**：把 `dns.listen` 绑定到 `0.0.0.0:53`（此时需先停用 `systemd-resolved` 的存根监听 `DNSStubListener=no`），确保局域网设备发来的 DNS 查询能拿到 Fake-IP，再经由 `tun0` 转发出去。之后把电视或游戏机的静态 IP 网关和首选 DNS 改成这台 Linux 的内网 IP，重启一下网络，不需要任何客户端就能丝滑分流。

---

## 六、打通 Linux 代理最容易卡壳的 6 个系统工具

很多朋友其实代理已经跑起来了，真正浪费时间的，是后面配各种开发工具。如果你不开全局 TUN，只用本地混合端口 `127.0.0.1:7897`（v2rayN 默认 HTTP 是 `10809`、SOCKS5 是 `10808`，按你实际端口替换），照着下面 6 块直接抄作业，一套配完一劳永逸。

### 1. 终端快捷开关函数（比写死在 `.bashrc` 里好用十倍）

不要把 `export http_proxy=...` 永久写死在 `~/.bashrc` 或 `~/.zshrc` 里，否则哪天你关了代理客户端，终端里所有命令连局域网内网接口都会报连接拒绝。更好的做法是在 `~/.bashrc` 或 `~/.zshrc` 底部加两个开关函数：

```bash
proxy_on() {
  local port="${1:-7897}"
  export http_proxy="http://127.0.0.1:${port}"
  export https_proxy="http://127.0.0.1:${port}"
  export all_proxy="socks5h://127.0.0.1:${port}"
  export HTTP_PROXY="$http_proxy"
  export HTTPS_PROXY="$https_proxy"
  export ALL_PROXY="$all_proxy"
  export no_proxy="localhost,127.0.0.1,::1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,.local"
  export NO_PROXY="$no_proxy"
  echo "终端代理已开启 -> 127.0.0.1:${port}"
}

proxy_off() {
  unset http_proxy https_proxy all_proxy HTTP_PROXY HTTPS_PROXY ALL_PROXY no_proxy NO_PROXY
  echo "终端代理已关闭"
}
```

注意一个小细节：`all_proxy` 我写的是 **`socks5h://`** 而不是 `socks5://`。多了这个 `h` 非常关键——它表示**域名解析（DNS）交给代理端去做**，而不是先在本地解析出被污染的 IP 再发给代理。很多时候你终端里 `curl` 走 `socks5://` 依然报错，换成 `socks5h://` 瞬间就好，就是这个 `h` 救了命。

### 2. 解决 `sudo` 吃掉环境变量与 APT / DNF 包管理器代理

你执行了 `proxy_on`，紧接着敲 `sudo apt update`，却发现依然直连龟速，是因为 `sudo` 出于安全考虑默认开启了 `env_reset`，会把当前用户的代理环境变量清空。临时救急可以敲 `sudo -E apt update`，但更规范的做法是给包管理器写专属代理配置：

- **Ubuntu / Debian（APT）**：新建 `/etc/apt/apt.conf.d/95proxies`：
  ```text
  Acquire::http::Proxy "http://127.0.0.1:7897/";
  Acquire::https::Proxy "http://127.0.0.1:7897/";
  ```
  如果平时国内镜像源已经够快，只在装 Docker/Kubernetes/NodeSource 等海外官方源时走代理，也可以按域名精准指定：
  ```text
  Acquire::http::Proxy::download.docker.com "http://127.0.0.1:7897/";
  Acquire::https::Proxy::download.docker.com "http://127.0.0.1:7897/";
  ```
  这样国内清华/阿里源继续全速直连，海外官方源自动走代理，两全其美。

- **Fedora / RHEL（DNF）**：在 `/etc/dnf/dnf.conf` 的 `[main]` 段里加上 `proxy=http://127.0.0.1:7897` 即可。

### 3. Docker 拉镜像（`docker pull`）与容器内部联网（最常踩的坑）

这是我被问过最多的问题：“我终端明明配了 `http_proxy`，为啥 `docker pull` 还是 timeout？”

因为你敲的 `docker` 只是个客户端命令行，真正去网上拉镜像的是后台以 root 跑着的 **`dockerd` 守护进程**，它压根看不见你当前 Shell 里的变量。正确做法是给 `docker.service` 建一个 systemd drop-in 覆盖文件：

```bash
sudo mkdir -p /etc/systemd/system/docker.service.d
sudo tee /etc/systemd/system/docker.service.d/http-proxy.conf <<'EOF'
[Service]
Environment="HTTP_PROXY=http://127.0.0.1:7897"
Environment="HTTPS_PROXY=http://127.0.0.1:7897"
Environment="NO_PROXY=localhost,127.0.0.1,::1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,.aliyuncs.com,.docker.io.local"
EOF

sudo systemctl daemon-reload
sudo systemctl restart docker
```

重启完用这句验证是否真的生效了：
```bash
docker info | grep -i proxy
```
看到输出了 `HTTP Proxy: http://127.0.0.1:7897`，再去拉 `docker pull ghcr.io/...` 或 Docker Hub 镜像，速度立刻拉满。

**还要区分另一件事**：上面配的是 `dockerd` 拉镜像用的代理；如果你希望**容器启动后里面的程序**（比如 `docker build` 阶段跑 `apt`、`pip`、`npm`）也走代理，那得在 `~/.docker/config.json` 里配置 `proxies` 区块，或者把代理的 `allow-lan` 打开并只允许 `docker0` 网桥访问（例如通过宿主机网关 `172.17.0.1:7897`），不要在容器里填 `127.0.0.1`——容器里的 `127.0.0.1` 指的是容器自己，不是宿主机！

### 4. Git（HTTPS 与 SSH 22 端口双协议打通）

Git 走 HTTPS 克隆只需要针对 `github.com` 单独设代理（别全局设，不然拉公司内网 GitLab 会绕远路甚至失败）：
```bash
git config --global http.https://github.com.proxy http://127.0.0.1:7897
git config --global https.https://github.com.proxy http://127.0.0.1:7897
```

如果你习惯用 SSH（`git@github.com:...`），HTTP 环境变量对 SSH 是完全无效的。需要在 `~/.ssh/config` 里借助 `nc`（netcat-openbsd）或 `connect` 走本地代理，甚至还可以顺手把端口切到 GitHub 官方支持的 443 端口防校园网封 22 端口：
```sshconfig
Host github.com
  Hostname ssh.github.com
  Port 443
  User git
  ProxyCommand nc -X connect -x 127.0.0.1:7897 %h %p
```
（注意 Ubuntu/Debian 需先装 `sudo apt install -y netcat-openbsd`；Arch 装 `openbsd-netcat`；如果你的系统装的是 GNU netcat，它不支持 `-X` 参数，报错时换装 `openbsd-netcat` 或 `socat` 即可。）

配完敲一句 `ssh -T git@github.com`，看到 `Hi xxx! You've successfully authenticated`，以后 `git push` 再也不会卡半天。

### 5. Python（pip / uv / conda）、Node（npm / pnpm）、Go 与 Rust

好消息是 `pip`、`uv`、`npm`、`pnpm`、`go get`、`cargo` 全部老老实实遵循终端的 `HTTP_PROXY` / `HTTPS_PROXY` 环境变量。只要你当前窗口执行过 `proxy_on`，它们就会自动走代理。

唯一容易坑人的是 **Python 的 `requests` / `httpx` 库**：当你的 `ALL_PROXY` 里写了 `socks5h://` 时，部分没有装 `pysocks` 的虚拟环境会直接抛错 `Missing dependencies for SOCKS support`。碰到这个报错不用慌，要么 `pip install pysocks`，要么在跑那个 Python 脚本前单独 `unset ALL_PROXY all_proxy`，只保留 `HTTP_PROXY` 和 `HTTPS_PROXY` 就能过。

### 6. Snap、Flatpak 与 VS Code Remote-SSH 远程开发代理

Ubuntu 的 `snap` 也是独立守护进程（`snapd`），不认你的终端环境变量。想让 `snap refresh` 或 `snap install` 走代理，直接用它自带的配置命令：
```bash
sudo snap set system proxy.http="http://127.0.0.1:7897"
sudo snap set system proxy.https="http://127.0.0.1:7897"
```
不想用了就 `sudo snap unset system proxy.http proxy.https`。

另一个让无数程序员抓狂的场景是 **VS Code Remote-SSH**。你在自己笔记本上用 VS Code 连上远端 Linux 开发机，本地明明开了代理，结果一连上去就卡在 `Downloading VS Code Server`，或者连上之后装个 Python/Copilot 插件转圈转到天荒地老。

原因在于：VS Code Server 是运行在**远端 Linux 机器上**的，装插件和下载服务端默认是远端 Linux 自己去连微软的服务器。解决思路分两种：
- **如果远端 Linux 已经跑了 Mihomo**：在 VS Code 的 **Remote 设置（注意切到 Remote [SSH: xxx] 标签页，不是 User 标签页）** 里，把 `Http: Proxy` 填成 `http://127.0.0.1:7897`，同时把 `Http: Proxy Strict SSL` 按需保留开启，重启 Remote 窗口即可飞速装插件。
- **如果远端 Linux 没装代理，只想临时借用你笔记本上的代理**：直接在你本地电脑的 `~/.ssh/config` 对应服务器配置下加一行 **远程端口转发（Reverse Tunnel）**：
  ```sshconfig
  Host dev-server
    HostName 10.20.30.40
    User dev
    RemoteForward 17897 127.0.0.1:7897
  ```
  连上 SSH 后，远端服务器的 `127.0.0.1:17897` 就会直接穿透回你笔记本的代理端口。你在远端终端敲一句 `export https_proxy=http://127.0.0.1:17897`，连一丁点软件都不用在服务器上装，就能临时借用你本地的机场拉代码、装依赖、下模型，断开 SSH 隧道自动销毁，既干净又不留痕迹。

---

## 七、Linux 代理最棘手的暗坑：systemd-resolved 与 DNS 端口冲突

如果你在 Ubuntu 22.04/24.04 或 Fedora 上开启 Mihomo/sing-box 的 TUN 模式后，发现“IP 能 ping 通，节点测速也绿，但浏览器和 `curl` 全部报域名无法解析”，九成九是和 **`systemd-resolved`** 撞车了。

现代 Ubuntu/Fedora 默认启用了 `systemd-resolved` 来接管本机 DNS，它会在 `127.0.0.53:53` 上监听，并把 `/etc/resolv.conf` 软链接指向 `/run/systemd/resolve/stub-resolv.conf`。当你开启代理内核的 TUN + Fake-IP 时，容易出现三种冲突：

1. **53 端口被占**：如果你的 Mihomo 配置里写了 `dns.listen: 0.0.0.0:53`，而 `systemd-resolved` 已经占了 `127.0.0.53:53`，内核就会直接报错 `bind: address already in use`。
   - **最稳妥的改法**：不要强行去关掉 `systemd-resolved`（强行停掉有时会导致 NetworkManager 切 Wi-Fi 后丢 DNS），而是把 Mihomo 的 `dns.listen` 改到一个高位端口，比如 **`127.0.0.1:1053`**，同时开启 TUN 区块下的 **`dns-hijack: ["any:53", "tcp://any:53"]`**。这样系统发往任意 DNS 的 53 端口请求都会在进入 TUN 网卡时被内核透明劫持到 Mihomo 内部处理，压根不用去跟 `systemd-resolved` 抢 53 端口。

2. **Fake-IP 缓存残留与 `resolvectl` 缓存污染**：如果你切过代理模式，或者刚才异常强杀了代理进程，Linux 本地 DNS 缓存里可能还记着一堆 `198.18.0.x` 的假 IP。清缓存的命令记住这一句：
   ```bash
   sudo resolvectl flush-caches
   ```
   同时用 `resolvectl status` 看一眼当前生效的 DNS 服务器是不是正常，如果发现 TUN 虚拟网卡被强行塞进了一堆奇怪的 DNS 或者回环地址，重启一下 `sudo systemctl restart systemd-resolved` 往往立竿见影。

3. **Mihomo 在 Linux 下的推荐 DNS 兜底片段**：很多机场自带的订阅配置只针对 Windows/macOS 优化，放到 Linux 上容易因为 `default-nameserver` 解析死循环卡死。如果你在 Linux 上用覆写或自写配置，这套 DNS 结构我在 Ubuntu 和 Debian 上跑了两年多，稳得一批：
   ```yaml
   dns:
     enable: true
     ipv6: false
     listen: 127.0.0.1:1053
     enhanced-mode: fake-ip
     fake-ip-range: 198.18.0.1/16
     fake-ip-filter:
       - "*.lan"
       - "*.local"
       - "+.ntp.org"
       - "time.*.com"
       - "localhost.ptlogin2.qq.com"
     default-nameserver:
       - 223.5.5.5
       - 119.29.29.29
     nameserver:
       - https://doh.pub/dns-query
       - https://dns.alidns.com/dns-query
     proxy-server-nameserver:
       - 223.5.5.5
       - 119.29.29.29
   ```
   重点看 `proxy-server-nameserver`：它专门用来解析你机场节点本身的域名，强制走国内最稳的明文 DNS，防止出现“必须先连上代理才能解析代理服务器域名”的鸡生蛋死锁。

---

## 八、WSL2 专属排雷：怎么优雅复用 Windows 宿主机代理

大量 Windows 开发者日常其实是在 **WSL2（Ubuntu/Debian 子系统）** 里写代码。以前的老教程教大家写一长串 `awk` 从 `/etc/resolv.conf` 里提取宿主机 IP、再到 Windows 防火墙放行 `vEthernet (WSL)`、再去 Clash 里开“允许局域网连接”，折腾半天每次重启电脑 IP 还会变。

如果你用的是 **Windows 11（22H2 及以上）+ 较新版 WSL**，直接扔掉那些繁琐脚本，启用官方的 **`mirrored`（镜像网络模式）** 就彻底解放了：

1. 在 Windows 用户目录（`C:\Users\你的用户名\.wslconfig`）写入：
   ```ini
   [wsl2]
   networkingMode=mirrored
   dnsTunneling=true
   autoProxy=true
   ```
2. 在 Windows PowerShell 里执行 `wsl --shutdown` 彻底重启 WSL2。
3. 重新打开 Ubuntu 终端，你会发现：
   - WSL2 和 Windows 共享同一个 `127.0.0.1` 回环地址，你在 Windows 上开的 Clash Verge Rev（比如监听 `127.0.0.1:7897`），在 WSL2 里直接访问 `127.0.0.1:7897` 就能通，甚至不用开 `allow-lan`！
   - `autoProxy=true` 会自动把 Windows 系统代理同步进 WSL2 环境变量；如果你在 Windows 上开了 TUN 模式，镜像网络下 WSL2 里的流量也会直接跟着 Windows 的 TUN 走，连 `git` 和 `curl` 都不需要二次折腾。

如果你还在用 Windows 10 无法开启 `mirrored` 模式，那也没关系：要么在 WSL2 里按上面“方案二”独立跑一个原生 Mihomo（反正只占 30MB 内存，完全不依赖 Windows 防火墙放行，最干净），要么在 Windows 端 Clash Verge Rev 打开“允许局域网”，并在 Windows 防火墙给 `mihomo.exe` 放行专用/公用网络入站。相比跟 Windows 防火墙斗智斗勇，在 Win10 的 WSL2 里独立跑个 Mihomo 往往更省心。

---

## 九、Linux 开发与服务器场景怎么选机场：6 家实测线路与主备建议

Linux 用户平时干的活跟纯刷视频的用户不太一样：拉几百 MB 的 Git 仓库、同步 Docker 镜像、跑 SSH 隧道、连海外 API 或拉取 Hugging Face 模型权重，最怕两件事——**一是长连接断流**（下载到 95% 突然 `EOF` 或 `TLS handshake timeout`，重来一次心态直接崩掉）；**二是订阅格式乱七八糟**，拿回来塞进原生 Mihomo 一跑一堆语法警告。

按照我们长期在桌面 Linux 与无头服务器实测下来的稳定性、线路顺滑度、晚高峰速度和客服响应效率，给你按 **1→6 排名** 梳理当前值得考虑的 6 家自有核验品牌，直接按你的流量消耗和预算对号入座：

1. **光年梯（综合首选，排第 1）**：[官网直达](https://gnt001.gntvipaff.cc/#/?code=3Nq3FpHu)（优惠码 `GNT80`）。基础档 **¥18/120G**，非常推荐它的 **¥89/年（每月 50G）** 和 **¥89/200G 不限时** 套餐。把它排在第一位的原因很实在：在 Linux 下跑长连接（比如 `git clone` 大仓库、拉容器镜像、挂着 SSH 写代码）最看重稳和线路顺，光年梯的晚高峰表现和速度都很扎实，订阅对 Clash Verge Rev 和原生 Mihomo 适配干净，真遇到订阅或线路问题找客服处理也非常快。特别是那个 ¥89/200G 不限时，买来当 Linux 开发机的常驻备用或轻度主力，性价比极高。
2. **极连云（高负载大流量主力，排第 2）**：[官网直达](https://haozevpn02.jlyvipaff.com/#/?code=6aTAi9bW)（优惠码 `JLY888`）。基础档 **¥18/100G**，首推 **¥96/年（每月 60G）**，需要频繁拉大镜像、下数据集或跑模型的同学可以直接看它的 **500G ¥60** 或 **1T ¥122** 大流量档位。极连云排第二的核心优势就是高负载下的稳速表现，连续拉几个 GB 的 Docker 镜像不怎么掉速，线路顺滑，客服响应也同样利索。
3. **快狸（高性价比大流量之选，排第 3）**：[官网直达](https://aolaiyun01.kuailiaff.com/#/?code=AFR8PsiY)（优惠码 `kl888`）。入门 **¥15/50G 起**，主力进阶看 **灵狸 ¥35/250G**。预算卡得紧、但每个月跑构建和同步依赖又确实吃流量的话，灵狸这个 250G 档位在同类里非常能打。
4. **速界（轻量入门与中档过渡，排第 4）**：[官网直达](https://pygllc.speedworldaff.cc/#/?code=7s0EsI7w)（优惠码 `sujie888`）。入门 **¥15/50G 起**，中档 **极速 ¥25/130G**。适合个人轻中度 Linux 桌面办公，或者拿来给第二台备用机单独配一条订阅。
5. **边缘节点（均衡日常档位，排第 5）**：[官网直达](https://wep.edgenovaaff.com/#/?code=4wmwcLDL)（优惠码 `xk808`）。标准 **¥25/100G**。线路风格偏稳妥，日常查技术文档、同步依赖够用，可作为多订阅分流池的补充节点。
6. **可信云（入门试水到超大流量跨度全，排第 6）**：[官网直达](https://everett7623.kosingaff.com//#/?code=4PQnpXx6)（优惠码 `kxy80`）。入门 **¥15/60G 起**，重度团队开发或超大模型拉取用户可以直接上它的 **旗舰 ¥200/1.2T**，单月 TB 级流量需求不用频繁重置。

**老玩家实操搭配建议**：如果你靠 Linux 吃饭（写代码、跑实验、做运维），强烈建议采用“**主力月付/年付 + 备用不限时**”的双订阅方案——例如用 **极连云**（¥96/年或 500G 档）或者 **光年梯**（¥18/120G 或 ¥89/年）当主力，再配一个 **光年梯 ¥89/200G 不限时** 挂在 Mihomo 的 `fallback` 备用组里。万一哪天半夜赶着发布版本、主力临时维护或某条入口抖动，备用线路几秒自动顶上，完全不耽误干活。

---

## 十、出问题别盲猜：Linux 代理 3 分钟自检命令清单

最后把我自己平时远程帮朋友修 Linux 代理时最常用的 5 条排查命令整理在这里。遇到“装好了但连不上”，按顺序从上往下敲，最多 3 分钟就能抓出元凶：

```bash
# 1. 看代理进程到底活没活着，端口到底监听在哪个地址上
ss -tulnp | grep -E "7897|7890|10809|9090"

# 2. 绕开所有浏览器和环境变量，直接测试代理端口本身通不通
curl -v --max-time 8 -x http://127.0.0.1:7897 https://www.gstatic.com/generate_204

# 3. 检查当前 Shell 环境变量里有没有残留旧端口或写错协议头
env | grep -i proxy

# 4. 如果开了 TUN 却断网，立刻看路由表和虚拟网卡状态
ip addr show | grep -E "tun|Mihomo|singtun"
ip route show

# 5. 看实时内核日志，一切报错（证书过期、时钟偏差、DNS 冲突）都会直接印在脸上
journalctl -u mihomo -f --lines=50
# 桌面版 Clash Verge Rev 服务日志：
journalctl -u clash-verge-service -f --lines=50
```

看输出结果的逻辑非常直白：
- **第 1 步没输出**：进程压根没起来，或者配置文件语法错了导致启动退出，直接看第 5 步日志。
- **第 2 步返回 `204`**：说明你的 Mihomo 和机场节点 100% 是通的！问题一定出在你的应用程序（Docker 没配 systemd、Git 没配代理、终端没开变量、浏览器装了代理插件冲突），不要再去折腾节点和订阅。
- **第 2 步卡住或报 `502 / EOF`**：说明节点本身超时、服务器系统时间偏差超过 90 秒（敲 `timedatectl` 检查 NTP 同步是否开启），或者机场入口被当前机房网络拦截，切节点或换备用订阅即可。

### 三个真实排障案例复盘（照着对号入座少踩坑）

光看命令有时还不够直观，分享三个我近半年亲自帮朋友远程修过的典型 Linux 代理疑难杂症，都是书本上不怎么写但实战里高频撞上的坑：

**案例一：Ubuntu 系统更新完内核重启，原本好好的 TUN 模式突然报错起不来**
一位做自动驾驶算法的朋友早上顺手点了 Ubuntu 系统更新，重启后 Clash Verge Rev 怎么开 TUN 都弹错误，日志里写着 `open /dev/net/tun: no such device`。查了一下发现是他更新了自定义低延迟内核但没同步装对应的 `linux-modules-extra` 包，导致 `tun` 内核模块压根没加载。敲一句 `lsmod | grep tun` 果然为空，再试 `sudo modprobe tun` 直接报找不到模块。装回对应内核版本的 `linux-modules-extra-$(uname -r)` 再重启，TUN 立刻满血复活。以后在精简版云服务器或自定义内核系统里开 TUN 失败，第一步先敲 `ls -l /dev/net/tun` 看看设备文件在不在。

**案例二：Docker 已经配了 systemd 代理，但 `docker build` 里执行 `pip install` 依然超时**
一位后端同学照着教程配好了 `docker.service.d/http-proxy.conf`，`docker pull` 确实飞快了，结果跑 `docker build -t myapp .` 时卡死在 Dockerfile 里的 `apt-get update` 和 `pip install`。这就是上面提过的**守护进程代理与构建容器代理分离**的典型误区：`dockerd` 只负责拉取基础镜像，真正执行 `RUN` 指令的临时容器默认拿不到宿主机的 `http_proxy`。最省事的修复方式是在构建时顺手把代理参数透传进去，并且加 `--network=host` 让构建容器能直接访问宿主机的 `127.0.0.1:7897`：
```bash
docker build --network=host \
  --build-arg HTTP_PROXY=http://127.0.0.1:7897 \
  --build-arg HTTPS_PROXY=http://127.0.0.1:7897 \
  -t myapp .
```
加完这三行参数，整个镜像构建过程从原来的 40 分钟超时直接缩到 1 分半钟跑完。

**案例三：高校实验室 Linux 开发机配好代理，每次 `curl` 或 `git pull` 都要先呆住 15 秒才开始走进度条**
远程看他的机器，测速节点延迟才 60 毫秒，跑满带宽也有几百兆，但只要一敲命令就先假死十几秒。用 `curl -v` 一看瞬间破案：实验室网络下发了教育网 IPv6 地址，而他本地 `getaddrinfo` 优先解析并尝试连接了目标域名的 IPv6 地址，或者试图先往 `::1:7897`（IPv6 回环）建连，等 IPv6 连接超时后才退回 `127.0.0.1:7897`。把代理环境变量里的 `localhost` 全部改成明确的 `127.0.0.1`，并在 Mihomo 配置里把 `ipv6: false` 关死，假死十几秒的毛病立刻消失，敲完回车秒出结果。

### 顺手收尾：高并发场景下的文件句柄与系统参数检查

如果你是在 Linux 服务器上跑并发抓包、批量同步代码仓库或者多容器同时对外发请求，偶尔会遇到刚跑几分钟代理就大面积报错，看 `journalctl -u mihomo` 满屏刷出 `accept: too many open files`。这并不是机场限流了，而是 Linux 默认给普通进程分配的打开文件描述符上限（`ulimit -n`）通常只有 `1024`，代理内核每转发一条连接就要同时占用本地和远端两个套接字，并发稍微一高就会瞬间撞墙。

上面给的 `mihomo.service` 里我已经提前写好了 `LimitNOFILE=1048576`，如果你是手工在终端或者 `tmux` 里前台跑二进制，记得先在当前 Shell 敲一句 `ulimit -n 65535`，或者在 `/etc/security/limits.conf` 里把 `* soft nofile 65535` 和 `* hard nofile 65535` 补齐。另外，如果你的 Linux 宿主机同时跑着 BBR 拥塞控制（敲 `sysctl net.ipv4.tcp_congestion_control` 看看是不是 `bbr`），在丢包率偏高的弱网环境下，对宿主机到机场中转入口那一段 TCP 链路的吞吐也有实打实的帮助。

平时在终端里下大文件（比如 Hugging Face 权重、海外开源镜像 ISO）如果用 `wget` 或 `aria2c`，顺手记两个省心参数：`wget` 默认直接认 `http_proxy` / `https_proxy`，不需要额外传参，但万一你只配了 SOCKS5 端口，`wget` 是不原生支持 SOCKS5 的，改走混合端口的 HTTP 协议最稳；而 `aria2c` 如果要强制走代理并且做断点续传，直接加 `--all-proxy="http://127.0.0.1:7897" -c -x 8`，哪怕半夜网络波动断了一次，重跑命令也会从断点接着下，不会白费流量。

Linux 折腾代理其实就这么回事：刚开始觉得命令多、组件散，一旦你摸透了“桌面代理 / 环境变量 / TUN 路由 / systemd 守护”这四层边界，配好一次之后，它就是所有操作系统里最安静、最可控、也最省心的代理平台。
