# Clash-Rule-Script

FlClash / Clash Verge Rev 配置覆写脚本。

## 当前版本

`VPN规则覆写脚本 V1.0.js` — 稳定版，推荐使用。

## 功能特点

- **自定义域名分流**：通过脚本顶部 `proxyKeywords`、`directKeywords`、`rejectKeywords` 数组，轻松添加需要代理、直连或拦截的域名
- **DNS 分流优化**：国内域名使用 DNSPod/阿里云/360 DNS，国外域名使用 Cloudflare/Google/OpenDNS/Mullvad，避免 DNS 污染
- **Fake-IP 模式**：采用 fake-ip 减少 DNS 查询延迟，配合精确的 fake-ip-filter 避免本地和登录域名被误拦截
- **规则集按源分目录**：Loyalsoldier、ACL4SSR、Passerby1011 规则集路径分离，无多订阅冲突
- **AI 服务优先**：AI 域名规则置于其他规则之前，确保走代理不被误触直连
- **广告过滤前置**：广告拦截规则在通用服务规则之前，提前过滤
- **漏网之鱼默认直连**：未匹配规则的流量默认 DIRECT，国内环境友好
- **测速 URL 分拆**：含 DIRECT/REJECT 的代理组使用国内测速点（百度），纯代理组使用 Google
- **拆环设计**：节点选择组不直接引用 DIRECT，统一走全局直连组，避免循环引用
- **美国节点优选**：内置美国节点筛选和延迟测速组，方便多节点选优

## 使用方式

在 FLClash 或 Clash Verge Rev 的脚本配置中加载 `VPN规则覆写脚本 V1.0.js`。

自定义域名编辑脚本顶部 `proxyKeywords`、`directKeywords`、`rejectKeywords` 数组即可。
