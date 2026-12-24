// ===========================
// VPN规则覆写脚本 2.1.1（公开版）
// ===========================
// 版本规则：大版本=架构/不兼容变更，小版本=新增能力，修订号=修 bug/调参
// 公开版：已移除个人自定义关键词，按需在下方三个数组中自行添加
// 2.1.1 修订：
//  - select 组不再定期健康检查（interval: 0）；仅 美国选优/香港优选/延迟选优 每 180s 自动测速切换（lazy:false, tolerance:20）
//  - 移除 DOMAIN-SUFFIX,googleapis.com,节点选择（由 proxy 规则集的 +.googleapis.com 兜底；AI 规则集可接管 generativelanguage/aiplatform）
//  - proxy-providers 节点也开启 udp: true
//  - 美国组 filter 加词边界（避免 US 子串误伤 Russia/Australia 等）
//  - DNS listen 改为 127.0.0.1:1053
//  - 图标改用 CDN_BASE；ruleProviders 的 Loyalsoldier/ACL4SSR 改用工厂函数生成
// 2.1.0 新增：
//  - 新增代理组：香港优选（url-test）/ 香港节点（select）
//  - 新增规则：TikTok 走美国（RULE-SET,tiktok,美国选优）
// 2.0.1 修订：
//  - 补 direct-nameserver（直连出口用国内 DNS）
//  - main() 给所有节点开启 UDP（否则 UDP 请求直连、可能泄露）
//  - 补 prefer-h3: false（h3 易致首次加载失败）
// 2.0.0 变更：
//  - include-all → include-all-proxies / include-all-providers
//  - homedns 规则集 URL 统一走 CDN_BASE
//  - DNS 兜底仅用国外解析器，proxy-server-nameserver 国内优先
//  - 收窄自定义关键词范围
//  - telegramcidr 补 no-resolve；GoogleCN 改为全局直连
//  - fake-ip-filter 补 STUN / 时间同步
//  - 国内 DNS 改 IP 形式 DoH（避免被 homedns 规则误拦）
//  - Google Play 下载走代理（方案A）：xn--ngstr(KEYWORD)/services.googleapis.cn/clientservices+update.googleapis.com 均走节点选择，且 nameserver-policy 强制其境外解析（出口与解析须一致）
//  - 开启 sniffer 域名嗅探（应对客户端自带 DoH 导致的「纯 IP 连接」分流失效）
// 1.0.0 基线：
//  - 自定义关键词（代理/直连/拦截）统一生成 DOMAIN-KEYWORD
//  - 预设规则：googleapis / gstatic / Google Play / github.io
//  - 规则集：Loyalsoldier + ACL4SSR + AI(Passerby1011) + homedns
//  - DNS：Fake-IP，国内外 DoH 混用兜底，respect-rules
//  - 代理组：节点选择 / 美国选优 / 美国节点 / 延迟选优 / AI /
//            全局直连 / 全局拦截 / 广告过滤 / 漏网之鱼
// ===========================

// ===========================
// 第一部分：自定义关键词和规则
// ===========================
const proxyKeywords = [
  // "example",  // 示例，可以添加需要代理的关键词
  // FLClash IP检测服务（必须走代理才能检测到出口IP）
  "ipwho.is",
  "myip.com",
  "ipapi.co",
  "ident.me",
  "ip-api.com",
  "ip.sb",
  "ipinfo.io",
];

const directKeywords = [
  //"example",  // 示例，可以添加需要直连的关键词
];

const rejectKeywords = [
  //"example",  // 示例，可以添加需要拦截的关键词
];
// ===========================
// 自动生成规则
const customRules = [
  ...proxyKeywords.map(keyword => `DOMAIN-KEYWORD,${keyword},节点选择`),
  ...directKeywords.map(keyword => `DOMAIN-KEYWORD,${keyword},DIRECT`),
  ...rejectKeywords.map(keyword => `DOMAIN-KEYWORD,${keyword},REJECT`),

  // 预设规则
  // Google Play 下载：以下域名必须同为代理 + 境外解析，否则下载失败
  "DOMAIN-KEYWORD,xn--ngstr-lra8j.com,节点选择", // Play 下载 CDN（含 <hash>- 前缀主机，用 KEYWORD 才匹配）
  "DOMAIN-SUFFIX,services.googleapis.cn,节点选择",
  "DOMAIN,clientservices.googleapis.com,节点选择",
  "DOMAIN,update.googleapis.com,节点选择",
  "DOMAIN-SUFFIX,googleapis.cn,节点选择",
  "DOMAIN-SUFFIX,gstatic.com,节点选择",
  "DOMAIN-SUFFIX,github.io,节点选择",
];
// ===========================
// 第二部分：规则集和代理组配置
// ===========================
const customRuleSets = [
  // AI服务规则（最先匹配，确保AI域名走代理）
  "RULE-SET,ai,AI",

  // TikTok 走美国
  "RULE-SET,tiktok,美国选优",

  // 局域网与私有地址
  "GEOIP,LAN,全局直连,no-resolve",
  "RULE-SET,private,全局直连",
  "RULE-SET,applications,全局直连",
  "RULE-SET,lancidr,全局直连,no-resolve",

  // 拦截规则（在服务规则之前，提前过滤广告
  "RULE-SET,homedns,REJECT",
  "RULE-SET,reject,全局拦截",
  "RULE-SET,BanEasyListChina,广告过滤",
  "RULE-SET,BanEasyList,广告过滤",

  // 通用服务代理规则
  "RULE-SET,OneDrive,节点选择",
  "RULE-SET,icloud,节点选择",
  "RULE-SET,apple,节点选择",
  "RULE-SET,google,节点选择",
  "RULE-SET,GoogleCN,全局直连",
  "RULE-SET,telegramcidr,延迟选优,no-resolve",

  // 国外代理
  "RULE-SET,proxy,节点选择",
  "RULE-SET,gfw,节点选择",
  "RULE-SET,tld-not-cn,节点选择",

  // 国内直连
  "RULE-SET,ChinaMedia,全局直连",
  "RULE-SET,ChinaDomain,全局直连",
  "RULE-SET,direct,全局直连",
  "RULE-SET,cncidr,全局直连,no-resolve",
  "GEOIP,CN,全局直连,no-resolve",

  // 兜底规则
  "MATCH,漏网之鱼",
];

// CDN 配置（可切换）
const CDN_BASE = "https://cdn.jsdmirror.com/gh"; // 推荐：JSDMirror站点
// const CDN_BASE = "https://cdn.jsdelivr.net/gh"; // jsDelivr官方CDN
// const CDN_BASE = "https://gcore.jsdelivr.net/gh";      // 备用：GCore CDN
// const CDN_BASE = "https://testingcf.jsdelivr.net/gh";  // 备用：Cloudflare CDN

// 图标地址（与规则集共用 CDN_BASE）
const ICON_BASE = `${CDN_BASE}/clash-verge-rev/clash-verge-rev.github.io@main/docs/assets/icons`;

// 规则集通用配置
const ruleProviderCommon = {
  type: "http",
  format: "yaml",
  interval: 86400,
};

// Loyalsoldier 规则集工厂：provider 名 = 文件名，URL 统一 release/<name>.txt
const loyalsoldierProviders = (defs) => {
  const out = {};
  for (const [name, behavior] of Object.entries(defs)) {
    out[name] = {
      ...ruleProviderCommon,
      behavior,
      url: `${CDN_BASE}/Loyalsoldier/clash-rules@release/${name}.txt`,
      path: `./ruleset/loyalsoldier/${name}.yaml`,
    };
  }
  return out;
};

// ACL4SSR 规则集工厂：provider 名 = 文件名，URL 统一 Clash/<name>.list
const acl4ssrProviders = (names) => {
  const out = {};
  for (const name of names) {
    out[name] = {
      ...ruleProviderCommon,
      behavior: "classical",
      format: "text",
      url: `${CDN_BASE}/ACL4SSR/ACL4SSR/Clash/${name}.list`,
      path: `./ruleset/acl4ssr/${name}.yaml`,
    };
  }
  return out;
};

// 规则集提供者（路径按源分目录）
const ruleProviders = {
  // 自定义广告规则
  homedns: {
    ...ruleProviderCommon,
    behavior: "classical",
    format: "text",
    url: `${CDN_BASE}/abclq/home-dns-adblock@main/dist/clash-surge-rules.txt`,
    path: "./ruleset/homedns.yaml",
  },

  // Loyalsoldier 规则集
  ...loyalsoldierProviders({
    reject: "domain",       // 拦截
    private: "domain",      // 局域网与私有地址
    applications: "classical",
    lancidr: "ipcidr",
    icloud: "domain",       // 通用服务代理
    apple: "domain",
    google: "domain",
    telegramcidr: "ipcidr",
    direct: "domain",       // 国内直连
    cncidr: "ipcidr",
    proxy: "domain",        // 国外代理
    gfw: "domain",
    "tld-not-cn": "domain",
  }),

  // ACL4SSR 规则集
  ...acl4ssrProviders([
    "BanEasyListChina",     // 广告拦截
    "BanEasyList",
    "OneDrive",             // 通用服务代理
    "GoogleCN",
    "ChinaMedia",           // 国内直连
    "ChinaDomain",
  ]),

  // AI服务规则集
  ai: {
    ...ruleProviderCommon,
    behavior: "classical",
    format: "text",
    url: `${CDN_BASE}/Passerby1011/Garbage-dump/AI.list`,
    path: "./ruleset/passerby1011/ai.yaml",
  },

  // TikTok（走美国）
  tiktok: {
    ...ruleProviderCommon,
    behavior: "classical",
    url: `${CDN_BASE}/MetaCubeX/meta-rules-dat@meta/geo/geosite/classical/tiktok.yaml`,
    path: "./ruleset/metacubex/tiktok.yaml",
  },
};

// 最终规则列表
const rules = [...customRules, ...customRuleSets];

// ===========================
// 第三部分：DNS配置
// ===========================

// 国内DNS服务器（用 IP 形式的 DoH，避免被 homedns 的 doh.pub / dns.alidns.com 规则误拦）
const domesticNameservers = [
  "https://223.5.5.5/dns-query",   // 阿里云 AliDNS
  "https://1.12.12.12/dns-query",  // 腾讯 DNSPod
  "https://101.226.4.6/dns-query", // 360安全DNS
];

// 国外DNS服务器
const foreignNameservers = [
  "https://1.1.1.1/dns-query",        // Cloudflare(主)
  "https://1.0.0.1/dns-query",        // Cloudflare(备)
  "https://8.8.8.8/dns-query",        // Google(主)
  "https://8.8.4.4/dns-query",        // Google(备)
  "https://208.67.222.222/dns-query", // OpenDNS(主)
  "https://208.67.220.220/dns-query", // OpenDNS(备)
  "https://194.242.2.2/dns-query",    // Mullvad(主)
  "https://194.242.2.3/dns-query",    // Mullvad(备)
];

const dnsConfig = {
  enable: true,
  listen: "127.0.0.1:1053",
  ipv6: false,
  "use-system-hosts": true,
  "cache-algorithm": "arc",
  "prefer-h3": false,
  "respect-rules": true,  // 防止 GeoDNS 解析到中国 CDN

  // Fake-IP 配置
  "enhanced-mode": "fake-ip",
  "fake-ip-range": "198.18.0.1/16",
  "fake-ip-filter-mode": "blacklist",
  "fake-ip-filter": [
    // 本地主机/设备
    "+.lan",
    "+.local",
    // Windows网络连接检测
    "+.msftconnecttest.com",
    "+.msftncsi.com",
    // QQ快速登录检测
    "localhost.ptlogin2.qq.com",
    "localhost.sec.qq.com",
    // 微信快速登录检测
    "localhost.work.weixin.qq.com",
    // STUN 穿透 / 时间同步
    "+.stun.*",
    "time.*",
    "+.pool.ntp.org",
  ],

  // 用于解析 DoH 服务器域名的引导 DNS
  "default-nameserver": [
    "223.5.5.5",
    "119.29.29.29",
    "1.1.1.1",
    "8.8.8.8",
  ],

  // 全局 DNS 兜底（不匹配 nameserver-policy 的域名由此解析，仅用国外解析器）
  "nameserver": foreignNameservers,

  // 代理节点一侧的 DNS（自举，国内优先）
  "proxy-server-nameserver": domesticNameservers,

  // 直连流量不经过策略 DNS，减少 DNS 泄漏
  "direct-nameserver-follow-policy": false,

  // 直连出口用国内 DNS
  "direct-nameserver": domesticNameservers,

  // DNS 分流
  "nameserver-policy": {
    // 中国域名用国内DNS
    "geosite:private,cn,geolocation-cn": domesticNameservers,
    // 国外域名用国外DNS
    "geosite:google,youtube,telegram,gfw,geolocation-!cn": foreignNameservers,
    // Play 下载域名：单独成键，强制境外解析（geosite: 键内不能混写普通域名）
    "+.services.googleapis.cn": foreignNameservers,
    "+.googleapis.cn": foreignNameservers,
    "+.clientservices.googleapis.com": foreignNameservers,
    "+.xn--ngstr-lra8j.com": foreignNameservers,
  },
};
// ===========================
// 第四部分：主函数
// ===========================
function main(config) {
  // 验证配置
  if (!config) {
    throw new Error("配置对象为空");
  }

  const proxyCount = config?.proxies?.length ?? 0;
  const proxyProviderCount = config?.["proxy-providers"]
    ? Object.keys(config["proxy-providers"]).length
    : 0;

  if (proxyCount === 0 && proxyProviderCount === 0) {
    throw new Error("配置文件中未找到任何代理节点");
  }

  // 覆盖DNS配置
  config.dns = dnsConfig;

  // 给所有本地节点开启 UDP（否则 UDP 请求会直连，可能泄露/失效）
  config.proxies = (config.proxies ?? []).map((p) =>
    p && typeof p === "object" ? { ...p, udp: true } : p
  );

  // 订阅走 proxy-providers 时同样给节点开 UDP
  for (const provider of Object.values(config["proxy-providers"] ?? {})) {
    if (provider && typeof provider === "object") {
      provider.override = { ...(provider.override ?? {}), udp: true };
    }
  }

  // 域名嗅探：还原「无域名的纯 IP 连接」，让域名规则对 App 自带 DoH 也生效
  config.sniffer = {
    enable: true,
    "force-dns-mapping": true,
    "parse-pure-ip": true, // 关键：纯 IP 连接也嗅探
    "override-destination": true, // 用嗅探到的域名作为真实目标，域名规则才能生效
    sniff: {
      HTTP: { ports: [80, "8080-8880"] },
      TLS: { ports: [443, 8443] },
      QUIC: { ports: [443, 8443] },
    },
  };

  // url-test 组通用配置（健康检查）；仅 美国选优 / 香港优选 / 延迟选优 继承
  const groupBaseOption = {
    interval: 300,
    timeout: 3000,
    url: "https://www.gstatic.com/generate_204",
    lazy: true,
    "max-failed-times": 3,
  };

  // select 组只需手动选择，关闭定期健康检查：
  // 否则 select 组被流量触到后也会按 interval 测全部成员，和 url-test 组重复
  // （Mihomo 对 select 组不会补默认 interval，显式 0 即关闭）
  const selectBaseOption = { ...groupBaseOption, interval: 0 };

  // 机场塞进订阅的「信息节点」（套餐/剩余流量/到期/官网），
  // select 组默认选中第一个节点，一旦选中这类节点服务直接不可用
  const infoNodeFilter = "^(?!.*(套餐|剩余|到期|流量|官网)).*$";

  // 覆盖代理组配置
  config["proxy-groups"] = [
    {
      ...selectBaseOption,
      name: "节点选择",
      type: "select",
      url: "https://www.baidu.com/favicon.ico",
      proxies: ["美国选优", "美国节点", "香港优选", "香港节点", "延迟选优", "全局直连"],
      "include-all-proxies": true,
      "include-all-providers": true,
      icon: `${ICON_BASE}/adjust.svg`,
    },
    {
      ...groupBaseOption,
      name: "美国选优",
      type: "url-test",
      interval: 180, // 每 3 分钟测速
      lazy: false, // 即使没流量经过也照常测速
      tolerance: 20,
      "include-all-proxies": true,
      "include-all-providers": true,
      filter: "(?i)(?:^|[^a-z])(?:US|USA)(?:[^a-z]|$)|美国|美國|🇺🇸|United States|American",
      icon: `${ICON_BASE}/speed.svg`,
    },
    {
      ...selectBaseOption,
      name: "美国节点",
      type: "select",
      "include-all-proxies": true,
      "include-all-providers": true,
      filter: "(?i)(?:^|[^a-z])(?:US|USA)(?:[^a-z]|$)|美国|美國|🇺🇸|United States|American",
      icon: `${ICON_BASE}/flags/us.svg`,
    },
    {
      ...groupBaseOption,
      name: "香港优选",
      type: "url-test",
      interval: 180, // 每 3 分钟测速
      lazy: false, // 即使没流量经过也照常测速
      tolerance: 20,
      "include-all-proxies": true,
      "include-all-providers": true,
      filter: "(?i)HK|香港|🇭🇰|Hong ?Kong",
      icon: `${ICON_BASE}/speed.svg`,
    },
    {
      ...selectBaseOption,
      name: "香港节点",
      type: "select",
      "include-all-proxies": true,
      "include-all-providers": true,
      filter: "(?i)HK|香港|🇭🇰|Hong ?Kong",
      icon: `${ICON_BASE}/flags/hk.svg`,
    },
    {
      ...groupBaseOption,
      name: "延迟选优",
      type: "url-test",
      interval: 180, // 每 3 分钟测速
      lazy: false, // 即使没流量经过也照常测速
      tolerance: 20,
      "include-all-proxies": true,
      "include-all-providers": true,
      filter: infoNodeFilter,
      icon: `${ICON_BASE}/speed.svg`,
    },
    {
      ...selectBaseOption,
      name: "AI",
      type: "select",
      "include-all-proxies": true,
      "include-all-providers": true,
      filter: infoNodeFilter,
      icon: `${ICON_BASE}/claude.svg`,
    },
    {
      ...selectBaseOption,
      name: "全局直连",
      type: "select",
      url: "https://www.baidu.com/favicon.ico",
      proxies: ["DIRECT", "美国选优", "延迟选优"],
      icon: `${ICON_BASE}/link.svg`,
    },
    {
      ...selectBaseOption,
      name: "全局拦截",
      type: "select",
      url: "https://www.baidu.com/favicon.ico",
      proxies: ["REJECT", "DIRECT", "节点选择", "延迟选优"],
      icon: `${ICON_BASE}/block.svg`,
    },
    {
      ...selectBaseOption,
      name: "广告过滤",
      type: "select",
      url: "https://www.baidu.com/favicon.ico",
      proxies: ["REJECT", "DIRECT", "节点选择", "延迟选优"],
      icon: `${ICON_BASE}/bug.svg`,
    },
    {
      ...selectBaseOption,
      name: "漏网之鱼",
      type: "select",
      url: "https://www.baidu.com/favicon.ico",
      proxies: ["DIRECT", "节点选择", "延迟选优"],  // 国内环境直连优先
      icon: `${ICON_BASE}/fish.svg`,
    },
  ];

  // 覆盖规则配置
  config["rule-providers"] = ruleProviders;
  config.rules = rules;

  return config;
}