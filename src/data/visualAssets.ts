import cloudInfraImg from '../assets/images/nexo_cloud_infra_1798360887055.jpg';
import webStudioImg from '../assets/images/nexo_web_studio_1798360885702.jpg';
import enterpriseErpImg from '../assets/images/nexo_enterprise_erp_1798360887332.jpg';
import aiAutomationImg from '../assets/images/nexo_ai_automation_1798360886934.jpg';
import marketingGrowthImg from '../assets/images/nexo_marketing_growth_1798360888168.jpg';
import partnerHubImg from '../assets/images/nexo_partner_hub_1798360888183.jpg';
import superstoreHubImg from '../assets/images/hero_superstore_hub_1797996489437.jpg';
import ecosystemGrowthImg from '../assets/images/hero_ecosystem_growth_1797996490547.jpg';
import type { SuperstoreGroupKey } from './superstoreV31';
import type { Locale } from './translations';

export const NEXO_VISUALS = {
  cloudInfra: cloudInfraImg,
  webStudio: webStudioImg,
  enterpriseErp: enterpriseErpImg,
  aiAutomation: aiAutomationImg,
  marketingGrowth: marketingGrowthImg,
  partnerHub: partnerHubImg,
  superstoreHub: superstoreHubImg,
  ecosystemGrowth: ecosystemGrowthImg,
} as const;

export const SUPERSTORE_GROUP_IMAGES: Record<SuperstoreGroupKey, string> = {
  infrastructure: cloudInfraImg,
  web: webStudioImg,
  software: enterpriseErpImg,
  ai: aiAutomationImg,
  marketing: marketingGrowthImg,
  marketplace: superstoreHubImg,
  partners: partnerHubImg,
  ecosystem: ecosystemGrowthImg,
};

export const SOLUTIONS_CARD_IMAGES: string[] = [
  cloudInfraImg,
  enterpriseErpImg,
  marketingGrowthImg,
  aiAutomationImg,
  partnerHubImg,
  webStudioImg,
];

export function getCategoryBannerImage(slug?: string): string {
  if (!slug) return superstoreHubImg;
  const s = slug.toLowerCase();
  if (s.includes('domain') || s.includes('hosting') || s.includes('cloud') || s.includes('it-managed') || s.includes('email')) {
    return cloudInfraImg;
  }
  if (s.includes('web') || s.includes('ecommerce') || s.includes('branding') || s.includes('creative')) {
    return webStudioImg;
  }
  if (s.includes('erp') || s.includes('business') || s.includes('finance') || s.includes('software')) {
    return enterpriseErpImg;
  }
  if (s.includes('ai') || s.includes('automation')) {
    return aiAutomationImg;
  }
  if (s.includes('marketing') || s.includes('seo') || s.includes('growth') || s.includes('content')) {
    return marketingGrowthImg;
  }
  if (s.includes('partner') || s.includes('training') || s.includes('consult')) {
    return partnerHubImg;
  }
  return ecosystemGrowthImg;
}

export const FEATURED_GALLERY_COPY: Record<
  Locale,
  { eyebrow: string; heading: string; subtitle: string; viewAll: string }
> = {
  vi: {
    eyebrow: 'Hình ảnh thực tế',
    heading: 'Sản phẩm & Dự án đang vận hành',
    subtitle: 'Ảnh giao diện và không gian thương hiệu từ hệ sinh thái và khách hàng thực tế.',
    viewAll: 'Xem tất cả dự án',
  },
  en: {
    eyebrow: 'Live Showcases',
    heading: 'Products & Client Projects in Production',
    subtitle: 'Real interface previews and brand imagery across our ecosystem and client deliveries.',
    viewAll: 'View all projects',
  },
  zh: {
    eyebrow: '实景展示',
    heading: '在线运行的产品与客户项目',
    subtitle: '来自生态系统与真实客户交付项目的界面及品牌实景预览。',
    viewAll: '查看全部项目',
  },
  ja: {
    eyebrow: '実稼働ショーケース',
    heading: '稼働中のプロダクト・顧客プロジェクト',
    subtitle: 'エコシステムおよび実案件から厳選した画面・ブランドビジュアル。',
    viewAll: 'すべての事例を見る',
  },
};
