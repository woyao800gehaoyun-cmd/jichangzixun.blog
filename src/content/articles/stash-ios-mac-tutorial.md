---
title: "Stash使用教程：iOS/macOS原生Clash客户端配置与覆写攻略｜机场资讯"
h1: "Stash使用教程"
description: "资深老玩家手把手详解 Stash 在 iOS、iPadOS、macOS 与 Apple TV 上的全套配置教程，涵盖 Clash/Mihomo 订阅导入、1到6名机场搭配、Override 覆写语法、macOS 增强模式接管终端、iCloud 同步与十大报错排查。"
answerFirst: "Stash 是苹果全家桶里对 Clash/Mihomo YAML 生态还原度最高的原生客户端。正确上手只需五步：安装正版并在 macOS 装好 Helper 辅助工具、导入机场标准 Clash 订阅（实测首选光年梯或极连云）、开启 iCloud 同步让 iPhone/iPad/Mac 自动共享配置、通过独立覆写（Override）固化 DNS 与 AI/内网分流规则、在 iOS 开按需连接并在 macOS 启增强模式接管终端流量。"
category: "客户端教程"
tags: ["Stash教程", "iOS Clash客户端", "macOS代理", "Override覆写"]
publishedAt: "2026-12-17"
updatedAt: "2026-12-17"
readingMinutes: 26
featured: false
schemaType: "HowTo"
faqs:
  - q: "Stash 和 Shadowrocket（小火箭）、Quantumult X 最大的区别到底是什么？"
    a: "最大区别在于底层配置体系。Stash 原生吃透了 Clash 和 Mihomo 的 YAML 规范，如果你的电脑端已经在用 Clash Verge Rev 或 Mihomo，或者你买的机场主打精致的 Clash 策略组订阅，用 Stash 可以做到零转换直接粘贴导入，连地区分组、自动测速、故障转移和 rule-providers 全部原样保留，还能全苹果设备 iCloud 同步。"
  - q: "Stash 的 iOS 版和 macOS 版是买一次通用，还是需要分别购买？"
    a: "在非国区 App Store 里，Stash 的 iOS/iPadOS/tvOS 版与 macOS 版通常采用分别售卖或优惠捆绑包形式，具体以你购买当天 App Store 页面标注为准。两端一旦装好，登录你自己的国区 iCloud 账号就能自动云同步所有订阅文件和覆写规则。"
  - q: "我在 Stash 里改了机场的分流规则，下次更新订阅是不是全被覆盖掉了？"
    a: "如果你直接去改下载下来的订阅 YAML 文件，下次自动更新确实会被重置清空。Stash 的正确玩法永远是保持原订阅文件一字不动，把你自己的 DNS、AI 分流、公司内网直连和 TUN 排除网段全部写进独立的“覆写（Override）”文件里，订阅再怎么更新，覆写都会自动无损叠加生效。"
  - q: "macOS 上开启 Stash 增强模式（Enhanced Mode）后，连不上公司内网 SSH 或 Docker 镜像拉取异常怎么办？"
    a: "这是因为增强模式创建的 TUN 虚拟网卡把私网段或局域网 DNS 卷进了 Fake-IP 流程。在覆写文件里给 dns.fake-ip-filter 加上 *.lan、*.local 和公司内网后缀，再给 tun.exclude-routes 补上 192.168.0.0/16、10.0.0.0/8 和 172.16.0.0/12 就能立刻解决。"
relatedSlugs: ["clash-airport-recommendation", "clash-verge-rev-tutorial", "shadowrocket-tutorial", "airport-connected-no-internet"]
---

## 一、为什么苹果全家桶老玩家最后都会入坑 Stash？

帮身边朋友装了这么多年代理客户端，我发现大家的成长路线特别有规律：刚买 iPhone 的时候，十有八九先装一个便宜省心的 [Shadowrocket（小火箭）](/articles/shadowrocket-tutorial/)；等过两年工作了，桌上多了一台 MacBook Pro、手边多了一台 iPad，客厅甚至还添了一台 Apple TV，同时电脑端又习惯了 Clash Verge Rev 那套极其顺手的策略组体系——这时候很多人就会跑来问我：“有没有一款软件，能让我把电脑上那套 Clash 订阅原封不动搬进 iPhone 和 Mac，改一次规则所有苹果设备一起生效，再也不用每个端各折腾一遍？”

答案非常干脆：**Stash**。

我自己在 iPhone、iPad Pro 和 MacBook 上同时跑 Stash 已经很长时间了，它最打动资深玩家的地方，不是界面有多花哨，而是把四个让人头疼的跨端麻烦一次性根治了：

1. **原汁原味吃透 Clash / Mihomo YAML，彻底告别在线订阅转换**。以前用传统客户端，看到机场提供了一套写得非常精致的 Clash 订阅（带自动测速 `url-test`、故障转移 `fallback`、AI 独立策略组、流媒体独立分组、远程 `rule-providers` 规则集），你导进非 Clash 客户端时要么全被压平成一长串平铺列表，要么得找第三方在线转换网站折腾半天，既麻烦还有泄露订阅链接的风险。Stash 直接原生解析 Clash / Mihomo YAML，机场后台复制过来贴进去，所有策略组结构原封不动直接能用。
2. **现代协议栈覆盖极全，跟进速度快**。无论是省电稳健的 Shadowsocks（含 AEAD 与 2022）、穿透性极强的 Trojan 与 VLESS Reality、还是弱网抗丢包的 Hysteria2、TUIC、WireGuard、Snell，Stash 全系原生支持，拿来对接任何一家主流新锐机场都不会报“协议不支持”。
3. **无损覆写（Override）体系极其优雅**。这是我最喜欢 Stash 的地方。机场给的订阅难免有不合你胃口的地方——比如 DNS 没按你习惯配、漏了你常用的冷门开发站、或者没把公司内网段放进直连。在 Stash 里，你完全不用去碰原订阅文件，写一个几十行的 `.stoverride` 覆写模块挂上去，不管机场以后更新一百次订阅，你的私人定制永远稳稳叠加在最前面，从不丢失。
4. **真正的苹果全家桶 iCloud 同步 + Tile 仪表盘**。你在 Mac 大屏幕上舒舒服服敲完一份覆写配置、整理好订阅列表，打开 iCloud 同步，十秒后你兜里的 iPhone、沙发上的 iPad 甚至客厅的 Apple TV 全部自动同步到位。再加上首页可自定义的 Tile 磁贴，扫一眼就能看到流量余量、当前出口 IP 归属和常用服务解锁状态，用起来非常顺手。

当然，话说在前头：如果你手上只有一部 iPhone，平时也就选个节点刷刷视频，完全不碰策略组和 YAML，那用小火箭已经足够了；但只要你是**多台苹果设备用户**，或者**本身习惯 Clash 策略组分流思维**，Stash 绝对是把体验拉满的那块拼图。

---

## 二、Stash 挑 Clash 订阅的门道与六家实测机场排序（1 到 6 名）

Stash 本身也是“空壳客户端”，装好之后必须导入标准 **Clash / Mihomo 订阅** 才能联网。在给 Stash 配机场时，有三个细节比普通客户端更讲究：

- **必须原生下发标准 Clash YAML**：有些老旧小作坊机场的统一链接识别不准，给 Stash 吐出一堆 Base64 文本，结果直接报错 `YAML 格式错误`。正规机场在识别到 `Stash/` 请求头时，会直接返回规范的 Clash YAML 配置，并且附带 `Subscription-Userinfo` 流量头，让 Stash 首页直接回显剩余流量。
- **规则集不能过于臃肿**：在 Mac 上内存随便造，但在 iPhone/iPad 上，Stash 一样要遵守苹果给 NetworkExtension 划下的约 50MB 内存死线。如果某家机场的 Clash 订阅里硬塞了七八万条内联规则或者十几个巨型远程 `rule-providers`，手机端跑起来极易触发后台闪退。
- **策略组逻辑干净 + 晚高峰线路稳**：好的 Clash 订阅会把香港、日本、新加坡、台湾、美国分门别类理好，并且给 AI 服务和常规出海留好清晰分组，配合 Stash 选一次就能管半年。

结合本站 [品牌核验目录](/brands/) 长期在 iPhone + Mac 双端 Stash 上实测的 6 家自有核验品牌，我按综合稳定性、线路顺滑度、晚高峰速度、Clash 订阅规范度与客服处理效率，从第 1 到第 6 给你排好序：

| 排名 | 品牌名称 | 参考起步与主推套餐 | 专属优惠码 | Stash 双端实测亮点 | 推荐搭配场景 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 第 1 名 | **[光年梯](/brands/guangnianti/)** | 基础 ¥18/120G；主推 ¥89/年（50G/月）、¥89/200G 不限时 | `GNT80` | 稳、线路顺、速度快、客服处理快，Clash 订阅清爽不爆 iOS 内存 | 苹果全家桶闭眼入头号主力，或囤 200G 不限时做全端容灾备用 |
| 第 2 名 | **[极连云](/brands/jilianyun/)** | 基础 ¥18/100G；首推 ¥96/年（60G/月）、500G ¥60、1T ¥122 | `JLY888` | 高负载稳速、线路顺、客服快，Mac + iPad 多机并发跑大流量极稳 | 晚高峰 4K 影音、Mac 开发大体积拉取、多设备高频共用主力 |
| 第 3 名 | **[快狸](/brands/kuaili/)** | 入门 ¥15/50G 起；灵狸 ¥35/250G | `kl888` | 起步门槛低，中重度 250G 流量档性价比高 | 预算敏感、但每月 iPad+Mac 流量消耗在 200G 上下的用户 |
| 第 4 名 | **[速界](/brands/sujie/)** | 入门 ¥15/50G 起；极速 ¥25/130G | `sujie888` | 轻快均衡，130G 中档套餐切分精准 | 日常办公查资料、刷社媒与常规视频的均衡月付用户 |
| 第 5 名 | **[边缘节点](/brands/bianyuanjiedian/)** | 基础 ¥25/100G | `xk808` | 订阅结构干净，适合技术向开发与双订阅容灾 | 习惯在 Stash 里备第二套配置文件防单线波动的进阶玩家 |
| 第 6 名 | **[可信云](/brands/kexinyun/)** | 入门 ¥15/60G 起；旗舰 ¥200/1.2T | `kxy80` | 入门便宜且提供 1.2T 超大流量旗舰包 | 轻度试水，或工作室/家庭多台 Mac+Apple TV 消耗 TB 级大流量 |

### 逐家聊聊在 Stash 上的实操手感

1. **第 1 名：光年梯**（[官方核验注册入口](https://gnt001.gntvipaff.cc/#/?code=3Nq3FpHu)，优惠码 `GNT80`，详情见 [光年梯档案](/brands/guangnianti/)）
   我给身边苹果全家桶朋友配 Stash，首选永远是 **光年梯**。排第 1 的底气就是四个硬指标全拉满：**稳、线路顺、速度快、客服处理快**。把它的 Clash 订阅导进 Stash，不管是 iPhone 还是 macOS，配置文件体积都很克制，iOS 后台 NE 内存占用稳稳在安全线内，从不莫名闪退；流量余量与到期时间直接回显在配置卡片上。晚高峰在 Mac 上挂增强模式跑 Claude Code、Git 拉库，同时手机连 5G 刷海外信息流，两头互不抢道、延迟平滑。套餐上，日常轻中度直接买 **¥89/年（50G/月）** 省心一整年；想要先测一周就开 **¥18/120G**；如果你想给 Stash 的配置列表里常备一条永不过期的备用配置，**¥89/200G 不限时** 用上 `GNT80` 优惠码闭眼囤就行。
2. **第 2 名：极连云**（[官方核验注册入口](https://haozevpn02.jlyvipaff.com/#/?code=6aTAi9bW)，优惠码 `JLY888`，详情见 [极连云档案](/brands/jilianyun/)）
   稳居第 2 名的 **极连云**，和 Stash 的多设备定位简直绝配。它的核心长板是 **高负载稳速、线路顺、客服快**。因为用 Stash 的人大多手里同时挂着 iPhone、iPad、Mac 甚至 Apple TV，晚上客厅电视播着 4K 流媒体，书房 Mac 又在下载大型模型或 Xcode 组件，普通小机场很容易被高并发压垮限速，而极连云在高负载下的吞吐稳定性非常扎实。日常全家桶主力首推 **¥96/年（60G/月）**（配 `JLY888` 优惠码性价比极高）；试水可选 **¥18/100G**；重度影音与大流量开发直接看 **500G ¥60** 或 **1T ¥122**，跑起来毫无流量焦虑。
3. **第 3 名：快狸**（[官方核验注册入口](https://aolaiyun01.kuailiaff.com/#/?code=AFR8PsiY)，优惠码 `kl888`，详情见 [快狸档案](/brands/kuaili/)）
   预算偏紧、但流量需求大的朋友可以重点看 **快狸**。**¥15/50G 起** 用来把 Stash 全套覆写流程先跑顺完全无压力，而 **灵狸 ¥35/250G** 对经常用 iPad 追海外剧的用户非常友好。
4. **第 4 名：速界**（[官方核验注册入口](https://pygllc.speedworldaff.cc/#/?code=7s0EsI7w)，优惠码 `sujie888`，详情见 [速界档案](/brands/sujie/)）
   **速界** 走轻快均衡路线，Clash 订阅导入干净利落，**¥15/50G 起** 和 **极速 ¥25/130G** 两档定价实在，适合作为月预算二十多块的日常轻办公主力或副线。
5. **第 5 名：边缘节点**（[官方核验注册入口](https://wep.edgenovaaff.com/#/?code=4wmwcLDL)，优惠码 `xk808`，详情见 [边缘节点档案](/brands/bianyuanjiedian/)）
   **边缘节点**（**¥25/100G**）节点架构规整、命名利落，在 Stash 里做第二份容灾配置非常合适，特别适合习惯多线路备份的开发者。
6. **第 6 名：可信云**（[官方核验注册入口](https://everett7623.kosingaff.com//#/?code=4PQnpXx6)，优惠码 `kxy80`，详情见 [可信云档案](/brands/kexinyun/)）
   **可信云** 提供 **¥15/60G 起** 的低价入门和 **旗舰 ¥200/1.2T** 的超大容量档，轻度尝鲜或家庭多端 TB 级消耗都能对上号。

---

## 三、iOS、iPadOS 与 macOS 双端从零上手：六步一次配齐

准备好机场后台的 **Clash 订阅链接** 后，咱们按 iOS 和 macOS 的实际操作顺序，六步一次把 Stash 调教到位。

### 第 1 步：正版安装与 macOS Helper 辅助工具初始化

- **iOS / iPadOS / tvOS 端**：同样仅在 **App Store 内** 切换到非国区 Apple ID（切记不要动系统设置顶部的 iCloud 账号），搜索 `Stash`，认准开发者 **Stash Networks** 购买下载。下完即可安全切回国区 App Store 账号日常使用。
- **macOS 端**：从 App Store 或官方渠道安装 Stash for macOS。首次打开时，系统会弹窗请求安装网络系统扩展或 **Helper 辅助工具**（需要输入你的 Mac 开机锁屏密码或按一下触控 ID）。**千万别点跳过**，因为后面要在 Mac 上开启“增强模式（TUN 虚拟网卡）”接管终端、Git、Homebrew 和桌面 AI 软件，全靠这个 Helper 来接管底层路由和 DNS。

### 第 2 步：导入机场 Clash 订阅并设置自动更新

为了省事，我强烈建议**先在 Mac 或 iPhone 其中一台设备上把订阅和覆写全配好**，等会儿打开 iCloud 同步，其余苹果设备直接躺赢：

1. 打开 Stash，点击首页顶部当前配置卡片（或者进入底部 **“设置（Settings）” -> “配置文件（Profiles）”**）。
2. 点击 **“从 URL 下载（Download from URL）”**。
3. 在地址栏粘贴你的机场 **Clash 订阅链接**（占位示例：`https://example-sub.invalid/api/v1/client/subscribe?token=YOUR_TOKEN`）。
   - *老玩家提醒*：如果某家机场后台同时给了“通用订阅”和“Clash 订阅”两个按钮，**在 Stash 里务必点“Clash 订阅”**！
4. 给配置文件起个清楚的名字（比如 `光年梯-主力` 或 `极连云-多端`），把 **自动更新间隔** 设为 **`24 小时`**（即每天自动静默刷新一次节点），点击保存下载。
5. 下载成功后，点击选中这份配置文件使其激活（旁边出现勾选标记）。

### 第 3 步：核对出站模式与策略组测速

1. 回到 **“首页（Home）”**，看一眼 **“出站模式（Outbound Mode）”**，确保停留在 **“规则模式（Rule）”**。
   - **规则模式（Rule）**：日常 99% 时间用它，国内直连、海外走策略组。
   - **全局模式（Global）**：强制全流量走 `GLOBAL` 策略组，仅用来临时排查某网站是不是规则漏判。
   - **直连模式（Direct）**：临时暂停代理分流。
2. 切到 **“策略（Strategies）”**（macOS 端在左侧栏“策略组”），你会看到机场预设好的所有策略组，比如 `节点选择`、`自动选择`、`AI 专用`、`流媒体` 等。
3. 点击策略组右上角的 **闪电图标** 进行真延迟测试。挑一个绿色低延迟且倍率为 `1x` 的节点点选（如果你习惯全自动，直接把主策略组选成 `自动选择` 或 `故障转移`；但用 ChatGPT/Claude 的 AI 分组，强烈建议手动固定在一个日本、新加坡或美国节点，别让它跳来跳去）。
4. 回到首页点击 **“启动（Start）”**。首次在 iOS 上启动会请求添加 VPN 配置，点“允许”并验证面容 ID。

### 第 4 步：iOS 开“按需连接”，macOS 按场景选“系统代理”或“增强模式”

两端网络机制不一样，这里的开关设置直接决定你日常顺不顺手：

- **iPhone / iPad 端（必开按需保活）**：
  进入 **“设置（Settings）” -> “按需连接（On Demand）”**，把总开关打开。这样手机锁屏半小时再亮屏，或者从家里 Wi-Fi 走出门切到 5G，Stash 会自动无感拉起隧道，不会断流。如果你家里已经有软路由，在下方“排除 SSID”里填上家里 Wi-Fi 名称即可实现到家自动休眠省电。
- **macOS 端（区分普通办公与开发者场景）**：
  点击 Mac 顶部菜单栏的 Stash 图标，你会看到两个关键开关：
  - **设为系统代理（Set as System Proxy）**：只接管遵守 macOS 系统代理设置的软件（Chrome、Safari、Edge、Telegram、部分桌面软件）。如果你平时只用浏览器上网查资料、看视频，只开系统代理就够了，对系统网络栈改动最小。
  - **增强模式（Enhanced Mode）**：这就是 Clash 生态里的 **TUN 虚拟网卡模式**！只要你平时要用 **Terminal 终端、iTerm2、Git push/pull、Homebrew、Python pip、npm/pnpm、Cursor/VS Code 插件、Claude Code 或桌面版海外 AI 客户端**，这些工具默认根本不走系统代理，**必须打开“增强模式”**，Stash 才会接管整机三层网络流量和系统 DNS，让你在终端里再也不用手动敲 `export https_proxy=...`。

### 第 5 步：打开 iCloud 同步，苹果全家桶十秒共享

在一台设备配好后，进入 Stash **“设置（Settings）” -> “iCloud”**，打开 **iCloud 同步**。只要你的 iPhone、iPad、Mac 和 Apple TV 登录的是你同一个个人 iCloud 账号，打开另外几台设备的 Stash 同样把 iCloud 同步一开，刚才导入的机场订阅、刚写好的覆写模块和自定义规则几秒钟就自动同步过来了，以后在 Mac 上改一行规则，手机端秒级生效。

### 第 6 步：打开“请求（Requests）”页，肉眼验收分流是否干净

切到 Stash 底部的 **“请求（Requests）”**（macOS 侧边栏“请求”），随便刷两下微信、淘宝，再开一个 YouTube 或 ChatGPT 页面，回头看实时请求列表：
- 国内域名后面的策略标签应该是整齐的 **`DIRECT`**；
- 海外域名后面应该精准命中了你的主策略组或 AI 策略组；
- 如果发现某个常用国内软件走了代理，或者某个海外开发工具走了 `DIRECT`，不用去改机场订阅，直接进入下一章，用 **覆写（Override）** 两行代码精准治好它。

---

## 四、Stash 真正的灵魂：覆写（Override）语法与高频模板实战

很多朋友买了 Stash，却只拿它当个普通订阅播放器用，实在太可惜了。Stash 之所以值回票价，最核心的武器就是 **覆写（Override，后缀 `.stoverride`）**。

为什么老玩家从来不直接编辑机场下载下来的 YAML 订阅文件？因为机场订阅开启了 24 小时自动更新，你今天辛辛苦苦往里面加了 20 条公司内网直连和 AI 分流规则，明天订阅一刷新，全给你覆盖还原成白纸一张。而 **覆写** 的机制是把你的个人偏好单独存成一份小模块，Stash 在每次加载内核前，自动把覆写里的配置无损合并到订阅之上——机场负责更新节点，你负责管自己的规则，两边互不打架。

### 1. 拿来即用：统一 DNS + 苹果直连 + AI 强分流覆写模板

进入 Stash **“设置（Settings）” -> “覆写（Overrides）”**（macOS 端在左侧栏“覆写”）-> 点击 **“新建本地覆写”**，命名为 `my-core-rules.stoverride`，直接贴入下面这份我自己在 iPhone 和 MacBook 上常年开着的精简核心覆写：

```yaml
name: "核心 DNS 与 AI/内网分流覆写"
desc: "统一国内外加密 DNS，防止 Fake-IP 冲突，固化苹果/内网直连与 AI 代理规则"

# 1. 覆写 DNS：使用国内加密 DoH 保证国内 CDN 就近解析，同时把内网和常见冲突域名放进 Fake-IP 白名单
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
    - "*.localhost"
    - "localhost.ptlogin2.qq.com"
    - "+.msftconnecttest.com"
    - "+.msftncsi.com"
    - "time.*.com"
    - "+.ntp.org"
    - "+.pool.ntp.org"
    - "dns.msftncsi.com"
    - "+.stun.*.*"
    - "+.stun.*.*.*"
    - "lens.l.google.com"

# 2. 在机场原有规则最前面强行插入的规则（优先级最高）
rules:
  # 局域网与私网地址强制直连（no-resolve 避免触发多余 DNS 查询）
  - IP-CIDR,192.168.0.0/16,DIRECT,no-resolve
  - IP-CIDR,10.0.0.0/8,DIRECT,no-resolve
  - IP-CIDR,172.16.0.0/12,DIRECT,no-resolve
  - IP-CIDR,100.64.0.0/10,DIRECT,no-resolve

  # 苹果生态核心服务强制直连，防止 iCloud 夜间备份和 App Store 更新偷跑机场流量
  - DOMAIN-SUFFIX,icloud.com,DIRECT
  - DOMAIN-SUFFIX,mzstatic.com,DIRECT
  - DOMAIN-SUFFIX,itunes.apple.com,DIRECT

  # 国内高频刚需与银行类补充直连（按需增减）
  - DOMAIN-SUFFIX,weixin.qq.com,DIRECT
  - DOMAIN-SUFFIX,alipay.com,DIRECT

  # AI 与海外开发者高频域名强制走代理（请把下方“节点选择”替换成你机场订阅里实际的策略组名称）
  - DOMAIN-SUFFIX,openai.com,节点选择
  - DOMAIN-SUFFIX,chatgpt.com,节点选择
  - DOMAIN-SUFFIX,oaistatic.com,节点选择
  - DOMAIN-SUFFIX,oaiusercontent.com,节点选择
  - DOMAIN-SUFFIX,claude.ai,节点选择
  - DOMAIN-SUFFIX,anthropic.com,节点选择
  - DOMAIN-SUFFIX,gemini.google.com,节点选择
  - DOMAIN-SUFFIX,github.com,节点选择
  - DOMAIN-SUFFIX,githubusercontent.com,节点选择
  - DOMAIN-SUFFIX,npmjs.org,节点选择
  - DOMAIN-SUFFIX,huggingface.co,节点选择
```

**写完保存后，别忘了在“覆写”列表里把这份模块的开关点亮！** 然后回到首页点一下重启/重载内核，它就正式接管你的分流了。

*避坑提醒*：上面规则里的 `节点选择` 四个字，**必须和你当前机场订阅里的主策略组名称一字不差**！比如你导入的光年梯或极连云订阅里，主策略组叫 `Proxy` 或者 `🚀 节点选择`，就把上面的 `节点选择` 改成对应全名；如果机场订阅里本身就有 `🤖 AI 专用` 这种独立分组，把 OpenAI/Claude 那几行直接指到 AI 分组里，以后日常走香港、AI 走日本/美国，彻底零手动切换。

### 2. macOS 开发者专属覆写：增强模式放行局域网 SSH、内网数据库与 Docker

如果你在 MacBook 上写代码，一开 Stash 的增强模式（Enhanced Mode），突然发现公司内网 GitLab、内网测试机 SSH（`10.x.x.x` 或 `192.168.x.x`）、本地虚拟机或者 Docker 容器互访变慢甚至不通了，别急着关增强模式，再单独建一份名为 `mac-dev-tun.stoverride` 的覆写文件挂上去：

```yaml
name: "macOS 开发者 TUN 路由放行"
desc: "在增强模式下排除私有局域网与公司内网段，避免 SSH/数据库/Docker 被虚拟网卡劫持"

tun:
  include-all-networks: false
  exclude-routes:
    - 192.168.0.0/16
    - 10.0.0.0/8
    - 172.16.0.0/12
    - 100.64.0.0/10
```

这份覆写只在 macOS 上开着就行（iOS 端不需要勾选），加上之后，所有私有网段流量直接走物理网卡原生直连，完全绕开 Stash 的虚拟网卡，既不影响你连公司内网服务器和局域网 NAS，又能让终端里的 `git clone`、`brew install`、`pip`、`claude` 全程丝滑走代理。

### 3. 进阶小技巧：用覆写关掉 iOS 端 IPv6，专治 5G 双栈卡顿

和我在小火箭教程里反复强调的一样，国内三大运营商的 5G 蜂窝网络普遍下发了 IPv6 地址，而不少海外站点支持双栈解析，如果机场落地对 IPv6 转发不完善，手机在 5G 下打开网页经常会先干等 IPv6 超时再回退到 IPv4。你可以直接在覆写文件顶部加上一行：

```yaml
ipv6: false
```

加完这一行重启内核，你会明显感觉 5G 蜂窝网络下刷图文和开海外网页的首屏速度干脆利落很多，顺带还把 IPv6 流量旁路泄漏的风险一并堵死了。

### 4. 用 Stash 内置“规则测试”与 `nameserver-policy` 搞定公司内网私有域名

很多在互联网公司、高校实验室或者国企上班的朋友，在 Mac 上开启 Stash 增强模式后经常遇到一个非常隐蔽的怪问题：公网网站全正常，内网 IP（比如 `10.10.2.15`）也能 ping 通，唯独公司内部那几个私有域名（比如 `git.corp.local`、`oa.internal.com`）死活打不开，浏览器直接提示 `ERR_NAME_NOT_RESOLVED`。

原因其实很简单：你上面把全局 `nameserver` 覆写成了阿里 DoH（`dns.alidns.com`）和腾讯 DoH（`doh.pub`），公网 DNS 压根不认识你公司内网的私有域名！解决办法根本不用关掉增强模式，只需要在你的覆写文件里加上 `nameserver-policy`（域名分流解析），把公司内网域名定向交回公司内网路由器或系统原生 DNS 就行：

```yaml
dns:
  nameserver-policy:
    "+.corp.local": "system"
    "+.internal.com": "10.0.0.53"
```

写完保存重载内核之后，怎么确认自己写的规则到底生没生效？千万别靠猜！Stash 内置了一个很多新手都没点开过的神器——**规则测试器**（在 macOS 侧边栏或 iOS “设置 -> 工具”里可以找到）。你把刚才的公司域名或者 `chatgpt.com` 敲进去点一下测试，它会直接告诉你：这个域名最终命中了哪一条规则、走的是 `DIRECT` 还是某个策略组、解析出来的 IP 是真实地址还是 `198.18.x.x` 段的 Fake-IP。养成改完覆写随手跑一次规则测试的习惯，排障效率能提高十倍。

### 5. 为什么我建议普通用户慎用网上的第三方“全能去广告”覆写？

经常有刚买 Stash 的朋友，在群里看到别人分享的“一键去开屏广告、去视频贴片广告、解锁某会员”的远程 `.stoverride` 链接，兴冲冲直接全套导进去。结果不到两天就来找我救火：要么某银行 App 提示“当前网络环境存在中间人劫持风险”拒绝登录，要么某电商 App 支付页面一直白屏，要么 iPhone 电池掉得飞快。

这里面有两个底层坑你必须心里有数：第一，大部分深度去广告覆写都依赖开启 **MITM（HTTPS 中间人解密）** 并让你在 iOS 系统里安装信任一张自签名根证书。开启 MITM 后，手机上经过解密列表的流量全部要拆包再重封，既大幅抬高 CPU 耗电和 NE 内存占用，又极易触发金融、政务类 App 的证书锁定（SSL Pinning）直接闪退或拒连；第二，远程覆写只要作者哪天误删了一行或把某个正常 CDN 域名错加进拦截表，你的国内常用软件就会莫名其妙罢工。所以我的原则非常明确：如果你只是想稳稳当当科学上网、用 AI、写代码、看 4K 视频，**覆写就老老实实只做 DNS、分流和 TUN 路由排除**，把复杂 MITM 和脚本留给真正有折腾精力的极客去玩。

---

## 五、Tile 仪表盘、iOS 50MB 防爆内存与 macOS 开发环境共存技巧

把基础和覆写配完，再分享四个老玩家平时调教 Stash 时最看重的实操细节，帮你把耗电、内存和多工具冲突全部压到最低。

### 1. Tile 仪表盘怎么选才既好看又不费电？

Stash 首页最招人喜欢的设计就是 **Tile（磁贴）**，它能像 iOS 桌面小组件一样，直接在首页展示当前出口 IP 归属地、Netflix/Disney+/ChatGPT 解锁检测结果、甚至实时网速和剩余流量。

但我帮朋友排障时发现，不少人一口气在首页塞了七八个远程脚本 Tile（IP 纯净度检测、全流媒体批量探测、汇率、天气、节点延迟榜），结果每次一打开 Stash，后台瞬间并发几十个脚本请求，手机明显卡顿发热，还白白浪费节点流量。我的实用建议是：**首页最多留 2 到 3 个真正高频有用的 Tile**（比如一个“流量与到期信息”、一个“当前出口 IP 与延迟”），检测流媒体或 AI 解锁的时候再手动点一下刷新，别设成高频后台轮询。

### 2. 死守 iOS 50MB 内存红线：防止 Stash 在后台悄悄闪退

和 Shadowrocket 一样，Stash 在 iPhone 和 iPad 上跑在苹果系统的 NetworkExtension 沙盒里，**内存硬上限大约就在 50MB 左右**。一旦超标，iOS 会直接静默杀掉扩展进程，表现出来就是锁屏一会儿再打开，右上角 VPN 图标闪烁重连、视频或语音通话突然掐断。

想让 Stash 在 iOS 端稳如泰山，盯紧下面三件事：
- **别贪大求全乱加外部巨型 `rule-providers`**：动辄几万条的去广告黑名单规则集非常吃内存。手机端优先用干净轻量的机场默认规则（像排在第 1 的光年梯和第 2 的极连云，原厂 Clash 配置都很克制，iOS 内存非常友好），个人只用几十行覆写补充高频域名就够了。
- **非必要绝不开 MITM 和复杂 HTTP 脚本重写**：在 Stash 里对 HTTPS 流量做解密重写，不仅吃 CPU 费电，还会大幅推高扩展进程的内存峰值。普通用户把“重写（Rewrite）”和“脚本（Scripts）”列表保持精简甚至全关，续航和稳定性直接翻倍。
- **定期观察 Stash 内存占用**：Stash 首页或信息页里可以直接看到当前核心内存占用，只要日常稳在 15MB–30MB 之间，就是最健康的状态；如果一启动就飙到 42MB 以上，立刻检查是不是挂了某个巨型远程规则集或重写模块。

### 3. macOS 上同时用公司 VPN（如 Cisco/FortiClient/Tailscale）怎么和平共处？

很多程序员和外企朋友在 MacBook 上既要连公司的内网 VPN 或 Tailscale/ZeroTier 组网，又要开 Stash 查海外文档用 AI。如果你同时把 Stash 的“增强模式”和公司全局 VPN 打开，两张虚拟网卡抢系统默认路由和 DNS，大概率两边一起断网。

最稳妥的共存方案有两种：
- **方案 A（推荐日常办公）**：连公司 VPN 期间，**关掉 Stash 的“增强模式”**，只打开 **“设为系统代理”**。这样浏览器、IDE 和支持 HTTP 代理的软件走 Stash 分流，公司内网流量走公司 VPN，两套路由互不打架；终端里需要临时走 Stash 时，在 `~/.zshrc` 里写两个快捷别名（`proxy` / `unproxy`）指向 Stash 的本地混合端口（默认通常是 `7890`）即可。
- **方案 B（需要同时开增强模式与 Tailscale）**：确保上文的 `mac-dev-tun.stoverride` 里已经把 `100.64.0.0/10`（Tailscale 的 CGNAT 专属网段）和你的局域网段加入了 `exclude-routes`，同时把公司内网域名放进 `fake-ip-filter` 和 `DIRECT` 规则，绝大多数情况下可以完美共存。

### 4. Apple TV 4K 装 Stash：客厅大屏追剧最省心的姿势

如果你客厅里有一台 Apple TV 4K（tvOS 17 及以上系统已原生支持 VPN 客户端），买过 Stash 苹果全家桶版本的朋友千万别浪费！在 Apple TV 上装好 Stash，登录你的 iCloud 账号把订阅同步过去，选好 **极连云**（高负载 4K 稳速）或 **光年梯**（超稳低抖动）的原生流媒体解锁节点，客厅电视直接就能丝滑看 YouTube 4K HDR、Netflix、Disney+，连折腾软路由和旁路由的钱都省了。

---

## 六、Stash 双端十大常见报错与老玩家排障清单

遇到 Stash 连不上、解析失败或者某软件走错路，千万别慌着卸载重装。先打开 Stash 自带的 **“请求（Requests）”** 和 **“日志（Logs）”** 扫一眼，再对照下面这张十大高频报错急救表，基本两分钟就能揪出真凶：

| 常见故障 / 报错现象 | 背后常见原因 | 一步到位排障方法 |
| :--- | :--- | :--- |
| 1. 下载订阅直接报错 `YAML 格式错误` 或 `解析失败` | 误复制了非 Clash 的纯 Base64 通用链接；或当地宽带劫持订阅域名返回了 HTML 拦截页 | 回机场后台明确点击 **“复制 Clash 订阅”**；若直连受阻，手机切 5G 流量重拉或参考 [订阅更新失败排查指南](/articles/airport-subscription-update-failed/) |
| 2. 挂了覆写文件后点击启动，报错 `Proxy group not found` | 覆写规则里指定的策略组名（如 `节点选择`）和当前机场订阅里的实际组名对不上 | 点进当前订阅的“策略”页核对准确组名（连 emoji 和空格都要一致），改完覆写里对应名字重新加载即可 |
| 3. macOS 开了 Stash，Chrome 能上外网，但终端 `curl`、`git`、`brew` 全都超时 | 只开了“设为系统代理”，没开“增强模式（Enhanced Mode）”；或者首次没装 Helper 辅助工具 | 在 Mac 顶部菜单栏勾选开启 **“增强模式”**；若点不动，进 Stash 设置重新安装一次 Helper 辅助工具并输入开机密码授权 |
| 4. 开启增强模式后，QQ 快捷登录失效、公司内网 SSH 或局域网打印机连不上 | Fake-IP 机制把局域网域名或私有 IP 段卷进了代理接管范围 | 加载本文第四章的 `fake-ip-filter` 白名单和 `tun.exclude-routes` 私网段排除覆写，重载内核立即恢复 |
| 5. iPhone 上运行十几分钟就莫名断网，状态栏 VPN 图标反复闪烁重连 | 挂了过大的远程规则集、去广告黑名单或 MITM 脚本，撑爆 iOS 50MB NE 内存上限 | 卸载臃肿的远程规则和不必要的重写脚本；换用精简订阅（如光年梯/极连云原厂配置）并确认后台内存低于 35MB |
| 6. 锁屏半小时再解锁 iPhone，海外 App 刷不出来必须手动重启 Stash | 没开启“按需连接（On Demand）”，iOS 休眠掐断了闲置连接 | 进入 Stash **“设置 -> 按需连接”** 开启总开关，确认“排除 SSID”里没有误填当前 Wi-Fi 名 |
| 7. 策略组里测试延迟全是绿色几十毫秒，但打开网页提示无法连接或卡白屏 | 选中的落地节点临时波动、出口 DNS 异常，或者系统时间偏差超过 1 分钟导致协议鉴权失败 | 换一个同机场其他地区节点验证；核对 iPhone/Mac 系统日期与时间是否设为“自动”；若仍无网可对照 [连上节点却打不开网页排查](/articles/airport-connected-no-internet/) |
| 8. 国内 App（微信发图、高德定位、淘宝）明显变慢或定位漂移到海外 | 首页“出站模式”误点成了 **“全局模式（Global）”**；或者 DNS 走了海外解析导致国内 CDN 分配错乱 | 立刻把出站模式改回 **“规则模式（Rule）”**；并启用本文第四章的国内 DoH DNS 覆写（`dns.alidns.com` / `doh.pub`） |
| 9. iPhone 和 Mac 都开了 iCloud 同步，但修改覆写后另一端迟迟没更新 | 两台设备登录的不是同一个 iCloud 账号，或者系统设置里关掉了 Stash 的 iCloud 云盘权限 | 检查苹果“系统设置 -> Apple ID -> iCloud -> 使用 iCloud 的 App”，确保两端均开启 Stash 权限；手动在 Stash 内点一次强制同步 |
| 10. 切到 5G 蜂窝网络后网页打开慢半拍，或者打开 ChatGPT 提示不支持当前地区 | 5G 下 IPv6 回退超时；AI 域名误走香港节点或被自动测速切来切去 | 覆写里加入 `ipv6: false`；把 `openai.com`、`chatgpt.com`、`claude.ai` 等域名定向绑定到日本、新加坡或美国固定节点 |

### 怎么用 Stash 内置“请求”面板秒查漏网之鱼？

最后留一个最实用的日常习惯：不管你在 iPhone 还是 Mac 上遇到某个特定 App 或网站加载异常，直接切到 Stash 的 **“请求（Requests）”** 面板，在顶部搜索框敲进那个网站的关键词（比如 `openai` 或你公司的内网后缀）：
- 看到它命中了 `DIRECT` 却应该走代理？抄下它的主域名，往 `my-core-rules.stoverride` 的 `rules:` 里加一行 `- DOMAIN-SUFFIX,xxx.com,节点选择`；
- 看到它命中了代理却应该直连（比如国内某小众银行或内网系统）？同样加一行 `- DOMAIN-SUFFIX,xxx.cn,DIRECT`。

改完十秒，通过 iCloud 自动同步到你手头所有苹果设备，一劳永逸。如果你手里除了苹果全家桶，还有一台主力 Windows 电脑想体验同样顺手的 Clash 生态，可以接着看 [Clash Verge Rev 桌面端保姆级教程](/articles/clash-verge-rev-tutorial/) 和 [Clash 机场选购评测](/articles/clash-airport-recommendation/)；要是家里还有安卓备用机，也推荐顺手配好轻量省电的 [v2rayNG 安卓端教程](/articles/v2rayng-android-tutorial/)。

---

## 七、进阶高阶玩法：双订阅切换、AI 独立防风控与 macOS 局域网共享

把上面的基础配置、覆写和排障跑顺之后，再分享几个我平时在 Mac 和 iPhone 上高频用到、但新手很少去挖的进阶技巧。用上这四招，Stash 才算真正发挥出它的全部实力。

### 1. 在 Stash 里养“主力 + 备用”双订阅，切配置前一定注意这个坑

我自己的 Stash 配置文件列表里，常年同时留着两份配置：一份是 **光年梯**（日常绝对主力，稳、线路顺、速度快、客服处理快），另一份是 **极连云**（晚上大流量高负载看 4K 或者做高并发下载时切过去，或者干脆挂一份光年梯的 ¥89/200G 不限时当应急池）。

但在 Stash 里玩双订阅，有一个新手极易踩中的暗坑：**覆写（Override）是全局叠加在当前激活配置上的**。
举个例子：你的覆写 `my-core-rules.stoverride` 里写着 `- DOMAIN-SUFFIX,openai.com,节点选择`，在 A 机场订阅里主策略组确实叫 `节点选择`，运行得顺风顺水；可某天你临时切到 B 机场订阅，B 机场的主策略组叫 `Proxy`，这时候 Stash 一重载内核就会直接弹出 `Proxy group not found` 报错启动失败！

老玩家的解决姿势特别巧妙，有两个办法任选其一：
- **办法一（最省心）**：在覆写规则里，尽量使用通用且不易报错的写法，或者给两家机场各自建立对应的轻量覆写，切换配置文件时顺手勾选对应覆写；
- **办法二（最彻底）**：如果两家订阅都有 `PROXY` 或你干脆在覆写里用 `proxy-groups` 统一自定义一个自己命名的分组（或者把机场策略组都对齐到标准命名），以后无论怎么切主备配置都不会因为组名对不上而卡壳。平时我更推荐直接把主力、备用各自对应好名字，切换一次也就点两下屏幕的事，比盲目改大段 YAML 稳妥得多。

### 2. 给 ChatGPT、Claude 与 Cursor 打造“零跳 IP 防风控”环境

现在很多人买机场和装 Stash，头号刚需就是写代码用 Cursor、Claude Code、ChatGPT 和 Gemini。这类 AI 平台对账号风控极其敏感，最忌讳两件事：一是出口 IP 落在香港等不支持地区，二是今天连日本、十分钟后自动测速又切去了新加坡、半小时后又漂到了美国，账号轻则疯狂弹 Cloudflare 真人验证，重则直接被封号清退。

在 Stash 里彻底防住 AI 风控，只需要守住三条实操纪律：
1. **绝对不要把 AI 域名指到 `url-test`（自动测速）策略组**。自动测速会每隔几分钟按延迟自动换节点，简直是 AI 封号加速器。
2. **给 AI 域名单独指向一个手动固定的日本、新加坡、台湾或美国低延迟节点**（如果机场原厂订阅已经建好了 `AI 专用` 分组，直接进策略页把它手动锁死在某个绿色低延迟的非港节点上；如果原厂没建，就在你的覆写 `rules:` 最前面把 `openai.com`、`chatgpt.com`、`claude.ai`、`anthropic.com`、`cursor.sh`、`gemini.google.com` 全指到指定的固定节点或非港分组）。
3. **配合覆写关掉 IPv6 并统一 DNS**，防止客户端在访问 AI 接口时因为双栈回退把本地运营商 IPv6 漏出去。实测在光年梯和极连云的日本、新加坡与美国节点上，按这三条固定下来，连续跑几个月 Claude 和 ChatGPT 都稳如泰山，连验证码都极少弹。

### 3. macOS 办公党的折中方案：开公司 VPN 时给终端写快捷代理开关

前面第五章提到，当你在 MacBook 上连着公司内网 VPN（比如 Cisco AnyConnect、FortiClient 或企业自建 WireGuard）时，关掉 Stash 增强模式、只开“设为系统代理”是最稳妥的共存方式。可这时候你在 Terminal 终端里敲 `git pull` 或 `brew upgrade` 还是会直连卡住，怎么办？

其实在 `~/.zshrc` 里加六行命令就能一秒解决（假设你的 Stash 本地混合监听端口是默认的 `7890`，可以在 Stash macOS 端“设置 -> 代理端口”里核对一下）：

```bash
# 打开终端代理（指向 Stash 本地端口）
alias proxy='export https_proxy=http://127.0.0.1:7890 http_proxy=http://127.0.0.1:7890 all_proxy=socks5://127.0.0.1:7890 && echo "Stash 终端代理已开启"'

# 关闭终端代理（恢复直连）
alias unproxy='unset https_proxy http_proxy all_proxy && echo "Stash 终端代理已关闭"'
```

保存后执行一次 `source ~/.zshrc`。以后连着公司 VPN 干活时，浏览器自动走系统代理分流，终端默认直连公司内网 Git 和测试服；哪条命令需要拉海外开源库，敲一个 `proxy` 回车，拉完再敲一个 `unproxy` 恢复，既不抢公司 VPN 路由，又不耽误丝毫效率。

### 4. 把 Mac 上的 Stash 变成局域网代理网关，带飞家里其他设备

周末朋友带笔记本、Nintendo Switch、PS5 或者未装代理客户端的智能电视来家里，你完全可以把开着 Stash 的 MacBook 或 Mac mini 当成一台临时局域网代理网关：
1. 在 macOS 端 Stash 的设置里打开 **“允许局域网连接（Allow LAN）”**（或者在覆写里加一行 `allow-lan: true`）。
2. 查看你这台 Mac 在家里路由器下的局域网 IP（比如 `192.168.1.88`）以及 Stash 的混合端口号（如 `7890`）。
3. 在 Switch、PS5 或另一台电脑的 Wi-Fi 代理设置里，把 HTTP/SOCKS5 代理服务器填成 `192.168.1.88`，端口填 `7890`。
4. 立刻就能直接借用你 Mac 上调好的分流规则和高速节点（用极连云 500G/1T 档或光年梯主力线带几台设备一起下游戏、看 4K 都毫无压力），用完把“允许局域网连接”关掉即可，安全又省事。

---

## 八、Stash 与小火箭、Clash Verge Rev 怎么选？老玩家的全家桶验收清单

聊到最后，顺手回答一个我被问过几十遍的灵魂问题：“我已经买了小火箭，还有必要买 Stash 吗？或者我既有 Mac 又有 Windows，到底怎么搭客户端最省心？”

我按真实设备组合给你划三条清楚的界线，照着对号入座，绝不花一分冤枉钱：

- **场景 1：只有一部 iPhone（或偶尔带一台 iPad），平时纯刷海外社媒、看视频、用 AI**
  直接留在 [Shadowrocket（小火箭）](/articles/shadowrocket-tutorial/) 就够了。小火箭便宜、轻量、省电，上手门槛比 Stash 更低，完全没必要为了用不上的复杂 YAML 策略组多花钱。
- **场景 2：纯苹果全家桶重度用户（iPhone + iPad + MacBook + Apple TV），且喜欢 Clash 策略组**
  **Stash 是最舒服的一步到位方案**。你在 Mac 上配好订阅和覆写，靠 iCloud 全自动同步到所有苹果设备，日常体验高度统一，省下的折腾时间远超软件本身的买断价。
- **场景 3：Windows 台式机/笔记本 + iPhone / Android 混合生态**
  Windows 端装开源免费的 [Clash Verge Rev](/articles/clash-verge-rev-tutorial/)（或者习惯 Xray/sing-box 双核的直接装 [v2rayN](/articles/v2rayn-airport-recommendation/)），iPhone 端喜欢 Clash 统一体验就配 Stash、喜欢极致轻量就配小火箭，安卓备用机则装开源省电的 [v2rayNG](/articles/v2rayng-android-tutorial/)。因为像 **光年梯**、**极连云**、**快狸**、**速界**、**边缘节点**、**可信云** 这些核验品牌全部同时兼容 Clash 与通用订阅，一份订阅账号就能把全家跨平台设备全喂饱。

### 装完交差前的八步验收清单（iOS + macOS 双端通用）

每次帮朋友调完 Stash，我都会带着他花两分钟把下面这八项逐一核验打钩，全过关再安心收工：

1. **订阅格式与自动更新**：确认导入的是标准 Clash YAML 订阅，首页能正常看到流量余量与到期时间，且自动更新间隔已设为 `24 小时`。
2. **出站模式核验**：确认首页出站模式牢牢停在 **“规则模式（Rule）”**，而不是全局模式。
3. **覆写生效核验**：进“覆写”页确认核心 DNS + 分流覆写（以及 macOS 端专属的 TUN 私网排除覆写）均已勾选点亮，重载内核无红字报错。
4. **保活与接管核验**：iOS 端已打开 **“按需连接”**；macOS 端根据自身需求打开了 **“设为系统代理”** 或开发者必备的 **“增强模式（Helper 已装）”**。
5. **iCloud 云同步核验**：多台苹果设备均已在 Stash 设置内开启 iCloud 同步，改一条规则后另一台设备能在十几秒内拉取同步。
6. **国内外分流实测**：国内查 IP 显示本地城市运营商，微信、淘宝、高德地图秒开无漂移；海外查 IP 与策略组所选节点地区一致。
7. **AI 与终端实测**：ChatGPT/Claude 命中固定非港节点、打开顺滑不弹地区限制；macOS 终端敲 `curl -I https://www.google.com` 秒返回 `200 OK`，同时内网 `192.168.x.x` SSH 畅通无阻。
8. **内存与耗电观察**：iPhone 端运行 24 小时后，Stash 扩展内存稳稳压在 35MB 以内、锁屏半小时亮屏秒连不闪断、电池统计后台占比处于低位。

这八项全部跑通，你的苹果全家桶网络环境基本就进入了“装完忘掉它的存在”的终极省心境界。
