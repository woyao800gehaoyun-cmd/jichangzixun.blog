---
title: "Clash Verge Rev使用教程：安装、导入订阅与TUN配置全攻略｜机场资讯"
h1: "Clash Verge Rev使用教程"
description: "以帮朋友装机无数次的实操视角，手把手写透 Clash Verge Rev 全平台使用教程，涵盖下载防山寨、Mihomo 内核校验、订阅导入与品牌搭配、服务模式与 TUN 虚拟网卡权限、全局覆写（Merge）与扩展脚本、以及高频报错急救。"
answerFirst: "Clash Verge Rev 是目前桌面端最活跃、最稳妥的 Clash/Mihomo 图形客户端。新手正确上手只需五步：认准官方开源 Release 防山寨下载、确认内置内核为 Mihomo 稳定版、在“订阅”页粘贴标准机场订阅并单击卡片激活、按需开启系统代理或安装服务模式后启用 TUN 虚拟网卡、最后用规则模式验证国内外分流并用全局扩展配置锁住自定义规则。"
category: "客户端教程"
tags: ["Clash Verge Rev", "Mihomo", "TUN模式", "桌面代理教程"]
publishedAt: "2026-12-17"
updatedAt: "2026-12-17"
readingMinutes: 35
featured: true
schemaType: "HowTo"
faqs:
  - q: "Clash Verge Rev 的“系统代理”和“TUN 模式”有什么区别，应该开哪一个？"
    a: "系统代理只接管遵循操作系统代理设置的软件（如 Chrome、Edge、Safari 等浏览器），对终端命令（git、curl、pip）、游戏或部分桌面客户端无效；TUN 模式会创建虚拟网卡，接管整机三层网络流量。日常纯网页浏览开系统代理即可，开发者或需要全局接管桌面应用时建议安装服务模式并开启 TUN。"
  - q: "开启 TUN 模式时按钮是灰色的或者提示权限不足怎么办？"
    a: "这是因为没有安装系统服务（Service Mode）。进入 Clash Verge Rev 的“设置” -> “Clash 设置”，点击“服务模式”右侧的盾牌图标完成安装并重启客户端，即可在普通用户权限下正常开关 TUN 模式。"
  - q: "更新订阅后，我自己修改的分流规则被覆盖了怎么解决？"
    a: "不要直接修改订阅生成的配置文件。请使用“订阅”页的“全局扩展配置（Merge）”或“全局扩展脚本（Script）”，这样每次拉取机场最新节点时，你的自定义分流和 DNS 规则都会自动保留并合并生效。"
relatedSlugs: ["clash-airport-recommendation", "clash-meta-mihomo-tutorial", "airport-connected-no-internet", "airport-subscription-update-failed"]
---

自从原版 Clash 和老牌的 Clash for Windows 彻底停更之后，这两年我帮身边同事、同学、做跨境电商和写代码的朋友换电脑装代理客户端，十次里有九次装的都是 **Clash Verge Rev**。

原因很简单：它基于 Tauri（Rust + 系统 WebView）开发，内存占用比早年的 Electron 壳子轻得多，Windows、macOS、Linux 三端界面完全统一，默认内置目前最活跃的 **Mihomo（原 Clash Meta）** 内核，原生通吃 Shadowsocks 2022、Trojan、VLESS Reality、Hysteria2、TUIC 这些现代协议。更重要的是，它的“服务模式（Service Mode）”和“全局扩展配置（Merge）”做得非常顺手，调好一次就能长期无感用下去。

话虽如此，我每次远程帮新手装 Clash Verge Rev，发现大家踩的坑几乎一模一样：有人在搜索引擎里点第一条广告下了带木马的山寨安装包；有人导入订阅后忘了点一下卡片激活，急得满头汗问我为什么没网；有人死活打不开 TUN 模式，点一下开关就自己弹回去；还有人直接强制关机或者把软件杀掉了，结果第二天开机发现连国内网页都打不开了。

今天这篇教程，我不照搬冷冰冰的说明书，完全按我给朋友现场手把手装机的顺序来写——从怎么避开山寨下载、怎么放行杀毒软件、怎么选配靠谱机场导入激活，到服务模式授权开启 TUN、怎么用 Merge 覆写和 JS 脚本让自定义规则永不被覆盖，最后附上我攒了很久的现场急救排障表。只要跟着一步步走，不管你是纯小白还是程序员，看完这一篇就能把桌面端代理彻底搞定。

---

## 一、下载防山寨与安装前清场（新手第一步最容易踩的雷）

很多人的翻车不是从配置开始的，而是从**下载安装包那一刻**就开始了。因为原版 Clash 停更后，网上冒出来一大堆打着“Clash Verge 中文官网”“Clash 免费高速版”旗号的钓鱼站，轻则给你捆绑流氓推广软件，重则直接往安装包里塞木马偷你电脑里的钱包和剪贴板。

### 1. 怎么认准真正的官方安装源
- **唯一正源**：Clash Verge Rev 是开源项目，官方发布页在 GitHub 的 `clash-verge-rev/clash-verge-rev` 仓库下的 Releases 页面。凡是要求你付费下载安装包、关注公众号领解压密码、或者域名花里胡哨的所谓“中文下载站”，一律关掉别碰。
- **核对自己的电脑架构，别下错版本**：
  - **Windows 常规台式机/笔记本（Intel / AMD 处理器）**：认准文件名带 `x64-setup.exe` 的安装包（不要下便携版 `.zip` 给新手用，安装版自带服务注册更省心）。
  - **Windows ARM 笔记本（如 Surface Pro ARM / 骁龙 X 芯片）**：选 `arm64-setup.exe`。
  - **macOS（M1 / M2 / M3 / M4 芯片）**：选 `aarch64.dmg`。
  - **macOS（老款 Intel 芯片）**：选 `x64.dmg`。
  - **Linux（Ubuntu / Debian / Arch 等）**：优先 `.deb` 或 `.AppImage`，命令行和守护进程细节可顺手参考站内 [Linux机场客户端指南](/articles/linux-airport-client-guide/)。

### 2. 安装前必须先做“桌面清场”
在双击安装包之前，请花 30 秒检查一下电脑右下角托盘（macOS 看右上角菜单栏）：
- 如果你之前装过 v2rayN、旧版 Clash for Windows、某款游戏加速器或者公司自带的 VPN 客户端，**先右键彻底退出它们**，最好把它们自带的“系统代理”开关先关掉。
- 为什么要清场？因为两套代理工具同时抢占本地监听端口（比如 `7890`/`7897`）或者互相改写 Windows 的注册表代理设置，轻则端口冲突内核起不来，重则两层虚拟网卡打架导致整台电脑彻底断网。

### 3. 安装过程中的拦截与报错处理（Windows & macOS）
- **Windows SmartScreen 蓝色弹窗拦截**：开源软件没有花大价钱买微软商业代码签名，双击 `setup.exe` 时 Windows 经常会弹蓝框提示“Windows 已保护你的电脑”。只要你确认是从官方 GitHub Release 下载的，直接点左上角的 **“更多信息” -> “仍要运行”** 即可。
- **杀毒软件误杀内核（高频大坑！）**：国内装了 360、电脑管家、火绒，甚至 Windows 自带的 Defender，偶尔会把 Clash Verge Rev 安装目录里的 `verge-mihomo.exe` 当成风险程序悄悄隔离掉。症状是软件界面能打开，但一切开关都报错、内核状态红叉。**预防办法**：安装完成后，直接把 Clash Verge Rev 的安装目录（默认在 `C:\Program Files\Clash Verge`）加进杀毒软件的排除项/信任区。
- **macOS 提示“应用已损坏，无法打开”或“无法验证开发者”**：这是苹果 Gatekeeper 的常规拦截，不是文件真坏了。先把图标拖进 `Applications`（应用程序）文件夹，然后打开 macOS 的“终端（Terminal）”，粘贴下面这行命令回车，输入你的开机锁屏密码（输入时屏幕上不会显示星号，盲打完回车就行）：
  ```bash
  sudo xattr -r -d com.apple.quarantine "/Applications/Clash Verge.app"
  ```
  执行完再双击启动，就能顺畅打开。

---

## 二、打开软件后先做三项“体检”（别急着填订阅）

软件第一次启动后，界面默认是中文（如果显示英文，点左侧菜单最下面的齿轮图标 `Settings` -> `Language` 切回简体中文）。在导入机场订阅之前，按我帮朋友装机的习惯，先检查三个基础选项，把地基打牢：

1. **确认内核为 Mihomo（Clash Meta）最新稳定版**
   点左侧 **“设置” -> “Clash 设置” -> “Clash 内核”**。确认当前选中的是带 **Mihomo / Clash Meta** 字样的内核版本，不要切到老旧的 Alpha 测试版（除非你在追某个极新特性），更不要用早就停更的旧版原核。如果旁边有刷新/升级按钮，顺手确认内核状态是正常的。
2. **检查混合端口（Mixed Port）**
   在 **“Clash 设置”** 里可以看到“混合端口”，新版 Clash Verge Rev 默认是 **`7897`**（老版 Clash 是 `7890`）。所谓混合端口，就是同一个端口号同时支持 HTTP 代理和 SOCKS5 代理，方便浏览器和终端统一调用。如果你电脑上平时跑着本地开发服务刚好占用了 `7897`，点一下把它改成 `7899` 或 `17897` 之类的空闲端口就行。
3. **打开“统一延迟（Unified Delay）”与记忆节点**
   在设置里开启统一延迟后，测速结果会去掉握手差异干扰，更贴近你实际打开网页的真实体感。同时确认软件重启后会记住你上次手动选中的节点，免得每次重启电脑都被重置回默认组。

---

## 三、机场订阅准备与导入激活全流程（附 6 家核验品牌搭配建议）

先跟纯新手说一句大实话：**Clash Verge Rev 本身只是一个空壳客户端，里面不带任何免费节点**。你必须先在靠谱的机场服务商那里买一份套餐，拿到你的专属 **Clash 订阅链接**，填进软件里才能正常联网。

### 1. 没买过机场？这 6 家本站核验品牌按需直接挑
为了防止新手在外面随便搜到用三天就跑路的野鸡小站，下面直接按本站核验的 1→6 真实排位，给你理清这 6 家对 Clash Verge Rev / Mihomo 适配极好的自有品牌怎么选：

1. **[光年梯](/brands/guangnianti/)**（排第 1，优惠码 `GNT80`，官网直达：[https://gnt001.gntvipaff.cc/#/?code=3Nq3FpHu](https://gnt001.gntvipaff.cc/#/?code=3Nq3FpHu)）
   - **适合谁**：想一步到位、最怕折腾的绝大多数桌面用户。光年梯稳、线路流畅、速度快、客服处理快，下发的 Clash YAML 非常规范，导入 Clash Verge Rev 直接出流量进度条和清爽分组。
   - **怎么买划算**：试水选 **基础 ¥18/120G**；日常办公/查资料/用 AI 首推 **¥89/年（每月 50G）**；轻度用户或想囤个永久备胎，直接冲 **¥89/200G 不限时流量包**。
2. **[极连云](/brands/jilianyun/)**（排第 2，优惠码 `JLY888`，官网直达：[https://haozevpn02.jlyvipaff.com/#/?code=6aTAi9bW](https://haozevpn02.jlyvipaff.com/#/?code=6aTAi9bW)）
   - **适合谁**：高负载稳速党、重度开发/大流量下载党，或者想和光年梯组“双机场自动故障转移”的玩家。线路顺、高并发拉满带宽也不易掉速，客服处理同样利索。
   - **怎么买划算**：入门 **基础 ¥18/100G**；长期主力首推 **¥96/年（每月 60G）**；看 4K 或拉大型镜像直接看 **500G ¥60** 或 **1T ¥122** 大包。
3. **[快狸](/brands/kuaili/)**（排第 3，优惠码 `kl888`，官网直达：[https://aolaiyun01.kuailiaff.com/#/?code=AFR8PsiY](https://aolaiyun01.kuailiaff.com/#/?code=AFR8PsiY)）
   - **适合谁**：学生党与中大流量性价比玩家。入门 **¥15/50G 起**，中度看视频刷网页可以直接上 **灵狸 ¥35/250G**，Mihomo 订阅导入顺畅。
4. **[速界](/brands/sujie/)**（排第 4，优惠码 `sujie888`，官网直达：[https://pygllc.speedworldaff.cc/#/?code=7s0EsI7w](https://pygllc.speedworldaff.cc/#/?code=7s0EsI7w)）
   - **适合谁**：偏爱月付灵活控制的上班族。入门 **¥15/50G 起**，主力 **极速 ¥25/130G** 刚好卡在日常够用又不浪费的甜点档。
5. **[边缘节点](/brands/bianyuanjiedian/)**（排第 5，优惠码 `xk808`，官网直达：[https://wep.edgenovaaff.com/#/?code=4wmwcLDL](https://wep.edgenovaaff.com/#/?code=4wmwcLDL)）
   - **适合谁**：需要多一个独立上游线路做补充订阅的玩家，**¥25/100G** 套餐简单透明。
6. **[可信云](/brands/kexinyun/)**（排第 6，优惠码 `kxy80`，官网直达：[https://everett7623.kosingaff.com//#/?code=4PQnpXx6](https://everett7623.kosingaff.com//#/?code=4PQnpXx6)）
   - **适合谁**：既支持 **¥15/60G 起** 低门槛入门，也提供 **旗舰 ¥200/1.2T** 给多设备家庭或大流量同步场景。

想看更详细的 6 家横评和选型验货方法，可以回头翻一下 [Clash机场推荐](/articles/clash-airport-recommendation/)。

### 2. 手把手导入订阅（盯紧第 4 步，别漏掉！）
1. 登录你买好的机场官网后台，在仪表盘找到 **“一键订阅” -> “复制订阅地址”**（如果后台区分格式，优先点 **“复制 Clash 订阅”**）。
2. 切回 Clash Verge Rev，点击左侧菜单的 **“订阅（Profiles）”**。
3. 在顶部的输入框里 `Ctrl + V`（macOS 为 `Cmd + V`）粘贴刚才复制的链接。
   - **避坑检查**：用肉眼扫一下粘贴进去的开头和结尾，确保它是干干净净的 `https://...`，没有把机场网页上的“点击复制”四个中文字或者多余空格粘进去。
4. 点击输入框右侧的 **“导入（Import）”** 按钮。等两三秒，下方会弹出一个新的配置卡片，卡片上会显示机场名字、进度条（已用流量 / 总流量）和到期日期。
5. **新手头号翻车点来了：鼠标左键单击这张刚生成的卡片，让它边缘亮起蓝色/高亮选中框！**
   我至少帮二十个朋友排过这个“乌龙”——他们点完导入看到卡片出来了，以为这就完了，结果压根没点击选中它，软件还在跑内置的空白默认配置，折腾半小时以为机场挂了。记住：**不点亮卡片，配置就不生效！**
6. **顺手开启定时自动更新**：右键点击这张激活的卡片 -> 选择 **“编辑信息”** -> 在 **“更新间隔（分钟）”** 里填 **`1440`**（也就是每 24 小时自动向机场同步一次最新节点，防止哪天机房换了入口 IP 你这边还连着老地址），点保存。

> **如果点导入直接报错 `Failed to fetch profile` 怎么办？**
> 别慌，大概率是两件事之一：要么你电脑系统里残留了旧软件的失效系统代理（先关掉 Windows/macOS 系统代理重试）；要么是这个订阅域名在你的本地宽带直连环境下被干扰了。去机场后台找一下“备用订阅地址”，或者点导入按钮旁边的下拉/配置项勾选“使用系统代理更新”（如果你手里还有另一个能用的节点），详细急救步骤可以看 [订阅更新失败排查指南](/articles/airport-subscription-update-failed/)。

---

## 四、代理模式、真连接测速与验证分流

订阅卡片点亮之后，离流畅上网只差最后两步：选模式和挑节点。

### 1. 搞懂顶部三种代理模式，日常 95% 选“规则”
点击左侧菜单的 **“代理（Proxies）”**，最上方能看到三个模式切换按钮：
- **规则（Rule）— 日常默认首选**：软件按照内置的分流规则自动判断，淘宝、微信、B 站、国内网银、公司内网全部走本地宽带直连（`DIRECT`），Google、GitHub、ChatGPT、YouTube 才走海外代理。既不拖慢国内网速，也不白烧你的机场流量。
- **全局（Global）— 仅用于排障或特殊场景**：不管国内国外，所有流量一股脑全塞进你选的那个海外节点。如果你遇到某个冷门海外小众网站在规则模式下打不开，可以临时切“全局”测试一下——如果全局能打开、规则打不开，那就说明这个域名漏在了规则表外面，待会儿加进覆写规则就行。**千万别平时一直挂着全局**，否则看个国产剧半小时能吃掉你几个 G 的代理流量。
- **直连（Direct）**：相当于把代理流量全关掉，所有请求直接走本地宽带。

### 2. 跑一次真连接测速，挑出顺手的节点
在 **“代理”** 页面里，找到主策略组（一般叫 `节点选择`、`PROXY` 或机场自定义的图标分组），点击这个分组右上角的 **闪电图标** 开始测速。
- 等三五秒，每个节点后面会冒出绿色或橙色的数字（单位是毫秒 `ms`），连不上的会显示红色 `Timeout`。
- **怎么看数字挑节点**：
  - 平时查资料、看视频、刷网页：优先挑 **香港、新加坡、台湾、日本** 里延迟在 `30ms–110ms` 之间、且节点名字里标着 **`1x`（或未标高倍率）** 的节点。
  - 用 ChatGPT、Claude、Gemini 这类对地区和 IP 纯净度敏感的 AI 工具：直接避开香港节点，去挑 **美国、日本、新加坡** 里延迟稳定（美区通常 `140ms–210ms` 都很丝滑）的节点。
  - 别迷信延迟最低的那一个：如果某个节点写着 `50ms` 但名字里带着 `3x` 倍率，除非你流量多到用不完，否则日常还是老老实实选 `1x` 节点。

### 3. 三十秒验收：确认国内外分流没有“串线”
每次帮朋友装完，我都会带他们做一次三十秒快速验收，确保配置不是“假正常”：
1. **测国内直连**：打开国内测速网或 B 站随便点开一个 1080P 视频，同时扫一眼 Clash Verge Rev 左侧“连接”面板。如果对应域名后面显示的是 **`DIRECT`**，且进度条秒开不卡顿，说明国内流量没有绕道海外白白烧你的机场流量。
2. **测海外代理**：打开 Google 搜一个词，再顺手打开一个查 IP 页面（或终端敲 `curl -s https://api.ipify.org`）。确认返回的公网 IP 与你选中的节点地区一致，且打开网页不需要转圈等半天。
3. **测 AI 合规性**：如果你用 ChatGPT、Claude 或 Gemini，打开网页确认没有弹出地区不支持或无限人机验证。只要这三步全部绿灯，这台电脑的日常上网环境就已经稳稳过关了。

---

## 五、系统代理 vs TUN 虚拟网卡模式：权限、服务模式与避坑全解

这一节是整个 Clash Verge Rev 教程里最关键、也是我被朋友问得最多的一块。很多人明明在 Chrome 里能上 Google 了，一打开终端敲 `git clone` 或者打开 Cursor / Claude 桌面端就报错连不上网，根源就是没搞懂 **系统代理** 和 **TUN 模式** 的区别。

### 1. 一句话分清两者该开哪一个
- **系统代理（System Proxy）**：相当于给操作系统贴了张告示牌，写着“要出门请走 7897 端口”。Chrome、Edge、Safari 这些听话的浏览器会老老实实照做；但 Windows 命令行（CMD / PowerShell）、macOS 终端里的 `git`/`curl`/`pip`/`npm`、Docker、部分桌面 AI 客户端、游戏客户端根本不看这张告示牌，依然硬往外撞，所以它们在纯系统代理下会全部超时。
- **TUN 模式（虚拟网卡模式）**：Clash Verge Rev 直接在你的操作系统底层装一张“虚拟网卡”，把整台电脑的三层网络流量全部接管过来，再按你的规则表分流。**不管这个软件听不听话、支不支持代理设置，只要走网卡发包，全都能被精准分流**。

**实操建议**：
- 如果你平时只用浏览器查资料、看 YouTube、收发网页版邮件：**只开“系统代理”就足够了**，最轻量、对局域网影响最小。
- 如果你是程序员、科研党、需要用桌面版 AI 工具、玩外服游戏，或者嫌给每个终端配环境变量太麻烦：**直接安装服务模式，开启 TUN 模式**！

### 2. 手把手安装服务模式（解决 TUN 开关灰色 / 点开就弹回）
很多新手直接点首页的 **“虚拟网卡模式（TUN）”**，发现按钮是灰的，或者打开 1 秒钟又自己跳回关闭状态。这是因为创建和接管虚拟网卡需要操作系统最高权限，普通用户身份运行 Clash Verge Rev 没权干这活。

千万别每次右键“以管理员身份运行”软件（那样开机自启会失效，而且在 Windows 下拖放文件都受限），正确姿势是安装官方自带的 **服务模式（Service Mode）**：

1. 点左侧菜单 **“设置”** -> 找到 **“系统设置”** 或 **“Clash 设置”** 区域里的 **“服务模式（Service Mode）”**。
2. 点击这一行右侧的 **小盾牌图标**（或者“安装”按钮）。
3. **Windows 系统**：会弹出系统的 UAC 管理员授权确认框，点 **“是”**；如果装了火绒/360 弹出“正在注册系统服务”，务必点 **“允许”**。
4. **macOS 系统**：会弹出系统密码验证框，输入你的 Mac 登录密码并授权。
5. 等几秒钟，服务安装完成，Clash Verge Rev 会自动重启一次内核，此时小盾牌图标变成 **绿色激活状态**。
6. 回到左侧 **“设置”** 顶部，把 **“虚拟网卡模式（TUN）”** 的开关打开。如果开启成功，开关会稳稳停留在开启状态，Windows 的“网络连接”里也能看到多出一张名为 `Meta` 或 `Clash` 的虚拟网卡。

### 3. 开启 TUN 后，还要不要开“系统代理”？
这是个高频误区。**开启 TUN 模式后，我强烈建议把“系统代理”关掉**（纯 TUN 运行）。
虽然两者同时开在大多数情况下也能上网，但在某些软件（尤其是 Electron 套壳应用、部分 Python 请求库或企业内部客户端）里，流量会先走一遍系统代理、再撞一遍 TUN 路由，偶尔引发莫名其妙的 TLS 握手报错或者端口环路。纯 TUN 模式既干净又省心；只有当你遇到极个别特殊工具（比如需要显式 HTTP 代理端口的抓包软件）时，再按需临时打开系统代理。

### 4. TUN 模式下的三个常见小毛病与协议栈选择
- **电脑合盖睡眠唤醒后，TUN 偶尔断网**：这是因为网卡休眠重连后路由表没刷新。解决办法很简单，点一下托盘图标把 TUN 开关关掉等 2 秒再打开，或者在“连接”页点一下“关闭全部连接”，立刻恢复。
- **开着 TUN 进不去公司内网、打不开路由器后台（`192.168.1.1`）或连不上 NAS**：这是因为缺少局域网直连和 `fake-ip-filter` 放行。别急，下一节的“全局扩展配置（Merge）”一次性给你根治。
- **TUN 协议栈（Stack）选 `Mixed` 还是 `gVisor`？**：在“设置 -> 虚拟网卡设置”里，你会看到 `System`、`gVisor`、`Mixed` 三个选项。平时直接认准 **`Mixed`（混合栈）**，它让 TCP 走系统原生栈保证满速下载、UDP 走用户态 gVisor 保证稳定性，是兼顾性能和兼容性的默认最优解。只有在极少数老旧 Windows 精简版系统或者装了某些强势企业安全软件的电脑上，如果开 `Mixed` 出现蓝屏、网页间歇性打不开或者 CPU 飙高，再把它改成纯 **`gVisor`**，通常立刻稳如老狗。

### 5. 如果暂时不想开 TUN，怎么让终端与系统代理少踩坑？
有些朋友的公司电脑被 IT 部门锁死了管理员权限，压根装不了服务模式，也开不了 TUN，只能老老实实只用“系统代理”。这种情况下做好两件事，照样能用得很舒服：
1. **配好“系统代理绕过（Bypass）”列表**：点进 **“设置” -> “系统设置” -> “系统代理设置”**，在“代理绕过”里确认已经包含了 `localhost;127.*;10.*;172.16.*;192.168.*;*.local`，并且把你们公司内网的域名后缀（比如 `*.corp.example.com`）顺手补进去。这样即便开着系统代理，访问内网 OA、Jira、GitLab 也不会绕进 Clash 端口白走一圈。
2. **用一条快捷命令给终端临时通网**：在 Clash Verge Rev 里点左侧“设置”，找到 **“复制环境变量”** 快捷按钮（有的版本在代理端口旁边，直接点一下就能复制带当前混合端口 `7897` 的 `export` 或 `$env:` 命令）。打开终端随手一粘一回车，当前窗口里的 `git`、`npm`、`pip`、`curl` 以及 Codex CLI 立刻就能顺畅走代理，关掉窗口自动还原，完全不污染系统全局环境。

---

## 六、核心进阶：全局扩展配置（Merge）与扩展脚本（Script）保姆级实战

用 Clash Verge Rev 用到第二周，你一定会碰到这个烦恼：我想让公司内网直连、想让 OpenAI 和 Claude 固定走海外节点、想把机场自带的烂 DNS 换掉——结果辛辛苦苦右键订阅文件改了半天，第二天订阅一自动更新，辛辛苦苦改的东西全没了！

记住一条铁律：**永远不要直接修改机场拉取下来的原始订阅文件**。Clash Verge Rev 专门设计了两把神器来解决“既要自动更新机场节点，又要永久保留个人定制”的矛盾：一个是 **全局扩展配置（Merge）**，一个是 **全局扩展脚本（Script）**。

### 1. 方案 A：用全局扩展配置（Merge）接管 DNS、TUN 与常用分流（推荐 90% 用户）
Merge 的逻辑很像“贴膜”：每次机场更新完节点，软件都会自动把你写在 Merge 里的 YAML 覆盖并合并上去，永远不会丢。

**操作路径**：点击左侧 **“订阅（Profiles）”** -> 在页面右侧或底部找到 **“全局扩展配置（Merge）”** 卡片 -> 右键选择 **“编辑文件”** -> 把下面这套我自己在多台 Windows 和 Mac 上跑了很久的稳定模板粘进去保存：

```yaml
# Clash Verge Rev 全局扩展配置（Merge）实操稳定版
# 功能：防 DNS 泄漏、修复局域网/NAS/校园网/微信语音、优化 TUN 堆栈、置顶常用规则

dns:
  enable: true
  ipv6: false
  respect-rules: true
  enhanced-mode: fake-ip
  fake-ip-range: 198.18.0.1/16
  fake-ip-filter:
    # 放行局域网与本地设备域名（解决 NAS、打印机、局域网共享失联）
    - "*.lan"
    - "*.local"
    - "*.home.arpa"
    # 放行 Windows 网络连通性检测（解决任务栏小地球图标误报无网络）
    - "+.msftconnecttest.com"
    - "+.msftncsi.com"
    # 放行时间同步服务器（防止系统时钟同步失败导致全节点超时）
    - "ntp.*.com"
    - "+.ntp.org"
    - "time.*.com"
    # 放行 QQ 登录与 STUN 语音穿透（解决微信语音、游戏联机异常）
    - "localhost.ptlogin2.qq.com"
    - "+.stun.*.*"
    - "+.stun.*.*.*"
    - "+.stun.*.*.*.*"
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
    "geosite:cn,private":
      - https://dns.alidns.com/dns-query
      - https://doh.pub/dns-query
    "geosite:geolocation-!cn":
      - "https://1.1.1.1/dns-query#节点选择"
      - "https://8.8.8.8/dns-query#节点选择"

tun:
  enable: true
  stack: mixed
  auto-route: true
  auto-detect-interface: true
  strict-route: true
  dns-hijack:
    - "any:53"
    - "tcp://any:53"
  route-exclude-address:
    - 192.168.0.0/16
    - 10.0.0.0/8
    - 172.16.0.0/12

# prepend-rules 会把你的规则强行插到机场原有规则的最前面（优先级最高）
prepend-rules:
  # 1. 局域网与公司内网段强制直连（务必保留 no-resolve）
  - IP-CIDR,192.168.0.0/16,DIRECT,no-resolve
  - IP-CIDR,10.0.0.0/8,DIRECT,no-resolve
  - IP-CIDR,172.16.0.0/12,DIRECT,no-resolve
  # 2. 常用 AI 与开发核心域名强制走代理（注意策略组名要和你订阅里的一致）
  - DOMAIN-SUFFIX,openai.com,节点选择
  - DOMAIN-SUFFIX,chatgpt.com,节点选择
  - DOMAIN-SUFFIX,claude.ai,节点选择
  - DOMAIN-SUFFIX,anthropic.com,节点选择
  - DOMAIN-SUFFIX,github.com,节点选择
  - DOMAIN-SUFFIX,githubusercontent.com,节点选择
  # 3. 避免国内大型网盘或下载工具走代理白烧流量（按进程名直连示例）
  - PROCESS-NAME,BaiduNetdisk.exe,DIRECT
  - PROCESS-NAME,Thunder.exe,DIRECT
```

> **保存前必看的一句防错提醒**：上面配置里写了两处 `节点选择`（一处在 `nameserver-policy` 里，一处在 `prepend-rules` 里）。**这个名字必须和你当前激活的机场订阅里的主策略组名一字不差**！比如你的机场策略组如果叫 `🚀 节点选择` 或者 `PROXY`，你必须把模板里的 `节点选择` 改成完全相同的字符串（连 Emoji 和空格都要一样），否则保存时内核会报错说找不到这个策略组。

### 2. 方案 B：用全局扩展脚本（Script）自动适配任意机场策略组名
如果你手里同时订阅了两三家机场（比如主力用光年梯、备用用极连云或快狸），每家机场的主策略组名字都不一样，来回改 Merge 里的名字很烦人。这时候就可以祭出 Clash Verge Rev 的 **全局扩展脚本（Script）**，写十几行简单的 JavaScript，让它自动读取当前订阅的第一个策略组名字并把你的自定义规则插进去，换哪家机场都不报错！

操作路径：**“订阅”页 -> 找到“全局扩展脚本” -> 右键编辑**，粘贴以下脚本保存：

```javascript
// Clash Verge Rev 全局扩展脚本：自动识别当前机场主策略组名并置顶自定义分流
function main(config) {
  if (!config || !Array.isArray(config["proxy-groups"]) || config["proxy-groups"].length === 0) {
    return config;
  }

  // 自动获取当前订阅的第一个主策略组名称（免去手动核对 Emoji 和空格的麻烦）
  const mainGroup = config["proxy-groups"][0].name;

  // 定义你希望最高优先级生效的自定义规则
  const customRules = [
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    `DOMAIN-SUFFIX,openai.com,${mainGroup}`,
    `DOMAIN-SUFFIX,chatgpt.com,${mainGroup}`,
    `DOMAIN-SUFFIX,claude.ai,${mainGroup}`,
    `DOMAIN-SUFFIX,anthropic.com,${mainGroup}`,
    `DOMAIN-SUFFIX,github.com,${mainGroup}`,
    "PROCESS-NAME,BaiduNetdisk.exe,DIRECT"
  ];

  // 将自定义规则插入到原有规则列表的最顶部
  config.rules = Array.isArray(config.rules)
    ? [...customRules, ...config.rules]
    : customRules;

  return config;
}
```

保存后回到“代理”页或者“连接”页测试一下，你会发现无论切到光年梯、极连云还是速界，你的内网直连和 AI 规则全都稳稳生效，再也不会因为策略组名字对不上而弹窗报红。

### 3. 方案 C：给 AI 工具与重度开发单拉独立策略组（告别“自动测速把 AI 踢掉线”）
如果你平时高频使用 ChatGPT、Claude、Gemini、Cursor 或 Codex，直接把 AI 域名扔进机场默认的主策略组其实埋着两个暗雷：一是很多机场默认主策略组挂的是 `url-test` 自动测速，写代码写到一半它给你切了一次节点，长连接直接断流；二是主策略组往往把香港节点排在最前面，而三大 AI 平台全都不支持香港出口。

我自己在 Clash Verge Rev 里最稳的做法，是用扩展脚本动态生成一个叫 **`🤖 AI 专属`** 的手动锁定（`select`）策略组，并自动把节点名字里带“香港”“HK”“Hong Kong”的节点全部过滤掉，只保留美、日、新、台等合规节点，同时把所有 AI 核心域名全部指过去。下面这段脚本你可以直接放进全局扩展脚本里用：

```javascript
// 自动筛掉香港节点，生成独立的 AI 专属手动策略组
function main(config) {
  if (!config || !Array.isArray(config.proxies) || config.proxies.length === 0) {
    return config;
  }

  // 过滤掉香港与无效信息节点（如剩余流量、到期时间等伪节点）
  const excludeRegex = /香港|HK|Hong\s?Kong|剩余|到期|官网|套餐|Traffic|Expire/i;
  const aiNodes = config.proxies
    .map((p) => p.name)
    .filter((name) => !excludeRegex.test(name));

  if (aiNodes.length > 0) {
    config["proxy-groups"] = config["proxy-groups"] || [];
    // 防止重复添加
    const exists = config["proxy-groups"].some((g) => g.name === "AI专用");
    if (!exists) {
      config["proxy-groups"].unshift({
        name: "AI专用",
        type: "select",
        proxies: aiNodes,
      });
    }
  }

  const mainGroup = config["proxy-groups"][0]?.name || "DIRECT";
  const aiGroup = aiNodes.length > 0 ? "AI专用" : mainGroup;

  const customRules = [
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    `DOMAIN-SUFFIX,openai.com,${aiGroup}`,
    `DOMAIN-SUFFIX,chatgpt.com,${aiGroup}`,
    `DOMAIN-SUFFIX,oaistatic.com,${aiGroup}`,
    `DOMAIN-SUFFIX,oaiusercontent.com,${aiGroup}`,
    `DOMAIN-SUFFIX,claude.ai,${aiGroup}`,
    `DOMAIN-SUFFIX,anthropic.com,${aiGroup}`,
    `DOMAIN-SUFFIX,gemini.google.com,${aiGroup}`,
    `DOMAIN-SUFFIX,aistudio.google.com,${aiGroup}`,
    `DOMAIN-SUFFIX,generativelanguage.googleapis.com,${aiGroup}`,
    `DOMAIN-SUFFIX,cursor.sh,${aiGroup}`,
    `DOMAIN-SUFFIX,cursor.com,${aiGroup}`,
  ];

  config.rules = Array.isArray(config.rules)
    ? [...customRules, ...config.rules]
    : customRules;

  return config;
}
```

这套脚本跑起来以后，你的日常浏览和看视频照样走延迟最低的香港高速节点，而 ChatGPT、Claude、Gemini、Cursor 全部稳稳钉在你手动挑好的美西或日本节点上，互不干扰，也不会因为节点自动跳转把长对话掐断。

### 4. 进阶玩法：把“光年梯 + 极连云”融合成双机场主备配置
用过两年以上代理的老玩家，电脑里基本都不会只留一家机场。不是说主力机场天天挂，而是只要你赶过一次凌晨两点交稿或者线上发版，恰好碰到某条国内入口线路半夜割接维护，你就知道“手头 5 秒切备用”有多值钱。

在 Clash Verge Rev 里做双机场融合，最省心的是 **“新建本地配置 + `proxy-providers` 外部节点集”** 的思路：
1. 主力放 **[光年梯](/brands/guangnianti/)**（¥89/年每月 50G 或 ¥89/200G 不限时），日常 90% 的流量走它，稳、线路顺、速度快；
2. 备用放 **[极连云](/brands/jilianyun/)**（基础 ¥18/100G 或 ¥96/年每月 60G），或者拿 **[快狸](/brands/kuaili/)**、**[速界](/brands/sujie/)** 的入门月付当临时替补；
3. 在 Clash Verge Rev 的“订阅”页点右上角“新建” -> 类型选 `Local`（本地配置），然后用 `proxy-providers` 把两家机场的订阅链接分别挂进去，再配一个 `fallback`（故障自动转移）策略组：排第一的是光年梯优选组，排第二的是极连云优选组。平时光年梯活着的时候，极连云连 1KB 流量都不扣；万一哪天光年梯某个入口临时波动，内核会在一次健康检查失败后自动无感切到极连云顶上，等你写完代码喝完咖啡，光年梯恢复了它又自动切回来。想直接抄完整的多机场聚合 YAML，可以移步看 [Clash Meta（Mihomo）配置教程](/articles/clash-meta-mihomo-tutorial/)。

---

## 七、学会看“连接（Connections）”面板：一眼抓出偷跑流量和规则漏洞

很多新手装完 Clash Verge Rev 后，左侧菜单除了“订阅”和“代理”之外，剩下的“连接”“规则”“日志”从来没点开过。其实 **“连接（Connections）”** 面板才是排查一切疑难杂症的 X 光机，花两分钟看懂它，以后遇到“网页打不开”“网盘怎么偷跑我机场流量”“AI 为什么报地区不支持”全都能自己秒定位。

### 1. 怎么看懂连接列表里的关键字段
点开左侧 **“连接”**，你会看到密密麻麻的实时网络请求在滚动，重点盯住四列信息：
- **主机 / 目标地址（Host）**：当前请求访问的是哪个域名（如果开启了 Sniffer 嗅探，原本的纯 IP 也会被还原成清晰域名）。
- **进程名（Process）**：到底是电脑里哪个软件发出的请求，比如 `chrome.exe`、`Cursor.exe`、`BaiduNetdisk.exe`、`WeChat.exe`。
- **命中规则（Rule）**：这条请求撞上了规则表里的哪一行（例如 `DOMAIN-SUFFIX(openai.com)` 或者最底部的兜底 `MATCH`）。
- **代理链（Chains）**：它最终从哪条路线出去了，比如 `AI专用 -> 美国 01` 或者直接 `DIRECT`（本地直连）。

### 2. 三个最实用的实战抓虫场景
- **抓流量刺客**：如果你发现机场流量莫名其妙一天掉了十几个 G，点开“连接”页，按 **“下载量（Download）”从大到小排序**，排在最前面、且代理链不是 `DIRECT` 的那个进程，就是罪魁祸首！常见元凶包括迅雷、百度网盘、Steam 下载服务器、Windows 系统更新、或者某个走海外 CDN 的同步盘。看清它的进程名后，直接往 Merge 里的 `prepend-rules` 加一条 `PROCESS-NAME,<进程名>,DIRECT`，立刻止血。
- **查 AI 为什么报地区不支持**：在连接页顶部的搜索框里输入 `openai`、`claude` 或 `google`，然后刷新一下网页。如果你发现 `gemini.google.com` 走了美国节点，但下面紧跟着一条 `generativelanguage.googleapis.com` 却走了 `香港 02`，或者某条请求命中了 `DIRECT` 走了直连，那破案了——这就是典型的**分流撕裂**，把漏网的域名补进你的自定义规则里即可。
- **切完节点后网页还是老报错，记得“断旧连”**：很多人换完节点后立刻刷新网页，发现还是提示地区错误，这是因为浏览器和 AI 网站之间还复用着上一条节点的 HTTP/2 或 HTTP/3 长连接（Keep-Alive）。切完节点后，顺手去“连接”页点一下右上角的 **“关闭全部连接（Close All）”**（或者只关掉对应域名那几条），强制浏览器用新节点重新握手，立刻见效。

---

## 八、日常运维与跨系统细节：开机自启、浏览器冲突、局域网共享与换机备份

把代理装好只是第一步，下面这六个我在自己主力 Windows 台式机和 MacBook 上攒出来的运维习惯，能帮你躲开 90% 的莫名其妙的隐形坑，让 Clash Verge Rev 彻底变成一个“装完就忘了它存在”的底层基础设施：

### 1. 必须检查浏览器的“安全 DNS（DoH）”设置
这是最容易让人抓狂的隐形冲突之一。现在 Chrome、Edge 和 Firefox 默认都会开启自带的“安全 DNS（DNS over HTTPS）”。如果你在浏览器里开着它，又没有配置正确的劫持，浏览器会绕过 Clash Verge Rev 的本地 Fake-IP DNS，直接向外部加密服务器查询域名，导致**代理规则里的域名分流大面积失效、国内网站变慢、甚至部分海外网站提示连接重置**。
- **处理方法**：打开 Chrome/Edge 设置 -> 在顶部搜索框输入 `DNS` -> 点进“安全” -> 找到 **“使用安全 DNS”** -> 直接关闭（或者保持“使用您当前的服务提供商”），交给 Clash Verge Rev 里的 Mihomo DNS 统一接管分流。

### 2. Windows 与 macOS 各自的睡眠唤醒小脾气
- **Windows 台式机/笔记本**：开启“快速启动”或合盖休眠再唤醒后，偶发 TUN 网卡路由表没有跟着物理网卡一起刷新，表现为右下角小地球或者所有网页转圈。除了手动重开一次 TUN 开关，还可以把电源计划里的“允许计算机关闭此设备以节约电源”取消勾选（在设备管理器的物理网卡属性里设置），能大幅减少唤醒断网概率。
- **macOS 笔记本**：MacBook 合盖带去公司或咖啡厅切换 Wi-Fi 后，系统会自动更新 DHCP 和 DNS 列表。正常情况下 Clash Verge Rev 的 `auto-detect-interface: true` 会自动跟上，但如果发现切完 Wi-Fi 上不了网，点顶部菜单栏的 Clash 图标 -> 重启内核或关闭再开启 TUN，两秒恢复。

### 3. 什么时候该关掉 `ipv6`，什么时候该开？
你会注意到前面给的 Merge 模板里写着 `ipv6: false`。这是因为目前绝大多数国内家庭宽带虽然拿到了运营商分配的 IPv6 地址，但很多机场落地节点并不原生支持 IPv6 出站，或者开启 IPv6 后浏览器的 Happy Eyeballs 机制会优先尝试直连海外 IPv6 地址，结果白白卡顿几秒钟等超时再回退到 IPv4，甚至发生 **IPv6 DNS 泄漏**（访问查 IP 网站直接暴露你国内宽带的真实 IPv6）。除非你明确知道自己在访问纯 IPv6 内网资源或校园网 PT 站，否则桌面日常使用把 Clash 里的 `ipv6` 设为 `false` 是最省心、最稳妥的选择。

### 4. 开机自启与静默启动
在 **“设置” -> “系统设置”** 里，把 **“开机自启”** 和 **“静默启动”** 两个开关一起打开。以后每次开机，软件会悄悄缩在右下角系统托盘（macOS 在顶部状态栏）里默默拉起服务模式和 TUN 网卡，不会每次一开机就弹一个大窗口糊你脸上。

### 5. 局域网共享代理（给家里电视、Switch、PS5 或手机临时蹭网）
有时候家里的 Apple TV、Switch 游戏机或者访客手机没装代理客户端，想临时借用你电脑的 Clash Verge Rev 出海：
1. 在 **“设置” -> “Clash 设置”** 里打开 **“允许局域网连接（Allow LAN）”**。
2. 查一下你电脑当前的局域网 IP（Windows 打开 CMD 敲 `ipconfig` 看 IPv4 地址，比如 `192.168.1.105`；macOS 在系统设置 -> 网络里看）。
3. **Windows 防火墙别忘了放行**：如果手机或电视填完 IP 和端口死活连不上你电脑，八成是 Windows Defender 防火墙把 `7897` 端口的局域网入站请求给挡住了。确认当前 Wi-Fi 网络配置文件已设为“专用网络”，并在防火墙入站规则里放行 `verge-mihomo.exe` 或 `clash-verge.exe`。
4. 在电视或游戏机的 Wi-Fi 高级设置里，手动填上 HTTP 代理服务器 `192.168.1.105`，端口填 Clash 的混合端口（默认 `7897`）。
5. **安全红线提醒**：**一旦带着笔记本出门连咖啡厅、机场、酒店或学校的公共 Wi-Fi，务必立刻关掉“允许局域网连接”！** 否则同一张 Wi-Fi 下懂点技术的人扫一下端口，就能直接把你的电脑当跳板白嫖你的机场流量，甚至带来安全隐患。

### 6. 一键备份与换机迁移、日志级别控制
- **本地与 WebDAV 备份**：Clash Verge Rev 内置了本地备份和 WebDAV 同步功能（在 **“设置” -> “Verge 设置” -> “备份与恢复”** 里）。重装系统或换新电脑之前，点一下导出本地备份压缩包存进 U 盘，或者绑一个坚果云 WebDAV 定时备份，新电脑装完软件一键导入，所有的订阅链接、Merge 覆写、JS 脚本、端口偏好全部原样复活，五分钟搞定换机。
- **日志级别平时别开 `debug`**：平时把 **“设置” -> “Clash 设置” -> “日志级别”** 保持在 `info` 或 `warning` 就够了。只有在排查某个网站为什么连不上时，才临时切到 `debug` 看详细握手过程；排查完记得切回来，免得后台疯狂写日志占磁盘和内存。

---

## 九、Clash Verge Rev 高频翻车与急救排障手册

哪怕教程写得再细，每台电脑的防火墙、杀毒软件、宽带环境都不一样。我把过去两年帮身边朋友远程修 Clash Verge Rev 时撞见频率最高的 8 个问题做成了一张急救表，以后出毛病直接按症状对号入座：

| 异常现象 / 报错提示 | 90% 的真实原因 | 现场急救步骤（按顺序做） |
| :--- | :--- | :--- |
| **退出软件后，电脑彻底打不开任何网页（连百度都进不去）** | 异常强制关闭软件（如直接任务管理器杀进程或强制断电），导致 Windows/macOS 的“系统代理”开关卡死在开启状态，浏览器还在拼命往已经关闭的 `127.0.0.1:7897` 发请求 | **最快救法**：重新打开 Clash Verge Rev，手动把“系统代理”关掉再正常右键退出软件；如果软件打不开了，进 Windows “设置 -> 网络和 Internet -> 代理”，手动把“使用代理服务器”关掉即可秒恢复 |
| **浏览器报 `ERR_PROXY_CONNECTION_FAILED`** | Mihomo 内核压根没启动成功（常见于 `7897` 端口被其他软件占用、杀毒软件悄悄把 `verge-mihomo.exe` 删了，或者 Merge 覆写语法写错了） | 打开左侧 **“日志（Logs）”** 看最下面红色的报错行；检查杀毒软件隔离区恢复内核文件并加白名单；如果是 YAML 语法错，先临时清空 Merge 内容测试，或把混合端口改为 `7899` |
| **TUN 开关点开 1 秒就自动弹回关闭** | 1. 还没安装 Service Mode；2. 之前装过旧版 Clash 或其他 VPN 留下的虚拟网卡驱动冲突；3. 安全软件拦截了虚拟网卡创建 | 先按第五节重装一次“服务模式”并重启客户端；如果还弹回，打开 Windows 设备管理器 -> 网络适配器，把残留的其他 VPN/Clash 虚拟网卡卸载后重启电脑再开 |
| **节点测速全是绿色低延迟，但所有网页都打不开** | 1. Chrome/Edge 开启了浏览器自带的“安全 DNS（私有 DoH）”，绕过了 Clash 的 Fake-IP；2. Windows 防火墙拦住了内核出站；3. Fake-IP 缓存乱了 | 进浏览器设置搜“DNS”，关闭“使用安全 DNS”；在 Clash Verge Rev 设置里清理一次 Fake-IP 缓存；详见 [连接成功无法上网排查指南](/articles/airport-connected-no-internet/) |
| **导入或更新订阅提示 `Failed to fetch` / 超时** | 订阅域名在直连网络下被运营商干扰，或者系统残留了旧代理导致拉取走不通 | 先关闭系统代理直连试一次；若仍失败，去机场官网复制最新备用订阅链接，或在订阅设置里勾选“使用系统代理更新”；详见 [订阅更新失败排查指南](/articles/airport-subscription-update-failed/) |
| **全部节点测速清一色显示红字 `Timeout`** | 电脑系统时间比标准时间快或慢了 90 秒以上（Trojan/VLESS/VMess 协议会直接拒连）、套餐流量用光/过期，或者同时开了其他 VPN | 右键系统时钟 -> 调整日期和时间 -> 点击“立即同步”；登录机场后台核对剩余流量；彻底退出其他 VPN 与加速器；详见 [机场节点超时排查指南](/articles/airport-node-timeout-fix/) |
| **开着代理后，微信语音打不通、公司内网或路由器后台进不去** | 机场默认下发的配置没写 `fake-ip-filter` 和内网 `route-exclude-address`，局域网和 STUN 流量被误劫持进了虚拟网卡 | 直接套用本文第六节的 **Merge 全局扩展配置模板**，放行 `192.168.0.0/16`、`10.0.0.0/8` 和 `+.stun.*.*`，保存后重启连接立刻解决 |
| **macOS 大版本升级后，服务模式变红且 TUN 开不了** | 苹果系统大更新重置了后台守护进程权限 | 进入 Clash Verge Rev “设置 -> 服务模式”，先点卸载服务，重启软件后再重新点小盾牌安装并输入开机密码授权即可 |

---

## 十、参考资料与站内延伸阅读

- **参考依据**：本文安装、服务模式与配置覆写流程均依据 Clash Verge Rev 官方开源仓库文档（Tauri 架构与 Service Mode 说明）及 MetaCubeX Mihomo 配置规范实测整理。
- **站内延伸教程**：
  - [Clash机场推荐](/articles/clash-airport-recommendation/)：还没选好订阅？看 6 家核验品牌的详细实测排位与双机场主备聚合模板
  - [Clash Meta（Mihomo）配置教程](/articles/clash-meta-mihomo-tutorial/)：想把 DNS 分离、Sniffer 域名嗅探、MRS 二进制规则集彻底玩透，看这一篇
  - [小火箭使用教程](/articles/shadowrocket-tutorial/)：电脑配完 Clash Verge Rev，手机端 iPhone / iPad 用小火箭怎么配得一样丝滑
  - [机场连接成功无法上网排查指南](/articles/airport-connected-no-internet/)：遇到疑难断网故障时的系统化排查清单
