import type { Locale } from './translations';
import type {
  ClientReferenceProject,
  EcosystemIntegrationEntry,
  IndustrySolutionTemplate25,
  IntegrationStatus,
} from './ecosystemV2';
import type { BusinessSolutionPackage, ShowcaseClassification } from './superstoreV31';

type NonViLocale = Exclude<Locale, 'vi'>;

// ---------------------------------------------------------------------------
// 1. Integration Status Labels (9 canonical enum statuses)
// ---------------------------------------------------------------------------
const INTEGRATION_STATUS_LABELS: Record<Locale, Record<IntegrationStatus, string>> = {
  vi: {
    Draft: 'Bản nháp',
    'External Link': 'Liên kết ngoài',
    'Manual Fulfillment': 'Triển khai thủ công',
    'API Available': 'Sẵn sàng API',
    'API Connected': 'Đã kết nối API',
    'SSO Connected': 'Đã kết nối SSO',
    Disabled: 'Tạm ngưng',
    Maintenance: 'Bảo trì',
    'Coming Soon': 'Sắp ra mắt',
  },
  en: {
    Draft: 'Draft',
    'External Link': 'External Link',
    'Manual Fulfillment': 'Manual Fulfillment',
    'API Available': 'API Available',
    'API Connected': 'API Connected',
    'SSO Connected': 'SSO Connected',
    Disabled: 'Disabled',
    Maintenance: 'Maintenance',
    'Coming Soon': 'Coming Soon',
  },
  zh: {
    Draft: '草稿',
    'External Link': '外部链接',
    'Manual Fulfillment': '人工交付',
    'API Available': 'API 可用',
    'API Connected': 'API 已连接',
    'SSO Connected': 'SSO 已连接',
    Disabled: '已停用',
    Maintenance: '维护中',
    'Coming Soon': '即将上线',
  },
  ja: {
    Draft: '下書き',
    'External Link': '外部リンク',
    'Manual Fulfillment': '手動対応',
    'API Available': 'API 利用可能',
    'API Connected': 'API 接続済み',
    'SSO Connected': 'SSO 接続済み',
    Disabled: '無効',
    Maintenance: 'メンテナンス中',
    'Coming Soon': '公開予定',
  },
};

export function getIntegrationStatusLabel(status: IntegrationStatus, locale: Locale): string {
  return INTEGRATION_STATUS_LABELS[locale]?.[status] ?? status;
}

// ---------------------------------------------------------------------------
// 2. Showcase Classification Labels
// ---------------------------------------------------------------------------
const SHOWCASE_CLASSIFICATION_LABELS: Record<Locale, Record<ShowcaseClassification, string>> = {
  vi: {
    CLIENT_PROJECT: 'Dự án khách hàng',
    INTERNAL_PRODUCT: 'Sản phẩm nội bộ',
    CONCEPT_DEMO: 'Bản demo ý tưởng',
    DEVELOPMENT_PREVIEW: 'Bản xem trước phát triển',
  },
  en: {
    CLIENT_PROJECT: 'Client Project',
    INTERNAL_PRODUCT: 'Internal Product',
    CONCEPT_DEMO: 'Concept Demo',
    DEVELOPMENT_PREVIEW: 'Dev Preview',
  },
  zh: {
    CLIENT_PROJECT: '客户项目',
    INTERNAL_PRODUCT: '内部产品',
    CONCEPT_DEMO: '概念演示',
    DEVELOPMENT_PREVIEW: '开发预览',
  },
  ja: {
    CLIENT_PROJECT: '顧客プロジェクト',
    INTERNAL_PRODUCT: '自社プロダクト',
    CONCEPT_DEMO: 'コンセプトデモ',
    DEVELOPMENT_PREVIEW: '開発プレビュー',
  },
};

export function getShowcaseClassificationLabel(
  kind: ShowcaseClassification,
  locale: Locale
): string {
  return SHOWCASE_CLASSIFICATION_LABELS[locale]?.[kind] ?? kind;
}

// ---------------------------------------------------------------------------
// 3. Ecosystem Integration Registry Copy (18 platforms: INT-ECO-01..18)
// ---------------------------------------------------------------------------
export interface LocalizedEcosystemCopy {
  category: string;
  market: string;
  summary: string;
  billingModel: string;
  commercialPriceNote: string;
  capabilities: string[];
  ownerTeam: string;
  lastVerifiedNote: string;
}

const ECO_COPY_MAP: Record<string, Record<NonViLocale, LocalizedEcosystemCopy>> = {
  'INT-ECO-01': {
    en: {
      category: 'ERP & Business Operations',
      market: 'Vietnam & Southeast Asia',
      summary: 'Comprehensive ERP platform (Sales, Purchasing, Inventory, Accounting, HRM) operating independently.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Contact for consultation — commercial pricing is not yet activated on NEXO ONE.',
      capabilities: [
        'Order and inventory management',
        'Accounting and accounts receivable/payable',
        'Department-level role permissions',
        'Planned reporting bridge via Integration Layer',
      ],
      ownerTeam: 'Ecosystem Product',
      lastVerifiedNote: 'Public URL provided by the owner; API and SSO are not yet automatically connected.',
    },
    zh: {
      category: 'ERP 与企业运营',
      market: '越南及东南亚',
      summary: '独立运行的一体化 ERP 管理平台（涵盖销售、采购、库存、财务会计与人力资源）。',
      billingModel: '价格待批准',
      commercialPriceNote: '请联系咨询——NEXO ONE 商业定价尚未启用。',
      capabilities: ['订单与库存管理', '财务核算与往来账款', '部门级权限控制', '计划通过集成层对接报表'],
      ownerTeam: '生态产品团队',
      lastVerifiedNote: '公开链接由项目所有者提供；API 与 SSO 尚未自动连接。',
    },
    ja: {
      category: 'ERP・企業オペレーション',
      market: 'ベトナム・東南アジア',
      summary: '販売・購買・在庫・会計・人事（HRM）を網羅し、独立稼働する統合 ERP プラットフォーム。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'お問い合わせください — NEXO ONE 上での商用料金はまだ有効化されていません。',
      capabilities: ['受発注・在庫管理', '会計・債権債務管理', '部門別の権限管理', 'Integration Layer 経由でのレポート連携（計画中）'],
      ownerTeam: 'エコシステム製品チーム',
      lastVerifiedNote: '公開 URL はオーナー提供。API および SSO の自動接続は未実施です。',
    },
  },
  'INT-ECO-02': {
    en: {
      category: 'Digital Office & Collaboration',
      market: 'Vietnam',
      summary: 'Digital workplace suite covering task management, documents, and internal approval workflows.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Per-user subscription pricing is awaiting final owner approval.',
      capabilities: [
        'Document and form management',
        'Task assignment and progress tracking',
        'Internal approval workflows',
        'SSO integration in architecture phase',
      ],
      ownerTeam: 'Ecosystem Product',
      lastVerifiedNote: 'Safe HTTPS redirect; automated account provisioning API is not yet integrated.',
    },
    zh: {
      category: '数字办公与协作',
      market: '越南',
      summary: '数字办公应用套件，支持任务管理、文档协作与内部审批流程。',
      billingModel: '价格待批准',
      commercialPriceNote: '按用户数计费方案正在等待所有者最终批准。',
      capabilities: ['文档与表单管理', '任务分配与进度跟踪', '内部审批流程', 'SSO 集成处于架构设计阶段'],
      ownerTeam: '生态产品团队',
      lastVerifiedNote: '安全 HTTPS 跳转；尚未集成自动开通账户 API。',
    },
    ja: {
      category: 'デジタルオフィス・コラボレーション',
      market: 'ベトナム',
      summary: 'タスク管理、ドキュメント共有、社内承認ワークフローを備えたデジタルオフィススイート。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'ユーザー単位のプラン料金はオーナーの最終承認待ちです。',
      capabilities: ['ドキュメント・帳票管理', 'タスク割り当て・進捗管理', '社内承認ワークフロー', 'SSO 連携は設計フェーズ'],
      ownerTeam: 'エコシステム製品チーム',
      lastVerifiedNote: '安全な HTTPS リダイレクト。アカウント自動プロビジョニング API は未連携です。',
    },
  },
  'INT-ECO-03': {
    en: {
      category: 'Browser & Digital Productivity',
      market: 'Vietnam & International',
      summary: 'Modern web browser (alongside Chrome, Coc Coc, Edge) optimized for digital work productivity.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Distributed independently on its product site; checkout via NEXO ONE is not yet open.',
      capabilities: [
        'Productivity-focused browsing and tab management',
        'Workspace synchronization',
        'Discoverable via ecosystem links',
        'No simulated device-management API',
      ],
      ownerTeam: 'Browser Team',
      lastVerifiedNote: 'Confirmed web browser classification per owner description.',
    },
    zh: {
      category: '浏览器与数字效率',
      market: '越南及国际市场',
      summary: '面向数字办公体验优化的现代浏览器（与 Chrome、Edge 同类）。',
      billingModel: '价格待批准',
      commercialPriceNote: '在产品官网独立分发；尚未开放通过 NEXO ONE 结算。',
      capabilities: ['高效浏览与标签页管理', '工作空间同步', '通过生态链接发现', '不模拟设备管理 API'],
      ownerTeam: '浏览器团队',
      lastVerifiedNote: '已根据项目所有者说明确认为浏览器类产品。',
    },
    ja: {
      category: 'ブラウザ・デジタル生産性',
      market: 'ベトナム・グローバル',
      summary: 'デジタルワークの快適さに最適化したモダン Web ブラウザ（Chrome・Edge と同カテゴリ）。',
      billingModel: '料金承認待ち',
      commercialPriceNote: '製品サイトで独立配布中。NEXO ONE 経由の決済は未対応です。',
      capabilities: ['生産性重視のブラウジングとタブ管理', 'ワークスペース同期', 'エコシステムリンク経由での案内', '擬似的な端末管理 API は非実装'],
      ownerTeam: 'ブラウザチーム',
      lastVerifiedNote: 'オーナーの説明に基づき Web ブラウザとして分類を確認済み。',
    },
  },
  'INT-ECO-04': {
    en: {
      category: 'AI, Recruitment & Productivity',
      market: 'Vietnam',
      summary: 'AI-powered platform supporting daily workflows, talent matching, and business operations optimization.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'AI service plans will sync once official commercial sales launch.',
      capabilities: [
        'AI-powered work assistant',
        'Customer referrals via NEXO ONE',
        'Webhook/API integration on the roadmap',
      ],
      ownerTeam: 'AI Ecosystem',
      lastVerifiedNote: 'Server-side API key is not yet configured for cross-platform calls.',
    },
    zh: {
      category: 'AI、招聘与效率工具',
      market: '越南',
      summary: '应用 AI 赋能工作流程、连接人才资源并优化企业运营的平台。',
      billingModel: '价格待批准',
      commercialPriceNote: 'AI 服务套餐将在正式商业发布后同步。',
      capabilities: ['AI 工作助手', '通过 NEXO ONE 引荐客户', 'Webhook/API 集成已列入路线图'],
      ownerTeam: 'AI 生态团队',
      lastVerifiedNote: '尚未配置服务端 API 密钥以实现跨平台调用。',
    },
    ja: {
      category: 'AI・採用・生産性',
      market: 'ベトナム',
      summary: '業務支援、人材マッチング、企業オペレーション最適化を実現する AI 活用プラットフォーム。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'AI サービスプランは正式商用化後に同期されます。',
      capabilities: ['AI ワークアシスタント', 'NEXO ONE 経由での顧客紹介', 'Webhook/API 連携はロードマップ予定'],
      ownerTeam: 'AI エコシステムチーム',
      lastVerifiedNote: 'プラットフォーム間通信用のサーバー側 API キーは未設定です。',
    },
  },
  'INT-ECO-05': {
    en: {
      category: 'Hospitality & Rental Property Management',
      market: 'Vietnam',
      summary: 'Operations solution for rental apartments, boutique hotels, and booking schedules.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Contact for consultation — commercial pricing is not yet activated on NEXO ONE.',
      capabilities: [
        'Room and lease management',
        'Utility and receivable tracking (planned)',
        'Not yet sold automatically on NEXO ONE',
      ],
      ownerTeam: 'Vertical SaaS',
      lastVerifiedNote: 'Official URL https://nestra.asia provided by owner; API and SSO are not yet connected.',
    },
    zh: {
      category: '住宿与租赁物业管理',
      market: '越南',
      summary: '面向出租公寓、精品酒店及预订排期的运营管理解决方案。',
      billingModel: '价格待批准',
      commercialPriceNote: '请联系咨询——NEXO ONE 商业定价尚未启用。',
      capabilities: ['房源与租约管理', '水电及应收账款跟踪（规划中）', '尚未在 NEXO ONE 开放自动销售'],
      ownerTeam: '垂直 SaaS 团队',
      lastVerifiedNote: '官方链接 https://nestra.asia 由所有者提供；API 与 SSO 尚未自动连接。',
    },
    ja: {
      category: '宿泊・賃貸不動産管理',
      market: 'ベトナム',
      summary: '賃貸アパート、ミニホテル、予約スケジュールを管理する運営ソリューション。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'お問い合わせください — NEXO ONE 上での商用料金はまだ有効化されていません。',
      capabilities: ['部屋・賃貸契約管理', '光熱費・請求管理（計画中）', 'NEXO ONE での自動販売は未開始'],
      ownerTeam: 'バーティカル SaaS チーム',
      lastVerifiedNote: '公式 URL https://nestra.asia はオーナー提供。API・SSO は未接続です。',
    },
  },
  'INT-ECO-06': {
    en: {
      category: 'Hotel & Multi-Property Hospitality',
      market: 'Vietnam & Southeast Asia',
      summary: 'Smart home rental and property management platform ("Smart Homes. Better Living.") combining AI, maps, total-cost estimation, building operations, and resident portal.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Operated independently at nestra-pro.vercel.app; direct checkout via NEXO ONE is not yet open.',
      capabilities: [
        'Verified room listings, transparent rents & true total living cost calculator',
        'AI and smart map guidance for housing discovery',
        'Building operations, rental workflows & resident portal',
      ],
      ownerTeam: 'Vertical SaaS',
      lastVerifiedNote: 'Metadata verified directly at https://nestra-pro.vercel.app/ (API and SSO not yet connected to NEXO ONE).',
    },
    zh: {
      category: '酒店与多物业住宿管理',
      market: '越南及东南亚',
      summary: '智能租房与物业管理平台（“智慧家园，美好生活”），融合 AI、智能地图、真实总成本测算、楼宇运营及住户门户。',
      billingModel: '价格待批准',
      commercialPriceNote: '在 nestra-pro.vercel.app 独立运营；尚未开放通过 NEXO ONE 直接结算。',
      capabilities: ['真实房源、透明租金与实际生活总成本测算', 'AI 与智能地图辅助选房', '楼宇运维、租赁运营与住户门户'],
      ownerTeam: '垂直 SaaS 团队',
      lastVerifiedNote: '已在 https://nestra-pro.vercel.app/ 直接核验元数据（API 与 SSO 尚未自动连接）。',
    },
    ja: {
      category: 'ホテル・複数施設運営',
      market: 'ベトナム・東南アジア',
      summary: 'AI・スマートマップ・実質総コスト試算・建物管理・入居者ポータルを統合したスマート賃貸＆不動産管理プラットフォーム。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'nestra-pro.vercel.app で独立稼働中。NEXO ONE 経由の直接決済は未対応です。',
      capabilities: ['実在物件・明朗家賃・実質生活総コストの試算', 'AI とスマートマップによる住まい探し支援', '建物管理・賃貸運営・入居者ポータル'],
      ownerTeam: 'バーティカル SaaS チーム',
      lastVerifiedNote: 'https://nestra-pro.vercel.app/ のメタデータを直接検証済み（API・SSO は未連携）。',
    },
  },
  'INT-ECO-07': {
    en: {
      category: 'Travel & Booking Services',
      market: 'Vietnam',
      summary: 'Platform helping travel operators manage tours, itineraries, and guest experiences.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Commercial pricing has not been published yet.',
      capabilities: [
        'Tour itinerary management (planned)',
        'Travel service showcase pages',
        'Online sales not yet open',
      ],
      ownerTeam: 'Travel Tech',
      lastVerifiedNote: 'Product documentation is currently being finalized.',
    },
    zh: {
      category: '旅游与预订服务',
      market: '越南',
      summary: '协助旅行社管理线路行程、团期与客户体验的服务平台。',
      billingModel: '价格待批准',
      commercialPriceNote: '尚未公布商业定价。',
      capabilities: ['旅游行程管理（规划中）', '旅游服务展示页', '尚未开放线上销售'],
      ownerTeam: '旅游科技团队',
      lastVerifiedNote: '产品资料正在完善中。',
    },
    ja: {
      category: '旅行・予約サービス',
      market: 'ベトナム',
      summary: '旅行会社のツアー・旅程・顧客体験管理を支援するプラットフォーム。',
      billingModel: '料金承認待ち',
      commercialPriceNote: '商用料金はまだ公開されていません。',
      capabilities: ['ツアー旅程管理（計画中）', '旅行サービス紹介ページ', 'オンライン販売は未開始'],
      ownerTeam: 'トラベルテックチーム',
      lastVerifiedNote: '製品資料を整備中です。',
    },
  },
  'INT-ECO-08': {
    en: {
      category: 'Hospitality Management & PMS',
      market: 'Vietnam & Southeast Asia',
      summary: 'Hospitality management and PMS SaaS ("Smart Management. Streamlined Operations.") for hotels, resorts, villas, homestays, hostels, and multi-property operators.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Operated independently at ntrip-pro.vercel.app; direct checkout via NEXO ONE is not yet open.',
      capabilities: [
        'Property management system (PMS) for hotels, resorts, villas, homestays & hostels',
        'Centralized multi-property operator controls',
        'Streamlined bookings, housekeeping & business performance tracking',
      ],
      ownerTeam: 'Travel Tech',
      lastVerifiedNote: 'Metadata verified directly at https://ntrip-pro.vercel.app/ (API and SSO not yet connected to NEXO ONE).',
    },
    zh: {
      category: '住宿管理与酒店 PMS',
      market: '越南及东南亚',
      summary: '面向酒店、度假村、别墅、民宿、青旅及多门店连锁运营方的 PMS SaaS 平台（“智慧管理，高效运营”）。',
      billingModel: '价格待批准',
      commercialPriceNote: '在 ntrip-pro.vercel.app 独立运营；尚未开放通过 NEXO ONE 直接结算。',
      capabilities: ['适用于酒店、度假村、别墅、民宿与青旅的 PMS 系统', '多门店集中化运营管理', '优化预订、客房服务与经营绩效分析'],
      ownerTeam: '旅游科技团队',
      lastVerifiedNote: '已在 https://ntrip-pro.vercel.app/ 直接核验元数据（API 与 SSO 尚未自动连接）。',
    },
    ja: {
      category: '宿泊施設管理・PMS SaaS',
      market: 'ベトナム・東南アジア',
      summary: 'ホテル・リゾート・ヴィラ・民泊・ホステルおよび複数施設運営者向けの PMS SaaS プラットフォーム。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'ntrip-pro.vercel.app で独立稼働中。NEXO ONE 経由の直接決済は未対応です。',
      capabilities: ['ホテル・リゾート・ヴィラ・民泊・ホステル向け PMS', '複数施設の一元管理機能', '予約・客室清掃・収益パフォーマンスの最適化'],
      ownerTeam: 'トラベルテックチーム',
      lastVerifiedNote: 'https://ntrip-pro.vercel.app/ のメタデータを直接検証済み（API・SSO は未連携）。',
    },
  },
  'INT-ECO-09': {
    en: {
      category: 'Enterprise Custom ERP',
      market: 'Vietnam',
      summary: 'Customizable ERP suite for manufacturing, distribution, and multi-site operational chains.',
      billingModel: 'Project / Consultation',
      commercialPriceNote: 'Discovery assessment and custom quote based on required module scope.',
      capabilities: [
        'Delivered via internal Work Orders',
        'Process architecture consulting',
        'No self-service online activation yet',
      ],
      ownerTeam: 'Enterprise Delivery',
      lastVerifiedNote: 'Handled manually through consultation and quotation workflows.',
    },
    zh: {
      category: '深度定制 ERP 方案',
      market: '越南',
      summary: '面向制造、分销及连锁运营企业的定制化 ERP 解决方案套件。',
      billingModel: '按项目 / 咨询',
      commercialPriceNote: '根据模块范围进行需求调研并出具定制报价。',
      capabilities: ['通过内部工单交付', '业务流程架构咨询', '暂未开放线上自助开通'],
      ownerTeam: '企业交付团队',
      lastVerifiedNote: '通过咨询与报价流程人工处理。',
    },
    ja: {
      category: 'カスタム ERP ソリューション',
      market: 'ベトナム',
      summary: '製造・流通・多拠点オペレーション向けにカスタマイズ可能な ERP スイート。',
      billingModel: 'プロジェクト・個別相談',
      commercialPriceNote: '要件ヒアリングのうえ、対象モジュールの範囲に応じてお見積もりします。',
      capabilities: ['社内ワークオーダーによる導入対応', '業務プロセス設計コンサルティング', 'オンライン自動アクティベーションは未対応'],
      ownerTeam: 'エンタープライズ導入チーム',
      lastVerifiedNote: '個別相談および見積プロセスにて手動対応しています。',
    },
  },
  'INT-ECO-10': {
    en: {
      category: 'Export B2B Trade & Supply Chain',
      market: 'Vietnam & Global Export',
      summary: 'Vietnam B2B export and retail marketplace connecting manufacturers directly with global buyers, reverse auctions, LCL consolidation, QR CBAM/EUDR passports, 48h bonded hubs, and escrow.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Operated independently at vietsource.asia; direct checkout via NEXO ONE is not yet open.',
      capabilities: [
        'Direct connection between Vietnamese factories and global buyers',
        'Reverse auctions, LCL container consolidation & automated C/O documents',
        'QR CBAM/EUDR digital passports, 48h bonded hubs & escrow payments',
      ],
      ownerTeam: 'Commerce Ecosystem',
      lastVerifiedNote: 'Metadata verified directly at https://vietsource.asia (API and SSO not yet connected to NEXO ONE).',
    },
    zh: {
      category: '出口 B2B 贸易与供应链',
      market: '越南及全球出口',
      summary: '越南 B2B 出口与零售交易平台，直连工厂与全球买家，支持反向竞价、LCL 拼箱、QR CBAM/EUDR 数字护照、48 小时保税仓及托管支付。',
      billingModel: '价格待批准',
      commercialPriceNote: '在 vietsource.asia 独立运营；尚未开放通过 NEXO ONE 直接结算。',
      capabilities: ['直连越南制造商与国际采购商', '反向竞价、LCL 拼箱与自动原产地证', 'QR CBAM/EUDR 数字护照、48 小时保税仓与担保交易'],
      ownerTeam: '商务生态团队',
      lastVerifiedNote: '已在 https://vietsource.asia 直接核验元数据（API 与 SSO 尚未自动连接）。',
    },
    ja: {
      category: '輸出 B2B 取引・サプライチェーン',
      market: 'ベトナム・グローバル輸出',
      summary: 'ベトナムのメーカーと世界のバイヤーを直結する B2B 輸出・小売マーケットプレイス。リバースオークション、LCL 混載、CBAM/EUDR QR パスポート、48時間保税倉庫、エスクロー決済に対応。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'vietsource.asia で独立稼働中。NEXO ONE 経由の直接決済は未対応です。',
      capabilities: ['ベトナム工場と海外バイヤーの直接取引', 'リバースオークション・LCL 混載・原産地証明の自動化', 'CBAM/EUDR デジタルパスポート・48時間保税倉庫・エスクロー決済'],
      ownerTeam: 'コマースエコシステムチーム',
      lastVerifiedNote: 'https://vietsource.asia のメタデータを直接検証済み（API・SSO は未連携）。',
    },
  },
  'INT-ECO-11': {
    en: {
      category: 'AI & Social Media Automation',
      market: 'Vietnam & Southeast Asia',
      summary: 'AI Social Automation OS ("One Platform. Infinite Possibilities. Create. Automate. Publish. Convert.") unifying multi-channel AI Content Studio, publishing calendars, CRM/Orders, Voice & Video AI, and ROI analytics.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Operated independently at socivi.vercel.app; direct checkout via NEXO ONE is not yet open.',
      capabilities: [
        'AI Content Studio (1 Brief → 6 channel formats: Facebook, TikTok 30s, 5-slide Carousel, Threads, Zalo, Email) & URL/RSS intake',
        'Bilingual VI/EN Voice AI (.MP3/.WAV), Video AI Studio & TikTok/Facebook policy scanner',
        'Multi-channel calendar & Campaign Launch Hub (Facebook, TikTok, Instagram, YT Shorts, Threads, Zalo)',
        'CRM, order book, quotes, follow-up reminders (+3/+14d), Telegram/Zalo Watchdog & ROI analytics',
      ],
      ownerTeam: 'AI & Growth Product',
      lastVerifiedNote: 'Metadata & live bundle verified at https://socivi.vercel.app/ (API and SSO not yet connected to NEXO ONE).',
    },
    zh: {
      category: 'AI 与社交媒体自动化',
      market: '越南及东南亚',
      summary: 'AI 社交自动化操作系统（“Create. Automate. Publish. Convert.”），整合多渠道 AI 内容工作室、发布日历、CRM/订单簿、语音视频 AI 及 ROI 分析。',
      billingModel: '价格待批准',
      commercialPriceNote: '在 socivi.vercel.app 独立运营；尚未开放通过 NEXO ONE 直接结算。',
      capabilities: [
        'AI 内容工作室（1 份简报 → 6 种渠道格式）及 URL/RSS 采集',
        '双语语音 AI（.MP3/.WAV）、视频 AI 与平台合规检测',
        '多渠道排期发布（Facebook、TikTok、Instagram、YT Shorts、Threads、Zalo）',
        'CRM、订单簿、报价单、跟进提醒、告警监控与 ROI 分析',
      ],
      ownerTeam: 'AI 与增长产品团队',
      lastVerifiedNote: '已在 https://socivi.vercel.app/ 核验元数据与构建包（API 与 SSO 尚未自动连接）。',
    },
    ja: {
      category: 'AI・SNS 自動化',
      market: 'ベトナム・東南アジア',
      summary: 'マルチチャネル AI コンテンツスタジオ、投稿カレンダー、CRM/受注簿、音声・動画 AI、ROI 分析を統合した AI ソーシャル自動化 OS。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'socivi.vercel.app で独立稼働中。NEXO ONE 経由の直接決済は未対応です。',
      capabilities: [
        'AI コンテンツスタジオ（1ブリーフ → 6形式へ展開）と URL/RSS 取り込み',
        'バイリンガル音声 AI（.MP3/.WAV）・動画 AI・ポリシーチェック',
        'マルチチャネル投稿管理（Facebook / TikTok / Instagram / YT Shorts / Threads / Zalo）',
        'CRM・受注簿・見積管理・フォロー通知・監視アラート・ROI 分析',
      ],
      ownerTeam: 'AI・グロース製品チーム',
      lastVerifiedNote: 'https://socivi.vercel.app/ のメタデータおよび本番バンドルを検証済み（API・SSO は未連携）。',
    },
  },
  'INT-ECO-12': {
    en: {
      category: 'Bilingual AI News & Market Intelligence',
      market: 'Vietnam & International',
      summary: 'Real-time bilingual VI/EN news and AI market analysis platform featuring 60s summaries, Business Radar, VISTA Ask Q&A, and offline reading.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Operated independently at vista24.asia; direct checkout via NEXO ONE is not yet open.',
      capabilities: [
        'Real-time news aggregation with transparent source citations',
        '60-second AI briefs, Business Radar & VISTA Ask Q&A',
        'Bilingual VI/EN support, personal research workspace & offline reading',
      ],
      ownerTeam: 'Media & AI Product',
      lastVerifiedNote: 'Metadata verified directly at https://vista24.asia (API and SSO not yet connected to NEXO ONE).',
    },
    zh: {
      category: '双语 AI 新闻与市场分析',
      market: '越南及国际市场',
      summary: '实时双语资讯与 AI 市场分析平台，提供 60 秒摘要、商业雷达、VISTA Ask 问答及离线阅读。',
      billingModel: '价格待批准',
      commercialPriceNote: '在 vista24.asia 独立运营；尚未开放通过 NEXO ONE 直接结算。',
      capabilities: ['实时新闻聚合与透明来源标注', '60 秒 AI 摘要、商业雷达与 VISTA Ask 问答', '支持双语阅读、个人研究空间与离线模式'],
      ownerTeam: '媒体与 AI 产品团队',
      lastVerifiedNote: '已在 https://vista24.asia 直接核验元数据（API 与 SSO 尚未自动连接）。',
    },
    ja: {
      category: 'バイリンガル AI ニュース・市場分析',
      market: 'ベトナム・グローバル',
      summary: '60秒 AI 要約、ビジネスレーダー、VISTA Ask、オフライン閲覧を備えたリアルタイム市場分析・ニュースプラットフォーム。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'vista24.asia で独立稼働中。NEXO ONE 経由の直接決済は未対応です。',
      capabilities: ['出典を明示したリアルタイムニュース集約', '60秒 AI サマリー・ビジネスレーダー・VISTA Ask 質問応答', 'バイリンガル対応・個人リサーチ空間・オフライン閲覧'],
      ownerTeam: 'メディア・AI 製品チーム',
      lastVerifiedNote: 'https://vista24.asia のメタデータを直接検証済み（API・SSO は未連携）。',
    },
  },
  'INT-ECO-13': {
    en: {
      category: 'Education, Courses & Digital Admissions',
      market: 'Vietnam',
      summary: 'Discovery platform for trusted local courses, 2026–2027 admissions schedules, global certifications, live events, career pathways, and salary benchmarks.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Operated independently at hochanh.asia; direct checkout via NEXO ONE is not yet open.',
      capabilities: [
        'Trusted course directory and 2026–2027 intake schedules',
        'International certification guide & online learning events',
        'Career transition pathways & market salary benchmarks',
      ],
      ownerTeam: 'EdTech Ecosystem',
      lastVerifiedNote: 'Metadata verified directly at https://hochanh.asia (API and SSO not yet connected to NEXO ONE).',
    },
    zh: {
      category: '教育、课程与数字招生',
      market: '越南',
      summary: '本地优质课程检索、2026–2027 招生开班日程、国际认证、线上学习活动、职业转型路线与薪资参考平台。',
      billingModel: '价格待批准',
      commercialPriceNote: '在 hochanh.asia 独立运营；尚未开放通过 NEXO ONE 直接结算。',
      capabilities: ['检索优质培训机构与 2026–2027 开班计划', '汇总国际证书与线上学习活动', '职业转型路径与市场薪资参考'],
      ownerTeam: '教育科技生态团队',
      lastVerifiedNote: '已在 https://hochanh.asia 直接核验元数据（API 与 SSO 尚未自动连接）。',
    },
    ja: {
      category: '教育・講座・デジタル入試案内',
      market: 'ベトナム',
      summary: '信頼できる講座検索、2026–2027 年度開講スケジュール、国際資格、オンラインイベント、キャリアパス、給与相場を提供する学習プラットフォーム。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'hochanh.asia で独立稼働中。NEXO ONE 経由の直接決済は未対応です。',
      capabilities: ['講座・スクール検索および 2026–2027 開講情報', '国際資格とオンライン学習イベント一覧', 'キャリア転換ロードマップと市場給与ベンチマーク'],
      ownerTeam: 'EdTech エコシステムチーム',
      lastVerifiedNote: 'https://hochanh.asia のメタデータを直接検証済み（API・SSO は未連携）。',
    },
  },
  'INT-ECO-14': {
    en: {
      category: 'Packaged SME Management Suite',
      market: 'Vietnam',
      summary: 'Modular management toolkit for small and medium businesses combining CRM, sales, and foundational finance.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Operated independently at bizbox-nine.vercel.app; direct checkout via NEXO ONE is not yet open.',
      capabilities: [
        'Rapidly packaged operational workflows for SMEs',
        'Planned data bridge with NEXO ERP & VinaOffice',
        'Automated API/SSO not yet enabled',
      ],
      ownerTeam: 'SME Suite Team',
      lastVerifiedNote: 'Direct link https://bizbox-nine.vercel.app/ provided by project owner (API and SSO not yet connected).',
    },
    zh: {
      category: '中小企业轻量化管理套件',
      market: '越南',
      summary: '面向中小企业的模块化管理工具包，整合 CRM、销售与基础财务能力。',
      billingModel: '价格待批准',
      commercialPriceNote: '在 bizbox-nine.vercel.app 独立运营；尚未开放通过 NEXO ONE 直接结算。',
      capabilities: ['为中小企业快速打包标准管理流程', '规划与 NEXO ERP 及 VinaOffice 数据互通', '尚未启用自动 API/SSO'],
      ownerTeam: 'SME 套件团队',
      lastVerifiedNote: '已绑定项目所有者提供的直链 https://bizbox-nine.vercel.app/（API 与 SSO 尚未自动连接）。',
    },
    ja: {
      category: '中小企業向けパッケージ管理スイート',
      market: 'ベトナム',
      summary: 'CRM・営業・基本会計をモジュール化した中小企業向けオペレーションツールキット。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'bizbox-nine.vercel.app で独立稼働中。NEXO ONE 経由の直接決済は未対応です。',
      capabilities: ['中小企業向けの標準業務フローを迅速導入', 'NEXO ERP・VinaOffice とのデータ連携を計画', 'API・SSO の自動連携は未有効'],
      ownerTeam: 'SME スイートチーム',
      lastVerifiedNote: 'オーナー提供のリンク https://bizbox-nine.vercel.app/ を登録済み（API・SSO は未連携）。',
    },
  },
  'INT-ECO-15': {
    en: {
      category: 'Dental Ecosystem & Digital Health',
      market: 'Vietnam',
      summary: 'Unified dental ecosystem ("Connecting Dentistry. Elevating Smiles.") linking patients, clinics, dentists, labs, suppliers, and continuing education.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Operated independently at denhub-iota.vercel.app; direct checkout via NEXO ONE is not yet open.',
      capabilities: [
        'Connects patients with verified dental clinics and dentists',
        'Unifies dental labs and supply networks',
        'Supports professional dental training and education',
      ],
      ownerTeam: 'Vertical SaaS',
      lastVerifiedNote: 'Metadata verified directly at https://denhub-iota.vercel.app/ (API and SSO not yet connected to NEXO ONE).',
    },
    zh: {
      category: '口腔生态与数字医疗',
      market: '越南',
      summary: '一体化口腔行业生态平台（“连接齿科，提升笑容”），联通患者、诊所、医生、技工所、供应商与专业培训。',
      billingModel: '价格待批准',
      commercialPriceNote: '在 denhub-iota.vercel.app 独立运营；尚未开放通过 NEXO ONE 直接结算。',
      capabilities: ['连接患者与口腔诊所及专业牙医', '整合技工所与齿科耗材供应网络', '支持口腔医学专业培训与继续教育'],
      ownerTeam: '垂直 SaaS 团队',
      lastVerifiedNote: '已在 https://denhub-iota.vercel.app/ 直接核验元数据（API 与 SSO 尚未自动连接）。',
    },
    ja: {
      category: '歯科エコシステム・デジタルヘルス',
      market: 'ベトナム',
      summary: '患者・歯科医院・医師・技工所・サプライヤー・専門教育をつなぐ統合歯科エコシステム。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'denhub-iota.vercel.app で独立稼働中。NEXO ONE 経由の直接決済は未対応です。',
      capabilities: ['患者と歯科医院・歯科医師をマッチング', '歯科技工所と資材サプライヤー網を統合', '歯科専門トレーニング・教育連携を支援'],
      ownerTeam: 'バーティカル SaaS チーム',
      lastVerifiedNote: 'https://denhub-iota.vercel.app/ のメタデータを直接検証済み（API・SSO は未連携）。',
    },
  },
  'INT-ECO-16': {
    en: {
      category: 'Health, Beauty & Wellness',
      market: 'Vietnam & Asia',
      summary: 'Unified Health, Beauty & Wellness super-app ("Live Well. Shine Your Way."): one account, five languages, connecting consumers, families, specialists, and businesses.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Operated independently at vivora-asia.vercel.app; direct checkout via NEXO ONE is not yet open.',
      capabilities: [
        'One unified account with native support for five languages',
        'Connects consumers, families, specialists, and businesses',
        'Integrated commerce, loyalty programs, and operations',
      ],
      ownerTeam: 'Vertical SaaS',
      lastVerifiedNote: 'Metadata verified directly at https://vivora-asia.vercel.app/ (API and SSO not yet connected to NEXO ONE).',
    },
    zh: {
      category: '健康、美业与身心疗愈',
      market: '越南及亚洲',
      summary: '一体化健康、美业与养生超级应用（“健康生活，绽放自我”）：单一账户、五种语言，连接用户、家庭、专家与企业。',
      billingModel: '价格待批准',
      commercialPriceNote: '在 vivora-asia.vercel.app 独立运营；尚未开放通过 NEXO ONE 直接结算。',
      capabilities: ['统一账户体系，原生支持五种语言', '连接个人用户、家庭、行业专家与商户', '整合电商交易、会员忠诚度与运营管理'],
      ownerTeam: '垂直 SaaS 团队',
      lastVerifiedNote: '已在 https://vivora-asia.vercel.app/ 直接核验元数据（API 与 SSO 尚未自动连接）。',
    },
    ja: {
      category: 'ヘルスケア・美容・ウェルネス',
      market: 'ベトナム・アジア',
      summary: '1つのアカウントと5言語対応で、顧客・家族・専門家・企業をつなぐ統合ヘルス＆ビューティー・ウェルネスアプリ。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'vivora-asia.vercel.app で独立稼働中。NEXO ONE 経由の直接決済は未対応です。',
      capabilities: ['1アカウント統合・5言語ネイティブ対応', '顧客・家族・専門家・事業者をシームレスに接続', 'コマース・ロイヤルティ・運営管理を一体化'],
      ownerTeam: 'バーティカル SaaS チーム',
      lastVerifiedNote: 'https://vivora-asia.vercel.app/ のメタデータを直接検証済み（API・SSO は未連携）。',
    },
  },
  'INT-ECO-17': {
    en: {
      category: 'Online Bakery Marketplace & F&B Gifting',
      market: 'Vietnam',
      summary: 'Multi-vendor bakery marketplace ("Fresh Bakery, Custom Cakes & Gifting") for individuals, families, offices, and events from verified bakeries and artisans.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Operated independently at bakera-beta.vercel.app; direct checkout via NEXO ONE is not yet open.',
      capabilities: [
        'Custom celebration cakes, sourdough, croissants & tea-break delivery',
        'Corporate gift boxes and office/event bulk ordering',
        '3D cake customization from verified bakeries and artisans',
      ],
      ownerTeam: 'Commerce Ecosystem',
      lastVerifiedNote: 'Metadata verified directly at https://bakera-beta.vercel.app/ (API and SSO not yet connected to NEXO ONE).',
    },
    zh: {
      category: '线上烘焙市集与餐饮礼赠',
      market: '越南',
      summary: '多商户线上烘焙平台（“新鲜烘焙、定制蛋糕与礼赠”），为个人、家庭、企业办公与活动连接认证烘焙坊与手作师。',
      billingModel: '价格待批准',
      commercialPriceNote: '在 bakera-beta.vercel.app 独立运营；尚未开放通过 NEXO ONE 直接结算。',
      capabilities: ['定制奶油蛋糕、酸面包、可颂与茶歇配送', '企业礼盒与办公/活动批量订购', '支持来自认证烘焙师的 3D 蛋糕定制'],
      ownerTeam: '商务生态团队',
      lastVerifiedNote: '已在 https://bakera-beta.vercel.app/ 直接核验元数据（API 与 SSO 尚未自动连接）。',
    },
    ja: {
      category: 'オンラインベーカリー市場・ギフト',
      market: 'ベトナム',
      summary: '認証ベーカリーや職人と個人・家族・オフィス・イベントを結ぶマルチベンダー製菓マーケットプレイス。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'bakera-beta.vercel.app で独立稼働中。NEXO ONE 経由の直接決済は未対応です。',
      capabilities: ['オーダーメイドケーキ・サワードウ・クロワッサン・ティーブレイク配送', '法人ギフトボックス・オフィス／イベント向け大口注文', '認証職人による 3D ケーキデザイン対応'],
      ownerTeam: 'コマースエコシステムチーム',
      lastVerifiedNote: 'https://bakera-beta.vercel.app/ のメタデータを直接検証済み（API・SSO は未連携）。',
    },
  },
  'INT-ECO-18': {
    en: {
      category: 'Technology OS & AI Software Factory',
      market: 'Vietnam & International',
      summary: 'Centralized technology governance and AI orchestration platform for the TIM ecosystem: Project 360, AI Software Factory, 100+ modules, and security controls.',
      billingModel: 'Pricing Pending Approval',
      commercialPriceNote: 'Operated independently at tim-tech-hub.vercel.app; direct checkout via NEXO ONE is not yet open.',
      capabilities: [
        'Centralized Project 360 governance across the tech ecosystem',
        'AI Software Factory orchestrating 100+ business modules',
        'Unified operations monitoring and security controls',
      ],
      ownerTeam: 'Platform Engineering',
      lastVerifiedNote: 'Metadata verified directly at https://tim-tech-hub.vercel.app/ (API and SSO not yet connected to NEXO ONE).',
    },
    zh: {
      category: '技术操作系统与 AI 软件工厂',
      market: '越南及国际市场',
      summary: '面向 TIM 生态的集中式技术治理与 AI 调度平台：Project 360、AI 软件工厂、100+ 业务模块与安全管控。',
      billingModel: '价格待批准',
      commercialPriceNote: '在 tim-tech-hub.vercel.app 独立运营；尚未开放通过 NEXO ONE 直接结算。',
      capabilities: ['覆盖全生态的 Project 360 集中项目治理', '统筹 100+ 业务模块的 AI 软件工厂', '统一运维监控与安全控制中心'],
      ownerTeam: '平台工程团队',
      lastVerifiedNote: '已在 https://tim-tech-hub.vercel.app/ 直接核验元数据（API 与 SSO 尚未自动连接）。',
    },
    ja: {
      category: 'テクノロジー OS・AI ソフトウェアファクトリー',
      market: 'ベトナム・グローバル',
      summary: 'TIM エコシステム全体に向けた統合技術ガバナンス＆AI オーケストレーション基盤（Project 360、100以上の業務モジュール、セキュリティ統制）。',
      billingModel: '料金承認待ち',
      commercialPriceNote: 'tim-tech-hub.vercel.app で独立稼働中。NEXO ONE 経由の直接決済は未対応です。',
      capabilities: ['エコシステム全体の Project 360 統合ガバナンス', '100以上の業務モジュールを運用する AI ソフトウェアファクトリー', '一元的な運用監視とセキュリティ統制'],
      ownerTeam: 'プラットフォームエンジニアリング',
      lastVerifiedNote: 'https://tim-tech-hub.vercel.app/ のメタデータを直接検証済み（API・SSO は未連携）。',
    },
  },
};

export function getEcosystemCopy(
  entry: EcosystemIntegrationEntry,
  locale: Locale
): LocalizedEcosystemCopy {
  if (locale === 'vi') {
    return {
      category: entry.category,
      market: entry.market,
      summary: entry.summary,
      billingModel: entry.billingModel,
      commercialPriceNote: entry.commercialPriceNote,
      capabilities: entry.capabilities,
      ownerTeam: entry.ownerTeam,
      lastVerifiedNote: entry.lastVerifiedNote,
    };
  }
  return ECO_COPY_MAP[entry.id]?.[locale] ?? {
    category: entry.category,
    market: entry.market,
    summary: entry.summary,
    billingModel: entry.billingModel,
    commercialPriceNote: entry.commercialPriceNote,
    capabilities: entry.capabilities,
    ownerTeam: entry.ownerTeam,
    lastVerifiedNote: entry.lastVerifiedNote,
  };
}

// ---------------------------------------------------------------------------
// 4. Client Reference Projects Copy (7 projects: REF-01..07)
// ---------------------------------------------------------------------------
export interface LocalizedClientRefCopy {
  industryGroup: string;
  industryDetail: string;
  tagline: string;
  summary: string;
  highlights: string[];
  servicesUsed: string[];
}

const CLIENT_REF_COPY_MAP: Record<string, Record<NonViLocale, LocalizedClientRefCopy>> = {
  'REF-01': {
    en: {
      industryGroup: 'Mom & Baby / Wellness',
      industryDetail: 'Maternal wellness, e-commerce & growth operations',
      tagline: 'By every mother. Nurturing the future.',
      summary: 'Maternal wellness e-commerce and growth platform for Quoc Hung – Mama Care, supporting curated product variants, gift boxes, and recurring bundles.',
      highlights: [
        'Curated categories: maternal nutrition, caffeine-free drinks, body care, gift boxes & combos',
        'Flexible cart experience with pack sizes and recurring bundle options',
        'Data structure ready for FEFO batch expiry tracking and future NEXO ERP sync',
      ],
      servicesUsed: ['E-Commerce Website', 'Mom & Baby UX/UI', 'Catalog & Bundle Setup', 'ERP Readiness'],
    },
    zh: {
      industryGroup: '母婴与健康',
      industryDetail: '母婴护理、电子商务与增长运营',
      tagline: '陪伴每位母亲，守护美好未来。',
      summary: '为 Mama Care 打造的母婴健康电商与增长管理平台，支持多规格选购、礼盒与周期组合包体验。',
      highlights: ['细分品类：孕产营养、无咖啡因饮品、身体护理、礼盒与组合装', '灵活购物车体验，支持规格切换与周期组合订购', '商品数据结构预留 FEFO 批次效期追踪及 NEXO ERP 同步能力'],
      servicesUsed: ['电商网站', '母婴 UX/UI 设计', '商品目录与组合包', 'ERP 集成规划'],
    },
    ja: {
      industryGroup: 'マタニティ・ヘルスケア',
      industryDetail: 'マタニティケア・EC・グロース運用',
      tagline: 'ママに寄り添い、未来を育む。',
      summary: 'Mama Care 向けのマタニティ・ウェルネス EC およびグロース管理基盤。規格別商品、ギフトボックス、定期セット購入に対応。',
      highlights: ['専用カテゴリ：ママ栄養食品、ノンカフェイン飲料、ボディケア、ギフト＆セット', '規格選択と定期セットに対応した柔軟なカート体験', 'FEFO ロット期限管理および将来の NEXO ERP 連携に対応したデータ構造'],
      servicesUsed: ['EC サイト構築', 'マタニティ UX/UI', 'カタログ＆セット設計', 'ERP 連携準備'],
    },
  },
  'REF-02': {
    en: {
      industryGroup: 'Health Supplements & Herbal',
      industryDetail: 'Corporate site & e-commerce for ginseng and herbal extracts',
      tagline: 'Premium Ginseng & Herbal Extracts',
      summary: 'Corporate website and e-commerce storefront specializing in red ginseng, black ginseng, stick packs, herbal extracts, and wellness gift sets with transparent quality disclosures.',
      highlights: [
        'Structured catalog: red ginseng, black ginseng, ginseng sticks, herbal extracts & cordyceps',
        'Dedicated wellness gifting section with transparent partner disclosures',
        'Standard legal compliance notices for health supplements',
      ],
      servicesUsed: ['Corporate Website', 'Health Supplement E-Commerce', 'Digital Brand Identity', 'Content Compliance'],
    },
    zh: {
      industryGroup: '保健品与草本萃取',
      industryDetail: '人参及草本精华企业官网与电子商务',
      tagline: '甄选高端人参精华与草本臻品',
      summary: '专注红参、黑参、人参便携条、草本膏与高端健康礼盒的企业官网及电商平台，信息透明并符合质量管理规范。',
      highlights: ['清晰分类：红参膏、黑参膏、人参液、草本萃取与冬虫夏草', '高端健康礼赠专区及面向客户与合作伙伴的透明信息展示', '规范展示保健食品合规提示说明'],
      servicesUsed: ['企业官网', '保健品电商', '数字品牌视觉', '内容合规审查'],
    },
    ja: {
      industryGroup: '健康食品・ハーブエキス',
      industryDetail: '高麗人参・ハーブエキス向け企業サイト＆EC',
      tagline: '上質な高麗人参エキスとハーブギフト',
      summary: '紅参・黒参・スティックタイプ・ハーブエキス・健康ギフトを扱う企業サイト兼 EC ストア。透明性の高い品質情報と法令表示を整備。',
      highlights: ['明確な商品分類：紅参・黒参・スティック参・ハーブエキス・冬虫夏草', '高級健康ギフト特集と取引先向け透明性情報', '健康食品に準拠した法定注意書きの標準表示'],
      servicesUsed: ['コーポレートサイト', '健康食品 EC', 'デジタルブランド設計', 'コンプライアンス対応'],
    },
  },
  'REF-03': {
    en: {
      industryGroup: 'Architecture & Interior',
      industryDetail: 'Luxury architecture, interiors & 3D/AR studio',
      tagline: 'Integrated solutions from Concept to Construction.',
      summary: 'High-end architecture and interior design platform featuring in-browser 3D/AR previews, CAD/render exports, real-time material pricing, and AI space consultation.',
      highlights: [
        'Interactive browser-based 3D/AR villa viewer (Studio 3D Viewer & Orbit Controls)',
        'Materials Hub with live material pricing and Studio Workspace',
        'Curated portfolio (villas, townhouses, apartments, commercial), design journal & Admin CMS',
      ],
      servicesUsed: ['3D/AR Architecture Website', 'Interactive Studio', 'Materials Hub', 'Admin CMS'],
    },
    zh: {
      industryGroup: '建筑与室内设计',
      industryDetail: '高端建筑、室内设计与 3D/AR 工作室',
      tagline: '从创意概念到落地施工的一体化方案。',
      summary: '高端建筑与室内设计平台，支持浏览器端 3D/AR 实时预览、CAD/渲染输出、实时材料报价与 AI 空间咨询。',
      highlights: ['浏览器端交互式别墅 3D/AR 查看器（支持环绕预览）', 'Materials Hub 实时材料价目查询与 Studio 工作台', '精选项目集（别墅、联排、公寓、商业空间）、设计日志与管理后台'],
      servicesUsed: ['3D/AR 建筑网站', '交互式工作室', '材料中心 Hub', '管理后台 CMS'],
    },
    ja: {
      industryGroup: '建築・インテリアデザイン',
      industryDetail: 'ハイエンド建築・内装設計＆3D/AR スタジオ',
      tagline: 'コンセプトから施工まで一貫した空間ソリューション。',
      summary: 'ブラウザ上での 3D/AR プレビュー、CAD/レンダリング出力、リアルタイム建材価格、AI 空間相談を備えた建築・内装プラットフォーム。',
      highlights: ['ブラウザ完結のインタラクティブ 3D/AR ヴィラビューワー', 'リアルタイム建材価格の Materials Hub と Studio ワークスペース', '厳選事例集（ヴィラ・タウンハウス・マンション・商業施設）と管理 CMS'],
      servicesUsed: ['3D/AR 建築サイト', 'インタラクティブスタジオ', 'Materials Hub', '管理 CMS'],
    },
  },
  'REF-04': {
    en: {
      industryGroup: 'Agriculture & Fertilizers',
      industryDetail: 'Smart agriculture, technical catalog & B2B dealer portal',
      tagline: 'Precision Nutrition. Sustainable Harvests.',
      summary: 'Smart agriculture platform combining a technical fertilizer catalog, nutrition protocols for 25 crops, calculators, QR traceability, and a nationwide B2B dealer portal.',
      highlights: [
        'Full fertilizer catalog: NPK, organic, bio-organic, microbial, micronutrients & water-soluble',
        'Crop nutrition protocols across 25 crop types with technical dosing calculators',
        'QR origin traceability, PWA app & nationwide B2B dealer portal',
      ],
      servicesUsed: ['Digital Agri Platform', 'Technical Catalog', 'QR Traceability & PWA', 'B2B Dealer Portal'],
    },
    zh: {
      industryGroup: '农业与肥料',
      industryDetail: '智慧农业、技术目录与 B2B 经销商门户',
      tagline: '精准营养配方，成就可持续丰收。',
      summary: '智慧农业平台，整合专业肥料技术目录、25 种作物营养方案、配比计算工具、二维码溯源与全国 B2B 经销商门户。',
      highlights: ['全系列肥料目录：NPK、有机、生物有机、微生物、中微量元素及水溶肥', '覆盖 25 类作物的营养方案与技术用量计算器', '二维码溯源、PWA 应用及 B2B 经销分销门户'],
      servicesUsed: ['数字农业平台', '技术产品目录', 'QR 溯源与 PWA', 'B2B 经销商门户'],
    },
    ja: {
      industryGroup: '農業・肥料',
      industryDetail: 'スマート農業・技術カタログ・B2B 代理店ポータル',
      tagline: '精密な栄養設計で、持続可能な豊作へ。',
      summary: '技術肥料カタログ、25品目の作物別栄養プロトコル、計算ツール、QR トレーサビリティ、B2B 代理店ポータルを統合したスマート農業プラットフォーム。',
      highlights: ['充実の肥料カタログ：NPK・有機・微生物・微量要素・水溶性肥料', '25種類の作物別栄養処方と施肥計算ツール', 'QR 由来追跡・PWA 対応・B2B 代理店ポータル'],
      servicesUsed: ['スマート農業基盤', '技術カタログ', 'QR 追跡＆PWA', 'B2B 代理店ポータル'],
    },
  },
  'REF-05': {
    en: {
      industryGroup: 'F&B & Agri Export',
      industryDetail: 'Central Highlands roasted coffee, e-commerce & B2B export',
      tagline: 'Bold Character. Authentic Craft.',
      summary: 'Brand storefront and B2B export portal for Central Highlands pure roasted coffee: ground, S18 whole bean, drip bags, 27 green-bean SKUs (Natural, Honey, CBU), and instant coffee.',
      highlights: [
        'Broad product lineup: ground coffee, S18 whole bean, drip bags & premium instant',
        '27 green-bean SKU matrix (Natural, Honey, CBU) tailored for B2B buyers and export',
        'Bilingual VI/EN experience serving domestic customers and international buyers',
      ],
      servicesUsed: ['Brand & B2B Website', '27-SKU Green Bean Catalog', 'Bilingual Export Flow', 'SEO & ERP Readiness'],
    },
    zh: {
      industryGroup: '餐饮与农产品出口',
      industryDetail: '西原纯正烘焙咖啡、电商与 B2B 出口',
      tagline: '唤醒锋芒，尽显纯粹本味。',
      summary: '越南西原纯正烘焙咖啡品牌官网及 B2B 出口门户：涵盖咖啡粉、S18 熟豆、挂耳、27 款生豆 SKU（日晒、蜜处理、CBU）及精品速溶咖啡。',
      highlights: ['完整产品线：研磨粉、S18 烘焙豆、挂耳与高端速溶', '面向 B2B 与出口买家的 27 款生豆矩阵（Natural、Honey、CBU）', '双语体验服务本地消费者与国际采购商'],
      servicesUsed: ['品牌与 B2B 官网', '27 SKU 生豆目录', '双语出口展示', 'SEO 与 ERP 规划'],
    },
    ja: {
      industryGroup: '飲食・農産物輸出',
      industryDetail: '中部高原焙煎コーヒー・EC・B2B 輸出',
      tagline: '確かな個性、揺るぎない本物の味。',
      summary: 'ベトナム中部高原の純粋焙煎コーヒーのブランドサイト＆B2B 輸出ポータル。粉・S18 焙煎豆・ドリップバッグ・生豆 27 SKU・プレミアムインスタントを展開。',
      highlights: ['多彩な商品構成：粉・S18 ホールビーン・ドリップバッグ・インスタント', 'B2B・輸出バイヤー向けの生豆 27 SKU マトリクス（Natural / Honey / CBU）', '国内顧客と海外バイヤー向けのバイリンガル対応'],
      servicesUsed: ['ブランド＆B2B サイト', '生豆 27 SKU カタログ', 'バイリンガル輸出対応', 'SEO・ERP 連携準備'],
    },
  },
  'REF-06': {
    en: {
      industryGroup: 'F&B & Restaurants',
      industryDetail: 'Modern Malaysian dining, reservations & online delivery',
      tagline: 'Flavors of Malaysia. True Heritage.',
      summary: 'Modern Malaysian restaurant website and operating system honoring culinary heritage: dynamic signature menu, smart table booking, online ordering/delivery, and Malay House 360.',
      highlights: [
        'Dynamic signature menu celebrating contemporary Malaysian cuisine and culture',
        'Smart table reservations and online delivery in one unified experience',
        'Integrated Malay House 360 operations roadmap for restaurant staff',
      ],
      servicesUsed: ['Restaurant & F&B Website', 'Dynamic Menu', 'Table Booking & Online Orders', 'Malay House 360'],
    },
    zh: {
      industryGroup: '餐饮与餐厅',
      industryDetail: '当代马来西亚风味餐厅、订座与线上外卖',
      tagline: '大马风味，传承本真。',
      summary: '融合文化传承的现代马来西亚餐厅官网与运营系统：动态特色菜单、智能订座、线上点餐外卖及 Malay House 360。',
      highlights: ['动态特色菜单呈现当代马来西亚饮食文化', '智能订座与线上外卖整合于统一流畅体验', '面向餐厅团队规划 Malay House 360 运营系统'],
      servicesUsed: ['餐厅与餐饮官网', '动态电子菜单', '订座与线上点餐', 'Malay House 360'],
    },
    ja: {
      industryGroup: '飲食・レストラン',
      industryDetail: 'モダンマレーシア料理・席予約・オンラインデリバリー',
      tagline: 'マレーシアの味わい、受け継ぐ伝統。',
      summary: '食の伝統をモダンに表現するマレーシア料理レストランサイト＆運営基盤。動的メニュー、スマート席予約、オンライン注文・デリバリー、Malay House 360 を統合。',
      highlights: ['現代マレーシア料理を彩るダイナミックメニュー', 'スマート席予約とオンライン注文・配達をひとつの体験に統合', '店舗スタッフ向け Malay House 360 運用設計'],
      servicesUsed: ['レストランサイト', 'ダイナミックメニュー', '席予約・オンライン注文', 'Malay House 360'],
    },
  },
  'REF-07': {
    en: {
      industryGroup: 'Design & Creative',
      industryDetail: 'Branding, packaging, traditional fine-art illustration & Wabi-Sabi spaces',
      tagline: 'Rooted in Culture. Crafted for the Future.',
      summary: 'Independent creative studio in Ho Chi Minh City bridging Vietnamese cultural heritage, contemporary fine art, and international design across branding, packaging, hand-drawn illustration, and Wabi-Sabi interiors.',
      highlights: [
        'Bridges Vietnamese heritage, traditional fine art, and international design thinking',
        'Specialized services: brand identity, packaging & bespoke hand-drawn illustration',
        'Minimalist Wabi-Sabi branded interior and spatial design',
      ],
      servicesUsed: ['Creative Studio Website', 'Interactive Portfolio', 'Branding & Packaging Showcase', 'Bilingual VI/EN'],
    },
    zh: {
      industryGroup: '设计与创意',
      industryDetail: '品牌设计、包装、传统美术插画与侘寂空间',
      tagline: '植根文化，创见未来。',
      summary: '位于胡志明市的独立创意工作室，连接越南文化底蕴、当代艺术与国际设计标准，专注品牌塑造、包装设计、手绘插画与侘寂风商业空间。',
      highlights: ['融合越南文化传统、美术工艺与国际设计思维', '核心服务：品牌识别、包装设计与原创手绘插画', '侘寂极简美学商业空间与室内设计'],
      servicesUsed: ['创意工作室官网', '交互式作品集', '品牌与包装展示', '双语支持'],
    },
    ja: {
      industryGroup: 'デザイン・クリエイティブ',
      industryDetail: 'ブランディング・パッケージ・伝統絵画イラスト・侘寂空間',
      tagline: '文化に根ざし、未来を創る。',
      summary: 'ホーチミン市を拠点に、ベトナムの文化遺産・現代アート・国際デザインを融合する独立クリエイティブスタジオ。ブランディング、パッケージ、手描きイラスト、侘寂空間を展開。',
      highlights: ['ベトナム文化遺産と現代アート・国際デザイン思考の融合', '専門領域：ブランドアイデンティティ・パッケージ・手描きイラスト', 'ミニマルな侘寂（Wabi-Sabi）ブランド空間設計'],
      servicesUsed: ['スタジオ公式サイト', 'インタラクティブ実績集', 'ブランディング・パッケージ展示', 'バイリンガル対応'],
    },
  },
};

export function getClientRefCopy(
  ref: ClientReferenceProject,
  locale: Locale
): LocalizedClientRefCopy {
  if (locale === 'vi') {
    return {
      industryGroup: ref.industryGroup,
      industryDetail: ref.industryDetail,
      tagline: ref.tagline,
      summary: ref.summary,
      highlights: ref.highlights,
      servicesUsed: ref.servicesUsed,
    };
  }
  return CLIENT_REF_COPY_MAP[ref.id]?.[locale] ?? {
    industryGroup: ref.industryGroup,
    industryDetail: ref.industryDetail,
    tagline: ref.tagline,
    summary: ref.summary,
    highlights: ref.highlights,
    servicesUsed: ref.servicesUsed,
  };
}

// ---------------------------------------------------------------------------
// 5. Business Solution Packages (10 packages: PKG-V31-01..10)
// ---------------------------------------------------------------------------
export interface LocalizedPackageCopy {
  segment: string;
  scopeSummary: string;
}

const PKG_COPY_MAP: Record<string, Record<NonViLocale, LocalizedPackageCopy>> = {
  'PKG-V31-01': {
    en: { segment: 'Startup / Individual', scopeSummary: 'Rapid core digital identity: domain, hosting, business email, and launch landing page.' },
    zh: { segment: '初创 / 个人', scopeSummary: '快速构建核心数字形象：域名、主机、企业邮箱及展示落地页。' },
    ja: { segment: 'スタートアップ・個人', scopeSummary: 'ドメイン・ホスティング・法人メール・LP を迅速に立ち上げる基本セット。' },
  },
  'PKG-V31-02': {
    en: { segment: 'SME (10–80 staff)', scopeSummary: 'Unified web infrastructure, domain email, digital office, and core ERP roadmap.' },
    zh: { segment: '中小企业（10–80 人）', scopeSummary: '整合网站底座、域名邮箱、数字办公与核心 ERP 规划。' },
    ja: { segment: '中小企業（10〜80名）', scopeSummary: 'Web 基盤・独自ドメインメール・デジタルオフィス・コア ERP 導入計画を統合。' },
  },
  'PKG-V31-03': {
    en: { segment: 'SME / Retail Chain', scopeSummary: 'Direct-to-customer online storefront, SEO catalog optimization, and automated support.' },
    zh: { segment: '中小企业 / 零售连锁', scopeSummary: '打造自有客户数据的线上商城、类目 SEO 优化与自动客服。' },
    ja: { segment: '中小企業・小売チェーン', scopeSummary: '自社顧客データを保有できる EC 構築、カテゴリ SEO 最適化、自動応対。' },
  },
  'PKG-V31-04': {
    en: { segment: 'F&B / Cafe Chain', scopeSummary: 'Digital brand, mobile menu and booking page, Local SEO, and chain operations roadmap.' },
    zh: { segment: '餐饮 / 咖啡连锁', scopeSummary: '数字品牌、移动端菜单预订页、本地 SEO 与连锁运营规划。' },
    ja: { segment: '飲食・カフェチェーン', scopeSummary: 'デジタルブランド、モバイル対応メニュー＆予約、ローカル SEO、チェーン管理計画。' },
  },
  'PKG-V31-05': {
    en: { segment: 'SME / Mid-Market', scopeSummary: 'Direct showcase and booking channel reducing reliance on third-party OTA commissions.' },
    zh: { segment: '中小企业 / 成长型企业', scopeSummary: '建设直销展示与预订渠道，降低对第三方 OTA 平台佣金的依赖。' },
    ja: { segment: '中小・中堅企業', scopeSummary: 'OTA 手数料への依存を抑える自社直販・直接予約チャネルを構築。' },
  },
  'PKG-V31-06': {
    en: { segment: 'Owner / Operator', scopeSummary: 'Digital apartment listings, viewing requests, and NESTRA integration roadmap.' },
    zh: { segment: '业主 / 运营方', scopeSummary: '数字化房源展示、看房预约接收及 NESTRA 接入路线图。' },
    ja: { segment: 'オーナー・運営会社', scopeSummary: '物件一覧のデジタル化、内見予約受付、NESTRA 連携ロードマップ。' },
  },
  'PKG-V31-07': {
    en: { segment: 'SME / Advisory Office', scopeSummary: 'High-trust expert website, secured domain email, and internal digital workspace.' },
    zh: { segment: '中小企业 / 专业事务所', scopeSummary: '高公信力专家官网、安全域名邮箱与内部数字办公空间。' },
    ja: { segment: '士業・専門オフィス', scopeSummary: '信頼性の高い専門サイト、セキュアな法人メール、社内デジタルオフィス。' },
  },
  'PKG-V31-08': {
    en: { segment: 'Mid-Market / Enterprise', scopeSummary: 'International-grade factory profile, RFQ intake, and supply chain digitization roadmap.' },
    zh: { segment: '中大型 / 企业级', scopeSummary: '国际化工厂能力档案、RFQ 询盘承接与供应链数字化路线。' },
    ja: { segment: '中堅・大企業', scopeSummary: '国際水準の工場紹介、RFQ 受付、サプライチェーン DX ロードマップ。' },
  },
  'PKG-V31-09': {
    en: { segment: 'School / Training Center', scopeSummary: 'Clear admissions portal, department emails, and automated student follow-up.' },
    zh: { segment: '学校 / 培训中心', scopeSummary: '清晰的招生门户、院系邮箱及学员跟进自动化。' },
    ja: { segment: '学校・教育スクール', scopeSummary: '分かりやすい募集ポータル、部門別メール、受講生フォロー自動化。' },
  },
  'PKG-V31-10': {
    en: { segment: 'Enterprise', scopeSummary: 'Phased digital transformation roadmap, multi-platform integration, and strict security governance.' },
    zh: { segment: '大型集团', scopeSummary: '分阶段数字化转型路线图、多平台集成与严格安全治理。' },
    ja: { segment: 'エンタープライズ', scopeSummary: '段階的 DX ロードマップ、マルチプラットフォーム連携、厳格なセキュリティ統制。' },
  },
};

export function getPackageCopy(pkg: BusinessSolutionPackage, locale: Locale): LocalizedPackageCopy {
  if (locale === 'vi') {
    return { segment: pkg.segment, scopeSummary: pkg.scopeSummary };
  }
  return PKG_COPY_MAP[pkg.packageId]?.[locale] ?? {
    segment: pkg.segment,
    scopeSummary: pkg.scopeSummary,
  };
}

// ---------------------------------------------------------------------------
// 6. Industry Groups & 25 Industry Names
// ---------------------------------------------------------------------------
const INDUSTRY_GROUP_MAP: Record<string, Record<NonViLocale, string>> = {
  'F&B': { en: 'F&B', zh: '餐饮', ja: '飲食・F&B' },
  'Thương mại': { en: 'Retail & Trade', zh: '商业零售', ja: '小売・商社' },
  'Chuỗi cung ứng': { en: 'Supply Chain', zh: '供应链', ja: 'サプライチェーン' },
  'Công nghiệp': { en: 'Industrial', zh: '工业制造', ja: '産業・製造' },
  'BĐS & Lưu trú': { en: 'Real Estate & Stay', zh: '地产与住宿', ja: '不動産・宿泊' },
  'Dịch vụ tiêu dùng': { en: 'Consumer Services', zh: '生活服务', ja: '消費者サービス' },
  'Giáo dục': { en: 'Education', zh: '教育培训', ja: '教育' },
  'Kỹ thuật & Dự án': { en: 'Engineering & Projects', zh: '工程与项目', ja: '技術・プロジェクト' },
  'Công nghệ & Dịch vụ số': { en: 'Tech & Digital', zh: '科技与数字服务', ja: 'IT・デジタル' },
};

export function getIndustryGroupLabel(group: string, locale: Locale): string {
  if (locale === 'vi') return group;
  return INDUSTRY_GROUP_MAP[group]?.[locale] ?? group;
}

const INDUSTRY_NAME_MAP: Record<string, Record<NonViLocale, string>> = {
  'IND25-01': { en: 'Cafe & Beverage', zh: '咖啡馆与饮品', ja: 'カフェ・飲料' },
  'IND25-02': { en: 'Restaurant', zh: '餐厅', ja: 'レストラン' },
  'IND25-03': { en: 'F&B Chain', zh: '餐饮连锁', ja: '飲食チェーン' },
  'IND25-04': { en: 'Retail', zh: '零售业', ja: '小売' },
  'IND25-05': { en: 'Mini Mart', zh: '便利超市', ja: 'ミニマート' },
  'IND25-06': { en: 'E-Commerce', zh: '电子商务', ja: 'EC・通販' },
  'IND25-07': { en: 'Distribution & Dealers', zh: '分销与代理', ja: '卸売・代理店' },
  'IND25-08': { en: 'FMCG', zh: '快消品', ja: '日用消費財' },
  'IND25-09': { en: 'Manufacturing', zh: '制造业', ja: '製造業' },
  'IND25-10': { en: 'Agriculture', zh: '农业', ja: '農業' },
  'IND25-11': { en: 'Import / Export', zh: '进出口贸易', ja: '輸出入' },
  'IND25-12': { en: 'Logistics & Freight', zh: '物流与运输', ja: '物流・運輸' },
  'IND25-13': { en: 'Real Estate', zh: '房地产', ja: '不動産' },
  'IND25-14': { en: 'Rental Apartments', zh: '出租公寓', ja: '賃貸アパート' },
  'IND25-15': { en: 'Hotel', zh: '酒店', ja: 'ホテル' },
  'IND25-16': { en: 'Homestay & Villa', zh: '民宿与度假别墅', ja: '民泊・ヴィラ' },
  'IND25-17': { en: 'Travel & Tours', zh: '旅游与旅行社', ja: '旅行・ツアー' },
  'IND25-18': { en: 'Spa & Beauty', zh: '美容美体与水疗', ja: 'スパ・美容' },
  'IND25-19': { en: 'Education & Schools', zh: '教育与学校', ja: '教育・学校' },
  'IND25-20': { en: 'Training Centers', zh: '培训中心', ja: '研修・スクール' },
  'IND25-21': { en: 'Construction & Interior', zh: '建筑与室内装修', ja: '建設・内装' },
  'IND25-22': { en: 'Technical Maintenance', zh: '技术服务与维护', ja: '技術・保守' },
  'IND25-23': { en: 'Tech Company', zh: '科技公司', ja: 'IT・テック企業' },
  'IND25-24': { en: 'Digital Agency & Studio', zh: '数字营销与工作室', ja: 'デジタルエージェンシー' },
  'IND25-25': { en: 'Professional Services', zh: '专业服务（律所/财税/咨询）', ja: '専門サービス（法務・会計・相談）' },
};

export function getIndustryName(ind: IndustrySolutionTemplate25, locale: Locale): string {
  if (locale === 'vi') return ind.name;
  return INDUSTRY_NAME_MAP[ind.id]?.[locale] ?? ind.name;
}

// ---------------------------------------------------------------------------
// 7. Page UI Copy Dictionaries (Ecosystem, Integrations, Portfolio, Industries)
// ---------------------------------------------------------------------------
export interface EcosystemUiCopy {
  all: string;
  details: string;
  detailsArrow: string;
  apiLabel: string;
  ssoLabel: string;
  on: string;
  notConnected: string;
  notConnectedShort: string;
  connected: string;
  configured: string;
  notConfigured: string;
  ecoTitle: string;
  ecoSubtitle: string;
  registryBtn: string;
  syncedNote: (ecoCount: number, catalogCount: number) => string;
  regEyebrow: string;
  regTitle: string;
  regSubtitle: string;
  backToEco: string;
  regNotice: string;
  colProduct: string;
  colCategory: string;
  colStatus: string;
  colBilling: string;
  colAction: string;
  regEmptyPrefix: string;
  notFoundTitle: string;
  notFoundDescPrefix: string;
  notFoundDescSuffix: string;
  viewEcoBtn: string;
  openRegBtn: string;
  ecoCrumb: string;
  openOfficialSite: string;
  requestConsult: string;
  apiCardTitle: string;
  ssoCardTitle: string;
  billingCardTitle: string;
  capabilitiesTitle: string;
  transparencyTitle: string;
  ownerTeamLabel: string;
  lastVerifiedLabel: string;
  relatedIndustriesTitle: (n: number) => string;
  // Portfolio
  pfEyebrow: string;
  pfTitle: string;
  pfSubtitle: string;
  pfSociviEyebrow: string;
  pfSociviDesc: string;
  pfSociviProfileBtn: string;
  pfSociviOpenBtn: string;
  pfRefsHeading: (n: number) => string;
  pfRefsSub: string;
  pfVisitLive: string;
  pfConsultSimilar: string;
  pfOpenWebsiteAria: (name: string) => string;
  pfDemoHeading: string;
  pfDemoSub: string;
  pfChallengeLabel: string;
  pfSolutionLabel: string;
  // Industries
  indTitle: string;
  indSubtitle: string;
  indViewDetails: string;
}

const UI_COPY_MAP: Record<Locale, EcosystemUiCopy> = {
  vi: {
    all: 'Tất cả',
    details: 'Chi tiết',
    detailsArrow: 'Chi tiết →',
    apiLabel: 'API',
    ssoLabel: 'SSO',
    on: 'ON',
    notConnected: 'Chưa kết nối',
    notConnectedShort: 'Chưa',
    connected: 'Đã kết nối',
    configured: 'Đã cấu hình',
    notConfigured: 'Chưa cấu hình',
    ecoTitle: 'Hệ sinh thái NEXO ONE',
    ecoSubtitle: 'NEXO ONE là dự án độc lập, đóng vai trò phân phối, tư vấn, triển khai và chăm sóc khách hàng. Các sản phẩm liên kết được thiết kế kết nối qua Integration Layer độc lập và hiển thị trung thực trạng thái tích hợp.',
    registryBtn: 'Danh bạ Tích hợp',
    syncedNote: (e, c) => `Đã đồng bộ ${e} nền tảng với Danh bạ Tích hợp V2.0 (${c} bản ghi catalog).`,
    regEyebrow: 'Danh bạ Tích hợp V2.0',
    regTitle: 'Danh bạ Kết nối Hệ sinh thái & API',
    regSubtitle: 'Hiển thị trung thực trạng thái tích hợp (API, SSO, Liên kết ngoài, Triển khai thủ công, Sắp ra mắt) của từng nền tảng liên kết với NEXO ONE. Không có SSO hoặc API nào được đánh dấu “đã kết nối” khi chưa được kiểm chứng thật.',
    backToEco: 'Về trang Hệ sinh thái',
    regNotice: 'Các ứng dụng hệ sinh thái vận hành độc lập. NEXO ONE không lưu mật khẩu chéo và không tự động cấp phát tài khoản cho đến khi Integration Layer được cấu hình khóa API chính thức.',
    colProduct: 'Sản phẩm / Mã',
    colCategory: 'Danh mục',
    colStatus: 'Trạng thái tích hợp',
    colBilling: 'Mô hình giá',
    colAction: 'Hành động',
    regEmptyPrefix: 'Không có sản phẩm nào đang ở trạng thái',
    notFoundTitle: '404 — Không tìm thấy sản phẩm hệ sinh thái',
    notFoundDescPrefix: 'Đường dẫn',
    notFoundDescSuffix: 'không tồn tại trong Danh bạ Tích hợp.',
    viewEcoBtn: 'Xem Hệ sinh thái',
    openRegBtn: 'Mở Danh bạ Tích hợp',
    ecoCrumb: 'Hệ sinh thái',
    openOfficialSite: 'Mở website chính thức',
    requestConsult: 'Đăng ký tư vấn',
    apiCardTitle: 'Kết nối API',
    ssoCardTitle: 'SSO / Đăng nhập một lần',
    billingCardTitle: 'Mô hình giá',
    capabilitiesTitle: 'Phạm vi & Năng lực dự kiến',
    transparencyTitle: 'Ghi chú minh bạch V2.0',
    ownerTeamLabel: 'Đội phụ trách:',
    lastVerifiedLabel: 'Xác minh gần nhất:',
    relatedIndustriesTitle: (n) => `Ngành nghề phù hợp (${n})`,
    pfEyebrow: 'Dự án tiêu biểu & Tham khảo',
    pfTitle: 'Dự án triển khai cho khách hàng & Hệ sinh thái',
    pfSubtitle: 'Các website & nền tảng thực tế đã triển khai theo từng ngành nghề, tách biệt rõ với kịch bản minh họa mẫu (DEMO).',
    pfSociviEyebrow: 'Sản phẩm trong Hệ sinh thái · AI Social Automation OS',
    pfSociviDesc: 'Studio Nội dung AI (1 Brief → 6 định dạng đa kênh), Voice AI song ngữ Việt–Anh, lịch đăng Fanpage/TikTok/Zalo, CRM/Sổ đơn và báo cáo ROI.',
    pfSociviProfileBtn: 'Hồ sơ sản phẩm',
    pfSociviOpenBtn: 'Mở socivi.vercel.app',
    pfRefsHeading: (n) => `Dự án tham khảo theo ngành nghề (${n})`,
    pfRefsSub: 'Thông tin mô tả được kiểm tra trực tiếp từ từng website đang hoạt động.',
    pfVisitLive: 'Xem website thực tế',
    pfConsultSimilar: 'Tư vấn dự án tương tự',
    pfOpenWebsiteAria: (name) => `Mở website ${name}`,
    pfDemoHeading: 'Kịch bản triển khai minh họa (DEMO)',
    pfDemoSub: 'Các kịch bản bên dưới là ví dụ mẫu có gắn nhãn DEMO để minh họa quy trình giải pháp.',
    pfChallengeLabel: 'Bài toán:',
    pfSolutionLabel: 'Giải pháp:',
    indTitle: '25 Giải pháp theo Ngành nghề (V2.0)',
    indSubtitle: 'Bộ mẫu triển khai được phân tách riêng cho 25 ngành nghề phổ biến tại Việt Nam. Không gắn giá thương mại giả trước khi bảng giá được phê duyệt.',
    indViewDetails: 'Xem chi tiết →',
  },
  en: {
    all: 'All',
    details: 'Details',
    detailsArrow: 'Details →',
    apiLabel: 'API',
    ssoLabel: 'SSO',
    on: 'ON',
    notConnected: 'Not connected',
    notConnectedShort: 'Off',
    connected: 'Connected',
    configured: 'Configured',
    notConfigured: 'Not configured',
    ecoTitle: 'NEXO ONE Ecosystem',
    ecoSubtitle: 'NEXO ONE operates independently for distribution, consulting, deployment, and customer care. Linked products are designed to connect via an independent Integration Layer with transparent integration status.',
    registryBtn: 'Integration Registry',
    syncedNote: (e, c) => `Synced ${e} platforms with Integration Registry V2.0 (${c} catalog records).`,
    regEyebrow: 'Integration Registry V2.0',
    regTitle: 'Ecosystem & API Integration Directory',
    regSubtitle: 'Truthfully displays integration status (API, SSO, External Link, Manual Fulfillment, Coming Soon) for every platform linked to NEXO ONE. No SSO or API is marked connected until genuinely verified.',
    backToEco: 'Back to Ecosystem',
    regNotice: 'Ecosystem applications operate independently. NEXO ONE does not store cross-platform passwords or auto-provision accounts until official API keys are configured in the Integration Layer.',
    colProduct: 'Product / Code',
    colCategory: 'Category',
    colStatus: 'Integration Status',
    colBilling: 'Pricing Model',
    colAction: 'Action',
    regEmptyPrefix: 'No products currently in status',
    notFoundTitle: '404 — Ecosystem Product Not Found',
    notFoundDescPrefix: 'The path',
    notFoundDescSuffix: 'does not exist in the Integration Registry.',
    viewEcoBtn: 'View Ecosystem',
    openRegBtn: 'Open Integration Registry',
    ecoCrumb: 'Ecosystem',
    openOfficialSite: 'Open official website',
    requestConsult: 'Request consultation',
    apiCardTitle: 'API Connection',
    ssoCardTitle: 'SSO / Single Sign-On',
    billingCardTitle: 'Pricing Model',
    capabilitiesTitle: 'Scope & Planned Capabilities',
    transparencyTitle: 'Transparency Note V2.0',
    ownerTeamLabel: 'Owner team:',
    lastVerifiedLabel: 'Last verified:',
    relatedIndustriesTitle: (n) => `Related Industries (${n})`,
    pfEyebrow: 'Portfolio & Reference Projects',
    pfTitle: 'Client Deployments & Ecosystem Showcases',
    pfSubtitle: 'Live websites and platforms deployed across industries, clearly separated from illustrative DEMO scenarios.',
    pfSociviEyebrow: 'Ecosystem Product · AI Social Automation OS',
    pfSociviDesc: 'AI Content Studio (1 Brief → 6 channel formats), bilingual Voice AI, Facebook/TikTok/Zalo publishing calendar, CRM/orders, and ROI analytics.',
    pfSociviProfileBtn: 'Product Profile',
    pfSociviOpenBtn: 'Open socivi.vercel.app',
    pfRefsHeading: (n) => `Client Reference Projects by Industry (${n})`,
    pfRefsSub: 'Descriptions are verified directly from each live production website.',
    pfVisitLive: 'Visit live website',
    pfConsultSimilar: 'Consult a similar project',
    pfOpenWebsiteAria: (name) => `Open ${name} website`,
    pfDemoHeading: 'Illustrative Deployment Scenarios (DEMO)',
    pfDemoSub: 'Scenarios below are labeled DEMO examples illustrating solution delivery workflows.',
    pfChallengeLabel: 'Challenge:',
    pfSolutionLabel: 'Solution:',
    indTitle: '25 Industry Solutions (V2.0)',
    indSubtitle: 'Tailored implementation templates separated for 25 core industries. No unapproved commercial pricing is shown before sign-off.',
    indViewDetails: 'View details →',
  },
  zh: {
    all: '全部',
    details: '详情',
    detailsArrow: '详情 →',
    apiLabel: 'API',
    ssoLabel: 'SSO',
    on: '已开启',
    notConnected: '未连接',
    notConnectedShort: '未连接',
    connected: '已连接',
    configured: '已配置',
    notConfigured: '未配置',
    ecoTitle: 'NEXO ONE 生态系统',
    ecoSubtitle: 'NEXO ONE 作为独立项目，负责产品分发、咨询、交付与客户服务。各关联产品规划通过独立集成层互联，并如实展示集成状态。',
    registryBtn: '集成目录',
    syncedNote: (e, c) => `已将 ${e} 个平台同步至集成目录 V2.0（${c} 条目录记录）。`,
    regEyebrow: '集成目录 V2.0',
    regTitle: '生态系统与 API 集成名录',
    regSubtitle: '如实展示与 NEXO ONE 关联的每个平台的集成状态（API、SSO、外部链接、人工交付、即将上线）。未经真实核验的 SSO 或 API 不会标记为已连接。',
    backToEco: '返回生态页面',
    regNotice: '生态应用均独立运行。在集成层配置正式 API 密钥之前，NEXO ONE 不会跨平台保存密码或自动开通账户。',
    colProduct: '产品 / 编号',
    colCategory: '分类',
    colStatus: '集成状态',
    colBilling: '计费模式',
    colAction: '操作',
    regEmptyPrefix: '当前没有处于以下状态的产品：',
    notFoundTitle: '404 — 未找到生态产品',
    notFoundDescPrefix: '路径',
    notFoundDescSuffix: '在集成目录中不存在。',
    viewEcoBtn: '浏览生态系统',
    openRegBtn: '打开集成目录',
    ecoCrumb: '生态系统',
    openOfficialSite: '访问官方网站',
    requestConsult: '预约咨询',
    apiCardTitle: 'API 连接',
    ssoCardTitle: 'SSO / 单点登录',
    billingCardTitle: '计费模式',
    capabilitiesTitle: '范围与规划能力',
    transparencyTitle: 'V2.0 透明度说明',
    ownerTeamLabel: '负责团队：',
    lastVerifiedLabel: '最近核验：',
    relatedIndustriesTitle: (n) => `适用行业（${n}）`,
    pfEyebrow: '精选案例与参考项目',
    pfTitle: '客户交付项目与生态产品展示',
    pfSubtitle: '按行业划分的真实上线网站与平台，与示例演示方案（DEMO）清晰区隔。',
    pfSociviEyebrow: '生态核心产品 · AI 社交自动化操作系统',
    pfSociviDesc: 'AI 内容工作室（1 份简报 → 6 种渠道格式）、双语语音 AI、Facebook/TikTok/Zalo 排期日历、CRM/订单簿及 ROI 分析。',
    pfSociviProfileBtn: '产品档案',
    pfSociviOpenBtn: '访问 socivi.vercel.app',
    pfRefsHeading: (n) => `按行业分类的客户参考项目（${n}）`,
    pfRefsSub: '产品介绍均已直接对照各在线网站核验。',
    pfVisitLive: '访问在线网站',
    pfConsultSimilar: '咨询同类项目',
    pfOpenWebsiteAria: (name) => `打开 ${name} 网站`,
    pfDemoHeading: '方案交付示例场景（DEMO）',
    pfDemoSub: '以下内容为标注 DEMO 的示例方案，仅用于说明实施流程。',
    pfChallengeLabel: '业务痛点：',
    pfSolutionLabel: '解决方案：',
    indTitle: '25 大行业解决方案（V2.0）',
    indSubtitle: '为 25 个核心行业量身打造的实施模板。在正式定价批准前不展示虚构商业价格。',
    indViewDetails: '查看详情 →',
  },
  ja: {
    all: 'すべて',
    details: '詳細',
    detailsArrow: '詳細 →',
    apiLabel: 'API',
    ssoLabel: 'SSO',
    on: '有効',
    notConnected: '未接続',
    notConnectedShort: '未接続',
    connected: '接続済み',
    configured: '設定済み',
    notConfigured: '未設定',
    ecoTitle: 'NEXO ONE エコシステム',
    ecoSubtitle: 'NEXO ONE は独立プロジェクトとして流通・コンサルティング・導入支援・顧客対応を担います。各連携プロダクトは独立した Integration Layer 経由で接続する設計とし、連携状況を誠実に表示します。',
    registryBtn: '連携レジストリ',
    syncedNote: (e, c) => `${e} プラットフォームを連携レジストリ V2.0 に同期済み（カタログ ${c} 件）。`,
    regEyebrow: '連携レジストリ V2.0',
    regTitle: 'エコシステム・API 連携ディレクトリ',
    regSubtitle: 'NEXO ONE と連携する各プラットフォームの統合状況（API・SSO・外部リンク・手動対応・公開予定）を正確に開示します。実検証が完了するまで接続済みとは表示しません。',
    backToEco: 'エコシステムへ戻る',
    regNotice: '各エコシステムアプリは独立稼働しています。Integration Layer に正式な API キーが設定されるまで、NEXO ONE はパスワードの共有保存や自動アカウント発行を行いません。',
    colProduct: '製品 / コード',
    colCategory: 'カテゴリ',
    colStatus: '連携ステータス',
    colBilling: '料金モデル',
    colAction: '操作',
    regEmptyPrefix: '次のステータスの製品はありません：',
    notFoundTitle: '404 — エコシステム製品が見つかりません',
    notFoundDescPrefix: 'パス',
    notFoundDescSuffix: 'は連携レジストリに存在しません。',
    viewEcoBtn: 'エコシステムを見る',
    openRegBtn: '連携レジストリを開く',
    ecoCrumb: 'エコシステム',
    openOfficialSite: '公式サイトを開く',
    requestConsult: '導入相談を申し込む',
    apiCardTitle: 'API 接続',
    ssoCardTitle: 'SSO / シングルサインオン',
    billingCardTitle: '料金モデル',
    capabilitiesTitle: '提供範囲・予定機能',
    transparencyTitle: 'V2.0 透明性ノート',
    ownerTeamLabel: '担当チーム：',
    lastVerifiedLabel: '最終検証：',
    relatedIndustriesTitle: (n) => `対象業種（${n}）`,
    pfEyebrow: '実績・リファレンス事例',
    pfTitle: '顧客導入プロジェクト＆エコシステム',
    pfSubtitle: '業種別に構築・公開済みの実稼働サイトおよびプラットフォーム。DEMO シナリオとは明確に区別して掲載しています。',
    pfSociviEyebrow: 'エコシステム製品 · AI ソーシャル自動化 OS',
    pfSociviDesc: 'AI コンテンツスタジオ（1ブリーフ → 6形式）、バイリンガル音声 AI、Facebook/TikTok/Zalo 投稿カレンダー、CRM/受注簿、ROI 分析。',
    pfSociviProfileBtn: '製品プロフィール',
    pfSociviOpenBtn: 'socivi.vercel.app を開く',
    pfRefsHeading: (n) => `業種別の顧客導入事例（${n}）`,
    pfRefsSub: '各掲載情報は稼働中の公式サイトをもとに直接検証しています。',
    pfVisitLive: '実サイトを見る',
    pfConsultSimilar: '類似プロジェクトを相談',
    pfOpenWebsiteAria: (name) => `${name} のサイトを開く`,
    pfDemoHeading: '導入イメージシナリオ（DEMO）',
    pfDemoSub: '以下は導入プロセスを説明するための DEMO ラベル付きサンプル事例です。',
    pfChallengeLabel: '課題：',
    pfSolutionLabel: '解決策：',
    indTitle: '25 業種別ソリューション（V2.0）',
    indSubtitle: '主要 25 業種向けに最適化した導入テンプレート。承認前の仮の商用価格は表示しません。',
    indViewDetails: '詳細を見る →',
  },
};

export function getEcosystemUiCopy(locale: Locale): EcosystemUiCopy {
  return UI_COPY_MAP[locale] ?? UI_COPY_MAP.vi;
}
