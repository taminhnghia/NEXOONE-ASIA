import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check, ExternalLink, Plug } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { StatusText } from '../../components/common/StatusText';
import { LazyImage } from '../../components/common/MotionPrimitives';
import { INDUSTRY_SOLUTIONS_25, INTEGRATION_REGISTRY, type IntegrationStatus } from '../../data/ecosystemV2';
import {
  getEcosystemCopy,
  getEcosystemUiCopy,
  getIndustryGroupLabel,
  getIndustryName,
  getIntegrationStatusLabel,
  getPackageCopy,
} from '../../data/ecosystemI18n';
import { BUSINESS_SOLUTION_PACKAGES_10 } from '../../data/superstoreV31';
import { getPackageTheme, getSolutionsCards, INTERLINK_MICRO_COPY } from '../../data/packageThemes';
import { SmartInterlinkSection } from '../../components/common/SmartInterlinkSection';
import { NEXO_VISUALS, SOLUTIONS_CARD_IMAGES } from '../../data/visualAssets';

function getSafeHttpsUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export const EcosystemPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const locale = useNexoStore((s) => s.locale);
  const ui = getEcosystemUiCopy(locale);
  const [statusFilter, setStatusFilter] = useState<'ALL' | IntegrationStatus>('ALL');
  const items =
    statusFilter === 'ALL'
      ? INTEGRATION_REGISTRY
      : INTEGRATION_REGISTRY.filter((e) => e.status === statusFilter);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-[#081B33] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <img
          src={NEXO_VISUALS.ecosystemGrowth}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-40 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#081B33]/95 via-[#081B33]/78 to-[#081B33]/35 pointer-events-none" />
        <div className="relative z-10">
          <h1 className="text-3xl font-bold text-white">{ui.ecoTitle}</h1>
          <p className="text-sm text-slate-200 mt-1.5 max-w-2xl leading-relaxed">
            {ui.ecoSubtitle}
          </p>
        </div>
        <div className="relative z-10 flex flex-wrap gap-2 items-center">
          <Link
            to="/integrations"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#081B33] bg-white rounded-md hover:bg-slate-100 whitespace-nowrap"
          >
            <Plug className="w-3.5 h-3.5" /> {ui.registryBtn}
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1 bg-white border border-[#E4E7EC] rounded-lg w-fit">
        {(['ALL', 'External Link', 'Manual Fulfillment', 'Coming Soon', 'Draft'] as const).map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${statusFilter === st ? 'bg-[#081B33] text-white' : 'text-[#344054]'}`}
          >
            {st === 'ALL' ? `${ui.all} (${INTEGRATION_REGISTRY.length})` : getIntegrationStatusLabel(st, locale)}
          </button>
        ))}
      </div>

      <div key={statusFilter} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 nexo-stagger-grid">
        {items.map((eco) => {
          const ecoCopy = getEcosystemCopy(eco, locale);
          const safeUrl = getSafeHttpsUrl(eco.publicWebsiteUrl);
          const host = safeUrl ? new URL(safeUrl).hostname : null;
          return (
            <div
              key={eco.id}
              className="bg-white border border-[#E4E7EC] hover:border-[#155EEF]/60 rounded-lg overflow-hidden flex flex-col justify-between group nexo-card-lift"
            >
              <div>
                <Link
                  to={`/ecosystem/${eco.slug}`}
                  className="block relative aspect-[16/10] bg-gradient-to-br from-[#081B33] via-[#0F2A4A] to-[#155EEF]/80 border-b border-[#E4E7EC] overflow-hidden nexo-shine-hover"
                >
                  {eco.thumbnailUrl ? (
                    <LazyImage
                      src={eco.thumbnailUrl}
                      alt={`${eco.name} — ${ecoCopy.category}`}
                      referrerPolicy="no-referrer"
                      wrapperClassName="w-full h-full"
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-white">
                      <span className="text-[11px] font-mono tracking-wider text-white/70">{eco.code}</span>
                      <span className="text-base font-bold mt-1">{eco.name}</span>
                    </div>
                  )}
                </Link>
                <div className="p-3.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-[#667085] truncate">{eco.code}</span>
                    <StatusText status={eco.status} label={getIntegrationStatusLabel(eco.status, locale)} />
                  </div>
                  <Link to={`/ecosystem/${eco.slug}`} className="block">
                    <h2 className="text-[15px] font-bold text-[#081B33] group-hover:text-[#155EEF] transition-colors mt-1 truncate">
                      {eco.name}
                    </h2>
                  </Link>
                  <p className="text-[11px] font-medium text-[#155EEF] truncate">{ecoCopy.category}</p>
                  <p className="text-xs text-[#475467] mt-1.5 line-clamp-2 leading-relaxed">{ecoCopy.summary}</p>
                  <p className="text-[11px] text-[#667085] mt-2 truncate">
                    {ui.apiLabel}: {eco.apiEndpointConfigured ? ui.on : ui.notConnected} · {ui.ssoLabel}: {eco.ssoConnected ? ui.on : ui.notConnectedShort}
                  </p>
                </div>
              </div>
              <div className="mx-3.5 mb-3 pt-2.5 border-t border-[#E4E7EC] flex items-center justify-between gap-2 text-[11px]">
                {safeUrl && host ? (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#155EEF] hover:underline truncate"
                  >
                    {host} <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ) : (
                  <span className="text-[#667085] truncate">{ecoCopy.billingModel}</span>
                )}
                <Link
                  to={`/ecosystem/${eco.slug}`}
                  className="inline-flex items-center gap-1 font-semibold text-[#081B33] hover:text-[#155EEF] transition-colors shrink-0"
                >
                  {ui.details} <ArrowRight className="w-3 h-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {db.ecosystemProducts.length > 0 && (
        <p className="text-[11px] text-[#667085]">
          {ui.syncedNote(INTEGRATION_REGISTRY.length, db.ecosystemProducts.length)}
        </p>
      )}

      <SmartInterlinkSection
        contextText={statusFilter === 'ALL' ? 'erp software ai marketing website ecosystem' : statusFilter}
        showEcosystem={false}
      />
    </div>
  );
};

export const IndustriesPage: React.FC = () => {
  const locale = useNexoStore((s) => s.locale);
  const ui = getEcosystemUiCopy(locale);
  const [groupFilter, setGroupFilter] = useState('ALL');
  const groups = Array.from(new Set(INDUSTRY_SOLUTIONS_25.map((i) => i.group)));
  const items =
    groupFilter === 'ALL'
      ? INDUSTRY_SOLUTIONS_25
      : INDUSTRY_SOLUTIONS_25.filter((i) => i.group === groupFilter);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-[#081B33] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <img
          src={NEXO_VISUALS.enterpriseErp}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-40 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#081B33]/95 via-[#081B33]/78 to-[#081B33]/35 pointer-events-none" />
        <div className="relative z-10">
          <h1 className="text-3xl font-bold text-white">{ui.indTitle}</h1>
          <p className="text-sm text-slate-200 mt-1.5 max-w-2xl leading-relaxed">
            {ui.indSubtitle}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => setGroupFilter('ALL')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
            groupFilter === 'ALL' ? 'bg-[#081B33] text-white border-[#081B33]' : 'bg-white text-[#344054] border-[#E4E7EC]'
          }`}
        >
          {ui.all} ({INDUSTRY_SOLUTIONS_25.length})
        </button>
        {groups.map((g) => (
          <button
            key={g}
            onClick={() => setGroupFilter(g)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
              groupFilter === g ? 'bg-[#081B33] text-white border-[#081B33]' : 'bg-white text-[#344054] border-[#E4E7EC]'
            }`}
          >
            {getIndustryGroupLabel(g, locale)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((ind) => (
          <Link
            key={ind.id}
            to={`/industries/${ind.slug}`}
            className="bg-white border border-[#E4E7EC] rounded-lg p-5 hover:border-[#155EEF] transition-colors flex flex-col justify-between"
          >
            <div>
              <span className="text-xs font-mono text-[#667085]">{ind.code} · {getIndustryGroupLabel(ind.group, locale)}</span>
              <h2 className="text-base font-bold text-[#081B33] mt-1.5">{getIndustryName(ind, locale)}</h2>
              <p className="text-xs text-[#667085] mt-1.5 leading-relaxed">{ind.summary}</p>
            </div>
            <p className="text-xs font-semibold text-[#155EEF] mt-4">{ui.indViewDetails}</p>
          </Link>
        ))}
      </div>

      <SmartInterlinkSection
        contextText={groupFilter === 'ALL' ? 'f&b retail hotel manufacturing education erp website marketing' : groupFilter}
      />
    </div>
  );
};

export const IndustryDetailPage: React.FC = () => {
  const { slug } = useParams();
  const db = useNexoStore((s) => s.db);
  const v2Ind = INDUSTRY_SOLUTIONS_25.find((i) => i.slug === slug);
  const legacyInd = !v2Ind ? db.industries.find((i) => i.slug === slug) : undefined;

  if (!v2Ind && !legacyInd) {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#081B33]">404 — Không tìm thấy giải pháp ngành nghề</h1>
        <p className="text-sm text-[#667085]">
          Đường dẫn <span className="font-mono">/industries/{slug}</span> không tồn tại. Hệ thống không tự động chuyển sang ngành khác.
        </p>
        <Link
          to="/industries"
          className="inline-block px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md"
        >
          Xem tất cả 25 ngành nghề
        </Link>
      </div>
    );
  }

  if (v2Ind) {
    const recommended = db.products.filter((p) => v2Ind.recommendedProductIds.includes(p.id)).slice(0, 4);
    const linkedEcosystem = INTEGRATION_REGISTRY.filter((e) => v2Ind.linkedEcosystemSlugs.includes(e.slug));
    return (
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div>
          <Link to="/industries" className="text-xs text-[#155EEF] hover:underline">← Tất cả 25 ngành nghề</Link>
          <p className="text-xs font-mono text-[#667085] mt-3">{v2Ind.code} · {v2Ind.group}</p>
          <h1 className="text-3xl font-bold text-[#081B33] mt-1">Giải pháp cho ngành {v2Ind.name}</h1>
          <p className="text-base text-[#344054] mt-2 max-w-2xl">{v2Ind.summary}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
            <h2 className="text-base font-bold text-[#101828] mb-3">Vấn đề thường gặp</h2>
            <ul className="space-y-2 text-sm text-[#344054]">
              {v2Ind.painPoints.map((p) => <li key={p}>• {p}</li>)}
            </ul>
          </div>
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
            <h2 className="text-base font-bold text-[#101828] mb-3">Hạng mục giải pháp đề xuất</h2>
            <ul className="space-y-2 text-sm text-[#344054]">
              {v2Ind.recommendedModules.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#F7F9FC] border border-[#E4E7EC] rounded-lg p-5">
            <p className="text-xs font-semibold text-[#155EEF]">Giai đoạn 1 — Khởi tạo nền tảng</p>
            <p className="text-sm text-[#081B33] mt-1.5">{v2Ind.phase1Scope}</p>
          </div>
          <div className="bg-[#F7F9FC] border border-[#E4E7EC] rounded-lg p-5">
            <p className="text-xs font-semibold text-[#00B8A9]">Giai đoạn 2 — Mở rộng &amp; Tự động hóa</p>
            <p className="text-sm text-[#081B33] mt-1.5">{v2Ind.phase2Scope}</p>
          </div>
        </div>

        <div className="bg-[#081B33] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="text-xs text-[#00B8A9] font-semibold">Chính sách báo giá minh bạch</p>
            <p className="text-sm text-slate-200 mt-1.5 max-w-xl">{v2Ind.pricingNote}</p>
          </div>
          <Link to="/solution-builder" className="px-5 py-2.5 text-sm font-semibold text-[#081B33] bg-[#00B8A9] hover:bg-teal-300 rounded-md whitespace-nowrap">
            Tùy biến cấu hình
          </Link>
        </div>

        {linkedEcosystem.length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-[#101828] mb-3">Sản phẩm Hệ sinh thái liên quan</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {linkedEcosystem.map((eco) => (
                <Link key={eco.id} to={`/ecosystem/${eco.slug}`} className="bg-white border border-[#E4E7EC] rounded-lg p-4 hover:border-[#155EEF]">
                  <p className="text-[11px] font-mono text-[#667085]">{eco.status}</p>
                  <p className="text-sm font-bold text-[#081B33] mt-1">{eco.name}</p>
                  <p className="text-xs text-[#667085] mt-1 line-clamp-2">{eco.summary}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {recommended.length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-[#101828] mb-4">Dịch vụ NEXO ONE phù hợp</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recommended.map((p) => {
                const cat = db.categories.find((c) => c.id === p.categoryId);
                return (
                  <Link key={p.id} to={`/services/${cat?.slug || 'all'}/${p.slug}`} className="bg-white border border-[#E4E7EC] rounded-lg p-4 hover:border-[#155EEF]">
                    <p className="text-xs text-[#667085]">{p.subcategory}</p>
                    <p className="text-sm font-semibold text-[#101828] mt-1">{p.name}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <SmartInterlinkSection
          contextText={`${v2Ind.name} ${v2Ind.group} ${v2Ind.summary} ${v2Ind.recommendedModules.join(' ')}`}
        />
      </div>
    );
  }

  const ind = legacyInd!;
  const recommended = db.products.filter((p) => ind.recommendedProductCodes.includes(p.id)).slice(0, 4);

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <Link to="/industries" className="text-xs text-[#155EEF] hover:underline">← Tất cả 25 ngành nghề</Link>
        <h1 className="text-3xl font-bold text-[#081B33] mt-3">Giải pháp cho ngành {ind.name}</h1>
        <p className="text-base text-[#344054] mt-2 max-w-2xl">{ind.summary}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
          <h2 className="text-base font-bold text-[#101828] mb-3">Vấn đề thường gặp</h2>
          <ul className="space-y-2 text-sm text-[#344054]">
            {ind.painPoints.map((p) => <li key={p}>• {p}</li>)}
          </ul>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
          <h2 className="text-base font-bold text-[#101828] mb-3">Giải pháp NEXO ONE đề xuất</h2>
          <ul className="space-y-2 text-sm text-[#344054]">
            {ind.recommendedSolutions.map((s) => (
              <li key={s} className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-[#081B33] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <p className="text-xs text-[#00B8A9] font-semibold">Gói ngân sách tham khảo (Demo)</p>
          <p className="text-xl font-bold font-mono mt-1">
            Khởi tạo: {ind.sampleSetupBudget} · Định kỳ: {ind.sampleMonthlyBudget}/tháng
          </p>
          <p className="text-xs text-slate-300 mt-1.5">{ind.caseStudyTitle}: {ind.caseStudyOutcome}</p>
        </div>
        <Link to="/solution-builder" className="px-5 py-2.5 text-sm font-semibold text-[#081B33] bg-[#00B8A9] hover:bg-teal-300 rounded-md whitespace-nowrap">
          Tùy biến ngay
        </Link>
      </div>

      {recommended.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-[#101828] mb-4">Sản phẩm &amp; Dịch vụ phù hợp</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recommended.map((p) => {
              const cat = db.categories.find((c) => c.id === p.categoryId);
              return (
                <Link key={p.id} to={`/services/${cat?.slug || 'all'}/${p.slug}`} className="bg-white border border-[#E4E7EC] rounded-lg p-4 hover:border-[#155EEF]">
                  <p className="text-xs text-[#667085]">{p.subcategory}</p>
                  <p className="text-sm font-semibold text-[#101828] mt-1">{p.name}</p>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <SmartInterlinkSection
        contextText={`${ind.name} ${ind.summary} ${ind.recommendedSolutions.join(' ')}`}
      />
    </div>
  );
};

export const SolutionsPage: React.FC = () => {
  const locale = useNexoStore((s) => s.locale);
  const micro = INTERLINK_MICRO_COPY[locale];
  const solutionCards = getSolutionsCards(locale);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-10">
      <div className="relative overflow-hidden rounded-2xl bg-[#081B33] text-white p-6 sm:p-8">
        <img
          src={NEXO_VISUALS.superstoreHub}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-40 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#081B33]/95 via-[#081B33]/80 to-[#081B33]/35 pointer-events-none" />
        <div className="relative z-10 max-w-2xl space-y-2">
          <h1 className="text-3xl font-bold text-white">{micro.solutionsTitle}</h1>
          <p className="text-sm text-slate-200 leading-relaxed">{micro.solutionsSubtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 nexo-stagger-grid">
        {solutionCards.map((item, i) => (
          <div
            key={item.title}
            className="group bg-white border border-[#E4E7EC] rounded-xl overflow-hidden hover:border-[#155EEF] transition-colors flex flex-col justify-between nexo-card-lift"
          >
            <div>
              <Link to={item.to} className="block relative aspect-[16/10] bg-[#081B33] overflow-hidden nexo-shine-hover">
                <LazyImage
                  src={SOLUTIONS_CARD_IMAGES[i] || NEXO_VISUALS.superstoreHub}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  wrapperClassName="w-full h-full"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081B33]/65 via-transparent to-transparent" />
                <span className="absolute bottom-2.5 left-3.5 text-xs font-mono font-bold text-white/95">0{i + 1}.</span>
              </Link>
              <div className="p-5 pb-3">
                <Link to={item.to} className="block">
                  <h2 className="text-lg font-bold text-[#081B33] group-hover:text-[#155EEF] transition-colors">{item.title}</h2>
                </Link>
                <p className="text-sm text-[#667085] mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            </div>
            <div className="px-5 pb-5 pt-3 border-t border-[#E4E7EC] space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                <span className="text-[#667085] font-medium">{micro.relatedLabel}</span>
                {item.links.map((lk, idx) => (
                  <React.Fragment key={lk.to}>
                    {idx > 0 && <span aria-hidden="true" className="text-[#CBD5E1]">·</span>}
                    <Link to={lk.to} className="font-semibold text-[#155EEF] hover:underline whitespace-nowrap">
                      {lk.label}
                    </Link>
                  </React.Fragment>
                ))}
              </div>
              <Link to={item.to} className="text-xs font-semibold text-[#081B33] hover:text-[#155EEF] inline-flex items-center gap-1">
                {micro.solutionsExplore} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* Colorful 10 Business Solution Packages with Full Interlinks */}
      <section id="solution-packages" className="space-y-4">
        <div>
          <p className="text-[11px] font-mono font-semibold text-[#155EEF] uppercase tracking-wider">
            {micro.packagesSectionEyebrow}
          </p>
          <h2 className="text-2xl font-bold text-[#081B33] mt-0.5">{micro.packagesSectionTitle}</h2>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">{micro.packagesSectionSub}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 nexo-stagger-grid">
          {BUSINESS_SOLUTION_PACKAGES_10.map((pkg) => {
            const pkgCopy = getPackageCopy(pkg, locale);
            const theme = getPackageTheme(pkg.packageId);
            const ecoLinks = pkg.recommendedEcosystemSlugs
              .map((slug) => INTEGRATION_REGISTRY.find((e) => e.slug === slug))
              .filter((e): e is NonNullable<typeof e> => Boolean(e))
              .slice(0, 3);
            return (
              <div
                key={pkg.packageId}
                className={`${theme.softBg} border border-[#E4E7EC] ${theme.borderHover} rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200 nexo-card-lift`}
              >
                <div>
                  <div className={`bg-gradient-to-br ${theme.headerGradient} text-white p-4`}>
                    <p className="text-[10px] font-mono text-white/80">{pkg.packageId}</p>
                    <h3 className="text-base font-bold leading-snug mt-0.5">{pkg.name}</h3>
                    <p className="text-[11px] text-white/90 mt-0.5 truncate">{pkgCopy.segment}</p>
                  </div>
                  <div className="p-4 space-y-2.5">
                    <p className="text-xs text-[#344054] line-clamp-3 leading-relaxed">{pkgCopy.scopeSummary}</p>
                    <p className="text-[11px] text-[#667085]">
                      {micro.includedPrefix} <span className="font-mono font-semibold text-[#081B33]">{pkg.includedProducts.length}</span> {micro.includedSuffix}
                    </p>
                    {ecoLinks.length > 0 && (
                      <div className="pt-2 border-t border-black/5">
                        <p className="text-[10px] font-semibold text-[#667085] mb-1">{micro.ecosystemLinksLabel}</p>
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px]">
                          {ecoLinks.map((eco, idx) => (
                            <React.Fragment key={eco.slug}>
                              {idx > 0 && <span aria-hidden="true" className="text-[#CBD5E1]">·</span>}
                              <Link
                                to={`/ecosystem/${eco.slug}`}
                                className={`font-semibold ${theme.accentText} hover:underline whitespace-nowrap`}
                              >
                                {eco.name}
                              </Link>
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="px-4 py-3 border-t border-black/5 bg-white/80 flex items-center justify-between gap-2">
                  <Link
                    to={`/solution-builder?pkg=${encodeURIComponent(pkg.packageId)}`}
                    className="text-[11px] font-semibold text-[#475467] hover:text-[#081B33] hover:underline whitespace-nowrap"
                  >
                    {micro.configureBtn}
                  </Link>
                  <Link
                    to={`/quote?pkg=${encodeURIComponent(pkg.packageId)}`}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-semibold text-white ${theme.ctaBg} ${theme.ctaHover} transition-colors whitespace-nowrap`}
                  >
                    {micro.consultBtn}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <SmartInterlinkSection
        contextText="domain hosting website erp crm ai automation marketing ecosystem"
        showPackages={false}
      />
    </div>
  );
};
