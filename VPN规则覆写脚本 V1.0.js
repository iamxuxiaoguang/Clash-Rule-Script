// ===========================
// VPN规则覆写脚本 V1.0
// ===========================
//
// FlClash / Clash Verge Rev 配置覆写脚本。
//
// 功能特点：
// - 自定义域名分流：通过脚本顶部 proxyKeywords/directKeywords/rejectKeywords 数组添加域名
// - DNS 分流优化：国内 DNSPod/阿里云/360，国外 Cloudflare/Google/OpenDNS/Mullvad
// - Fake-IP 模式：减少 DNS 查询延迟，精确的 fake-ip-filter
// - 规则集按源分目录：Loyalsoldier、ACL4SSR、Passerby1011 路径分离
// - AI 服务优先：AI 域名规则置于最前，避免误触直连
// - 广告过滤前置：广告拦截在通用服务规则之前
// - 漏网之鱼默认直连：未匹配流量默认 DIRECT
// - 测速 URL 分拆：含 DIRECT/REJECT 的组用百度测速，纯代理组用 Google
// - 拆环设计：节点选择不直接引用 DIRECT，走全局直连组
// - 美国节点优选：内置美国节点筛选和延迟测速组
//
// ===========================
// 第一部分：自定义关键词和规则
// ======= 自定义关键词 =======
// 代理关键词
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

// 直连关键词
const directKeywords = [
  //"example",  // 示例，可以添加需要直连的关键词
];

// 拦截关键词
const rejectKeywords = [
  //"example",  // 示例，可以添加需要拦截的关键词
];
// ===========================
// 自动生成规则
const customRules = [
  // 代理关键词规则
  ...proxyKeywords.map(keyword => `DOMAIN-KEYWORD,${keyword},节点选择`),
  // 直连关键词规则
  ...directKeywords.map(keyword => `DOMAIN-KEYWORD,${keyword},DIRECT`),
  // 拦截关键词规则
  ...rejectKeywords.map(keyword => `DOMAIN-KEYWORD,${keyword},REJECT`),

  // 其他预设规则
  "DOMAIN-SUFFIX,googleapis.com,节点选择", // Google 服务
  "DOMAIN-SUFFIX,googleapis.cn,节点选择", // Google 服务
  "DOMAIN-SUFFIX,gstatic.com,节点选择", // Google 静态资源
  "DOMAIN-SUFFIX,xn--ngstr-lra8j.com,节点选择", // Google Play下载服务
  "DOMAIN-SUFFIX,github.io,节点选择", // GitHub Pages
];
// ===========================
// 第二部分：规则集和代理组配置
// ======= 自定义规则集 =======
const customRuleSets = [
  // AI服务规则（最先匹配，确保AI域名走代理）
  "RULE-SET,ai,AI",

  // 局域网与私有地址
  "GEOIP,LAN,全局直连,no-resolve",
  "RULE-SET,private,全局直连",
  "RULE-SET,applications,全局直连",
  "RULE-SET,lancidr,全局直连,no-resolve",

  // 拦截规则（在服务规则之前，提前过滤广告）
  "RULE-SET,reject,全局拦截",
  "RULE-SET,BanEasyListChina,广告过滤",
  "RULE-SET,BanEasyList,广告过滤",

  // 通用服务代理规则
  "RULE-SET,OneDrive,节点选择",
  "RULE-SET,icloud,节点选择",
  "RULE-SET,apple,节点选择",
  "RULE-SET,google,节点选择",
  "RULE-SET,GoogleCN,节点选择",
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
// ======== 配置代理组 ========
// CDN 配置（可切换）
const CDN_BASE = "https://cdn.jsdmirror.com/gh"; // 推荐：JSDMirror站点
// const CDN_BASE = "https://cdn.jsdelivr.net/gh"; // jsDelivr官方CDN
// const CDN_BASE = "https://gcore.jsdelivr.net/gh";      // 备用：GCore CDN
// const CDN_BASE = "https://testingcf.jsdelivr.net/gh";  // 备用：Cloudflare CDN

// 规则集通用配置
const ruleProviderCommon = {
  type: "http",
  format: "yaml",
  interval: 86400,
};

// 规则集提供者（路径按源分目录）
const ruleProviders = {
  // 拦截规则集
  reject: {
    ...ruleProviderCommon,
    behavior: "domain",
    url: `${CDN_BASE}/Loyalsoldier/clash-rules@release/reject.txt`,
    path: "./ruleset/loyalsoldier/reject.yaml",
  },
  BanEasyListChina: {
    ...ruleProviderCommon,
    behavior: "classical",
    format: "text",
    url: `${CDN_BASE}/ACL4SSR/ACL4SSR/Clash/BanEasyListChina.list`,
    path: "./ruleset/acl4ssr/BanEasyListChina.yaml",
  },
  BanEasyList: {
    ...ruleProviderCommon,
    behavior: "classical",
    format: "text",
    url: `${CDN_BASE}/ACL4SSR/ACL4SSR/Clash/BanEasyList.list`,
    path: "./ruleset/acl4ssr/BanEasyList.yaml",
  },
  // 局域网与私有地址
  private: {
    ...ruleProviderCommon,
    behavior: "domain",
    url: `${CDN_BASE}/Loyalsoldier/clash-rules@release/private.txt`,
    path: "./ruleset/loyalsoldier/private.yaml",
  },
  applications: {
    ...ruleProviderCommon,
    behavior: "classical",
    url: `${CDN_BASE}/Loyalsoldier/clash-rules@release/applications.txt`,
    path: "./ruleset/loyalsoldier/applications.yaml",
  },
  lancidr: {
    ...ruleProviderCommon,
    behavior: "ipcidr",
    url: `${CDN_BASE}/Loyalsoldier/clash-rules@release/lancidr.txt`,
    path: "./ruleset/loyalsoldier/lancidr.yaml",
  },

  // AI服务规则集
  ai: {
    ...ruleProviderCommon,
    behavior: "classical",
    format: "text",
    url: `${CDN_BASE}/Passerby1011/Garbage-dump/AI.list`,
    path: "./ruleset/passerby1011/ai.yaml",
  },

  // 通用服务代理规则集
  OneDrive: {
    ...ruleProviderCommon,
    behavior: "classical",
    format: "text",
    url: `${CDN_BASE}/ACL4SSR/ACL4SSR/Clash/OneDrive.list`,
    path: "./ruleset/acl4ssr/OneDrive.yaml",
  },
  icloud: {
    ...ruleProviderCommon,
    behavior: "domain",
    url: `${CDN_BASE}/Loyalsoldier/clash-rules@release/icloud.txt`,
    path: "./ruleset/loyalsoldier/icloud.yaml",
  },
  apple: {
    ...ruleProviderCommon,
    behavior: "domain",
    url: `${CDN_BASE}/Loyalsoldier/clash-rules@release/apple.txt`,
    path: "./ruleset/loyalsoldier/apple.yaml",
  },
  google: {
    ...ruleProviderCommon,
    behavior: "domain",
    url: `${CDN_BASE}/Loyalsoldier/clash-rules@release/google.txt`,
    path: "./ruleset/loyalsoldier/google.yaml",
  },
  GoogleCN: {
    ...ruleProviderCommon,
    behavior: "classical",
    format: "text",
    url: `${CDN_BASE}/ACL4SSR/ACL4SSR/Clash/GoogleCN.list`,
    path: "./ruleset/acl4ssr/GoogleCN.yaml",
  },
  telegramcidr: {
    ...ruleProviderCommon,
    behavior: "ipcidr",
    url: `${CDN_BASE}/Loyalsoldier/clash-rules@release/telegramcidr.txt`,
    path: "./ruleset/loyalsoldier/telegramcidr.yaml",
  },
  // 国内直连
  ChinaMedia: {
    ...ruleProviderCommon,
    behavior: "classical",
    format: "text",
    url: `${CDN_BASE}/ACL4SSR/ACL4SSR/Clash/ChinaMedia.list`,
    path: "./ruleset/acl4ssr/ChinaMedia.yaml",
  },
  ChinaDomain: {
    ...ruleProviderCommon,
    behavior: "classical",
    format: "text",
    url: `${CDN_BASE}/ACL4SSR/ACL4SSR/Clash/ChinaDomain.list`,
    path: "./ruleset/acl4ssr/ChinaDomain.yaml",
  },
  direct: {
    ...ruleProviderCommon,
    behavior: "domain",
    url: `${CDN_BASE}/Loyalsoldier/clash-rules@release/direct.txt`,
    path: "./ruleset/loyalsoldier/direct.yaml",
  },

  cncidr: {
    ...ruleProviderCommon,
    behavior: "ipcidr",
    url: `${CDN_BASE}/Loyalsoldier/clash-rules@release/cncidr.txt`,
    path: "./ruleset/loyalsoldier/cncidr.yaml",
  },
  // 国外代理
  proxy: {
    ...ruleProviderCommon,
    behavior: "domain",
    url: `${CDN_BASE}/Loyalsoldier/clash-rules@release/proxy.txt`,
    path: "./ruleset/loyalsoldier/proxy.yaml",
  },
  gfw: {
    ...ruleProviderCommon,
    behavior: "domain",
    url: `${CDN_BASE}/Loyalsoldier/clash-rules@release/gfw.txt`,
    path: "./ruleset/loyalsoldier/gfw.yaml",
  },
  "tld-not-cn": {
    ...ruleProviderCommon,
    behavior: "domain",
    url: `${CDN_BASE}/Loyalsoldier/clash-rules@release/tld-not-cn.txt`,
    path: "./ruleset/loyalsoldier/tld-not-cn.yaml",
  },
};

// 最终规则列表
const rules = [...customRules, ...customRuleSets];

// ===========================
// 第三部分：DNS配置
// ===========================

// 国内DNS服务器
const domesticNameservers = [
  "https://doh.pub/dns-query",        // 腾讯DNSPod
  "https://dns.alidns.com/dns-query", // 阿里云公共DNS
  "https://doh.360.cn/dns-query",     // 360安全DNS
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

// 全部DNS服务器（合并列表，用于全局兜底和代理节点DNS）
const allNameservers = [...domesticNameservers, ...foreignNameservers];

const dnsConfig = {
  enable: true,
  listen: "0.0.0.0:1053",
  ipv6: false,
  "use-system-hosts": true,
  "cache-algorithm": "arc",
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
  ],

  // 用于解析 DoH 服务器域名的引导 DNS
  "default-nameserver": [
    "223.5.5.5",
    "119.29.29.29",
    "1.1.1.1",
    "8.8.8.8",
  ],

  // 全局 DNS 兜底（不匹配 nameserver-policy 的域名由此解析）
  "nameserver": allNameservers,

  // 代理节点一侧的 DNS
  "proxy-server-nameserver": allNameservers,

  // 直连流量不经过策略 DNS，减少 DNS 泄漏
  "direct-nameserver-follow-policy": false,

  // DNS 分流
  "nameserver-policy": {
    // 中国域名用国内DNS
    "geosite:private,cn,geolocation-cn": domesticNameservers,
    // 国外域名用国外DNS
    "geosite:google,youtube,telegram,gfw,geolocation-!cn": foreignNameservers,
  },
};
// ===========================
// 第四部分：主函数
// ===========================
// 程序入口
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

  // 代理组通用配置
  const groupBaseOption = {
    interval: 300,
    timeout: 3000,
    url: "https://www.gstatic.com/generate_204",
    lazy: true,
    "max-failed-times": 3,
  };

  // 覆盖代理组配置
  config["proxy-groups"] = [
    {
      ...groupBaseOption,
      name: "节点选择",
      type: "select",
      url: "https://www.baidu.com/favicon.ico",
      proxies: ["美国选优", "美国节点", "延迟选优", "全局直连"],
      "include-all": true,
      icon: "https://cdn.jsdelivr.net/gh/clash-verge-rev/clash-verge-rev.github.io@main/docs/assets/icons/adjust.svg",
    },
    {
      ...groupBaseOption,
      name: "美国选优",
      type: "url-test",
      tolerance: 100,
      "include-all": true,
      filter: "(?i)US|美国|🇺🇸|States|American",
      icon: "https://cdn.jsdelivr.net/gh/clash-verge-rev/clash-verge-rev.github.io@main/docs/assets/icons/speed.svg",
    },
    {
      ...groupBaseOption,
      name: "美国节点",
      type: "select",
      "include-all": true,
      filter: "(?i)US|美国|🇺🇸|States|American",
      icon: "https://cdn.jsdelivr.net/gh/clash-verge-rev/clash-verge-rev.github.io@main/docs/assets/icons/flags/us.svg",
    },
    {
      ...groupBaseOption,
      name: "延迟选优",
      type: "url-test",
      tolerance: 50,
      "include-all": true,
      filter: "^(?!.*(套餐|剩余|到期|流量|官网)).*$",
      icon: "https://cdn.jsdelivr.net/gh/clash-verge-rev/clash-verge-rev.github.io@main/docs/assets/icons/speed.svg",
    },
    {
      ...groupBaseOption,
      name: "AI",
      type: "select",
      "include-all": true,
      icon: "https://cdn.jsdelivr.net/gh/clash-verge-rev/clash-verge-rev.github.io@main/docs/assets/icons/claude.svg",
    },
    {
      ...groupBaseOption,
      name: "全局直连",
      type: "select",
      url: "https://www.baidu.com/favicon.ico",
      proxies: ["DIRECT", "美国选优", "延迟选优"],
      icon: "https://cdn.jsdelivr.net/gh/clash-verge-rev/clash-verge-rev.github.io@main/docs/assets/icons/link.svg",
    },
    {
      ...groupBaseOption,
      name: "全局拦截",
      type: "select",
      url: "https://www.baidu.com/favicon.ico",
      proxies: ["REJECT", "DIRECT", "节点选择", "延迟选优"],
      icon: "https://cdn.jsdelivr.net/gh/clash-verge-rev/clash-verge-rev.github.io@main/docs/assets/icons/block.svg",
    },
    {
      ...groupBaseOption,
      name: "广告过滤",
      type: "select",
      url: "https://www.baidu.com/favicon.ico",
      proxies: ["REJECT", "DIRECT", "节点选择", "延迟选优"],
      icon: "https://cdn.jsdelivr.net/gh/clash-verge-rev/clash-verge-rev.github.io@main/docs/assets/icons/bug.svg",
    },
    {
      ...groupBaseOption,
      name: "漏网之鱼",
      type: "select",
      url: "https://www.baidu.com/favicon.ico",
      proxies: ["DIRECT", "节点选择", "延迟选优"],  // 国内环境直连优先
      icon: "https://cdn.jsdelivr.net/gh/clash-verge-rev/clash-verge-rev.github.io@main/docs/assets/icons/fish.svg",
    },
  ];

  // 覆盖规则配置
  config["rule-providers"] = ruleProviders;
  config.rules = rules;

  // 返回修改后的配置
  return config;
}
