import type { Locale } from './translations';

export interface PackageTheme {
  headerGradient: string;
  accentText: string;
  softBg: string;
  borderHover: string;
  ctaBg: string;
  ctaHover: string;
  iconBg: string;
}

/**
 * Curated executive color palettes for the 10 Business Solution Packages.
 * WCAG AA contrast-safe white text on rich dark/deep gradients; soft tinted bodies.
 */
const PACKAGE_THEMES: Record<string, PackageTheme> = {
  'PKG-V31-01': {
    headerGradient: 'from-[#0B5FFF] via-[#155EEF] to-[#0E42B8]',
    accentText: 'text-[#155EEF]',
    softBg: 'bg-[#F5F8FF]',
    borderHover: 'hover:border-[#155EEF]',
    ctaBg: 'bg-[#155EEF]',
    ctaHover: 'hover:bg-[#0E42B8]',
    iconBg: 'bg-blue-50 text-[#155EEF]',
  },
  'PKG-V31-02': {
    headerGradient: 'from-[#0D9488] via-[#0F766E] to-[#115E59]',
    accentText: 'text-[#0F766E]',
    softBg: 'bg-[#F2FBF9]',
    borderHover: 'hover:border-[#0D9488]',
    ctaBg: 'bg-[#0F766E]',
    ctaHover: 'hover:bg-[#115E59]',
    iconBg: 'bg-teal-50 text-[#0F766E]',
  },
  'PKG-V31-03': {
    headerGradient: 'from-[#4F46E5] via-[#4338CA] to-[#312E81]',
    accentText: 'text-[#4338CA]',
    softBg: 'bg-[#F5F5FF]',
    borderHover: 'hover:border-[#4F46E5]',
    ctaBg: 'bg-[#4338CA]',
    ctaHover: 'hover:bg-[#312E81]',
    iconBg: 'bg-indigo-50 text-[#4338CA]',
  },
  'PKG-V31-04': {
    headerGradient: 'from-[#D97706] via-[#B45309] to-[#92400E]',
    accentText: 'text-[#B45309]',
    softBg: 'bg-[#FFFBF2]',
    borderHover: 'hover:border-[#D97706]',
    ctaBg: 'bg-[#B45309]',
    ctaHover: 'hover:bg-[#92400E]',
    iconBg: 'bg-amber-50 text-[#B45309]',
  },
  'PKG-V31-05': {
    headerGradient: 'from-[#0284C7] via-[#0369A1] to-[#075985]',
    accentText: 'text-[#0369A1]',
    softBg: 'bg-[#F2F9FF]',
    borderHover: 'hover:border-[#0284C7]',
    ctaBg: 'bg-[#0369A1]',
    ctaHover: 'hover:bg-[#075985]',
    iconBg: 'bg-sky-50 text-[#0369A1]',
  },
  'PKG-V31-06': {
    headerGradient: 'from-[#059669] via-[#047857] to-[#065F46]',
    accentText: 'text-[#047857]',
    softBg: 'bg-[#F2FBF6]',
    borderHover: 'hover:border-[#059669]',
    ctaBg: 'bg-[#047857]',
    ctaHover: 'hover:bg-[#065F46]',
    iconBg: 'bg-emerald-50 text-[#047857]',
  },
  'PKG-V31-07': {
    headerGradient: 'from-[#334155] via-[#1E293B] to-[#0F172A]',
    accentText: 'text-[#334155]',
    softBg: 'bg-[#F8FAFC]',
    borderHover: 'hover:border-[#334155]',
    ctaBg: 'bg-[#1E293B]',
    ctaHover: 'hover:bg-[#0F172A]',
    iconBg: 'bg-slate-100 text-[#1E293B]',
  },
  'PKG-V31-08': {
    headerGradient: 'from-[#C2410C] via-[#9A3412] to-[#7C2D12]',
    accentText: 'text-[#9A3412]',
    softBg: 'bg-[#FFF7F2]',
    borderHover: 'hover:border-[#C2410C]',
    ctaBg: 'bg-[#9A3412]',
    ctaHover: 'hover:bg-[#7C2D12]',
    iconBg: 'bg-orange-50 text-[#9A3412]',
  },
  'PKG-V31-09': {
    headerGradient: 'from-[#7C3AED] via-[#6D28D9] to-[#4C1D95]',
    accentText: 'text-[#6D28D9]',
    softBg: 'bg-[#F8F5FF]',
    borderHover: 'hover:border-[#7C3AED]',
    ctaBg: 'bg-[#6D28D9]',
    ctaHover: 'hover:bg-[#4C1D95]',
    iconBg: 'bg-violet-50 text-[#6D28D9]',
  },
  'PKG-V31-10': {
    headerGradient: 'from-[#081B33] via-[#0F2A4A] to-[#155EEF]',
    accentText: 'text-[#081B33]',
    softBg: 'bg-[#F3F7FD]',
    borderHover: 'hover:border-[#081B33]',
    ctaBg: 'bg-[#081B33]',
    ctaHover: 'hover:bg-[#155EEF]',
    iconBg: 'bg-blue-50 text-[#081B33]',
  },
};

const DEFAULT_THEME: PackageTheme = PACKAGE_THEMES['PKG-V31-10'];

export function getPackageTheme(packageId: string): PackageTheme {
  return PACKAGE_THEMES[packageId] ?? DEFAULT_THEME;
}

export const INTERLINK_MICRO_COPY: Record<
  Locale,
  {
    ecosystemLinksLabel: string;
    configureBtn: string;
    viewServices: string;
    viewPackages: string;
    viewEcosystem: string;
    solutionsTitle: string;
    solutionsSubtitle: string;
    solutionsExplore: string;
    packagesSectionEyebrow: string;
    packagesSectionTitle: string;
    packagesSectionSub: string;
    quoteOnlyLabel: string;
    consultBtn: string;
    includedPrefix: string;
    includedSuffix: string;
    relatedLabel: string;
  }
> = {
  vi: {
    ecosystemLinksLabel: 'Liên kết hệ sinh thái',
    configureBtn: 'Cấu hình',
    viewServices: 'Dịch vụ',
    viewPackages: 'Gói giải pháp',
    viewEcosystem: 'Hệ sinh thái',
    solutionsTitle: 'Giải pháp Toàn diện NEXO ONE',
    solutionsSubtitle: 'Kết nối trọn vẹn hành trình từ khởi tạo thương hiệu, vận hành doanh nghiệp đến tăng trưởng và tự động hóa.',
    solutionsExplore: 'Khám phá',
    packagesSectionEyebrow: 'Gói giải pháp đề xuất',
    packagesSectionTitle: '10 Gói giải pháp theo quy mô & ngành nghề',
    packagesSectionSub: 'Mỗi gói gắn sẵn liên kết tới nền tảng hệ sinh thái, dịch vụ lõi và công cụ tự cấu hình báo giá.',
    quoteOnlyLabel: 'Báo giá theo khảo sát',
    consultBtn: 'Tư vấn gói',
    includedPrefix: 'Gồm',
    includedSuffix: 'hạng mục lõi',
    relatedLabel: 'Liên kết nhanh:',
  },
  en: {
    ecosystemLinksLabel: 'Linked platforms',
    configureBtn: 'Configure',
    viewServices: 'Services',
    viewPackages: 'Packages',
    viewEcosystem: 'Ecosystem',
    solutionsTitle: 'NEXO ONE Complete Solutions',
    solutionsSubtitle: 'Connect the entire journey from brand foundation and operations to growth and automation.',
    solutionsExplore: 'Explore',
    packagesSectionEyebrow: 'Recommended Bundles',
    packagesSectionTitle: '10 Solution Packages by Stage & Industry',
    packagesSectionSub: 'Every package links directly to ecosystem platforms, core services, and the quote builder.',
    quoteOnlyLabel: 'Custom quote',
    consultBtn: 'Consult',
    includedPrefix: 'Includes',
    includedSuffix: 'core items',
    relatedLabel: 'Quick links:',
  },
  zh: {
    ecosystemLinksLabel: '关联生态平台',
    configureBtn: '配置方案',
    viewServices: '服务目录',
    viewPackages: '解决方案包',
    viewEcosystem: '生态系统',
    solutionsTitle: 'NEXO ONE 一体化解决方案',
    solutionsSubtitle: '完整衔接品牌建设、企业运营、增长获客与流程自动化全链路。',
    solutionsExplore: '探索详情',
    packagesSectionEyebrow: '推荐组合方案',
    packagesSectionTitle: '10 大按规模与行业划分的解决方案包',
    packagesSectionSub: '每个方案包均直连相关生态平台、核心服务与在线配置报价工具。',
    quoteOnlyLabel: '按需调研报价',
    consultBtn: '咨询方案',
    includedPrefix: '包含',
    includedSuffix: '项核心服务',
    relatedLabel: '快捷关联：',
  },
  ja: {
    ecosystemLinksLabel: '連携プラットフォーム',
    configureBtn: '構成を作成',
    viewServices: 'サービス',
    viewPackages: 'パッケージ',
    viewEcosystem: 'エコシステム',
    solutionsTitle: 'NEXO ONE 総合ソリューション',
    solutionsSubtitle: 'ブランド構築から業務運用、グロース、自動化まで一気通貫で支援します。',
    solutionsExplore: '詳しく見る',
    packagesSectionEyebrow: '推奨パッケージ',
    packagesSectionTitle: '規模・業種別の 10 ソリューションパッケージ',
    packagesSectionSub: '各パッケージから関連エコシステム、主要サービス、見積ビルダーへ直接移動できます。',
    quoteOnlyLabel: '個別お見積もり',
    consultBtn: '相談する',
    includedPrefix: '構成内容:',
    includedSuffix: '項目',
    relatedLabel: '関連リンク:',
  },
};

export interface LocalizedSolutionCard {
  title: string;
  desc: string;
  to: string;
  links: Array<{ label: string; to: string }>;
}

export function getSolutionsCards(locale: Locale): LocalizedSolutionCard[] {
  if (locale === 'en') {
    return [
      {
        title: 'Digital Foundation',
        desc: 'Domains, NVMe hosting, SSL, business email, and SEO-ready websites.',
        to: '/services/domain-hosting',
        links: [
          { label: 'Domain Search', to: '/domain-search' },
          { label: 'Hosting', to: '/hosting' },
          { label: 'Templates', to: '/websites/templates' },
        ],
      },
      {
        title: 'Business ERP & Ops',
        desc: 'NEXO ERP, CRM, HRM, accounting, inventory, and multi-branch POS.',
        to: '/services/erp-business-solutions',
        links: [
          { label: 'NEXO ERP', to: '/ecosystem/nexo-erp' },
          { label: 'VinaOffice', to: '/ecosystem/vinaoffice' },
          { label: 'BIZBOX', to: '/ecosystem/bizbox' },
        ],
      },
      {
        title: 'Growth & Marketing',
        desc: 'Outsourced marketing, SEO, multi-channel ads, and content calendars.',
        to: '/services/digital-marketing',
        links: [
          { label: 'SOCIVI', to: '/ecosystem/socivi' },
          { label: 'Portfolio', to: '/portfolio' },
          { label: 'Free Tools', to: '/tools' },
        ],
      },
      {
        title: 'AI & Automation',
        desc: 'AI chatbots, sales assistants, and n8n workflow automation.',
        to: '/services/ai-automation',
        links: [
          { label: 'AI Advisor', to: '/ai-advisor' },
          { label: 'ViecAI', to: '/ecosystem/viecai' },
          { label: 'VISTA24', to: '/ecosystem/vista24' },
        ],
      },
      {
        title: '25 Industry Playbooks',
        desc: 'Packaged roadmaps for F&B, cafes, retail, hospitality, and manufacturing.',
        to: '/industries',
        links: [
          { label: 'NESTRA Pro', to: '/ecosystem/nestra-pro' },
          { label: 'NTrip Pro', to: '/ecosystem/ntrip-pro' },
          { label: 'DENHUB', to: '/ecosystem/denhub' },
        ],
      },
      {
        title: 'Self-Configure & Quote',
        desc: 'Use AI Solution Advisor or the 8-step Solution Builder.',
        to: '/solution-builder',
        links: [
          { label: 'Quote', to: '/quote' },
          { label: 'Partners', to: '/partners' },
          { label: 'Registry', to: '/integrations' },
        ],
      },
    ];
  }
  if (locale === 'zh') {
    return [
      {
        title: '数字化底座建设',
        desc: '域名、NVMe 主机、SSL、企业邮箱与 SEO 友好官网。',
        to: '/services/domain-hosting',
        links: [
          { label: '域名查询', to: '/domain-search' },
          { label: '主机方案', to: '/hosting' },
          { label: '网站模板', to: '/websites/templates' },
        ],
      },
      {
        title: '企业管理（ERP）',
        desc: 'NEXO ERP、CRM、HRM、财务、库存与多门店 POS。',
        to: '/services/erp-business-solutions',
        links: [
          { label: 'NEXO ERP', to: '/ecosystem/nexo-erp' },
          { label: 'VinaOffice', to: '/ecosystem/vinaoffice' },
          { label: 'BIZBOX', to: '/ecosystem/bizbox' },
        ],
      },
      {
        title: '增长与数字营销',
        desc: '外包营销团队、SEO、多渠道广告与内容日历。',
        to: '/services/digital-marketing',
        links: [
          { label: 'SOCIVI', to: '/ecosystem/socivi' },
          { label: '案例展示', to: '/portfolio' },
          { label: '免费工具', to: '/tools' },
        ],
      },
      {
        title: 'AI 与自动化',
        desc: 'AI 客服机器人、销售助手与 n8n 工作流自动化。',
        to: '/services/ai-automation',
        links: [
          { label: 'AI 顾问', to: '/ai-advisor' },
          { label: 'ViecAI', to: '/ecosystem/viecai' },
          { label: 'VISTA24', to: '/ecosystem/vista24' },
        ],
      },
      {
        title: '25 大行业方案',
        desc: '覆盖餐饮、咖啡、零售、住宿与制造等行业的预设路线。',
        to: '/industries',
        links: [
          { label: 'NESTRA Pro', to: '/ecosystem/nestra-pro' },
          { label: 'NTrip Pro', to: '/ecosystem/ntrip-pro' },
          { label: 'DENHUB', to: '/ecosystem/denhub' },
        ],
      },
      {
        title: '自助配置与报价',
        desc: '使用 AI 方案顾问或 8 步方案构建器快速生成需求。',
        to: '/solution-builder',
        links: [
          { label: '获取报价', to: '/quote' },
          { label: '合作伙伴', to: '/partners' },
          { label: '集成目录', to: '/integrations' },
        ],
      },
    ];
  }
  if (locale === 'ja') {
    return [
      {
        title: 'デジタル基盤構築',
        desc: 'ドメイン・NVMe ホスティング・SSL・法人メール・SEO 対応サイト。',
        to: '/services/domain-hosting',
        links: [
          { label: 'ドメイン検索', to: '/domain-search' },
          { label: 'ホスティング', to: '/hosting' },
          { label: 'テンプレート', to: '/websites/templates' },
        ],
      },
      {
        title: '統合業務管理（ERP）',
        desc: 'NEXO ERP・CRM・HRM・会計・在庫・多店舗 POS。',
        to: '/services/erp-business-solutions',
        links: [
          { label: 'NEXO ERP', to: '/ecosystem/nexo-erp' },
          { label: 'VinaOffice', to: '/ecosystem/vinaoffice' },
          { label: 'BIZBOX', to: '/ecosystem/bizbox' },
        ],
      },
      {
        title: 'グロース・マーケティング',
        desc: 'マーケ運用代行、SEO、マルチチャネル広告、コンテンツ計画。',
        to: '/services/digital-marketing',
        links: [
          { label: 'SOCIVI', to: '/ecosystem/socivi' },
          { label: '導入事例', to: '/portfolio' },
          { label: '無料ツール', to: '/tools' },
        ],
      },
      {
        title: 'AI・業務自動化',
        desc: 'AI チャットボット、営業支援、n8n ワークフロー自動化。',
        to: '/services/ai-automation',
        links: [
          { label: 'AI アドバイザー', to: '/ai-advisor' },
          { label: 'ViecAI', to: '/ecosystem/viecai' },
          { label: 'VISTA24', to: '/ecosystem/vista24' },
        ],
      },
      {
        title: '25 業種別テンプレート',
        desc: '飲食・カフェ・小売・宿泊・製造向けの導入ロードマップ。',
        to: '/industries',
        links: [
          { label: 'NESTRA Pro', to: '/ecosystem/nestra-pro' },
          { label: 'NTrip Pro', to: '/ecosystem/ntrip-pro' },
          { label: 'DENHUB', to: '/ecosystem/denhub' },
        ],
      },
      {
        title: '構成作成・お見積もり',
        desc: 'AI ソリューションアドバイザーや 8 ステップビルダーで即構成。',
        to: '/solution-builder',
        links: [
          { label: '見積依頼', to: '/quote' },
          { label: 'パートナー', to: '/partners' },
          { label: '連携一覧', to: '/integrations' },
        ],
      },
    ];
  }
  return [
    {
      title: 'Xây dựng nền tảng số',
      desc: 'Tên miền, Hosting NVMe, SSL, Email doanh nghiệp và Website chuẩn SEO.',
      to: '/services/domain-hosting',
      links: [
        { label: 'Tên miền', to: '/domain-search' },
        { label: 'Hosting', to: '/hosting' },
        { label: 'Mẫu web', to: '/websites/templates' },
      ],
    },
    {
      title: 'Quản trị doanh nghiệp (ERP)',
      desc: 'NEXO ERP, CRM, HRM, Kế toán, Kho và POS đa chi nhánh.',
      to: '/services/erp-business-solutions',
      links: [
        { label: 'NEXO ERP', to: '/ecosystem/nexo-erp' },
        { label: 'VinaOffice', to: '/ecosystem/vinaoffice' },
        { label: 'BIZBOX', to: '/ecosystem/bizbox' },
      ],
    },
    {
      title: 'Tăng trưởng & Marketing',
      desc: 'Phòng Marketing thuê ngoài, SEO, Ads đa kênh và Content Calendar.',
      to: '/services/digital-marketing',
      links: [
        { label: 'SOCIVI', to: '/ecosystem/socivi' },
        { label: 'Dự án mẫu', to: '/portfolio' },
        { label: 'Công cụ', to: '/tools' },
      ],
    },
    {
      title: 'AI & Tự động hóa',
      desc: 'AI Chatbot, AI Sales Assistant và tự động hóa quy trình bằng n8n.',
      to: '/services/ai-automation',
      links: [
        { label: 'AI Advisor', to: '/ai-advisor' },
        { label: 'ViecAI', to: '/ecosystem/viecai' },
        { label: 'VISTA24', to: '/ecosystem/vista24' },
      ],
    },
    {
      title: 'Giải pháp theo 25 ngành',
      desc: 'Lộ trình đóng gói sẵn cho F&B, Cà phê, Bán lẻ, BĐS, Sản xuất...',
      to: '/industries',
      links: [
        { label: 'NESTRA Pro', to: '/ecosystem/nestra-pro' },
        { label: 'NTrip Pro', to: '/ecosystem/ntrip-pro' },
        { label: 'DENHUB', to: '/ecosystem/denhub' },
      ],
    },
    {
      title: 'Tự cấu hình & Báo giá',
      desc: 'Dùng AI Solution Advisor V2 hoặc Solution Builder 8 bước.',
      to: '/solution-builder',
      links: [
        { label: 'Báo giá', to: '/quote' },
        { label: 'Đối tác', to: '/partners' },
        { label: 'Danh bạ API', to: '/integrations' },
      ],
    },
  ];
}
