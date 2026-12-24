# Clash-Rule-Script

FlClash / Clash Verge Rev 配置覆写脚本。

## 当前版本

`VPN规则覆写脚本 2.1.1.js` — 推荐使用。

版本号规则：大版本 = 架构/不兼容变更，小版本 = 新增能力，修订号 = 修 bug/调参。

## 功能特点

- **自定义域名分流**：通过脚本顶部 `proxyKeywords`、`directKeywords`、`rejectKeywords` 数组，轻松添加需要代理、直连或拦截的域名
- **DNS 分流优化**：国内域名使用 AliDNS/DNSPod/360 DNS，国外域名使用 Cloudflare/Google/OpenDNS/Mullvad，Fake-IP + `respect-rules`，避免 DNS 污染
- **Fake-IP 模式**：采用 fake-ip 减少 DNS 查询延迟，配合 fake-ip-filter 放行局域网、网络连通性检测、QQ/微信快速登录、STUN 与时间同步
- **规则集按源分目录**：Loyalsoldier、ACL4SSR、Passerby1011 规则集路径分离，无多订阅冲突
- **AI 服务优先**：AI 域名规则置于规则集最前，走 `AI` 组，不被误触直连
- **TikTok 走美国**：`RULE-SET,tiktok,美国选优`
- **广告过滤前置**：广告拦截规则在通用服务规则之前，提前过滤
- **漏网之鱼默认直连**：未匹配规则的流量默认 DIRECT，国内环境友好
- **测速 URL 分拆**：含 DIRECT/REJECT 的代理组使用国内测速点（百度），纯代理组使用 Google
- **拆环设计**：节点选择组不直接引用 DIRECT，统一走全局直连组，避免循环引用
- **美国 / 香港优选**：`美国选优`、`香港优选`、`延迟选优` 为 `url-test` 自动测速组（每 180 秒测速、切换容差 20ms、空闲也刷新）；`select` 组不做定期健康检查，减少重复测速
- **自动排除机场信息节点**：过滤「套餐 / 剩余流量 / 到期 / 官网 / 流量」这类不可用的信息节点
- **节点开启 UDP**：本地节点与 `proxy-providers` 均开启 `udp: true`
- **域名嗅探（sniffer）**：应对客户端自带 DoH 导致的「纯 IP 连接」，让域名规则重新生效
- **Google Play 下载**：Play 下载相关域名强制代理 + 境外 DNS 解析，避免卡「等待中」

## 使用方式

在 FlClash 或 Clash Verge Rev 的脚本配置中加载 `VPN规则覆写脚本 2.1.1.js`。

自定义域名编辑脚本顶部 `proxyKeywords`、`directKeywords`、`rejectKeywords` 数组即可。
