import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, FileText, ShieldCheck } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';

export type LegalDocKind = 'legal' | 'terms' | 'privacy' | 'refund' | 'sla';

interface LegalPoliciesPageProps {
  kind: LegalDocKind;
}

const LEGAL_COPY: Record<
  LegalDocKind,
  {
    titleVi: string;
    titleEn: string;
    summaryVi: string;
    summaryEn: string;
    sectionsVi: Array<{ h: string; p: string }>;
    sectionsEn: Array<{ h: string; p: string }>;
  }
> = {
  legal: {
    titleVi: 'Thông tin Pháp lý, Thuế & Hóa đơn điện tử',
    titleEn: 'Legal, Tax & E-Invoice Information',
    summaryVi: 'Tổng hợp tài liệu pháp lý thương mại, chính sách bảo mật dữ liệu, hoàn tiền và cấu hình thuế GTGT đang chờ phê duyệt chính thức.',
    summaryEn: 'Consolidated commercial legal documents, privacy policy, refund terms, and VAT/e-invoice configuration awaiting formal review.',
    sectionsVi: [
      { h: '1. Trạng thái pháp lý hiện tại', p: 'Toàn bộ tài liệu pháp lý là bản dự thảo kỹ thuật phục vụ giai đoạn Pre-Commercial. Chưa tuyên bố tuân thủ đầy đủ quy định cho đến khi luật sư và kế toán rà soát, ký duyệt.' },
      { h: '2. Thuế GTGT & Hóa đơn điện tử', p: 'Hỗ trợ tích hợp API nhà cung cấp hóa đơn điện tử Việt Nam (EINVOICE_PROVIDER_API_KEY). Chủ sở hữu cần ký hợp đồng chính thức và duyệt mẫu hóa đơn trước khi mở bán.' },
    ],
    sectionsEn: [
      { h: '1. Current Review Status', p: 'All legal policies are editable pre-commercial drafts. Formal regulatory compliance is NOT claimed until qualified legal counsel and accounting review and approve them.' },
      { h: '2. VAT & E-Invoicing', p: 'Supports integration with licensed e-invoice providers via EINVOICE_PROVIDER_API_KEY once contracted and approved by the business owner.' },
    ],
  },
  terms: {
    titleVi: 'Điều khoản Sử dụng Dịch vụ',
    titleEn: 'Terms of Service',
    summaryVi: 'Dự thảo điều khoản sử dụng nền tảng NEXO ONE ASIA (bắt buộc rà soát pháp lý trước khi kích hoạt thương mại).',
    summaryEn: 'Draft terms governing the use of NEXO ONE ASIA (requires legal counsel review prior to commercial launch).',
    sectionsVi: [
      { h: '1. Phạm vi cung cấp', p: 'NEXO ONE ASIA cung cấp hạ tầng số, tên miền, hosting, phần mềm, ERP và dịch vụ triển khai qua hợp đồng hoặc đơn hàng xác nhận.' },
      { h: '2. Định giá & Thanh toán', p: 'Giá dịch vụ được xác thực phía máy chủ. Giao dịch thương mại trực tuyến chỉ mở khi chủ sở hữu hoàn tất nghiệm thu cổng thanh toán.' },
      { h: '3. Tài khoản & Bảo mật', p: 'Người dùng có trách nhiệm bảo vệ thông tin đăng nhập và tuân thủ phân quyền được cấp trong không gian làm việc.' },
    ],
    sectionsEn: [
      { h: '1. Scope of Services', p: 'NEXO ONE ASIA delivers digital infrastructure, domains, hosting, software, ERP, and managed services per confirmed orders or agreements.' },
      { h: '2. Pricing & Payments', p: 'All pricing is validated server-side. Online commercial payments remain locked until payment acceptance gates are verified and approved.' },
      { h: '3. Accounts & Security', p: 'Users must safeguard their credentials and respect assigned workspace permissions.' },
    ],
  },
  privacy: {
    titleVi: 'Chính sách Bảo mật & Dữ liệu Cá nhân',
    titleEn: 'Privacy & Personal Data Policy',
    summaryVi: 'Dự thảo nguyên tắc bảo vệ dữ liệu cá nhân (cần rà soát theo Nghị định 13/2023/NĐ-CP trước khi mở bán).',
    summaryEn: 'Draft personal data handling policy (requires formal legal review under Decree 13/2023/ND-CP before launch).',
    sectionsVi: [
      { h: '1. Mục đích thu thập', p: 'Chỉ thu thập dữ liệu cần thiết để xác thực tài khoản, xử lý đơn hàng, xuất hóa đơn hợp lệ và hỗ trợ kỹ thuật.' },
      { h: '2. An toàn & Phân quyền', p: 'Dữ liệu nhạy cảm được bảo vệ bởi Firebase Authentication, Firestore Security Rules, khóa máy chủ và chính sách NetworkOnly cho Service Worker.' },
      { h: '3. Quyền của chủ thể dữ liệu', p: 'Khách hàng có quyền yêu cầu xem, cập nhật hoặc xóa thông tin cá nhân qua bộ phận hỗ trợ chính thức.' },
    ],
    sectionsEn: [
      { h: '1. Collection Purpose', p: 'We collect only the data necessary for authentication, order fulfillment, lawful invoicing, and technical support.' },
      { h: '2. Security Controls', p: 'Private data is protected via Firebase Authentication, Firestore Security Rules, server-side authorization, and NetworkOnly PWA rules.' },
      { h: '3. Data Subject Rights', p: 'Customers may request access, correction, or deletion of personal data through official support channels.' },
    ],
  },
  refund: {
    titleVi: 'Chính sách Hoàn tiền & Hủy dịch vụ',
    titleEn: 'Refund & Cancellation Policy',
    summaryVi: 'Dự thảo quy định hủy đơn, hoàn tiền và xử lý ngoại lệ đối soát (cần chủ sở hữu & kế toán phê duyệt).',
    summaryEn: 'Draft cancellation, refund, and reconciliation exception policy (pending owner and finance approval).',
    sectionsVi: [
      { h: '1. Điều kiện hủy & hoàn tiền', p: 'Mọi yêu cầu hoàn tiền bắt buộc tạo bản ghi REFUND_PENDING, đính kèm bằng chứng và do bộ phận Tài chính / Super Admin duyệt.' },
      { h: '2. Dịch vụ không hoàn lại', p: 'Tên miền đã đăng ký thành công tại nhà đăng ký quốc tế/VNNIC hoặc bản quyền đã kích hoạt sẽ tuân theo chính sách của hãng cung cấp.' },
    ],
    sectionsEn: [
      { h: '1. Refund Approval Workflow', p: 'All refunds create a REFUND_PENDING record with supporting evidence and require Finance or Super Admin approval.' },
      { h: '2. Non-Refundable Items', p: 'Domains already registered with a registrar and activated third-party licenses follow upstream provider policies.' },
    ],
  },
  sla: {
    titleVi: 'Thỏa thuận Mức độ Dịch vụ (SLA)',
    titleEn: 'Service Level Agreement (SLA)',
    summaryVi: 'Dự thảo cam kết hỗ trợ, thời gian phản hồi ticket và phạm vi bảo trì hệ thống.',
    summaryEn: 'Draft support response commitments and maintenance window guidelines.',
    sectionsVi: [
      { h: '1. Kênh tiếp nhận hỗ trợ', p: 'Ticket trong Customer Portal và email hỗ trợ chính thức được gắn mã SLA để theo dõi và cảnh báo quá hạn.' },
      { h: '2. Cấp phát dịch vụ', p: 'Hệ thống phân biệt rõ tác vụ tự động (tra cứu tên miền RDAP/DoH) và tác vụ cần nhân viên xác nhận thủ công với nhà cung cấp.' },
    ],
    sectionsEn: [
      { h: '1. Support Channels', p: 'Customer Portal tickets and official support emails are tracked against SLA escalation thresholds.' },
      { h: '2. Provisioning Clarity', p: 'Automated lookups (RDAP/DoH) are clearly distinguished from services requiring manual provider confirmation.' },
    ],
  },
};

export const LegalPoliciesPage: React.FC<LegalPoliciesPageProps> = ({ kind }) => {
  const locale = useNexoStore((s) => s.locale);
  const isEn = locale === 'en';
  const doc = LEGAL_COPY[kind];

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {(
          [
            ['legal', '/legal', isEn ? 'Overview' : 'Tổng quan pháp lý'],
            ['terms', '/terms', isEn ? 'Terms' : 'Điều khoản'],
            ['privacy', '/privacy', isEn ? 'Privacy' : 'Bảo mật'],
            ['refund', '/refund-policy', isEn ? 'Refunds' : 'Hoàn tiền'],
            ['sla', '/sla', 'SLA'],
          ] as Array<[LegalDocKind, string, string]>
        ).map(([k, to, label]) => (
          <Link
            key={k}
            to={to}
            className={`px-3 py-1.5 rounded-md border font-semibold ${
              kind === k
                ? 'bg-[#155EEF] text-white border-[#155EEF]'
                : 'border-[#E4E7EC] dark:border-slate-700 text-[#475467] dark:text-slate-300 hover:bg-[#F7F9FC]'
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      <div className="p-4 rounded-lg border border-amber-200 bg-amber-50/80 dark:bg-amber-950/30 dark:border-amber-800 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          <strong>{isEn ? 'Pending Professional Review:' : 'Chờ rà soát chuyên môn:'}</strong>{' '}
          {isEn
            ? 'This page is an editable draft template. Legal counsel, tax/accounting advisors, and the business owner must approve it before enabling commercial operations.'
            : 'Nội dung này là bản dự thảo có thể chỉnh sửa. Luật sư, kế toán thuế và chủ sở hữu cần phê duyệt chính thức trước khi mở bán thương mại.'}
        </p>
      </div>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <FileText className="w-4 h-4" /> NEXO ONE ASIA · {isEn ? 'Legal Draft' : 'Dự thảo pháp lý'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#081B33] dark:text-white mt-1">
            {isEn ? doc.titleEn : doc.titleVi}
          </h1>
          <p className="text-sm text-[#667085] dark:text-slate-400 mt-2">
            {isEn ? doc.summaryEn : doc.summaryVi}
          </p>
        </div>

        <div className="space-y-4">
          {(isEn ? doc.sectionsEn : doc.sectionsVi).map((s) => (
            <section key={s.h} className="border-t border-[#E4E7EC] dark:border-slate-800 pt-4">
              <h2 className="text-base font-bold text-[#101828] dark:text-white">{s.h}</h2>
              <p className="text-sm text-[#475467] dark:text-slate-300 mt-1.5 leading-relaxed">{s.p}</p>
            </section>
          ))}
        </div>

        <div className="border-t border-[#E4E7EC] dark:border-slate-800 pt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#667085]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#155EEF]" />
            {isEn ? 'Status: DRAFT — Pending Owner & Legal Approval' : 'Trạng thái: DỰ THẢO — Chờ chủ sở hữu & luật sư duyệt'}
          </span>
          <Link to="/contact" className="text-[#155EEF] font-semibold hover:underline">
            {isEn ? 'Contact support →' : 'Liên hệ hỗ trợ →'}
          </Link>
        </div>
      </div>
    </div>
  );
};
