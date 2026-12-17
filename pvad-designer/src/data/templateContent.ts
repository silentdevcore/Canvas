import type { SimpleElement, Page } from '@/types';
import { pdfTrustTemplateElements } from './pdfTrustTemplates';

// Returns multiple pages for templates that span more than one page.
// Returns null for single-page templates (handled by getTemplateElements instead).
export function getTemplatePages(templateId: string): Page[] | null {
  switch (templateId) {
    case 'book-10page': return buildBook10Pages();
    default:            return null;
  }
}

export function getTemplateElements(templateId: string): SimpleElement[] {
  const now = Date.now();
  const id = (key: string) => `${key}-${now}`;

  switch (templateId) {
    case 'invoice-freelancer':    return buildFreelancerInvoice(id);
    case 'invoice-agency':        return buildAgencyInvoice(id);
    case 'invoice-ecommerce':     return buildEcommerceInvoice(id);
    case 'invoice-consulting':    return buildConsultingInvoice(id);
    case 'invoice-subscription':  return buildSubscriptionInvoice(id);
    case 'invoice-construction':  return buildConstructionInvoice(id);
    case 'invoice-international': return buildInternationalInvoice(id);
    case 'invoice-credit-note':   return buildCreditNote(id);
    case 'invoice-proforma':      return buildProformaInvoice(id);
    case 'invoice-arabic':        return buildArabicInvoice(id);
    // ── Receipts ───────────────────────────────────────────────
    case 'receipt-pos':           return buildPosReceipt(id);
    case 'receipt-restaurant':    return buildRestaurantReceipt(id);
    case 'receipt-hotel':         return buildHotelReceipt(id);
    case 'receipt-online-order':  return buildOnlineOrderReceipt(id);
    case 'receipt-event-ticket':  return buildEventTicketReceipt(id);
    case 'receipt-donation':      return buildDonationReceipt(id);
    case 'receipt-parking':       return buildParkingReceipt(id);
    case 'receipt-pharmacy':      return buildPharmacyReceipt(id);
    case 'receipt-arabic':        return buildReceiptArabic(id);
    // ── Certificates ───────────────────────────────────────────
    case 'cert-course':           return buildCourseCertificate(id);
    case 'cert-employee-month':   return buildEmployeeOfMonth(id);
    case 'cert-academic':         return buildAcademicExcellence(id);
    case 'cert-sports':           return buildSportsCertificate(id);
    case 'cert-volunteer':        return buildVolunteerCertificate(id);
    case 'cert-training':         return buildTrainingCertificate(id);
    case 'cert-kids':             return buildKidsCertificate(id);
    case 'cert-workshop':         return buildWorkshopCertificate(id);
    case 'cert-sales':            return buildSalesCertificate(id);
    case 'cert-arabic':           return buildCertificateArabic(id);
    // ── Business Cards ─────────────────────────────────────────
    case 'card-minimalist':       return buildMinimalistCard(id);
    case 'card-double-sided':     return buildDoubleSidedCard(id);
    case 'card-creative':         return buildCreativeCard(id);
    case 'card-vertical':         return buildVerticalCard(id);
    case 'card-realestate':       return buildRealEstateCard(id);
    case 'card-medical':          return buildMedicalCard(id);
    case 'card-freelancer':       return buildFreelancerCard(id);
    case 'card-qr-only':          return buildQrOnlyCard(id);
    case 'card-company':          return buildCompanyCard(id);
    case 'card-arabic':           return buildCardArabic(id);
    // ── Letterheads ────────────────────────────────────────────
    case 'letterhead-standard':   return buildStandardLetterhead(id);
    case 'letterhead-executive':  return buildExecutiveLetterhead(id);
    case 'letterhead-lawfirm':    return buildLawFirmLetterhead(id);
    case 'letterhead-medical':    return buildMedicalLetterhead(id);
    case 'letterhead-nonprofit':  return buildNonprofitLetterhead(id);
    case 'letterhead-govt':       return buildGovtLetterhead(id);
    case 'letterhead-confidential': return buildConfidentialLetterhead(id);
    case 'letterhead-multilang':  return buildMultilangLetterhead(id);
    case 'letter-arabic':         return buildLetterArabic(id);
    // ── Reports ────────────────────────────────────────────────
    case 'report-kpi':            return buildKpiReport(id);
    case 'report-financial':      return buildFinancialReport(id);
    case 'report-project':        return buildProjectReport(id);
    case 'report-sales':          return buildSalesReport(id);
    case 'report-hr':             return buildHrReport(id);
    case 'report-marketing':      return buildMarketingReport(id);
    case 'report-incident':       return buildIncidentReport(id);
    case 'report-sustainability': return buildSustainabilityReport(id);
    case 'report-summary':        return buildExecutiveSummary(id);
    case 'report-pdf-a-archive':
    case 'report-pdf-ua-accessible': return pdfTrustTemplateElements(templateId, 'en');
    case 'report-board':          return buildAnnualBoardReport(id);
    case 'report-arabic':         return buildReportArabic(id);
    // ── Labels ─────────────────────────────────────────────────
    case 'label-food':            return buildFoodLabel(id);
    case 'label-cosmetics':       return buildCosmeticsLabel(id);
    case 'label-pharma':          return buildPharmaLabel(id);
    case 'label-candle':          return buildCandleLabel(id);
    case 'label-wine':            return buildWineLabel(id);
    case 'label-hazmat':          return buildHazmatLabel(id);
    case 'label-shipping':        return buildShippingLabel(id);
    case 'label-asset':           return buildAssetLabel(id);
    case 'label-price':           return buildPriceTag(id);
    case 'label-arabic':          return buildLabelArabic(id);
    // ── Resumes ────────────────────────────────────────────────
    case 'resume-classic':        return buildClassicResume(id);
    case 'resume-two-column':     return buildTwoColumnResume(id);
    case 'resume-creative':       return buildCreativeResume(id);
    case 'resume-academic':       return buildAcademicCv(id);
    case 'resume-developer':      return buildDeveloperResume(id);
    case 'resume-executive':      return buildExecutiveCv(id);
    case 'resume-graduate':       return buildGraduateResume(id);
    case 'resume-minimalist':     return buildMinimalistResume(id);
    case 'resume-functional':     return buildFunctionalResume(id);
    case 'resume-multilingual':   return buildMultilingualCv(id);
    case 'resume-arabic':         return buildResumeArabic(id);
    // ── Proposals ──────────────────────────────────────────────
    case 'proposal-service':      return buildServiceProposal(id);
    case 'proposal-quotation':    return buildProductQuotation(id);
    case 'proposal-software':     return buildSoftwareProposal(id);
    case 'proposal-marketing':    return buildMarketingPitch(id);
    case 'proposal-consulting':   return buildConsultingEngagement(id);
    case 'proposal-construction': return buildConstructionEstimate(id);
    case 'proposal-event':        return buildEventProposal(id);
    case 'proposal-grant':        return buildGrantProposal(id);
    case 'proposal-insurance':    return buildInsuranceQuotation(id);
    case 'proposal-arabic':       return buildProposalArabic(id);
    // ── Contracts ──────────────────────────────────────────────
    case 'contract-freelance':    return buildFreelanceAgreement(id);
    case 'contract-employment':   return buildEmploymentContract(id);
    case 'contract-nda':          return buildNdaAgreement(id);
    case 'contract-rental':       return buildRentalAgreement(id);
    case 'contract-sales':        return buildSalesAgreement(id);
    case 'contract-partnership':  return buildPartnershipAgreement(id);
    case 'contract-sla':          return buildSlaAgreement(id);
    case 'contract-loan':         return buildLoanAgreement(id);
    case 'contract-licensing':    return buildLicensingAgreement(id);
    case 'contract-settlement':   return buildSettlementAgreement(id);
    case 'contract-arabic':       return buildContractArabic(id);
    // ── Forms ──────────────────────────────────────────────────
    case 'form-job-application':  return buildJobApplicationForm(id);
    case 'form-leave-request':    return buildLeaveRequestForm(id);
    case 'form-expense-claim':    return buildExpenseClaimForm(id);
    case 'form-feedback':         return buildFeedbackForm(id);
    case 'form-incident':         return buildIncidentReportForm(id);
    case 'form-event-registration': return buildEventRegistrationForm(id);
    case 'form-membership':       return buildMembershipApplicationForm(id);
    case 'form-medical-history':  return buildMedicalHistoryForm(id);
    case 'form-supplier':         return buildSupplierRegistrationForm(id);
    case 'form-loan':             return buildLoanApplicationForm(id);
    case 'form-arabic':           return buildFormArabic(id);
    // ── Newsletter / Brochure ──────────────────────────────────
    case 'newsletter-company':    return buildCompanyNewsletter(id);
    case 'newsletter-product-launch': return buildProductLaunchFlyer(id);
    case 'newsletter-trifold':    return buildTrifoldBrochure(id);
    case 'newsletter-restaurant-menu': return buildRestaurantMenu(id);
    case 'newsletter-service-catalogue': return buildServiceCatalogue(id);
    case 'newsletter-nonprofit':  return buildNonprofitFlyer(id);
    case 'newsletter-realestate': return buildRealEstateFlyer(id);
    case 'newsletter-event':      return buildEventInvitation(id);
    case 'newsletter-hr':         return buildHrNewsletter(id);
    case 'newsletter-arabic':     return buildNewsletterArabic(id);
    // ── ID Cards ───────────────────────────────────────────────
    case 'id-employee':           return buildEmployeeId(id);
    case 'id-conference':         return buildConferenceBadge(id);
    case 'id-visitor':            return buildVisitorBadge(id);
    case 'id-student':            return buildStudentId(id);
    case 'id-membership':         return buildMembershipCard(id);
    case 'id-access':             return buildAccessCard(id);
    case 'id-press':              return buildPressCredential(id);
    case 'id-healthcare':         return buildHealthcareStaffBadge(id);
    case 'id-lanyard':            return buildLanyardInsert(id);
    case 'id-arabic':             return buildIdArabic(id);
    // ── Delivery Notes ─────────────────────────────────────────
    case 'delivery-packing-slip': return buildPackingSlip(id);
    case 'delivery-note':         return buildDeliveryNote(id);
    case 'delivery-customs':      return buildCustomsInvoice(id);
    case 'delivery-pod':          return buildProofOfDelivery(id);
    case 'delivery-picklist':     return buildWarehousePickList(id);
    case 'delivery-rma':          return buildRmaSlip(id);
    case 'delivery-multipackage': return buildMultipackageShipment(id);
    case 'delivery-coldchain':    return buildColdChainDelivery(id);
    case 'delivery-arabic':       return buildDeliveryArabic(id);
    // ── Meeting ────────────────────────────────────────────────
    case 'meeting-agenda':        return buildSimpleAgenda(id);
    case 'meeting-minutes':       return buildFormalMinutes(id);
    case 'meeting-kickoff':       return buildKickoffAgenda(id);
    case 'meeting-standup':       return buildStandupLog(id);
    case 'meeting-board-agenda':  return buildBoardMeetingAgenda(id);
    case 'meeting-1on1':          return buildOneOnOneMeeting(id);
    case 'meeting-retrospective': return buildRetrospectiveMinutes(id);
    case 'meeting-client-status': return buildClientStatusMeeting(id);
    case 'meeting-committee':     return buildCommitteeMinutes(id);
    case 'meeting-townhall':      return buildTownHallNotes(id);
    case 'meeting-arabic':        return buildMeetingArabic(id);
    // ── Books / Chapters ───────────────────────────────────────
    case 'book-chapter-cover':    return buildBookChapterCover(id);
    case 'book-body-text':        return buildBookBodyText(id);
    case 'book-bibliography':     return buildBookBibliography(id);
    case 'book-arabic':           return buildBookArabic(id);
    default:                      return [];
  }
}

// ═══════════════════════════════════════════════════════════════
// CERTIFICATES
// ═══════════════════════════════════════════════════════════════

function buildCourseCertificate(id: (k: string) => string): SimpleElement[] {
  return [
    // Outer border frame
    { id: id('border-outer'), type: 'rect', x: 16, y: 16, width: 563, height: 810,
      style: { backgroundColor: 'transparent', borderWidth: 3, borderColor: '#1e3a5f', borderRadius: 4 } },
    { id: id('border-inner'), type: 'rect', x: 24, y: 24, width: 547, height: 794,
      style: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#93c5fd', borderRadius: 2 } },
    // Top accent band
    { id: id('top-band'), type: 'rect', x: 16, y: 16, width: 563, height: 8,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('bot-band'), type: 'rect', x: 16, y: 818, width: 563, height: 8,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },

    // Header
    { id: id('issuer'), type: 'text', x: 60, y: 52, width: 475, height: 18,
      content: 'LEARNING INSTITUTE OF TECHNOLOGY', style: { fontSize: 11, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('div1'), type: 'rect', x: 200, y: 76, width: 195, height: 2,
      style: { backgroundColor: '#bfdbfe', borderWidth: 0 } },
    { id: id('cert-title'), type: 'text', x: 60, y: 90, width: 475, height: 30,
      content: 'Certificate of Completion', style: { fontSize: 22, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('awarded-to'), type: 'text', x: 60, y: 136, width: 475, height: 18,
      content: 'This is to certify that', style: { fontSize: 12, color: '#64748b', textAlign: 'center' } },

    // Recipient name
    { id: id('name-line'), type: 'rect', x: 100, y: 188, width: 395, height: 2,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('name'), type: 'text', x: 60, y: 154, width: 475, height: 36,
      content: 'Alexandra J. Thompson', style: { fontSize: 28, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },

    // Course details
    { id: id('has-completed'), type: 'text', x: 60, y: 200, width: 475, height: 18,
      content: 'has successfully completed the course', style: { fontSize: 12, color: '#64748b', textAlign: 'center' } },
    { id: id('course-name'), type: 'text', x: 60, y: 228, width: 475, height: 28,
      content: 'Advanced Data Science & Machine Learning', style: { fontSize: 20, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('course-hours'), type: 'text', x: 60, y: 262, width: 475, height: 18,
      content: '40 hours of instruction  ·  18 May 2024', style: { fontSize: 11, color: '#64748b', textAlign: 'center' } },

    // Decorative divider
    { id: id('div2'), type: 'rect', x: 60, y: 292, width: 475, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },

    // Description
    { id: id('desc'), type: 'richtext', x: 80, y: 308, width: 435, height: 80,
      htmlContent: '<p style="text-align:center">This certificate recognises the successful completion of all required modules, assessments and practical projects. The holder has demonstrated proficiency in statistical modelling, neural networks, and applied machine learning techniques.</p>' },

    // Signature block
    { id: id('sig1-line'), type: 'rect', x: 80, y: 530, width: 160, height: 1,
      style: { backgroundColor: '#334155', borderWidth: 0 } },
    { id: id('sig1-name'), type: 'text', x: 80, y: 538, width: 160, height: 18,
      content: 'Dr. Sarah Mitchell', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig1-title'), type: 'text', x: 80, y: 558, width: 160, height: 14,
      content: 'Course Instructor', style: { fontSize: 9, color: '#64748b', textAlign: 'center' } },

    { id: id('sig2-line'), type: 'rect', x: 357, y: 530, width: 160, height: 1,
      style: { backgroundColor: '#334155', borderWidth: 0 } },
    { id: id('sig2-name'), type: 'text', x: 357, y: 538, width: 160, height: 18,
      content: 'Prof. James Wong', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig2-title'), type: 'text', x: 357, y: 558, width: 160, height: 14,
      content: 'Academic Director', style: { fontSize: 9, color: '#64748b', textAlign: 'center' } },

    // Credential ID + QR
    { id: id('cred-id'), type: 'text', x: 60, y: 600, width: 410, height: 14,
      content: 'Credential ID: LIT-DS-2024-8821  ·  Verify at: lit.edu/verify', style: { fontSize: 9, color: '#94a3b8', textAlign: 'center' } },
    { id: id('qr'), type: 'qrcode', x: 490, y: 520, width: 65, height: 65,
      qrValue: 'https://lit.edu/verify/LIT-DS-2024-8821' },
    { id: id('qr-lbl'), type: 'text', x: 490, y: 588, width: 65, height: 12,
      content: 'Verify', style: { fontSize: 7, color: '#94a3b8', textAlign: 'center' } },

    // Seal placeholder
    { id: id('seal'), type: 'circle', x: 258, y: 420, width: 80, height: 80,
      style: { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#bfdbfe' } },
    { id: id('seal-txt'), type: 'text', x: 258, y: 452, width: 80, height: 16,
      content: 'OFFICIAL\nSEAL', style: { fontSize: 8, color: '#93c5fd', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Certificate — mirrored from buildCourseCertificate. Most of the
// layout is already centered (x'=595-x-width resolves to the same x for
// centered blocks), so only the two signature blocks and the QR/credential
// block — which sit on one fixed side in the original — actually move.
// ─────────────────────────────────────────────────────────────
function buildCertificateArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('border-outer'), type: 'rect', x: 16, y: 16, width: 563, height: 810,
      style: { backgroundColor: 'transparent', borderWidth: 3, borderColor: '#1e3a5f', borderRadius: 4 } },
    { id: id('border-inner'), type: 'rect', x: 24, y: 24, width: 547, height: 794,
      style: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#93c5fd', borderRadius: 2 } },
    { id: id('top-band'), type: 'rect', x: 16, y: 16, width: 563, height: 8,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('bot-band'), type: 'rect', x: 16, y: 818, width: 563, height: 8,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },

    { id: id('issuer'), type: 'text', x: 60, y: 52, width: 475, height: 18,
      content: 'معهد التقنية للتعليم', style: { fontSize: 11, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
    { id: id('div1'), type: 'rect', x: 200, y: 76, width: 195, height: 2,
      style: { backgroundColor: '#bfdbfe', borderWidth: 0 } },
    { id: id('cert-title'), type: 'text', x: 60, y: 90, width: 475, height: 30,
      content: 'شهادة إتمام', style: { fontSize: 22, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
    { id: id('awarded-to'), type: 'text', x: 60, y: 136, width: 475, height: 18,
      content: 'نشهد بأن', style: { fontSize: 12, color: '#64748b', textAlign: 'center' }, ...rtl },

    { id: id('name-line'), type: 'rect', x: 100, y: 188, width: 395, height: 2,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('name'), type: 'text', x: 60, y: 154, width: 475, height: 36,
      content: 'نورة عبدالله السالم', style: { fontSize: 28, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' }, ...rtl },

    { id: id('has-completed'), type: 'text', x: 60, y: 200, width: 475, height: 18,
      content: 'قد أكملت بنجاح دورة', style: { fontSize: 12, color: '#64748b', textAlign: 'center' }, ...rtl },
    { id: id('course-name'), type: 'text', x: 60, y: 228, width: 475, height: 28,
      content: 'علم البيانات المتقدم والتعلم الآلي', style: { fontSize: 20, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
    { id: id('course-hours'), type: 'text', x: 60, y: 262, width: 475, height: 18,
      content: '40 ساعة تدريبية  ·  18 مايو 2024', style: { fontSize: 11, color: '#64748b', textAlign: 'center' }, ...rtl },

    { id: id('div2'), type: 'rect', x: 60, y: 292, width: 475, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },

    { id: id('desc'), type: 'richtext', x: 80, y: 308, width: 435, height: 80,
      htmlContent: '<div style="text-align:center; direction:rtl"><p>تُمنح هذه الشهادة تقديرًا لإتمام جميع الوحدات والتقييمات والمشاريع التطبيقية المطلوبة بنجاح. وقد أظهرت الحاصلة عليها كفاءة في النمذجة الإحصائية والشبكات العصبية وتقنيات التعلم الآلي التطبيقية.</p></div>',
      ...rtl },

    // Signature blocks swapped: sig1 now on the right (was left), sig2 on the left (was right)
    { id: id('sig1-line'), type: 'rect', x: 355, y: 530, width: 160, height: 1,
      style: { backgroundColor: '#334155', borderWidth: 0 } },
    { id: id('sig1-name'), type: 'text', x: 355, y: 538, width: 160, height: 18,
      content: 'د. سارة المطيري', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
    { id: id('sig1-title'), type: 'text', x: 355, y: 558, width: 160, height: 14,
      content: 'مدربة الدورة', style: { fontSize: 9, color: '#64748b', textAlign: 'center' }, ...rtl },

    { id: id('sig2-line'), type: 'rect', x: 78, y: 530, width: 160, height: 1,
      style: { backgroundColor: '#334155', borderWidth: 0 } },
    { id: id('sig2-name'), type: 'text', x: 78, y: 538, width: 160, height: 18,
      content: 'أ. خالد الحربي', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
    { id: id('sig2-title'), type: 'text', x: 78, y: 558, width: 160, height: 14,
      content: 'المدير الأكاديمي', style: { fontSize: 9, color: '#64748b', textAlign: 'center' }, ...rtl },

    // Credential/QR block moved from the right side to the left
    { id: id('cred-id'), type: 'text', x: 125, y: 600, width: 410, height: 14,
      content: 'رقم الشهادة: LIT-DS-2024-8821  ·  للتحقق: lit.edu/verify', style: { fontSize: 9, color: '#94a3b8', textAlign: 'center' }, ...rtl },
    { id: id('qr'), type: 'qrcode', x: 40, y: 520, width: 65, height: 65,
      qrValue: 'https://lit.edu/verify/LIT-DS-2024-8821' },
    { id: id('qr-lbl'), type: 'text', x: 40, y: 588, width: 65, height: 12,
      content: 'تحقق', style: { fontSize: 7, color: '#94a3b8', textAlign: 'center' }, ...rtl },

    { id: id('seal'), type: 'circle', x: 257, y: 420, width: 80, height: 80,
      style: { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#bfdbfe' } },
    { id: id('seal-txt'), type: 'text', x: 257, y: 452, width: 80, height: 16,
      content: 'ختم\nرسمي', style: { fontSize: 8, color: '#93c5fd', textAlign: 'center' }, ...rtl },
  ];
}

function buildEmployeeOfMonth(id: (k: string) => string): SimpleElement[] {
  return [
    // Gold border
    { id: id('border'), type: 'rect', x: 16, y: 16, width: 563, height: 810,
      style: { backgroundColor: 'transparent', borderWidth: 4, borderColor: '#d97706', borderRadius: 6 } },
    { id: id('border-inner'), type: 'rect', x: 28, y: 28, width: 539, height: 786,
      style: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#fcd34d', borderRadius: 4 } },
    // Dark background accent
    { id: id('top-bg'), type: 'rect', x: 16, y: 16, width: 563, height: 200,
      style: { backgroundColor: '#1c1917', borderWidth: 0 } },

    // Stars + title
    { id: id('stars'), type: 'text', x: 60, y: 48, width: 475, height: 24,
      content: '★  ★  ★', style: { fontSize: 18, color: '#fcd34d', textAlign: 'center' } },
    { id: id('award-title'), type: 'text', x: 60, y: 82, width: 475, height: 32,
      content: 'Employee of the Month', style: { fontSize: 24, color: '#fcd34d', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('month-badge-bg'), type: 'rect', x: 220, y: 122, width: 155, height: 28,
      style: { backgroundColor: '#d97706', borderWidth: 0, borderRadius: 14 } },
    { id: id('month-badge'), type: 'text', x: 220, y: 128, width: 155, height: 18,
      content: 'MAY 2024', style: { fontSize: 12, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('company'), type: 'text', x: 60, y: 163, width: 475, height: 18,
      content: 'STELLAR DYNAMICS GROUP', style: { fontSize: 10, color: '#a8a29e', textAlign: 'center' } },

    // Photo placeholder
    { id: id('photo-border'), type: 'circle', x: 233, y: 228, width: 130, height: 130,
      style: { backgroundColor: '#f5f5f4', borderWidth: 4, borderColor: '#d97706' } },
    { id: id('photo-lbl'), type: 'text', x: 233, y: 282, width: 130, height: 20,
      content: 'Photo', style: { fontSize: 10, color: '#a8a29e', textAlign: 'center' } },

    // Recipient
    { id: id('awarded'), type: 'text', x: 60, y: 376, width: 475, height: 16,
      content: 'Presented to', style: { fontSize: 11, color: '#78716c', textAlign: 'center' } },
    { id: id('name'), type: 'text', x: 60, y: 400, width: 475, height: 34,
      content: 'Marcus D. Williams', style: { fontSize: 26, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('role'), type: 'text', x: 60, y: 438, width: 475, height: 18,
      content: 'Senior Sales Engineer  ·  North-West Region', style: { fontSize: 12, color: '#57534e', textAlign: 'center' } },

    // Reason
    { id: id('reason-div'), type: 'rect', x: 140, y: 466, width: 315, height: 1,
      style: { backgroundColor: '#e7e5e4', borderWidth: 0 } },
    { id: id('reason'), type: 'richtext', x: 80, y: 480, width: 435, height: 56,
      htmlContent: '<p style="text-align:center">In recognition of outstanding performance, exceeding quarterly targets by 47%, and exemplary leadership during the product re-launch campaign. Your dedication inspires the entire team.</p>' },

    // Signatures
    { id: id('sig1-line'), type: 'rect', x: 80, y: 586, width: 160, height: 1,
      style: { backgroundColor: '#d97706', borderWidth: 0 } },
    { id: id('sig1-name'), type: 'text', x: 80, y: 594, width: 160, height: 16,
      content: 'Rachel Kim', style: { fontSize: 11, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig1-title'), type: 'text', x: 80, y: 612, width: 160, height: 14,
      content: 'VP of Sales', style: { fontSize: 9, color: '#78716c', textAlign: 'center' } },
    { id: id('sig2-line'), type: 'rect', x: 355, y: 586, width: 160, height: 1,
      style: { backgroundColor: '#d97706', borderWidth: 0 } },
    { id: id('sig2-name'), type: 'text', x: 355, y: 594, width: 160, height: 16,
      content: 'Daniel Foster', style: { fontSize: 11, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig2-title'), type: 'text', x: 355, y: 612, width: 160, height: 14,
      content: 'CEO & Managing Director', style: { fontSize: 9, color: '#78716c', textAlign: 'center' } },

    // Footer gold band
    { id: id('footer-band'), type: 'rect', x: 16, y: 780, width: 563, height: 46,
      style: { backgroundColor: '#1c1917', borderWidth: 0 } },
    { id: id('footer-txt'), type: 'text', x: 60, y: 797, width: 475, height: 14,
      content: '★  Stellar Dynamics Group  ·  stellar-dynamics.com  ·  Excellence in Everything  ★',
      style: { fontSize: 9, color: '#a8a29e', textAlign: 'center' } },
  ];
}

function buildAcademicExcellence(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#fafaf9', borderWidth: 0 } },
    // Crest area watermark
    { id: id('crest-bg'), type: 'circle', x: 210, y: 90, width: 175, height: 175,
      style: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#e5e7eb' } },
    { id: id('crest-txt'), type: 'text', x: 210, y: 166, width: 175, height: 24,
      content: 'CREST', style: { fontSize: 11, color: '#d1d5db', fontWeight: 'bold', textAlign: 'center' } },
    // Borders
    { id: id('border-out'), type: 'rect', x: 20, y: 20, width: 555, height: 802,
      style: { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#1e3a5f' } },
    { id: id('border-in'), type: 'rect', x: 30, y: 30, width: 535, height: 782,
      style: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#bfdbfe' } },
    // School name
    { id: id('school'), type: 'text', x: 40, y: 46, width: 515, height: 20,
      content: 'WESTFIELD GRAMMAR SCHOOL', style: { fontSize: 13, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('motto'), type: 'text', x: 40, y: 70, width: 515, height: 16,
      content: '"Excellence — Integrity — Service"', style: { fontSize: 10, color: '#64748b', textAlign: 'center' } },
    // Award
    { id: id('award'), type: 'text', x: 40, y: 290, width: 515, height: 28,
      content: 'Award for Academic Excellence', style: { fontSize: 20, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('year'), type: 'text', x: 40, y: 324, width: 515, height: 18,
      content: 'Academic Year 2023–2024', style: { fontSize: 12, color: '#64748b', textAlign: 'center' } },
    { id: id('div1'), type: 'rect', x: 160, y: 350, width: 275, height: 1,
      style: { backgroundColor: '#bfdbfe', borderWidth: 0 } },
    { id: id('presented'), type: 'text', x: 40, y: 366, width: 515, height: 16,
      content: 'Presented to', style: { fontSize: 11, color: '#64748b', textAlign: 'center' } },
    { id: id('name'), type: 'text', x: 40, y: 390, width: 515, height: 34,
      content: 'Sophie A. Beaumont', style: { fontSize: 26, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('year-group'), type: 'text', x: 40, y: 430, width: 515, height: 18,
      content: 'Year 12  ·  Sciences & Mathematics Stream', style: { fontSize: 12, color: '#64748b', textAlign: 'center' } },
    { id: id('gpa'), type: 'text', x: 40, y: 454, width: 515, height: 18,
      content: 'GPA: 4.0 / 4.0  ·  Rank: 1st in Year', style: { fontSize: 12, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'center' } },
    // Sig block
    { id: id('sig1-line'), type: 'rect', x: 80, y: 554, width: 160, height: 1,
      style: { backgroundColor: '#334155', borderWidth: 0 } },
    { id: id('sig1-name'), type: 'text', x: 80, y: 562, width: 160, height: 16,
      content: 'Dr. Robert Ellis', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig1-title'), type: 'text', x: 80, y: 580, width: 160, height: 14,
      content: 'Headmaster', style: { fontSize: 9, color: '#64748b', textAlign: 'center' } },
    { id: id('sig2-line'), type: 'rect', x: 357, y: 554, width: 160, height: 1,
      style: { backgroundColor: '#334155', borderWidth: 0 } },
    { id: id('sig2-name'), type: 'text', x: 357, y: 562, width: 160, height: 16,
      content: 'Ms. Claire Foster', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig2-title'), type: 'text', x: 357, y: 580, width: 160, height: 14,
      content: 'Class Teacher', style: { fontSize: 9, color: '#64748b', textAlign: 'center' } },
    { id: id('date'), type: 'text', x: 40, y: 616, width: 515, height: 16,
      content: '18 May 2024', style: { fontSize: 10, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildSportsCertificate(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('accent-top'), type: 'rect', x: 0, y: 0, width: 595, height: 8,
      style: { backgroundColor: '#eab308', borderWidth: 0 } },
    { id: id('accent-bot'), type: 'rect', x: 0, y: 834, width: 595, height: 8,
      style: { backgroundColor: '#eab308', borderWidth: 0 } },
    { id: id('border'), type: 'rect', x: 20, y: 20, width: 555, height: 802,
      style: { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#eab308' } },
    { id: id('org'), type: 'text', x: 40, y: 42, width: 515, height: 18,
      content: 'NATIONAL ATHLETICS FEDERATION', style: { fontSize: 11, color: '#eab308', fontWeight: 'bold', textAlign: 'center' } },
    // Photo placeholder
    { id: id('photo-border'), type: 'circle', x: 233, y: 76, width: 130, height: 130,
      style: { backgroundColor: '#1e293b', borderWidth: 3, borderColor: '#eab308' } },
    { id: id('photo-lbl'), type: 'text', x: 233, y: 130, width: 130, height: 18,
      content: 'Athlete Photo', style: { fontSize: 9, color: '#475569', textAlign: 'center' } },
    // Medal badge
    { id: id('medal-bg'), type: 'circle', x: 460, y: 76, width: 94, height: 94,
      style: { backgroundColor: '#eab308', borderWidth: 3, borderColor: '#ca8a04' } },
    { id: id('medal-pos'), type: 'text', x: 460, y: 104, width: 94, height: 34,
      content: '1st', style: { fontSize: 28, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('medal-lbl'), type: 'text', x: 460, y: 146, width: 94, height: 14,
      content: 'PLACE', style: { fontSize: 9, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },
    // Title
    { id: id('cert-title'), type: 'text', x: 40, y: 228, width: 515, height: 28,
      content: 'Certificate of Achievement', style: { fontSize: 20, color: '#eab308', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('awarded'), type: 'text', x: 40, y: 264, width: 515, height: 16,
      content: 'Awarded to', style: { fontSize: 11, color: '#94a3b8', textAlign: 'center' } },
    { id: id('name'), type: 'text', x: 40, y: 288, width: 515, height: 34,
      content: 'Tyler J. Nakamura', style: { fontSize: 26, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('club'), type: 'text', x: 40, y: 328, width: 515, height: 18,
      content: 'Springfield Athletic Club  ·  Under-21 Division', style: { fontSize: 12, color: '#94a3b8', textAlign: 'center' } },
    { id: id('div1'), type: 'rect', x: 140, y: 356, width: 315, height: 1,
      style: { backgroundColor: '#334155', borderWidth: 0 } },
    { id: id('event'), type: 'text', x: 40, y: 372, width: 515, height: 22,
      content: '200m Sprint — State Championships 2024', style: { fontSize: 16, color: '#eab308', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('time'), type: 'text', x: 40, y: 400, width: 515, height: 18,
      content: 'Time: 20.84 s  ·  Personal Best  ·  18 May 2024', style: { fontSize: 12, color: '#94a3b8', textAlign: 'center' } },
    { id: id('venue'), type: 'text', x: 40, y: 424, width: 515, height: 16,
      content: 'Springfield Regional Stadium', style: { fontSize: 11, color: '#64748b', textAlign: 'center' } },
    // Sig
    { id: id('sig1-line'), type: 'rect', x: 80, y: 536, width: 160, height: 1,
      style: { backgroundColor: '#eab308', borderWidth: 0 } },
    { id: id('sig1-name'), type: 'text', x: 80, y: 544, width: 160, height: 16,
      content: 'Coach Brian Hall', style: { fontSize: 10, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig1-title'), type: 'text', x: 80, y: 562, width: 160, height: 14,
      content: 'Head Coach', style: { fontSize: 9, color: '#94a3b8', textAlign: 'center' } },
    { id: id('sig2-line'), type: 'rect', x: 357, y: 536, width: 160, height: 1,
      style: { backgroundColor: '#eab308', borderWidth: 0 } },
    { id: id('sig2-name'), type: 'text', x: 357, y: 544, width: 160, height: 16,
      content: 'Pres. Laura Vance', style: { fontSize: 10, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig2-title'), type: 'text', x: 357, y: 562, width: 160, height: 14,
      content: 'Club President', style: { fontSize: 9, color: '#94a3b8', textAlign: 'center' } },
    { id: id('club-logo'), type: 'text', x: 40, y: 600, width: 515, height: 14,
      content: '★  Springfield Athletic Club  ·  Founded 1968  ·  springfieldac.org  ★',
      style: { fontSize: 9, color: '#475569', textAlign: 'center' } },
  ];
}

function buildVolunteerCertificate(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('border'), type: 'rect', x: 16, y: 16, width: 563, height: 810,
      style: { backgroundColor: 'transparent', borderWidth: 3, borderColor: '#16a34a' } },
    { id: id('border-in'), type: 'rect', x: 26, y: 26, width: 543, height: 790,
      style: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#86efac' } },
    { id: id('top-band'), type: 'rect', x: 16, y: 16, width: 563, height: 100,
      style: { backgroundColor: '#14532d', borderWidth: 0 } },
    { id: id('org'), type: 'text', x: 40, y: 38, width: 515, height: 20,
      content: 'COMMUNITY ROOTS FOUNDATION', style: { fontSize: 13, color: '#86efac', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('heart'), type: 'text', x: 40, y: 64, width: 515, height: 28,
      content: '♥  VOLUNTEER APPRECIATION CERTIFICATE  ♥',
      style: { fontSize: 14, color: '#4ade80', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('presented'), type: 'text', x: 40, y: 148, width: 515, height: 16,
      content: 'With gratitude, this certificate is awarded to', style: { fontSize: 11, color: '#6b7280', textAlign: 'center' } },
    { id: id('name'), type: 'text', x: 40, y: 174, width: 515, height: 34,
      content: 'Priya Radhakrishnan', style: { fontSize: 26, color: '#14532d', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('div1'), type: 'rect', x: 140, y: 216, width: 315, height: 1,
      style: { backgroundColor: '#86efac', borderWidth: 0 } },
    // Hours badge
    { id: id('hours-bg'), type: 'rect', x: 210, y: 232, width: 175, height: 60,
      style: { backgroundColor: '#16a34a', borderWidth: 0, borderRadius: 8 } },
    { id: id('hours-val'), type: 'text', x: 210, y: 242, width: 175, height: 30,
      content: '240 hours', style: { fontSize: 22, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('hours-lbl'), type: 'text', x: 210, y: 274, width: 175, height: 14,
      content: 'of volunteer service', style: { fontSize: 9, color: '#bbf7d0', textAlign: 'center' } },
    { id: id('period'), type: 'text', x: 40, y: 308, width: 515, height: 16,
      content: 'January – May 2024', style: { fontSize: 11, color: '#6b7280', textAlign: 'center' } },
    { id: id('cause'), type: 'text', x: 40, y: 330, width: 515, height: 18,
      content: 'Urban Gardens & Food-Bank Distribution Programme', style: { fontSize: 13, color: '#14532d', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('desc'), type: 'richtext', x: 80, y: 360, width: 435, height: 60,
      htmlContent: '<p style="text-align:center">For exceptional commitment and tireless dedication to feeding our community. Your compassion and hard work have directly impacted over 1,200 families across the city.</p>' },
    // Sig
    { id: id('sig-line'), type: 'rect', x: 200, y: 476, width: 195, height: 1,
      style: { backgroundColor: '#16a34a', borderWidth: 0 } },
    { id: id('sig-name'), type: 'text', x: 200, y: 484, width: 195, height: 16,
      content: 'Maria Santos', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig-title'), type: 'text', x: 200, y: 502, width: 195, height: 14,
      content: 'Executive Director', style: { fontSize: 9, color: '#6b7280', textAlign: 'center' } },
    { id: id('date'), type: 'text', x: 40, y: 536, width: 515, height: 14,
      content: '18 May 2024  ·  communityroots.org', style: { fontSize: 9, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildTrainingCertificate(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('border'), type: 'rect', x: 16, y: 16, width: 563, height: 810,
      style: { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#374151' } },
    { id: id('top-band'), type: 'rect', x: 16, y: 16, width: 563, height: 96,
      style: { backgroundColor: '#111827', borderWidth: 0 } },
    { id: id('org'), type: 'text', x: 40, y: 34, width: 515, height: 18,
      content: 'SAFEGUARD TRAINING AUTHORITY', style: { fontSize: 12, color: '#f9fafb', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('acc'), type: 'text', x: 40, y: 56, width: 515, height: 14,
      content: 'Accredited by the National Safety Council · ISO 45001 Aligned', style: { fontSize: 9, color: '#9ca3af', textAlign: 'center' } },
    { id: id('cert-type'), type: 'text', x: 40, y: 76, width: 515, height: 16,
      content: 'CERTIFICATE OF TRAINING COMPLETION', style: { fontSize: 10, color: '#6ee7b7', fontWeight: 'bold', textAlign: 'center' } },
    // Details
    { id: id('presented'), type: 'text', x: 40, y: 138, width: 515, height: 16,
      content: 'This is to certify that', style: { fontSize: 11, color: '#6b7280', textAlign: 'center' } },
    { id: id('name'), type: 'text', x: 40, y: 164, width: 515, height: 32,
      content: 'David O\'Brien', style: { fontSize: 24, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('employer'), type: 'text', x: 40, y: 202, width: 515, height: 16,
      content: 'Senior Site Supervisor — BuildRight Construction Ltd', style: { fontSize: 11, color: '#6b7280', textAlign: 'center' } },
    { id: id('div1'), type: 'rect', x: 100, y: 228, width: 395, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('course'), type: 'text', x: 40, y: 244, width: 515, height: 22,
      content: 'Working at Heights — Level 3 Certification', style: { fontSize: 16, color: '#111827', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('standard'), type: 'text', x: 40, y: 272, width: 515, height: 16,
      content: 'AS/NZS 1891.4 · OSHA 1926.503 · Duration: 16 hours', style: { fontSize: 10, color: '#6b7280', textAlign: 'center' } },
    // Cert details
    { id: id('details-bg'), type: 'rect', x: 80, y: 306, width: 435, height: 100,
      style: { backgroundColor: '#f9fafb', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 6 } },
    { id: id('details-d'), type: 'richtext', x: 96, y: 318, width: 400, height: 78,
      htmlContent: '<p><strong>Certification ID:</strong> STA-WAH3-2024-08821</p><p><strong>Issued:</strong> 18 May 2024  ·  <strong>Expires:</strong> 18 May 2026</p><p><strong>Assessment result:</strong> PASS (Score: 94/100)</p><p><strong>Verify at:</strong> safeguardta.com/verify · QR code →</p>' },
    { id: id('qr'), type: 'qrcode', x: 482, y: 314, width: 68, height: 68,
      qrValue: 'https://safeguardta.com/verify/STA-WAH3-2024-08821' },
    // Sig block
    { id: id('sig1-line'), type: 'rect', x: 80, y: 484, width: 160, height: 1,
      style: { backgroundColor: '#374151', borderWidth: 0 } },
    { id: id('sig1-name'), type: 'text', x: 80, y: 492, width: 160, height: 16,
      content: 'Tom Hargreaves', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig1-title'), type: 'text', x: 80, y: 510, width: 160, height: 14,
      content: 'Lead Trainer', style: { fontSize: 9, color: '#6b7280', textAlign: 'center' } },
    { id: id('sig2-line'), type: 'rect', x: 357, y: 484, width: 160, height: 1,
      style: { backgroundColor: '#374151', borderWidth: 0 } },
    { id: id('sig2-name'), type: 'text', x: 357, y: 492, width: 160, height: 16,
      content: 'Alicia Vargas', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig2-title'), type: 'text', x: 357, y: 510, width: 160, height: 14,
      content: 'Certification Officer', style: { fontSize: 9, color: '#6b7280', textAlign: 'center' } },
    { id: id('warning'), type: 'text', x: 40, y: 550, width: 515, height: 14,
      content: 'This certificate is only valid when accompanied by photographic ID. Report lost certificates immediately.',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

function buildKidsCertificate(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#fefce8', borderWidth: 0 } },
    // Coloured top banner
    { id: id('top-band'), type: 'rect', x: 0, y: 0, width: 595, height: 120,
      style: { backgroundColor: '#7c3aed', borderWidth: 0 } },
    { id: id('star1'), type: 'text', x: 20, y: 30, width: 60, height: 60,
      content: '⭐', style: { fontSize: 48, textAlign: 'center' } },
    { id: id('star2'), type: 'text', x: 515, y: 30, width: 60, height: 60,
      content: '🏆', style: { fontSize: 48, textAlign: 'center' } },
    { id: id('title-top'), type: 'text', x: 80, y: 34, width: 435, height: 34,
      content: 'WELL DONE!', style: { fontSize: 28, color: '#fde68a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('subtitle'), type: 'text', x: 80, y: 74, width: 435, height: 20,
      content: 'Certificate of Achievement', style: { fontSize: 14, color: '#ddd6fe', textAlign: 'center' } },
    // Wavy coloured border strip
    { id: id('strip-l'), type: 'rect', x: 0, y: 120, width: 20, height: 722,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('strip-r'), type: 'rect', x: 575, y: 120, width: 20, height: 722,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    // Content
    { id: id('awarded'), type: 'text', x: 40, y: 152, width: 515, height: 20,
      content: 'This certificate is proudly awarded to', style: { fontSize: 13, color: '#7c3aed', textAlign: 'center' } },
    { id: id('name'), type: 'text', x: 40, y: 184, width: 515, height: 40,
      content: 'Lily-Rose Andersen', style: { fontSize: 30, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('age'), type: 'text', x: 40, y: 230, width: 515, height: 18,
      content: 'Age 8  ·  Sunflower Class', style: { fontSize: 12, color: '#78716c', textAlign: 'center' } },
    // Trophy area
    { id: id('trophy'), type: 'text', x: 220, y: 262, width: 155, height: 80,
      content: '🌟', style: { fontSize: 72, textAlign: 'center' } },
    { id: id('for-lbl'), type: 'text', x: 40, y: 356, width: 515, height: 18,
      content: 'for completing', style: { fontSize: 13, color: '#78716c', textAlign: 'center' } },
    { id: id('activity'), type: 'text', x: 40, y: 382, width: 515, height: 28,
      content: 'Junior Coding Camp — Level 1', style: { fontSize: 20, color: '#7c3aed', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('desc'), type: 'text', x: 80, y: 418, width: 435, height: 18,
      content: 'and building her very first app with Scratch!', style: { fontSize: 12, color: '#57534e', textAlign: 'center' } },
    // Date
    { id: id('date-bg'), type: 'rect', x: 210, y: 448, width: 175, height: 32,
      style: { backgroundColor: '#f59e0b', borderWidth: 0, borderRadius: 16 } },
    { id: id('date'), type: 'text', x: 210, y: 456, width: 175, height: 16,
      content: '18 May 2024', style: { fontSize: 11, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },
    // Sig
    { id: id('sig-line'), type: 'rect', x: 200, y: 528, width: 195, height: 1,
      style: { backgroundColor: '#7c3aed', borderWidth: 0 } },
    { id: id('sig-name'), type: 'text', x: 200, y: 536, width: 195, height: 16,
      content: 'Ms. Jenny Park', style: { fontSize: 11, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig-title'), type: 'text', x: 200, y: 554, width: 195, height: 14,
      content: 'Camp Director', style: { fontSize: 9, color: '#78716c', textAlign: 'center' } },
    // Bottom band
    { id: id('bot-band'), type: 'rect', x: 0, y: 796, width: 595, height: 46,
      style: { backgroundColor: '#7c3aed', borderWidth: 0 } },
    { id: id('bot-txt'), type: 'text', x: 40, y: 812, width: 515, height: 16,
      content: '⭐ You did it! Keep learning, keep growing! ⭐',
      style: { fontSize: 11, color: '#ddd6fe', textAlign: 'center' } },
  ];
}

function buildWorkshopCertificate(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f8fafc', borderWidth: 0 } },
    { id: id('accent-left'), type: 'rect', x: 0, y: 0, width: 6, height: 842,
      style: { backgroundColor: '#0891b2', borderWidth: 0 } },
    { id: id('border'), type: 'rect', x: 20, y: 20, width: 555, height: 802,
      style: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#e2e8f0' } },
    { id: id('org'), type: 'text', x: 40, y: 48, width: 515, height: 18,
      content: 'INNOVATE LEARNING CENTRE', style: { fontSize: 11, color: '#0891b2', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('title'), type: 'text', x: 40, y: 76, width: 515, height: 26,
      content: 'Certificate of Participation', style: { fontSize: 20, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('div1'), type: 'rect', x: 180, y: 110, width: 235, height: 2,
      style: { backgroundColor: '#0891b2', borderWidth: 0 } },
    { id: id('presented'), type: 'text', x: 40, y: 128, width: 515, height: 16,
      content: 'This certificate is proudly presented to', style: { fontSize: 11, color: '#64748b', textAlign: 'center' } },
    { id: id('name'), type: 'text', x: 40, y: 154, width: 515, height: 32,
      content: 'Farrukh Tashkentov', style: { fontSize: 24, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('div2'), type: 'rect', x: 140, y: 194, width: 315, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('participation'), type: 'text', x: 40, y: 210, width: 515, height: 16,
      content: 'for actively participating in the workshop', style: { fontSize: 11, color: '#64748b', textAlign: 'center' } },
    { id: id('workshop-name'), type: 'text', x: 40, y: 236, width: 515, height: 26,
      content: 'Design Thinking for Innovation', style: { fontSize: 20, color: '#0891b2', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('details'), type: 'richtext', x: 80, y: 274, width: 435, height: 56,
      htmlContent: '<p style="text-align:center">Facilitated by <strong>Elena Vogt</strong>  ·  6 hours  ·  18 May 2024</p><p style="text-align:center">The Barlow Centre, Room 3B, London</p>' },
    { id: id('topics-bg'), type: 'rect', x: 80, y: 344, width: 435, height: 90,
      style: { backgroundColor: '#f0f9ff', borderWidth: 1, borderColor: '#bae6fd', borderRadius: 6 } },
    { id: id('topics-lbl'), type: 'text', x: 96, y: 354, width: 400, height: 14,
      content: 'TOPICS COVERED', style: { fontSize: 8, color: '#0891b2', fontWeight: 'bold' } },
    { id: id('topics-d'), type: 'richtext', x: 96, y: 372, width: 400, height: 54,
      htmlContent: '<p>Empathy mapping  ·  Problem definition  ·  Ideation techniques  ·  Rapid prototyping  ·  User testing fundamentals</p>' },
    // Sig
    { id: id('sig-line'), type: 'rect', x: 200, y: 496, width: 195, height: 1,
      style: { backgroundColor: '#0891b2', borderWidth: 0 } },
    { id: id('sig-name'), type: 'text', x: 200, y: 504, width: 195, height: 16,
      content: 'Elena Vogt', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig-title'), type: 'text', x: 200, y: 522, width: 195, height: 14,
      content: 'Facilitator & Learning Designer', style: { fontSize: 9, color: '#64748b', textAlign: 'center' } },
    { id: id('date'), type: 'text', x: 40, y: 558, width: 515, height: 14,
      content: '18 May 2024  ·  innovatelearning.co.uk', style: { fontSize: 9, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildSalesCertificate(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#0c0a09', borderWidth: 0 } },
    { id: id('gold-top'), type: 'rect', x: 0, y: 0, width: 595, height: 6,
      style: { backgroundColor: '#ca8a04', borderWidth: 0 } },
    { id: id('gold-bot'), type: 'rect', x: 0, y: 836, width: 595, height: 6,
      style: { backgroundColor: '#ca8a04', borderWidth: 0 } },
    { id: id('border'), type: 'rect', x: 20, y: 20, width: 555, height: 802,
      style: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#ca8a04' } },
    { id: id('org'), type: 'text', x: 40, y: 46, width: 515, height: 16,
      content: 'APEX REVENUE GROUP', style: { fontSize: 12, color: '#ca8a04', fontWeight: 'bold', textAlign: 'center' } },
    // Trophy icon
    { id: id('trophy'), type: 'text', x: 237, y: 78, width: 120, height: 80,
      content: '🏆', style: { fontSize: 72, textAlign: 'center' } },
    { id: id('title'), type: 'text', x: 40, y: 172, width: 515, height: 28,
      content: 'Sales Achievement Award', style: { fontSize: 22, color: '#fde68a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('awarded'), type: 'text', x: 40, y: 210, width: 515, height: 16,
      content: 'Presented to', style: { fontSize: 11, color: '#a8a29e', textAlign: 'center' } },
    { id: id('name'), type: 'text', x: 40, y: 236, width: 515, height: 34,
      content: 'Christine J. Nakagawa', style: { fontSize: 26, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('role'), type: 'text', x: 40, y: 276, width: 515, height: 18,
      content: 'Enterprise Account Executive  ·  APAC Region', style: { fontSize: 12, color: '#a8a29e', textAlign: 'center' } },
    // Milestone
    { id: id('mile-bg'), type: 'rect', x: 120, y: 308, width: 355, height: 84,
      style: { backgroundColor: '#ca8a04', borderWidth: 0, borderRadius: 8 } },
    { id: id('mile-lbl'), type: 'text', x: 120, y: 318, width: 355, height: 14,
      content: 'REVENUE MILESTONE ACHIEVED', style: { fontSize: 9, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('mile-val'), type: 'text', x: 120, y: 338, width: 355, height: 34,
      content: '$1,000,000', style: { fontSize: 28, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('mile-period'), type: 'text', x: 120, y: 374, width: 355, height: 16,
      content: 'Q1 2024  ·  147% of Target', style: { fontSize: 11, color: '#78350f', textAlign: 'center' } },
    { id: id('rank-bg'), type: 'rect', x: 220, y: 408, width: 155, height: 30,
      style: { backgroundColor: '#1c1917', borderWidth: 1, borderColor: '#ca8a04', borderRadius: 4 } },
    { id: id('rank'), type: 'text', x: 220, y: 416, width: 155, height: 16,
      content: '#1 — APAC Leaderboard', style: { fontSize: 10, color: '#fde68a', fontWeight: 'bold', textAlign: 'center' } },
    // Sig
    { id: id('sig1-line'), type: 'rect', x: 80, y: 514, width: 160, height: 1,
      style: { backgroundColor: '#ca8a04', borderWidth: 0 } },
    { id: id('sig1-name'), type: 'text', x: 80, y: 522, width: 160, height: 16,
      content: 'Monica Ellis', style: { fontSize: 10, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig1-title'), type: 'text', x: 80, y: 540, width: 160, height: 14,
      content: 'VP Sales — APAC', style: { fontSize: 9, color: '#a8a29e', textAlign: 'center' } },
    { id: id('sig2-line'), type: 'rect', x: 357, y: 514, width: 160, height: 1,
      style: { backgroundColor: '#ca8a04', borderWidth: 0 } },
    { id: id('sig2-name'), type: 'text', x: 357, y: 522, width: 160, height: 16,
      content: 'Grant Holloway', style: { fontSize: 10, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sig2-title'), type: 'text', x: 357, y: 540, width: 160, height: 14,
      content: 'Chief Executive Officer', style: { fontSize: 9, color: '#a8a29e', textAlign: 'center' } },
    { id: id('date'), type: 'text', x: 40, y: 576, width: 515, height: 14,
      content: 'Q1 2024 Awards Night  ·  18 May 2024  ·  apexrevenue.com',
      style: { fontSize: 9, color: '#57534e', textAlign: 'center' } },
  ];
}


function buildFreelancerInvoice(id: (key: string) => string): SimpleElement[] {
  return [
    // ── Header bar ──────────────────────────────────────────────
    {
      id: id('header-bg'),
      type: 'rect',
      x: 0, y: 0, width: 595, height: 100,
      style: { backgroundColor: '#1e293b', borderWidth: 0 },
    },
    {
      id: id('title'),
      type: 'text',
      x: 40, y: 28, width: 200, height: 44,
      content: 'INVOICE',
      style: { fontSize: 32, color: '#ffffff', fontWeight: 'bold' },
    },
    {
      id: id('inv-num'),
      type: 'text',
      x: 360, y: 32, width: 195, height: 20,
      content: '#INV-2024-001',
      style: { fontSize: 12, color: '#94a3b8', textAlign: 'right' },
    },
    {
      id: id('inv-date'),
      type: 'text',
      x: 360, y: 56, width: 195, height: 18,
      content: 'Date: 18 May 2024',
      style: { fontSize: 11, color: '#94a3b8', textAlign: 'right' },
    },
    {
      id: id('inv-due'),
      type: 'text',
      x: 360, y: 76, width: 195, height: 18,
      content: 'Due: 17 June 2024',
      style: { fontSize: 11, color: '#64748b', textAlign: 'right' },
    },

    // ── FROM section ─────────────────────────────────────────────
    {
      id: id('from-label'),
      type: 'text',
      x: 40, y: 120, width: 80, height: 16,
      content: 'FROM',
      style: { fontSize: 9, color: '#9ca3af', fontWeight: 'bold' },
    },
    {
      id: id('from-name'),
      type: 'text',
      x: 40, y: 140, width: 220, height: 24,
      content: 'Jane Doe',
      style: { fontSize: 14, color: '#0f172a', fontWeight: 'bold' },
    },
    {
      id: id('from-detail'),
      type: 'richtext',
      x: 40, y: 166, width: 220, height: 70,
      htmlContent: '<p>jane@freelancer.dev</p><p>+1 555 123 4567</p><p>New York, NY 10001, USA</p>',
    },

    // ── BILL TO section ──────────────────────────────────────────
    {
      id: id('to-label'),
      type: 'text',
      x: 340, y: 120, width: 80, height: 16,
      content: 'BILL TO',
      style: { fontSize: 9, color: '#9ca3af', fontWeight: 'bold' },
    },
    {
      id: id('to-name'),
      type: 'text',
      x: 340, y: 140, width: 215, height: 24,
      content: 'Acme Corp',
      style: { fontSize: 14, color: '#0f172a', fontWeight: 'bold' },
    },
    {
      id: id('to-detail'),
      type: 'richtext',
      x: 340, y: 166, width: 215, height: 70,
      htmlContent: '<p>billing@acmecorp.com</p><p>123 Business Ave</p><p>San Francisco, CA 94102, USA</p>',
    },

    // ── Divider ──────────────────────────────────────────────────
    {
      id: id('divider-1'),
      type: 'rect',
      x: 40, y: 246, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 },
    },

    // ── Line items table ─────────────────────────────────────────
    {
      id: id('table'),
      type: 'table',
      x: 40, y: 260, width: 515, height: 196,
      style: {
        rows: 5,
        columns: 4,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        cellPadding: 9,
      },
      headerRow: true,
      headerBgColor: '#f1f5f9',
      zebraEnabled: true,
      zebraColor: '#f8fafc',
      columnWidths: [240, 65, 95, 115],
      columnAlignments: ['left', 'center', 'right', 'right'],
      cellData: [
        ['DESCRIPTION', 'HOURS', 'RATE', 'AMOUNT'],
        ['Project Planning & Requirements', '4 h', '$150 / h', '$600.00'],
        ['UI / UX Design', '8 h', '$150 / h', '$1,200.00'],
        ['Frontend Development', '16 h', '$150 / h', '$2,400.00'],
        ['Code Review & Testing', '2 h', '$150 / h', '$300.00'],
      ],
    },

    // ── Totals ───────────────────────────────────────────────────
    {
      id: id('subtotal-label'),
      type: 'text',
      x: 350, y: 476, width: 110, height: 20,
      content: 'Subtotal (30 h)',
      style: { fontSize: 11, color: '#6b7280' },
    },
    {
      id: id('subtotal-val'),
      type: 'text',
      x: 470, y: 476, width: 85, height: 20,
      content: '$4,500.00',
      style: { fontSize: 11, color: '#0f172a', textAlign: 'right' },
    },
    {
      id: id('tax-label'),
      type: 'text',
      x: 350, y: 500, width: 110, height: 20,
      content: 'Tax (10%)',
      style: { fontSize: 11, color: '#6b7280' },
    },
    {
      id: id('tax-val'),
      type: 'text',
      x: 470, y: 500, width: 85, height: 20,
      content: '$450.00',
      style: { fontSize: 11, color: '#0f172a', textAlign: 'right' },
    },
    {
      id: id('divider-2'),
      type: 'rect',
      x: 350, y: 526, width: 205, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 },
    },
    {
      id: id('total-bg'),
      type: 'rect',
      x: 350, y: 534, width: 205, height: 44,
      style: { backgroundColor: '#1e293b', borderWidth: 0, borderRadius: 6 },
    },
    {
      id: id('total-label'),
      type: 'text',
      x: 362, y: 541, width: 85, height: 14,
      content: 'TOTAL DUE',
      style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold' },
    },
    {
      id: id('total-val'),
      type: 'text',
      x: 362, y: 541, width: 181, height: 24,
      content: '$4,950.00',
      style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' },
    },

    // ── Payment details ──────────────────────────────────────────
    {
      id: id('divider-3'),
      type: 'rect',
      x: 40, y: 600, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 },
    },
    {
      id: id('bank-label'),
      type: 'text',
      x: 40, y: 616, width: 200, height: 16,
      content: 'PAYMENT DETAILS',
      style: { fontSize: 9, color: '#9ca3af', fontWeight: 'bold' },
    },
    {
      id: id('bank-bg'),
      type: 'rect',
      x: 40, y: 638, width: 515, height: 108,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 6 },
    },
    {
      id: id('bank-detail'),
      type: 'richtext',
      x: 56, y: 648, width: 480, height: 88,
      htmlContent: '<p><strong>Bank:</strong> First National Bank</p><p><strong>Account name:</strong> Jane Doe</p><p><strong>Account number:</strong> 000123456789</p><p><strong>Routing number:</strong> 021000021</p><p><strong>Payment reference:</strong> INV-2024-001</p>',
    },

    // ── Footer ───────────────────────────────────────────────────
    {
      id: id('footer-line'),
      type: 'rect',
      x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 },
    },
    {
      id: id('footer-text'),
      type: 'text',
      x: 40, y: 812, width: 515, height: 18,
      content: 'Thank you for your business · Payment due within 30 days · Late payments subject to 1.5% monthly interest',
      style: { fontSize: 9, color: '#9ca3af', textAlign: 'center' },
    },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Invoice — genuine RTL: layout mirrored from buildFreelancerInvoice
// (x' = 595 - x - width per element), every text element carries real
// language/textDirection fields (not just style.textAlign), and the line-item
// table's column order is reversed so it visually reads right-to-left too
// (the table/richtext renderers don't consume textDirection themselves, so
// their RTL appearance comes from mirrored positions + right-aligned content
// instead).
// ─────────────────────────────────────────────────────────────
function buildArabicInvoice(id: (key: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    // ── Header bar ──────────────────────────────────────────────
    {
      id: id('header-bg'),
      type: 'rect',
      x: 0, y: 0, width: 595, height: 100,
      style: { backgroundColor: '#1e293b', borderWidth: 0 },
    },
    {
      id: id('title'),
      type: 'text',
      x: 355, y: 28, width: 200, height: 44,
      content: 'فاتورة',
      style: { fontSize: 32, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' },
      ...rtl,
    },
    {
      id: id('inv-num'),
      type: 'text',
      x: 40, y: 32, width: 195, height: 20,
      content: 'رقم الفاتورة: INV-2024-001',
      style: { fontSize: 12, color: '#94a3b8', textAlign: 'right' },
      ...rtl,
    },
    {
      id: id('inv-date'),
      type: 'text',
      x: 40, y: 56, width: 195, height: 18,
      content: 'التاريخ: 18 مايو 2024',
      style: { fontSize: 11, color: '#94a3b8', textAlign: 'right' },
      ...rtl,
    },
    {
      id: id('inv-due'),
      type: 'text',
      x: 40, y: 76, width: 195, height: 18,
      content: 'تاريخ الاستحقاق: 17 يونيو 2024',
      style: { fontSize: 11, color: '#64748b', textAlign: 'right' },
      ...rtl,
    },

    // ── FROM section (mirrored to the right side) ────────────────
    {
      id: id('from-label'),
      type: 'text',
      x: 475, y: 120, width: 80, height: 16,
      content: 'من',
      style: { fontSize: 9, color: '#9ca3af', fontWeight: 'bold', textAlign: 'right' },
      ...rtl,
    },
    {
      id: id('from-name'),
      type: 'text',
      x: 335, y: 140, width: 220, height: 24,
      content: 'شركة الأفق للاستشارات',
      style: { fontSize: 14, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' },
      ...rtl,
    },
    {
      id: id('from-detail'),
      type: 'richtext',
      x: 335, y: 166, width: 220, height: 70,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>info@alofoq-consulting.com</p><p>+966 11 234 5678</p><p>الرياض، المملكة العربية السعودية</p></div>',
      ...rtl,
    },

    // ── BILL TO section (mirrored to the left side) ───────────────
    {
      id: id('to-label'),
      type: 'text',
      x: 175, y: 120, width: 80, height: 16,
      content: 'إلى',
      style: { fontSize: 9, color: '#9ca3af', fontWeight: 'bold', textAlign: 'right' },
      ...rtl,
    },
    {
      id: id('to-name'),
      type: 'text',
      x: 40, y: 140, width: 215, height: 24,
      content: 'مؤسسة النخبة التجارية',
      style: { fontSize: 14, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' },
      ...rtl,
    },
    {
      id: id('to-detail'),
      type: 'richtext',
      x: 40, y: 166, width: 215, height: 70,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>billing@alnukhba-trading.com</p><p>شارع الملك فهد</p><p>جدة 21589، المملكة العربية السعودية</p></div>',
      ...rtl,
    },

    // ── Divider ──────────────────────────────────────────────────
    {
      id: id('divider-1'),
      type: 'rect',
      x: 40, y: 246, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 },
    },

    // ── Line items table — column order reversed (amount first in
    //    the array so it renders in the visually-leftmost column,
    //    description last so it renders rightmost) ─────────────────
    {
      id: id('table'),
      type: 'table',
      x: 40, y: 260, width: 515, height: 196,
      style: {
        rows: 5,
        columns: 4,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        cellPadding: 9,
      },
      headerRow: true,
      headerBgColor: '#f1f5f9',
      zebraEnabled: true,
      zebraColor: '#f8fafc',
      columnWidths: [115, 95, 65, 240],
      columnAlignments: ['right', 'right', 'right', 'right'],
      cellData: [
        ['المبلغ', 'السعر', 'الساعات', 'الوصف'],
        ['600.00 ر.س', '150 ر.س / ساعة', '4 ساعات', 'تخطيط المشروع وتحديد المتطلبات'],
        ['1,200.00 ر.س', '150 ر.س / ساعة', '8 ساعات', 'تصميم واجهة وتجربة المستخدم'],
        ['2,400.00 ر.س', '150 ر.س / ساعة', '16 ساعة', 'تطوير الواجهة الأمامية'],
        ['300.00 ر.س', '150 ر.س / ساعة', '2 ساعة', 'مراجعة الكود والاختبار'],
      ],
      ...rtl,
    },

    // ── Totals (mirrored to the left side) ────────────────────────
    {
      id: id('subtotal-label'),
      type: 'text',
      x: 135, y: 476, width: 110, height: 20,
      content: 'المجموع الفرعي (30 ساعة)',
      style: { fontSize: 11, color: '#6b7280', textAlign: 'right' },
      ...rtl,
    },
    {
      id: id('subtotal-val'),
      type: 'text',
      x: 40, y: 476, width: 85, height: 20,
      content: '4,500.00 ر.س',
      style: { fontSize: 11, color: '#0f172a', textAlign: 'right' },
      ...rtl,
    },
    {
      id: id('tax-label'),
      type: 'text',
      x: 135, y: 500, width: 110, height: 20,
      content: 'الضريبة (10%)',
      style: { fontSize: 11, color: '#6b7280', textAlign: 'right' },
      ...rtl,
    },
    {
      id: id('tax-val'),
      type: 'text',
      x: 40, y: 500, width: 85, height: 20,
      content: '450.00 ر.س',
      style: { fontSize: 11, color: '#0f172a', textAlign: 'right' },
      ...rtl,
    },
    {
      id: id('divider-2'),
      type: 'rect',
      x: 40, y: 526, width: 205, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 },
    },
    {
      id: id('total-bg'),
      type: 'rect',
      x: 40, y: 534, width: 205, height: 50,
      style: { backgroundColor: '#1e293b', borderWidth: 0, borderRadius: 6 },
    },
    {
      id: id('total-label'),
      type: 'text',
      x: 52, y: 542, width: 181, height: 14,
      content: 'الإجمالي المستحق',
      style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold', textAlign: 'right' },
      ...rtl,
    },
    {
      id: id('total-val'),
      type: 'text',
      x: 52, y: 558, width: 181, height: 22,
      content: '4,950.00 ر.س',
      style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' },
      ...rtl,
    },

    // ── Payment details ──────────────────────────────────────────
    {
      id: id('divider-3'),
      type: 'rect',
      x: 40, y: 600, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 },
    },
    {
      id: id('bank-label'),
      type: 'text',
      x: 355, y: 616, width: 200, height: 16,
      content: 'بيانات الدفع',
      style: { fontSize: 9, color: '#9ca3af', fontWeight: 'bold', textAlign: 'right' },
      ...rtl,
    },
    {
      id: id('bank-bg'),
      type: 'rect',
      x: 40, y: 638, width: 515, height: 108,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 6 },
    },
    {
      id: id('bank-detail'),
      type: 'richtext',
      x: 56, y: 648, width: 480, height: 88,
      htmlContent: '<div style="text-align:right; direction:rtl"><p><strong>البنك:</strong> البنك الأهلي السعودي</p><p><strong>اسم الحساب:</strong> شركة الأفق للاستشارات</p><p><strong>رقم الحساب (IBAN):</strong> SA00 0000 0000 0000 0000 0000</p><p><strong>مرجع الدفع:</strong> INV-2024-001</p></div>',
      ...rtl,
    },

    // ── Footer ───────────────────────────────────────────────────
    {
      id: id('footer-line'),
      type: 'rect',
      x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 },
    },
    {
      id: id('footer-text'),
      type: 'text',
      x: 40, y: 812, width: 515, height: 18,
      content: 'شكراً لتعاملكم معنا · الدفع مستحق خلال 30 يومًا · تُطبق فائدة شهرية 1.5% على الدفعات المتأخرة',
      style: { fontSize: 9, color: '#9ca3af', textAlign: 'center' },
      ...rtl,
    },
  ];
}

// ─────────────────────────────────────────────────────────────
// Agency Invoice — branding header, project phases, retainer box
// ─────────────────────────────────────────────────────────────
function buildAgencyInvoice(id: (k: string) => string): SimpleElement[] {
  return [
    // Header bar
    { id: id('hbg'), type: 'rect', x: 0, y: 0, width: 595, height: 110,
      style: { backgroundColor: '#7c3aed', borderWidth: 0 } },
    // Logo placeholder
    { id: id('logo-bg'), type: 'rect', x: 40, y: 24, width: 60, height: 60,
      style: { backgroundColor: '#ffffff', borderWidth: 0, borderRadius: 8 } },
    { id: id('logo-txt'), type: 'text', x: 40, y: 44, width: 60, height: 20,
      content: 'LOGO', style: { fontSize: 11, color: '#7c3aed', fontWeight: 'bold', textAlign: 'center' } },
    // Agency name + tagline
    { id: id('agency-name'), type: 'text', x: 112, y: 30, width: 220, height: 28,
      content: 'Pixel & Co. Creative', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('agency-tag'), type: 'text', x: 112, y: 60, width: 220, height: 18,
      content: 'Brand · Digital · Strategy', style: { fontSize: 11, color: '#ddd6fe' } },
    // Invoice meta right side
    { id: id('inv-label'), type: 'text', x: 380, y: 26, width: 175, height: 20,
      content: 'INVOICE', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('inv-num'), type: 'text', x: 380, y: 50, width: 175, height: 16,
      content: '#AGY-2024-088', style: { fontSize: 11, color: '#ddd6fe', textAlign: 'right' } },
    { id: id('inv-date'), type: 'text', x: 380, y: 70, width: 175, height: 16,
      content: 'May 2024 · Net 14', style: { fontSize: 10, color: '#c4b5fd', textAlign: 'right' } },
    { id: id('inv-period'), type: 'text', x: 380, y: 88, width: 175, height: 16,
      content: 'Period: 01–31 May 2024', style: { fontSize: 10, color: '#c4b5fd', textAlign: 'right' } },

    // From / To
    { id: id('from-l'), type: 'text', x: 40, y: 128, width: 80, height: 14,
      content: 'FROM', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('from-n'), type: 'text', x: 40, y: 146, width: 220, height: 22,
      content: 'Pixel & Co. Creative', style: { fontSize: 13, color: '#111827', fontWeight: 'bold' } },
    { id: id('from-d'), type: 'richtext', x: 40, y: 170, width: 220, height: 60,
      htmlContent: '<p>studio@pixelandco.com</p><p>VAT: GB123456789</p><p>London, UK</p>' },
    { id: id('to-l'), type: 'text', x: 340, y: 128, width: 80, height: 14,
      content: 'BILL TO', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('to-n'), type: 'text', x: 340, y: 146, width: 215, height: 22,
      content: 'Horizon Ventures Ltd', style: { fontSize: 13, color: '#111827', fontWeight: 'bold' } },
    { id: id('to-d'), type: 'richtext', x: 340, y: 170, width: 215, height: 60,
      htmlContent: '<p>finance@horizonventures.io</p><p>PO-REF: HV-2024-PO-77</p><p>New York, USA</p>' },

    // Divider
    { id: id('div1'), type: 'rect', x: 40, y: 238, width: 515, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },

    // Section label: Phase 1
    { id: id('ph1-label'), type: 'text', x: 40, y: 254, width: 200, height: 16,
      content: 'PHASE 1 — DISCOVERY & STRATEGY', style: { fontSize: 8, color: '#7c3aed', fontWeight: 'bold' } },
    { id: id('tbl1'), type: 'table', x: 40, y: 272, width: 515, height: 84,
      style: { rows: 3, columns: 4, borderWidth: 1, borderColor: '#ede9fe', cellPadding: 8 },
      headerRow: true, headerBgColor: '#f5f3ff',
      columnWidths: [240, 65, 95, 115], columnAlignments: ['left', 'center', 'right', 'right'],
      cellData: [
        ['SERVICE', 'HOURS', 'RATE', 'AMOUNT'],
        ['Brand workshop & stakeholder interviews', '8 h', '£180 / h', '£1,440.00'],
        ['Competitive audit & positioning report', '6 h', '£180 / h', '£1,080.00'],
      ] },

    // Section label: Phase 2
    { id: id('ph2-label'), type: 'text', x: 40, y: 368, width: 200, height: 16,
      content: 'PHASE 2 — DESIGN & PRODUCTION', style: { fontSize: 8, color: '#7c3aed', fontWeight: 'bold' } },
    { id: id('tbl2'), type: 'table', x: 40, y: 386, width: 515, height: 106,
      style: { rows: 4, columns: 4, borderWidth: 1, borderColor: '#ede9fe', cellPadding: 8 },
      headerRow: true, headerBgColor: '#f5f3ff',
      columnWidths: [240, 65, 95, 115], columnAlignments: ['left', 'center', 'right', 'right'],
      cellData: [
        ['SERVICE', 'HOURS', 'RATE', 'AMOUNT'],
        ['Visual identity & logo system', '20 h', '£180 / h', '£3,600.00'],
        ['Website UI design (10 screens)', '16 h', '£180 / h', '£2,880.00'],
        ['Brand guidelines document', '6 h', '£180 / h', '£1,080.00'],
      ] },

    // Retainer summary box
    { id: id('ret-bg'), type: 'rect', x: 40, y: 512, width: 250, height: 80,
      style: { backgroundColor: '#faf5ff', borderWidth: 1, borderColor: '#ddd6fe', borderRadius: 6 } },
    { id: id('ret-label'), type: 'text', x: 56, y: 522, width: 200, height: 14,
      content: 'MONTHLY RETAINER (JUNE)', style: { fontSize: 8, color: '#7c3aed', fontWeight: 'bold' } },
    { id: id('ret-desc'), type: 'richtext', x: 56, y: 538, width: 218, height: 46,
      htmlContent: '<p>Account management & ongoing support</p><p><strong>£2,000.00 / month</strong></p>' },

    // Totals
    { id: id('sub-l'), type: 'text', x: 350, y: 520, width: 110, height: 18,
      content: 'Subtotal', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('sub-v'), type: 'text', x: 470, y: 520, width: 85, height: 18,
      content: '£12,080.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('ret-l'), type: 'text', x: 350, y: 542, width: 110, height: 18,
      content: 'Retainer', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('ret-v'), type: 'text', x: 470, y: 542, width: 85, height: 18,
      content: '£2,000.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('vat-l'), type: 'text', x: 350, y: 564, width: 110, height: 18,
      content: 'VAT (20%)', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('vat-v'), type: 'text', x: 470, y: 564, width: 85, height: 18,
      content: '£2,816.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('div2'), type: 'rect', x: 350, y: 588, width: 205, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('tot-bg'), type: 'rect', x: 350, y: 596, width: 205, height: 44,
      style: { backgroundColor: '#7c3aed', borderWidth: 0, borderRadius: 6 } },
    { id: id('tot-lbl'), type: 'text', x: 362, y: 603, width: 85, height: 14,
      content: 'TOTAL DUE', style: { fontSize: 8, color: '#ddd6fe', fontWeight: 'bold' } },
    { id: id('tot-val'), type: 'text', x: 362, y: 603, width: 181, height: 24,
      content: '£16,896.00', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },

    // Footer
    { id: id('fl'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 40, y: 812, width: 515, height: 18,
      content: 'Pixel & Co. Creative · studio@pixelandco.com · pixelandco.com · Bank: Barclays · Sort: 20-00-00 · Acc: 12345678',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// E-Commerce Invoice — product table, QR code, shipping breakdown
// ─────────────────────────────────────────────────────────────
function buildEcommerceInvoice(id: (k: string) => string): SimpleElement[] {
  return [
    // Header
    { id: id('hbg'), type: 'rect', x: 0, y: 0, width: 595, height: 90,
      style: { backgroundColor: '#0f766e', borderWidth: 0 } },
    { id: id('store-name'), type: 'text', x: 40, y: 22, width: 250, height: 28,
      content: 'ShopNest', style: { fontSize: 22, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('store-tag'), type: 'text', x: 40, y: 54, width: 250, height: 16,
      content: 'Order Confirmation & Invoice', style: { fontSize: 11, color: '#99f6e4' } },
    { id: id('order-num'), type: 'text', x: 330, y: 26, width: 225, height: 18,
      content: 'Order #ORD-2024-58291', style: { fontSize: 12, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('order-date'), type: 'text', x: 330, y: 48, width: 225, height: 16,
      content: 'Placed: 18 May 2024', style: { fontSize: 10, color: '#99f6e4', textAlign: 'right' } },
    { id: id('order-status'), type: 'text', x: 330, y: 66, width: 225, height: 16,
      content: 'Status: Processing', style: { fontSize: 10, color: '#99f6e4', textAlign: 'right' } },

    // Customer & shipping block
    { id: id('cust-l'), type: 'text', x: 40, y: 108, width: 80, height: 14,
      content: 'CUSTOMER', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('cust-d'), type: 'richtext', x: 40, y: 126, width: 220, height: 60,
      htmlContent: '<p><strong>Alex Johnson</strong></p><p>alex.johnson@email.com</p><p>+1 555 987 6543</p>' },
    { id: id('ship-l'), type: 'text', x: 280, y: 108, width: 120, height: 14,
      content: 'SHIP TO', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('ship-d'), type: 'richtext', x: 280, y: 126, width: 195, height: 60,
      htmlContent: '<p>45 Maple Street, Apt 3B</p><p>Austin, TX 78701</p><p>United States</p>' },

    // QR code for tracking
    { id: id('qr-lbl'), type: 'text', x: 490, y: 108, width: 65, height: 14,
      content: 'TRACK', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('qr'), type: 'qrcode', x: 490, y: 124, width: 65, height: 65,
      qrValue: 'https://shopnest.com/track/ORD-2024-58291' },

    // Divider
    { id: id('div1'), type: 'rect', x: 40, y: 198, width: 515, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },

    // Products table (image col + name + qty + unit + total)
    { id: id('tbl'), type: 'table', x: 40, y: 214, width: 515, height: 196,
      style: { rows: 5, columns: 5, borderWidth: 1, borderColor: '#e5e7eb', cellPadding: 8 },
      headerRow: true, headerBgColor: '#f0fdfa',
      columnWidths: [50, 200, 60, 95, 110], columnAlignments: ['center', 'left', 'center', 'right', 'right'],
      cellData: [
        ['IMG', 'PRODUCT', 'QTY', 'UNIT PRICE', 'TOTAL'],
        ['🖼', 'Wireless Noise-Cancelling Headphones', '1', '$149.99', '$149.99'],
        ['🖼', 'USB-C Charging Hub (7-port)', '2', '$34.99', '$69.98'],
        ['🖼', 'Laptop Stand — Aluminium', '1', '$59.99', '$59.99'],
        ['🖼', 'Premium Cable Management Kit', '1', '$24.99', '$24.99'],
      ] },

    // Totals
    { id: id('sub-l'), type: 'text', x: 340, y: 428, width: 120, height: 18,
      content: 'Subtotal', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('sub-v'), type: 'text', x: 470, y: 428, width: 85, height: 18,
      content: '$304.95', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('ship-fee-l'), type: 'text', x: 340, y: 450, width: 120, height: 18,
      content: 'Shipping (Standard)', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('ship-fee-v'), type: 'text', x: 470, y: 450, width: 85, height: 18,
      content: '$8.99', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('tax-l'), type: 'text', x: 340, y: 472, width: 120, height: 18,
      content: 'Sales Tax (8.25%)', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('tax-v'), type: 'text', x: 470, y: 472, width: 85, height: 18,
      content: '$25.16', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('div2'), type: 'rect', x: 340, y: 496, width: 215, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('tot-bg'), type: 'rect', x: 340, y: 504, width: 215, height: 44,
      style: { backgroundColor: '#0f766e', borderWidth: 0, borderRadius: 6 } },
    { id: id('tot-lbl'), type: 'text', x: 352, y: 511, width: 85, height: 14,
      content: 'ORDER TOTAL', style: { fontSize: 8, color: '#99f6e4', fontWeight: 'bold' } },
    { id: id('tot-val'), type: 'text', x: 352, y: 511, width: 191, height: 24,
      content: '$339.10', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },

    // Return policy note
    { id: id('ret-bg'), type: 'rect', x: 40, y: 568, width: 515, height: 50,
      style: { backgroundColor: '#f0fdfa', borderWidth: 1, borderColor: '#99f6e4', borderRadius: 6 } },
    { id: id('ret-txt'), type: 'richtext', x: 52, y: 576, width: 490, height: 34,
      htmlContent: '<p>🔄 <strong>30-day free returns.</strong> Keep the original packaging. Initiate a return at shopnest.com/returns using order #ORD-2024-58291.</p>' },

    // Footer
    { id: id('fl'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 40, y: 812, width: 515, height: 18,
      content: 'ShopNest Inc. · support@shopnest.com · shopnest.com · This document serves as your VAT receipt',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Consulting Invoice — service categories, per-consultant rows
// ─────────────────────────────────────────────────────────────
function buildConsultingInvoice(id: (k: string) => string): SimpleElement[] {
  return [
    // Header
    { id: id('hbg'), type: 'rect', x: 0, y: 0, width: 595, height: 106,
      style: { backgroundColor: '#1d4ed8', borderWidth: 0 } },
    { id: id('firm-name'), type: 'text', x: 40, y: 26, width: 280, height: 26,
      content: 'Meridian Advisory Group', style: { fontSize: 19, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('firm-tag'), type: 'text', x: 40, y: 56, width: 280, height: 16,
      content: 'Management & Technology Consulting', style: { fontSize: 11, color: '#bfdbfe' } },
    { id: id('inv-lbl'), type: 'text', x: 390, y: 26, width: 165, height: 20,
      content: 'TAX INVOICE', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('inv-num'), type: 'text', x: 390, y: 50, width: 165, height: 16,
      content: '#MAG-2024-0412', style: { fontSize: 11, color: '#bfdbfe', textAlign: 'right' } },
    { id: id('inv-date'), type: 'text', x: 390, y: 70, width: 165, height: 16,
      content: '18 May 2024', style: { fontSize: 10, color: '#93c5fd', textAlign: 'right' } },
    { id: id('inv-due'), type: 'text', x: 390, y: 88, width: 165, height: 16,
      content: 'Due: 01 June 2024', style: { fontSize: 10, color: '#93c5fd', textAlign: 'right' } },

    // Client info
    { id: id('to-l'), type: 'text', x: 40, y: 124, width: 80, height: 14,
      content: 'INVOICE TO', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('to-n'), type: 'text', x: 40, y: 142, width: 300, height: 22,
      content: 'GlobalTech Solutions Inc.', style: { fontSize: 14, color: '#111827', fontWeight: 'bold' } },
    { id: id('to-d'), type: 'richtext', x: 40, y: 166, width: 300, height: 50,
      htmlContent: '<p>accounts@globaltech.io · Project: Digital Transformation Q2</p><p>PO: GT-PO-2024-1187 · ABN / Tax ID: 51 824 753 556</p>' },

    // Divider
    { id: id('div1'), type: 'rect', x: 40, y: 224, width: 515, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },

    // Category 1: Strategy
    { id: id('cat1'), type: 'text', x: 40, y: 238, width: 300, height: 14,
      content: 'STRATEGY & ADVISORY', style: { fontSize: 8, color: '#1d4ed8', fontWeight: 'bold' } },
    { id: id('tbl1'), type: 'table', x: 40, y: 256, width: 515, height: 106,
      style: { rows: 4, columns: 5, borderWidth: 1, borderColor: '#dbeafe', cellPadding: 7 },
      headerRow: true, headerBgColor: '#eff6ff',
      columnWidths: [160, 80, 60, 100, 115], columnAlignments: ['left', 'left', 'center', 'right', 'right'],
      cellData: [
        ['SERVICE', 'CONSULTANT', 'DAYS', 'DAY RATE', 'AMOUNT'],
        ['Executive strategy workshop', 'Dr. A. Mercer', '2', '$3,200 / d', '$6,400.00'],
        ['Roadmap definition & prioritisation', 'S. Okafor', '1.5', '$2,800 / d', '$4,200.00'],
        ['Stakeholder alignment sessions', 'Dr. A. Mercer', '1', '$3,200 / d', '$3,200.00'],
      ] },

    // Category 2: Technology
    { id: id('cat2'), type: 'text', x: 40, y: 372, width: 300, height: 14,
      content: 'TECHNOLOGY ASSESSMENT', style: { fontSize: 8, color: '#1d4ed8', fontWeight: 'bold' } },
    { id: id('tbl2'), type: 'table', x: 40, y: 390, width: 515, height: 84,
      style: { rows: 3, columns: 5, borderWidth: 1, borderColor: '#dbeafe', cellPadding: 7 },
      headerRow: true, headerBgColor: '#eff6ff',
      columnWidths: [160, 80, 60, 100, 115], columnAlignments: ['left', 'left', 'center', 'right', 'right'],
      cellData: [
        ['SERVICE', 'CONSULTANT', 'DAYS', 'DAY RATE', 'AMOUNT'],
        ['Cloud architecture review', 'M. Lindqvist', '2', '$2,600 / d', '$5,200.00'],
        ['Security & compliance audit', 'M. Lindqvist', '1', '$2,600 / d', '$2,600.00'],
      ] },

    // Totals
    { id: id('sub-l'), type: 'text', x: 350, y: 492, width: 110, height: 18,
      content: 'Subtotal', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('sub-v'), type: 'text', x: 470, y: 492, width: 85, height: 18,
      content: '$21,600.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('gst-l'), type: 'text', x: 350, y: 514, width: 110, height: 18,
      content: 'GST (10%)', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('gst-v'), type: 'text', x: 470, y: 514, width: 85, height: 18,
      content: '$2,160.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('div2'), type: 'rect', x: 350, y: 538, width: 205, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('tot-bg'), type: 'rect', x: 350, y: 546, width: 205, height: 44,
      style: { backgroundColor: '#1d4ed8', borderWidth: 0, borderRadius: 6 } },
    { id: id('tot-lbl'), type: 'text', x: 362, y: 553, width: 85, height: 14,
      content: 'TOTAL DUE', style: { fontSize: 8, color: '#bfdbfe', fontWeight: 'bold' } },
    { id: id('tot-val'), type: 'text', x: 362, y: 553, width: 181, height: 24,
      content: '$23,760.00', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },

    // Currency note
    { id: id('curr-note'), type: 'text', x: 40, y: 554, width: 280, height: 16,
      content: 'All amounts in USD · Wire transfer preferred',
      style: { fontSize: 9, color: '#9ca3af' } },

    // Footer
    { id: id('fl'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 40, y: 812, width: 515, height: 18,
      content: 'Meridian Advisory Group · billing@meridianadvisory.com · ABN 12 345 678 901 · Net 14 days',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Subscription Invoice — billing period badge, plan highlight
// ─────────────────────────────────────────────────────────────
function buildSubscriptionInvoice(id: (k: string) => string): SimpleElement[] {
  return [
    // Header
    { id: id('hbg'), type: 'rect', x: 0, y: 0, width: 595, height: 96,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0 } },
    { id: id('brand'), type: 'text', x: 40, y: 24, width: 200, height: 28,
      content: 'Cloudify', style: { fontSize: 22, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('brand-tag'), type: 'text', x: 40, y: 56, width: 200, height: 16,
      content: 'Subscription Invoice', style: { fontSize: 11, color: '#bae6fd' } },
    { id: id('inv-num'), type: 'text', x: 330, y: 26, width: 225, height: 18,
      content: '#SUB-2024-05-8831', style: { fontSize: 12, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('inv-date'), type: 'text', x: 330, y: 50, width: 225, height: 16,
      content: 'Issued: 01 May 2024', style: { fontSize: 10, color: '#bae6fd', textAlign: 'right' } },
    { id: id('inv-due'), type: 'text', x: 330, y: 68, width: 225, height: 16,
      content: 'Auto-charged on file', style: { fontSize: 10, color: '#7dd3fc', textAlign: 'right' } },

    // Billing period badge
    { id: id('period-bg'), type: 'rect', x: 40, y: 114, width: 515, height: 48,
      style: { backgroundColor: '#f0f9ff', borderWidth: 1, borderColor: '#bae6fd', borderRadius: 8 } },
    { id: id('period-lbl'), type: 'text', x: 56, y: 122, width: 140, height: 14,
      content: 'BILLING PERIOD', style: { fontSize: 8, color: '#0284c7', fontWeight: 'bold' } },
    { id: id('period-val'), type: 'text', x: 56, y: 138, width: 300, height: 18,
      content: '1 May 2024 → 31 May 2024  (31 days)', style: { fontSize: 12, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('period-acct'), type: 'text', x: 380, y: 130, width: 163, height: 18,
      content: 'Account: jane@acme.io', style: { fontSize: 10, color: '#0369a1', textAlign: 'right' } },

    // Plan highlight
    { id: id('plan-bg'), type: 'rect', x: 40, y: 178, width: 515, height: 72,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0, borderRadius: 8 } },
    { id: id('plan-name'), type: 'text', x: 56, y: 192, width: 280, height: 24,
      content: 'Business Pro Plan', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('plan-seats'), type: 'text', x: 56, y: 220, width: 280, height: 16,
      content: '25 seats · Unlimited projects · Priority support', style: { fontSize: 10, color: '#bae6fd' } },
    { id: id('plan-price'), type: 'text', x: 350, y: 192, width: 193, height: 30,
      content: '$299.00 / mo', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('plan-annual'), type: 'text', x: 350, y: 226, width: 193, height: 16,
      content: 'Annual plan (save 20%)', style: { fontSize: 9, color: '#bae6fd', textAlign: 'right' } },

    // Line items
    { id: id('tbl'), type: 'table', x: 40, y: 268, width: 515, height: 150,
      style: { rows: 5, columns: 3, borderWidth: 1, borderColor: '#e0f2fe', cellPadding: 9 },
      headerRow: true, headerBgColor: '#f0f9ff',
      columnWidths: [300, 100, 115], columnAlignments: ['left', 'center', 'right'],
      cellData: [
        ['DESCRIPTION', 'PERIOD', 'AMOUNT'],
        ['Business Pro Plan — base subscription', 'May 2024', '$299.00'],
        ['Additional storage (500 GB add-on)', 'May 2024', '$19.00'],
        ['API access add-on (Pro tier)', 'May 2024', '$29.00'],
        ['Promotional discount (SPRING20)', 'One-time', '-$69.40'],
      ] },

    // Totals
    { id: id('sub-l'), type: 'text', x: 350, y: 436, width: 110, height: 18,
      content: 'Subtotal', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('sub-v'), type: 'text', x: 470, y: 436, width: 85, height: 18,
      content: '$277.60', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('tax-l'), type: 'text', x: 350, y: 458, width: 110, height: 18,
      content: 'Tax (0% — SaaS)', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('tax-v'), type: 'text', x: 470, y: 458, width: 85, height: 18,
      content: '$0.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('div2'), type: 'rect', x: 350, y: 482, width: 205, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('tot-bg'), type: 'rect', x: 350, y: 490, width: 205, height: 44,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0, borderRadius: 6 } },
    { id: id('tot-lbl'), type: 'text', x: 362, y: 497, width: 85, height: 14,
      content: 'CHARGED', style: { fontSize: 8, color: '#bae6fd', fontWeight: 'bold' } },
    { id: id('tot-val'), type: 'text', x: 362, y: 497, width: 181, height: 24,
      content: '$277.60', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },

    // Auto-renewal notice
    { id: id('renew-bg'), type: 'rect', x: 40, y: 554, width: 515, height: 52,
      style: { backgroundColor: '#fefce8', borderWidth: 1, borderColor: '#fde68a', borderRadius: 6 } },
    { id: id('renew-txt'), type: 'richtext', x: 56, y: 564, width: 490, height: 34,
      htmlContent: '<p>⚡ <strong>Auto-renewal notice:</strong> Your subscription will automatically renew on <strong>1 June 2024</strong> at <strong>$299.00/month</strong>. Manage billing at cloudify.io/billing.</p>' },

    // Footer
    { id: id('fl'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 40, y: 812, width: 515, height: 18,
      content: 'Cloudify Inc. · billing@cloudify.io · cloudify.io · Cancel or change plan at any time',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Construction / Trades Invoice — materials + labour, site info
// ─────────────────────────────────────────────────────────────
function buildConstructionInvoice(id: (k: string) => string): SimpleElement[] {
  return [
    // Header
    { id: id('hbg'), type: 'rect', x: 0, y: 0, width: 595, height: 100,
      style: { backgroundColor: '#92400e', borderWidth: 0 } },
    { id: id('co-name'), type: 'text', x: 40, y: 24, width: 280, height: 26,
      content: 'Ironclad Build Co.', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('co-tag'), type: 'text', x: 40, y: 54, width: 280, height: 16,
      content: 'General Contractors & Trades', style: { fontSize: 11, color: '#fcd34d' } },
    { id: id('lic'), type: 'text', x: 40, y: 74, width: 280, height: 16,
      content: 'LIC: BLD-2024-0047 · ABN: 45 678 912 345', style: { fontSize: 9, color: '#fde68a' } },
    { id: id('inv-num'), type: 'text', x: 370, y: 30, width: 185, height: 18,
      content: '#ICB-2024-0193', style: { fontSize: 13, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('inv-date'), type: 'text', x: 370, y: 54, width: 185, height: 16,
      content: 'Date: 18 May 2024', style: { fontSize: 10, color: '#fde68a', textAlign: 'right' } },
    { id: id('inv-due'), type: 'text', x: 370, y: 74, width: 185, height: 16,
      content: 'Due: 01 June 2024', style: { fontSize: 10, color: '#fcd34d', textAlign: 'right' } },

    // Job site + client
    { id: id('site-bg'), type: 'rect', x: 40, y: 116, width: 515, height: 46,
      style: { backgroundColor: '#fef3c7', borderWidth: 1, borderColor: '#fcd34d', borderRadius: 6 } },
    { id: id('site-lbl'), type: 'text', x: 56, y: 124, width: 80, height: 12,
      content: 'JOB SITE', style: { fontSize: 8, color: '#92400e', fontWeight: 'bold' } },
    { id: id('site-addr'), type: 'text', x: 56, y: 138, width: 300, height: 16,
      content: '88 Riverside Drive, Unit 4, Melbourne VIC 3000', style: { fontSize: 11, color: '#78350f', fontWeight: 'bold' } },
    { id: id('site-ref'), type: 'text', x: 380, y: 130, width: 163, height: 22,
      content: 'Job Ref: RIV-88-RENO-2024', style: { fontSize: 10, color: '#92400e', textAlign: 'right' } },

    // Client
    { id: id('cl-l'), type: 'text', x: 40, y: 174, width: 80, height: 14,
      content: 'CLIENT', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('cl-d'), type: 'richtext', x: 40, y: 192, width: 260, height: 44,
      htmlContent: '<p><strong>Mr & Mrs Fontaine</strong></p><p>r.fontaine@email.com · +61 412 345 678</p>' },

    // Divider
    { id: id('div1'), type: 'rect', x: 40, y: 244, width: 515, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },

    // Materials table
    { id: id('mat-lbl'), type: 'text', x: 40, y: 258, width: 200, height: 14,
      content: 'MATERIALS', style: { fontSize: 8, color: '#92400e', fontWeight: 'bold' } },
    { id: id('tbl-mat'), type: 'table', x: 40, y: 276, width: 515, height: 106,
      style: { rows: 4, columns: 4, borderWidth: 1, borderColor: '#fde68a', cellPadding: 8 },
      headerRow: true, headerBgColor: '#fef9c3',
      columnWidths: [240, 65, 95, 115], columnAlignments: ['left', 'center', 'right', 'right'],
      cellData: [
        ['MATERIAL', 'QTY', 'UNIT', 'AMOUNT'],
        ['Structural timber (90×45 MGP10)', '120 m', '$8.40 / m', '$1,008.00'],
        ['Plasterboard 13 mm sheets', '40 sht', '$22.00 / sht', '$880.00'],
        ['Electrical conduit & fittings (lot)', '1', '$340.00', '$340.00'],
      ] },

    // Labour table
    { id: id('lab-lbl'), type: 'text', x: 40, y: 392, width: 200, height: 14,
      content: 'LABOUR', style: { fontSize: 8, color: '#92400e', fontWeight: 'bold' } },
    { id: id('tbl-lab'), type: 'table', x: 40, y: 410, width: 515, height: 106,
      style: { rows: 4, columns: 4, borderWidth: 1, borderColor: '#fde68a', cellPadding: 8 },
      headerRow: true, headerBgColor: '#fef9c3',
      columnWidths: [240, 65, 95, 115], columnAlignments: ['left', 'center', 'right', 'right'],
      cellData: [
        ['TRADE', 'HOURS', 'RATE', 'AMOUNT'],
        ['Carpentry (frame & fit-out)', '32 h', '$95 / h', '$3,040.00'],
        ['Plastering', '16 h', '$85 / h', '$1,360.00'],
        ['Site supervision', '8 h', '$120 / h', '$960.00'],
      ] },

    // Payment milestones
    { id: id('mile-bg'), type: 'rect', x: 40, y: 534, width: 260, height: 82,
      style: { backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fcd34d', borderRadius: 6 } },
    { id: id('mile-lbl'), type: 'text', x: 56, y: 542, width: 200, height: 14,
      content: 'PAYMENT MILESTONES', style: { fontSize: 8, color: '#92400e', fontWeight: 'bold' } },
    { id: id('mile-d'), type: 'richtext', x: 56, y: 558, width: 228, height: 50,
      htmlContent: '<p>✅ Deposit (30%): <strong>$2,207.04</strong> — paid</p><p>🔲 Progress (40%): <strong>$2,942.72</strong> — due now</p><p>🔲 Final (30%): <strong>$2,207.04</strong> — on completion</p>' },

    // Totals
    { id: id('sub-l'), type: 'text', x: 350, y: 546, width: 110, height: 18,
      content: 'Materials', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('sub-v'), type: 'text', x: 470, y: 546, width: 85, height: 18,
      content: '$2,228.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('lab-l'), type: 'text', x: 350, y: 568, width: 110, height: 18,
      content: 'Labour', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('lab-v'), type: 'text', x: 470, y: 568, width: 85, height: 18,
      content: '$5,360.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('gst-l'), type: 'text', x: 350, y: 590, width: 110, height: 18,
      content: 'GST (10%)', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('gst-v'), type: 'text', x: 470, y: 590, width: 85, height: 18,
      content: '$758.80', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('div2'), type: 'rect', x: 350, y: 614, width: 205, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('tot-bg'), type: 'rect', x: 350, y: 622, width: 205, height: 44,
      style: { backgroundColor: '#92400e', borderWidth: 0, borderRadius: 6 } },
    { id: id('tot-lbl'), type: 'text', x: 362, y: 629, width: 85, height: 14,
      content: 'TOTAL DUE', style: { fontSize: 8, color: '#fde68a', fontWeight: 'bold' } },
    { id: id('tot-val'), type: 'text', x: 362, y: 629, width: 181, height: 24,
      content: '$8,346.80', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },

    // Footer
    { id: id('fl'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 40, y: 812, width: 515, height: 18,
      content: 'Ironclad Build Co. · info@ironclad.build · BSB: 062-000 · Acc: 1234 5678 · Ref: RIV-88',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// International Invoice — dual currency, VAT IDs, IBAN/SWIFT
// ─────────────────────────────────────────────────────────────
function buildInternationalInvoice(id: (k: string) => string): SimpleElement[] {
  return [
    // Header
    { id: id('hbg'), type: 'rect', x: 0, y: 0, width: 595, height: 100,
      style: { backgroundColor: '#374151', borderWidth: 0 } },
    { id: id('co-name'), type: 'text', x: 40, y: 24, width: 280, height: 26,
      content: 'EuroTech Solutions GmbH', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('co-tag'), type: 'text', x: 40, y: 54, width: 280, height: 16,
      content: 'Software Export Services', style: { fontSize: 11, color: '#d1d5db' } },
    { id: id('co-vat'), type: 'text', x: 40, y: 74, width: 280, height: 16,
      content: 'VAT-ID: DE298 765 432 · HRB: 12345 München', style: { fontSize: 9, color: '#9ca3af' } },
    { id: id('inv-num'), type: 'text', x: 360, y: 28, width: 195, height: 20,
      content: 'INVOICE #ET-2024-0299', style: { fontSize: 13, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('inv-date'), type: 'text', x: 360, y: 54, width: 195, height: 16,
      content: 'Date: 18.05.2024', style: { fontSize: 10, color: '#d1d5db', textAlign: 'right' } },
    { id: id('inv-due'), type: 'text', x: 360, y: 74, width: 195, height: 16,
      content: 'Due: 17.06.2024 (Net 30)', style: { fontSize: 10, color: '#9ca3af', textAlign: 'right' } },

    // Exporter / Importer
    { id: id('exp-l'), type: 'text', x: 40, y: 118, width: 80, height: 14,
      content: 'EXPORTER', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('exp-d'), type: 'richtext', x: 40, y: 136, width: 230, height: 78,
      htmlContent: '<p><strong>EuroTech Solutions GmbH</strong></p><p>Maximilianstrasse 1, 80333 München, Germany</p><p>VAT-ID: DE298 765 432</p><p>billing@eurotech.de</p>' },
    { id: id('imp-l'), type: 'text', x: 330, y: 118, width: 80, height: 14,
      content: 'IMPORTER / BILL TO', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('imp-d'), type: 'richtext', x: 330, y: 136, width: 225, height: 78,
      htmlContent: '<p><strong>Acme Digital Corp.</strong></p><p>350 Fifth Ave, New York NY 10118, USA</p><p>EIN: 12-3456789</p><p>ap@acmedigital.com</p>' },

    // Divider
    { id: id('div1'), type: 'rect', x: 40, y: 222, width: 515, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },

    // Dual-currency table header note
    { id: id('curr-note'), type: 'text', x: 40, y: 234, width: 515, height: 14,
      content: 'Prices shown in EUR (invoicing currency) and USD (reference). Exchange rate: 1 EUR = 1.085 USD (ECB, 17 May 2024)',
      style: { fontSize: 8, color: '#6b7280' } },

    // Line items — dual currency columns
    { id: id('tbl'), type: 'table', x: 40, y: 252, width: 515, height: 150,
      style: { rows: 5, columns: 5, borderWidth: 1, borderColor: '#e5e7eb', cellPadding: 8 },
      headerRow: true, headerBgColor: '#f9fafb',
      columnWidths: [180, 60, 85, 95, 95], columnAlignments: ['left', 'center', 'right', 'right', 'right'],
      cellData: [
        ['DESCRIPTION', 'QTY', 'UNIT (EUR)', 'TOTAL (EUR)', 'TOTAL (USD)'],
        ['Enterprise SaaS licence — Q2', '1', '€4,000.00', '€4,000.00', '$4,340.00'],
        ['API integration module', '1', '€1,200.00', '€1,200.00', '$1,302.00'],
        ['Priority support (3 months)', '1', '€600.00', '€600.00', '$651.00'],
        ['Setup & onboarding (one-time)', '1', '€400.00', '€400.00', '$434.00'],
      ] },

    // Totals (EUR + USD)
    { id: id('sub-el'), type: 'text', x: 300, y: 420, width: 100, height: 18,
      content: 'Net (EUR)', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('sub-ev'), type: 'text', x: 410, y: 420, width: 70, height: 18,
      content: '€6,200.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('sub-uv'), type: 'text', x: 488, y: 420, width: 67, height: 18,
      content: '$6,727.00', style: { fontSize: 11, color: '#6b7280', textAlign: 'right' } },
    { id: id('vat-el'), type: 'text', x: 300, y: 442, width: 100, height: 18,
      content: 'VAT (0% — export)', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('vat-ev'), type: 'text', x: 410, y: 442, width: 70, height: 18,
      content: '€0.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('vat-uv'), type: 'text', x: 488, y: 442, width: 67, height: 18,
      content: '$0.00', style: { fontSize: 11, color: '#6b7280', textAlign: 'right' } },
    { id: id('div2'), type: 'rect', x: 300, y: 466, width: 255, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('tot-bg'), type: 'rect', x: 300, y: 474, width: 255, height: 44,
      style: { backgroundColor: '#374151', borderWidth: 0, borderRadius: 6 } },
    { id: id('tot-lbl'), type: 'text', x: 312, y: 481, width: 80, height: 14,
      content: 'TOTAL DUE', style: { fontSize: 8, color: '#d1d5db', fontWeight: 'bold' } },
    { id: id('tot-eur'), type: 'text', x: 312, y: 481, width: 110, height: 24,
      content: '€6,200.00', style: { fontSize: 15, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('tot-usd'), type: 'text', x: 432, y: 485, width: 111, height: 18,
      content: '≈ $6,727.00', style: { fontSize: 11, color: '#d1d5db', textAlign: 'right' } },

    // IBAN / SWIFT block
    { id: id('pay-div'), type: 'rect', x: 40, y: 538, width: 515, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('pay-lbl'), type: 'text', x: 40, y: 550, width: 200, height: 14,
      content: 'WIRE TRANSFER DETAILS', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('pay-bg'), type: 'rect', x: 40, y: 568, width: 515, height: 108,
      style: { backgroundColor: '#f9fafb', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 6 } },
    { id: id('pay-d'), type: 'richtext', x: 56, y: 578, width: 480, height: 88,
      htmlContent: '<p><strong>Beneficiary:</strong> EuroTech Solutions GmbH · <strong>Bank:</strong> Deutsche Bank AG, Frankfurt</p><p><strong>IBAN:</strong> DE89 3704 0044 0532 0130 00 · <strong>SWIFT/BIC:</strong> DEUTDEDB</p><p><strong>Reference:</strong> ET-2024-0299 · <strong>Currency:</strong> EUR only — do not send USD</p><p>Intermediary bank (US): JPMorgan Chase — ABA 021000021</p>' },

    // Footer
    { id: id('fl'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 40, y: 812, width: 515, height: 18,
      content: 'EuroTech Solutions GmbH · Registered: Munich HRB 12345 · VAT-ID: DE298765432 · Reverse charge applies',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Credit Note / Refund — negative amounts, original invoice ref
// ─────────────────────────────────────────────────────────────
function buildCreditNote(id: (k: string) => string): SimpleElement[] {
  return [
    // Header — red accent
    { id: id('hbg'), type: 'rect', x: 0, y: 0, width: 595, height: 100,
      style: { backgroundColor: '#991b1b', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 28, width: 240, height: 30,
      content: 'CREDIT NOTE', style: { fontSize: 24, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('subtitle'), type: 'text', x: 40, y: 64, width: 240, height: 18,
      content: 'Adjustment / Refund Document', style: { fontSize: 11, color: '#fca5a5' } },
    { id: id('cn-num'), type: 'text', x: 340, y: 28, width: 215, height: 20,
      content: '#CN-2024-0041', style: { fontSize: 13, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('cn-date'), type: 'text', x: 340, y: 54, width: 215, height: 16,
      content: 'Issued: 18 May 2024', style: { fontSize: 10, color: '#fca5a5', textAlign: 'right' } },

    // Original invoice reference banner
    { id: id('ref-bg'), type: 'rect', x: 40, y: 116, width: 515, height: 44,
      style: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fca5a5', borderRadius: 6 } },
    { id: id('ref-lbl'), type: 'text', x: 56, y: 124, width: 200, height: 12,
      content: 'ADJUSTMENT TO ORIGINAL INVOICE', style: { fontSize: 8, color: '#991b1b', fontWeight: 'bold' } },
    { id: id('ref-val'), type: 'text', x: 56, y: 138, width: 490, height: 16,
      content: '#INV-2024-0088 · Issued 01 May 2024 · Acme Corp · Original total: $3,200.00',
      style: { fontSize: 11, color: '#7f1d1d', fontWeight: 'bold' } },

    // From / To
    { id: id('from-l'), type: 'text', x: 40, y: 172, width: 80, height: 14,
      content: 'ISSUED BY', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('from-d'), type: 'richtext', x: 40, y: 190, width: 230, height: 60,
      htmlContent: '<p><strong>Sunrise Software Ltd</strong></p><p>accounts@sunrisesoftware.com</p><p>Sydney NSW 2000, Australia</p>' },
    { id: id('to-l'), type: 'text', x: 330, y: 172, width: 80, height: 14,
      content: 'CREDIT TO', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('to-d'), type: 'richtext', x: 330, y: 190, width: 225, height: 60,
      htmlContent: '<p><strong>Acme Corp</strong></p><p>billing@acmecorp.com</p><p>San Francisco, CA 94102, USA</p>' },

    // Divider
    { id: id('div1'), type: 'rect', x: 40, y: 258, width: 515, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },

    // Reason for credit
    { id: id('reason-lbl'), type: 'text', x: 40, y: 272, width: 200, height: 14,
      content: 'REASON FOR CREDIT', style: { fontSize: 8, color: '#991b1b', fontWeight: 'bold' } },
    { id: id('reason-d'), type: 'richtext', x: 40, y: 290, width: 515, height: 40,
      htmlContent: '<p>Service not delivered as specified in SOW section 3.2. Client reported integration module non-functional; agreed full refund on item 2 and partial refund on items 1 & 3 per resolution email dated 15 May 2024.</p>' },

    // Credit line items (negative amounts)
    { id: id('tbl'), type: 'table', x: 40, y: 342, width: 515, height: 128,
      style: { rows: 4, columns: 4, borderWidth: 1, borderColor: '#fee2e2', cellPadding: 9 },
      headerRow: true, headerBgColor: '#fef2f2',
      columnWidths: [240, 80, 80, 115], columnAlignments: ['left', 'center', 'right', 'right'],
      cellData: [
        ['DESCRIPTION', 'ORIG. AMOUNT', 'CREDIT %', 'CREDIT AMOUNT'],
        ['Project kickoff & planning (partial)', '$800.00', '25%', '-$200.00'],
        ['API integration module (full refund)', '$1,200.00', '100%', '-$1,200.00'],
        ['QA & testing session (partial)', '$600.00', '50%', '-$300.00'],
      ] },

    // Credit totals
    { id: id('sub-l'), type: 'text', x: 350, y: 488, width: 110, height: 18,
      content: 'Credit subtotal', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('sub-v'), type: 'text', x: 470, y: 488, width: 85, height: 18,
      content: '-$1,700.00', style: { fontSize: 11, color: '#991b1b', textAlign: 'right' } },
    { id: id('gst-l'), type: 'text', x: 350, y: 510, width: 110, height: 18,
      content: 'GST adjustment', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('gst-v'), type: 'text', x: 470, y: 510, width: 85, height: 18,
      content: '-$170.00', style: { fontSize: 11, color: '#991b1b', textAlign: 'right' } },
    { id: id('div2'), type: 'rect', x: 350, y: 534, width: 205, height: 1,
      style: { backgroundColor: '#fee2e2', borderWidth: 0 } },
    { id: id('tot-bg'), type: 'rect', x: 350, y: 542, width: 205, height: 44,
      style: { backgroundColor: '#991b1b', borderWidth: 0, borderRadius: 6 } },
    { id: id('tot-lbl'), type: 'text', x: 362, y: 549, width: 100, height: 14,
      content: 'TOTAL CREDIT', style: { fontSize: 8, color: '#fca5a5', fontWeight: 'bold' } },
    { id: id('tot-val'), type: 'text', x: 362, y: 549, width: 181, height: 24,
      content: '-$1,870.00', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },

    // Balance after credit
    { id: id('bal-bg'), type: 'rect', x: 40, y: 608, width: 515, height: 48,
      style: { backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#86efac', borderRadius: 6 } },
    { id: id('bal-lbl'), type: 'text', x: 56, y: 616, width: 200, height: 14,
      content: 'REVISED BALANCE OWING', style: { fontSize: 8, color: '#166534', fontWeight: 'bold' } },
    { id: id('bal-val'), type: 'text', x: 56, y: 632, width: 480, height: 18,
      content: 'Original: $3,200.00  −  Credit: $1,870.00  =  Remaining due: $1,330.00',
      style: { fontSize: 12, color: '#166534', fontWeight: 'bold' } },

    // Footer
    { id: id('fl'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 40, y: 812, width: 515, height: 18,
      content: 'Sunrise Software Ltd · accounts@sunrisesoftware.com · ABN 98 765 432 100 · Credit applied within 5 business days',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Pro-forma Invoice — "NOT A TAX DOCUMENT" badge, validity period
// ─────────────────────────────────────────────────────────────
function buildProformaInvoice(id: (k: string) => string): SimpleElement[] {
  return [
    // Header
    { id: id('hbg'), type: 'rect', x: 0, y: 0, width: 595, height: 100,
      style: { backgroundColor: '#334155', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 22, width: 260, height: 30,
      content: 'PRO-FORMA INVOICE', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold' } },
    // "NOT A TAX DOCUMENT" badge
    { id: id('badge-bg'), type: 'rect', x: 40, y: 58, width: 190, height: 24,
      style: { backgroundColor: '#f59e0b', borderWidth: 0, borderRadius: 4 } },
    { id: id('badge-txt'), type: 'text', x: 40, y: 62, width: 190, height: 16,
      content: '⚠  NOT A TAX DOCUMENT', style: { fontSize: 9, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('pf-num'), type: 'text', x: 350, y: 28, width: 205, height: 20,
      content: '#PF-2024-0055', style: { fontSize: 13, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('pf-date'), type: 'text', x: 350, y: 54, width: 205, height: 16,
      content: 'Issued: 18 May 2024', style: { fontSize: 10, color: '#cbd5e1', textAlign: 'right' } },
    { id: id('pf-valid'), type: 'text', x: 350, y: 74, width: 205, height: 16,
      content: 'Valid until: 17 June 2024', style: { fontSize: 10, color: '#94a3b8', textAlign: 'right' } },

    // Validity notice
    { id: id('valid-bg'), type: 'rect', x: 40, y: 114, width: 515, height: 44,
      style: { backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fde68a', borderRadius: 6 } },
    { id: id('valid-txt'), type: 'richtext', x: 56, y: 122, width: 490, height: 28,
      htmlContent: '<p>This pro-forma invoice is issued for <strong>customs clearance, import authorisation, or advance payment</strong> purposes only. A formal tax invoice will be issued upon order confirmation and payment receipt.</p>' },

    // From / To
    { id: id('from-l'), type: 'text', x: 40, y: 170, width: 80, height: 14,
      content: 'SELLER', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('from-d'), type: 'richtext', x: 40, y: 188, width: 230, height: 70,
      htmlContent: '<p><strong>Atlas Machinery Ltd</strong></p><p>export@atlasmachinery.com</p><p>Unit 5, Industrial Park, Leeds LS1 1AA, UK</p><p>VAT: GB123456789 · EORI: GB123456789000</p>' },
    { id: id('to-l'), type: 'text', x: 330, y: 170, width: 80, height: 14,
      content: 'BUYER', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('to-d'), type: 'richtext', x: 330, y: 188, width: 225, height: 70,
      htmlContent: '<p><strong>Sunrise Industries Pvt. Ltd</strong></p><p>imports@sunriseindustries.in</p><p>Plot 12, MIDC Andheri, Mumbai 400093, India</p><p>IEC: 0312012345</p>' },

    // Divider
    { id: id('div1'), type: 'rect', x: 40, y: 266, width: 515, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },

    // Goods table
    { id: id('tbl'), type: 'table', x: 40, y: 282, width: 515, height: 150,
      style: { rows: 5, columns: 5, borderWidth: 1, borderColor: '#e5e7eb', cellPadding: 8 },
      headerRow: true, headerBgColor: '#f8fafc',
      columnWidths: [60, 185, 55, 95, 120], columnAlignments: ['center', 'left', 'center', 'right', 'right'],
      cellData: [
        ['HS CODE', 'DESCRIPTION OF GOODS', 'QTY', 'UNIT PRICE', 'TOTAL (GBP)'],
        ['8428.39', 'Industrial conveyor belt system (5 m)', '2', '£4,200.00', '£8,400.00'],
        ['8483.10', 'Drive shaft assembly — model DS-450', '4', '£890.00', '£3,560.00'],
        ['8501.52', 'Electric motor 15 kW, 3-phase, IP55', '2', '£1,150.00', '£2,300.00'],
        ['3926.90', 'Polymer sealing gasket set (box of 50)', '10', '£85.00', '£850.00'],
      ] },

    // Delivery & payment info
    { id: id('del-l'), type: 'text', x: 40, y: 448, width: 200, height: 14,
      content: 'DELIVERY & TERMS', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('del-d'), type: 'richtext', x: 40, y: 466, width: 280, height: 64,
      htmlContent: '<p><strong>Incoterms:</strong> CIF Mumbai Port</p><p><strong>Est. delivery:</strong> 6–8 weeks from order confirmation</p><p><strong>Country of origin:</strong> United Kingdom</p><p><strong>Payment:</strong> 50% advance, 50% prior to shipment</p>' },

    // Totals
    { id: id('sub-l'), type: 'text', x: 350, y: 456, width: 110, height: 18,
      content: 'Goods subtotal', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('sub-v'), type: 'text', x: 470, y: 456, width: 85, height: 18,
      content: '£15,110.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('freight-l'), type: 'text', x: 350, y: 478, width: 110, height: 18,
      content: 'Freight (CIF est.)', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('freight-v'), type: 'text', x: 470, y: 478, width: 85, height: 18,
      content: '£1,200.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('ins-l'), type: 'text', x: 350, y: 500, width: 110, height: 18,
      content: 'Insurance', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('ins-v'), type: 'text', x: 470, y: 500, width: 85, height: 18,
      content: '£230.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('div2'), type: 'rect', x: 350, y: 524, width: 205, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('tot-bg'), type: 'rect', x: 350, y: 532, width: 205, height: 44,
      style: { backgroundColor: '#334155', borderWidth: 0, borderRadius: 6 } },
    { id: id('tot-lbl'), type: 'text', x: 362, y: 539, width: 100, height: 14,
      content: 'PROFORMA TOTAL', style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('tot-val'), type: 'text', x: 362, y: 539, width: 181, height: 24,
      content: '£16,540.00', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },

    // Estimated delivery date callout
    { id: id('eta-bg'), type: 'rect', x: 40, y: 598, width: 515, height: 44,
      style: { backgroundColor: '#f0f9ff', borderWidth: 1, borderColor: '#7dd3fc', borderRadius: 6 } },
    { id: id('eta-txt'), type: 'richtext', x: 56, y: 607, width: 490, height: 28,
      htmlContent: '<p>📦 <strong>Estimated dispatch:</strong> Week of 1 July 2024 (subject to order confirmation by 17 June 2024). Quotation validity expires after this date.</p>' },

    // Footer
    { id: id('fl'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 40, y: 812, width: 515, height: 18,
      content: 'Atlas Machinery Ltd · export@atlasmachinery.com · This is NOT a tax invoice — no VAT charged on exports',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ═══════════════════════════════════════════════════════════════
// RECEIPTS
// ═══════════════════════════════════════════════════════════════

// Narrow receipt card centered on A4 — helper constants
const RX = 155; // left edge of receipt card
const RW = 285; // receipt card width

// ─────────────────────────────────────────────────────────────
// Retail POS Receipt — narrow format, SKU items, barcode
// ─────────────────────────────────────────────────────────────
function buildPosReceipt(id: (k: string) => string): SimpleElement[] {
  return [
    // Page background
    { id: id('pg-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f3f4f6', borderWidth: 0 } },
    // Receipt card
    { id: id('card'), type: 'rect', x: RX, y: 30, width: RW, height: 760,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 4 } },

    // Store header
    { id: id('store'), type: 'text', x: RX, y: 52, width: RW, height: 22,
      content: 'QuickMart Express', style: { fontSize: 16, color: '#111827', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('store-addr'), type: 'text', x: RX, y: 76, width: RW, height: 14,
      content: '42 High Street · Store #007', style: { fontSize: 9, color: '#6b7280', textAlign: 'center' } },
    { id: id('store-tel'), type: 'text', x: RX, y: 92, width: RW, height: 14,
      content: 'Tel: 01234 567 890', style: { fontSize: 9, color: '#6b7280', textAlign: 'center' } },
    { id: id('div0'), type: 'rect', x: RX + 10, y: 114, width: RW - 20, height: 1,
      style: { backgroundColor: '#d1d5db', borderWidth: 0 } },
    { id: id('meta'), type: 'text', x: RX, y: 122, width: RW, height: 12,
      content: 'Receipt #0018-2094  ·  18/05/2024 14:32  ·  Cashier: T. Malik',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
    { id: id('div1'), type: 'rect', x: RX + 10, y: 140, width: RW - 20, height: 1,
      style: { backgroundColor: '#d1d5db', borderWidth: 0 } },

    // Column headers
    { id: id('col-h'), type: 'text', x: RX + 10, y: 148, width: RW - 20, height: 14,
      content: 'ITEM / SKU                       QTY    PRICE',
      style: { fontSize: 8, color: '#6b7280', fontWeight: 'bold' } },
    { id: id('div2'), type: 'rect', x: RX + 10, y: 164, width: RW - 20, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },

    // Line items
    { id: id('tbl'), type: 'table', x: RX + 10, y: 168, width: RW - 20, height: 296,
      style: { rows: 8, columns: 3, borderWidth: 0, borderColor: '#e5e7eb', cellPadding: 5 },
      headerRow: false, zebraEnabled: true, zebraColor: '#f9fafb',
      columnWidths: [140, 40, 85], columnAlignments: ['left', 'center', 'right'],
      cellData: [
        ['Whole milk 2L  SKU-00441', '1', '$2.49'],
        ['Sourdough bread  SKU-01182', '2', '$7.98'],
        ['Free-range eggs 12pk  SKU-00872', '1', '$4.99'],
        ['Greek yoghurt 500g  SKU-03341', '1', '$3.49'],
        ['Orange juice 1L  SKU-00553', '1', '$3.29'],
        ['Pasta 500g (own brand)  SKU-02210', '3', '$5.07'],
        ['Pasta sauce — Tomato  SKU-02218', '2', '$5.58'],
        ['—  Loyalty discount  —', '', '-$1.00'],
      ] },

    // Divider
    { id: id('div3'), type: 'rect', x: RX + 10, y: 470, width: RW - 20, height: 1,
      style: { backgroundColor: '#d1d5db', borderWidth: 0 } },
    { id: id('sub-row'), type: 'text', x: RX + 10, y: 478, width: RW - 20, height: 16,
      content: 'Subtotal                                  $31.89',
      style: { fontSize: 10, color: '#374151' } },
    { id: id('tax-row'), type: 'text', x: RX + 10, y: 496, width: RW - 20, height: 16,
      content: 'VAT / Tax (0% on food)                     $0.00',
      style: { fontSize: 10, color: '#374151' } },
    { id: id('div4'), type: 'rect', x: RX + 10, y: 516, width: RW - 20, height: 1,
      style: { backgroundColor: '#d1d5db', borderWidth: 0 } },
    { id: id('tot-row'), type: 'text', x: RX + 10, y: 524, width: RW - 20, height: 22,
      content: 'TOTAL                                     $31.89',
      style: { fontSize: 14, color: '#111827', fontWeight: 'bold' } },
    { id: id('paid-row'), type: 'text', x: RX + 10, y: 548, width: RW - 20, height: 16,
      content: 'Card (Visa ····4291)                      $31.89',
      style: { fontSize: 10, color: '#374151' } },
    { id: id('change-row'), type: 'text', x: RX + 10, y: 566, width: RW - 20, height: 16,
      content: 'Change                                     $0.00',
      style: { fontSize: 10, color: '#374151' } },

    // Loyalty
    { id: id('div5'), type: 'rect', x: RX + 10, y: 590, width: RW - 20, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('loyalty'), type: 'text', x: RX, y: 598, width: RW, height: 14,
      content: 'Loyalty points earned: 31 pts  ·  Balance: 1,204 pts',
      style: { fontSize: 8, color: '#6b7280', textAlign: 'center' } },

    // Barcode
    { id: id('bc'), type: 'barcode', x: RX + 30, y: 622, width: RW - 60, height: 60,
      barcodeValue: '0018209420240518', barcodeType: 'code128' },
    { id: id('bc-num'), type: 'text', x: RX, y: 686, width: RW, height: 12,
      content: '0018-2094 · 2024-05-18', style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },

    // Footer
    { id: id('ft'), type: 'text', x: RX, y: 710, width: RW, height: 28,
      content: 'Thank you for shopping at QuickMart!\nquickmart.com  ·  Returns within 30 days with receipt',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Receipt — mirrored from buildPosReceipt. The receipt card itself is
// already centered (RX/RW symmetric around the page), so it needs no x
// repositioning — what changes is the table's column order (reversed so
// item/description reads rightmost) and the totals rows, which the LTR
// original fakes as single strings with manual space-padding; that trick
// doesn't survive translation, so these are reformatted as clean right-
// aligned "label: value" lines instead.
// ─────────────────────────────────────────────────────────────
function buildReceiptArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('pg-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f3f4f6', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: RX, y: 30, width: RW, height: 760,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 4 } },

    { id: id('store'), type: 'text', x: RX, y: 52, width: RW, height: 22,
      content: 'سوبر ماركت الواحة', style: { fontSize: 16, color: '#111827', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
    { id: id('store-addr'), type: 'text', x: RX, y: 76, width: RW, height: 14,
      content: 'شارع الملك عبدالعزيز · فرع رقم 007', style: { fontSize: 9, color: '#6b7280', textAlign: 'center' }, ...rtl },
    { id: id('store-tel'), type: 'text', x: RX, y: 92, width: RW, height: 14,
      content: 'هاتف: 011 234 5678', style: { fontSize: 9, color: '#6b7280', textAlign: 'center' }, ...rtl },
    { id: id('div0'), type: 'rect', x: RX + 10, y: 114, width: RW - 20, height: 1,
      style: { backgroundColor: '#d1d5db', borderWidth: 0 } },
    { id: id('meta'), type: 'text', x: RX, y: 122, width: RW, height: 12,
      content: 'رقم الإيصال: 0018-2094  ·  18/05/2024 14:32  ·  الكاشير: طارق مالك',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' }, ...rtl },
    { id: id('div1'), type: 'rect', x: RX + 10, y: 140, width: RW - 20, height: 1,
      style: { backgroundColor: '#d1d5db', borderWidth: 0 } },

    { id: id('col-h'), type: 'text', x: RX + 10, y: 148, width: RW - 20, height: 14,
      content: 'الصنف / الرمز    الكمية    السعر',
      style: { fontSize: 8, color: '#6b7280', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('div2'), type: 'rect', x: RX + 10, y: 164, width: RW - 20, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },

    // Column order reversed: price | qty | item (renders price leftmost, item rightmost)
    { id: id('tbl'), type: 'table', x: RX + 10, y: 168, width: RW - 20, height: 296,
      style: { rows: 8, columns: 3, borderWidth: 0, borderColor: '#e5e7eb', cellPadding: 5 },
      headerRow: false, zebraEnabled: true, zebraColor: '#f9fafb',
      columnWidths: [85, 40, 140], columnAlignments: ['right', 'center', 'right'],
      cellData: [
        ['2.49 ر.س', '1', 'حليب كامل الدسم 2 لتر — الرمز 00441'],
        ['7.98 ر.س', '2', 'خبز الصامولي — الرمز 01182'],
        ['4.99 ر.س', '1', 'بيض بلدي 12 حبة — الرمز 00872'],
        ['3.49 ر.س', '1', 'زبادي يوناني 500 جم — الرمز 03341'],
        ['3.29 ر.س', '1', 'عصير برتقال 1 لتر — الرمز 00553'],
        ['5.07 ر.س', '3', 'معكرونة 500 جم (منتج المتجر) — الرمز 02210'],
        ['5.58 ر.س', '2', 'صلصة معكرونة — طماطم — الرمز 02218'],
        ['-1.00 ر.س', '', '—  خصم الولاء  —'],
      ],
      ...rtl },

    { id: id('div3'), type: 'rect', x: RX + 10, y: 470, width: RW - 20, height: 1,
      style: { backgroundColor: '#d1d5db', borderWidth: 0 } },
    { id: id('sub-row'), type: 'text', x: RX + 10, y: 478, width: RW - 20, height: 16,
      content: 'المجموع الفرعي:  31.89 ر.س',
      style: { fontSize: 10, color: '#374151', textAlign: 'right' }, ...rtl },
    { id: id('tax-row'), type: 'text', x: RX + 10, y: 496, width: RW - 20, height: 16,
      content: 'الضريبة (0% على الأغذية):  0.00 ر.س',
      style: { fontSize: 10, color: '#374151', textAlign: 'right' }, ...rtl },
    { id: id('div4'), type: 'rect', x: RX + 10, y: 516, width: RW - 20, height: 1,
      style: { backgroundColor: '#d1d5db', borderWidth: 0 } },
    { id: id('tot-row'), type: 'text', x: RX + 10, y: 524, width: RW - 20, height: 22,
      content: 'الإجمالي:  31.89 ر.س',
      style: { fontSize: 14, color: '#111827', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('paid-row'), type: 'text', x: RX + 10, y: 548, width: RW - 20, height: 16,
      content: 'فيزا ····4291:  31.89 ر.س',
      style: { fontSize: 10, color: '#374151', textAlign: 'right' }, ...rtl },
    { id: id('change-row'), type: 'text', x: RX + 10, y: 566, width: RW - 20, height: 16,
      content: 'الباقي:  0.00 ر.س',
      style: { fontSize: 10, color: '#374151', textAlign: 'right' }, ...rtl },

    { id: id('div5'), type: 'rect', x: RX + 10, y: 590, width: RW - 20, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('loyalty'), type: 'text', x: RX, y: 598, width: RW, height: 14,
      content: 'نقاط الولاء المكتسبة: 31 نقطة  ·  الرصيد: 1,204 نقطة',
      style: { fontSize: 8, color: '#6b7280', textAlign: 'center' }, ...rtl },

    { id: id('bc'), type: 'barcode', x: RX + 30, y: 622, width: RW - 60, height: 60,
      barcodeValue: '0018209420240518', barcodeType: 'code128' },
    { id: id('bc-num'), type: 'text', x: RX, y: 686, width: RW, height: 12,
      content: '0018-2094 · 2024-05-18', style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' }, ...rtl },

    { id: id('ft'), type: 'text', x: RX, y: 710, width: RW, height: 28,
      content: 'شكراً لتسوقكم في سوبر ماركت الواحة!\nalwaha-market.com  ·  الإرجاع خلال 30 يومًا مع الإيصال',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' }, ...rtl },
  ];
}

// ─────────────────────────────────────────────────────────────
// Restaurant Receipt — table, covers, seat orders, tip lines
// ─────────────────────────────────────────────────────────────
function buildRestaurantReceipt(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('pg-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#faf9f6', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: RX, y: 24, width: RW, height: 794,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 4 } },

    // Header
    { id: id('rest-name'), type: 'text', x: RX, y: 46, width: RW, height: 26,
      content: 'La Terrasse', style: { fontSize: 20, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('rest-tag'), type: 'text', x: RX, y: 74, width: RW, height: 14,
      content: 'Modern French Bistro', style: { fontSize: 9, color: '#78716c', textAlign: 'center' } },
    { id: id('div0'), type: 'rect', x: RX + 10, y: 96, width: RW - 20, height: 1,
      style: { backgroundColor: '#d6d3d1', borderWidth: 0 } },

    // Table info
    { id: id('tbl-info'), type: 'richtext', x: RX + 10, y: 104, width: RW - 20, height: 46,
      htmlContent: '<p><strong>Table 12</strong>  ·  Covers: 4  ·  Server: Sophie</p><p>18 May 2024  ·  Check #2094  ·  Opened: 19:42</p>' },
    { id: id('div1'), type: 'rect', x: RX + 10, y: 152, width: RW - 20, height: 1,
      style: { backgroundColor: '#e7e5e4', borderWidth: 0 } },

    // Food items
    { id: id('cat1'), type: 'text', x: RX + 10, y: 160, width: RW - 20, height: 14,
      content: 'STARTERS', style: { fontSize: 8, color: '#a78bfa', fontWeight: 'bold' } },
    { id: id('tbl1'), type: 'table', x: RX + 10, y: 176, width: RW - 20, height: 62,
      style: { rows: 3, columns: 2, borderWidth: 0, cellPadding: 4 },
      headerRow: false, columnWidths: [175, 90], columnAlignments: ['left', 'right'],
      cellData: [
        ['French onion soup (×2)', '$26.00'],
        ['Duck pâté with brioche', '$18.00'],
        ['Burrata with heritage tomatoes', '$22.00'],
      ] },

    { id: id('cat2'), type: 'text', x: RX + 10, y: 244, width: RW - 20, height: 14,
      content: 'MAINS', style: { fontSize: 8, color: '#a78bfa', fontWeight: 'bold' } },
    { id: id('tbl2'), type: 'table', x: RX + 10, y: 260, width: RW - 20, height: 62,
      style: { rows: 3, columns: 2, borderWidth: 0, cellPadding: 4 },
      headerRow: false, columnWidths: [175, 90], columnAlignments: ['left', 'right'],
      cellData: [
        ['Beef bourguignon', '$38.00'],
        ['Pan-roasted salmon', '$34.00'],
        ['Wild mushroom risotto (v)', '$29.00'],
      ] },

    { id: id('cat3'), type: 'text', x: RX + 10, y: 328, width: RW - 20, height: 14,
      content: 'DRINKS', style: { fontSize: 8, color: '#a78bfa', fontWeight: 'bold' } },
    { id: id('tbl3'), type: 'table', x: RX + 10, y: 344, width: RW - 20, height: 62,
      style: { rows: 3, columns: 2, borderWidth: 0, cellPadding: 4 },
      headerRow: false, columnWidths: [175, 90], columnAlignments: ['left', 'right'],
      cellData: [
        ['Côtes du Rhône 500ml carafe', '$42.00'],
        ['Sparkling water (×2)', '$10.00'],
        ['Espresso (×3)', '$15.00'],
      ] },

    // Divider
    { id: id('div2'), type: 'rect', x: RX + 10, y: 412, width: RW - 20, height: 1,
      style: { backgroundColor: '#d6d3d1', borderWidth: 0 } },
    { id: id('sub'), type: 'text', x: RX + 10, y: 420, width: RW - 20, height: 16,
      content: 'Subtotal                              $234.00',
      style: { fontSize: 10, color: '#374151' } },
    { id: id('service'), type: 'text', x: RX + 10, y: 438, width: RW - 20, height: 16,
      content: 'Service charge (12.5%)                 $29.25',
      style: { fontSize: 10, color: '#374151' } },
    { id: id('div3'), type: 'rect', x: RX + 10, y: 458, width: RW - 20, height: 1,
      style: { backgroundColor: '#d6d3d1', borderWidth: 0 } },
    { id: id('total'), type: 'text', x: RX + 10, y: 466, width: RW - 20, height: 22,
      content: 'TOTAL                                 $263.25',
      style: { fontSize: 14, color: '#111827', fontWeight: 'bold' } },
    { id: id('paid'), type: 'text', x: RX + 10, y: 490, width: RW - 20, height: 16,
      content: 'Paid (Mastercard ····7823)            $263.25',
      style: { fontSize: 10, color: '#374151' } },

    // Tip suggestion
    { id: id('div4'), type: 'rect', x: RX + 10, y: 514, width: RW - 20, height: 1,
      style: { backgroundColor: '#e7e5e4', borderWidth: 0 } },
    { id: id('tip-lbl'), type: 'text', x: RX, y: 522, width: RW, height: 12,
      content: 'ADD AN ADDITIONAL TIP?', style: { fontSize: 8, color: '#78716c', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('tbl-tip'), type: 'table', x: RX + 10, y: 538, width: RW - 20, height: 40,
      style: { rows: 2, columns: 3, borderWidth: 1, borderColor: '#e7e5e4', cellPadding: 6 },
      headerRow: true, headerBgColor: '#fafaf9',
      columnWidths: [83, 83, 83], columnAlignments: ['center', 'center', 'center'],
      cellData: [
        ['10%', '15%', '20%'],
        ['$26.33', '$39.49', '$52.65'],
      ] },
    { id: id('tip-blank'), type: 'text', x: RX + 10, y: 584, width: RW - 20, height: 16,
      content: 'Custom tip: _______________  Total: _______________',
      style: { fontSize: 9, color: '#9ca3af' } },

    // Footer
    { id: id('div5'), type: 'rect', x: RX + 10, y: 610, width: RW - 20, height: 1,
      style: { backgroundColor: '#e7e5e4', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: RX, y: 620, width: RW, height: 28,
      content: 'Thank you for dining with us!\nlaterrasse.com  ·  Reservations: 020 1234 5678',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Hotel Receipt / Folio — stay dates, extras, folio number
// ─────────────────────────────────────────────────────────────
function buildHotelReceipt(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hbg'), type: 'rect', x: 0, y: 0, width: 595, height: 112,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('hotel'), type: 'text', x: 40, y: 26, width: 280, height: 28,
      content: 'The Meridian Grand', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('hotel-tag'), type: 'text', x: 40, y: 58, width: 280, height: 16,
      content: '5 Harbour View, Sydney NSW 2000 · Australia', style: { fontSize: 10, color: '#93c5fd' } },
    { id: id('hotel-tel'), type: 'text', x: 40, y: 78, width: 280, height: 16,
      content: '+61 2 9000 1234 · reservations@meridiangrand.com', style: { fontSize: 9, color: '#60a5fa' } },
    { id: id('folio-lbl'), type: 'text', x: 370, y: 28, width: 185, height: 14,
      content: 'GUEST FOLIO', style: { fontSize: 10, color: '#93c5fd', textAlign: 'right' } },
    { id: id('folio-num'), type: 'text', x: 370, y: 46, width: 185, height: 20,
      content: '#MG-F-2024-8821', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('folio-date'), type: 'text', x: 370, y: 70, width: 185, height: 16,
      content: 'Printed: 18 May 2024', style: { fontSize: 9, color: '#93c5fd', textAlign: 'right' } },

    // Guest info row
    { id: id('guest-bg'), type: 'rect', x: 40, y: 126, width: 515, height: 58,
      style: { backgroundColor: '#eff6ff', borderWidth: 1, borderColor: '#bfdbfe', borderRadius: 6 } },
    { id: id('guest-d'), type: 'richtext', x: 56, y: 134, width: 260, height: 42,
      htmlContent: '<p><strong>Mr James & Dr Emily Thornton</strong></p><p>Conf: 3MG-2024-T88 · Loyalty: GOLD #MG-441987</p>' },
    { id: id('stay-d'), type: 'richtext', x: 340, y: 134, width: 200, height: 42,
      htmlContent: '<p><strong>Check-in:</strong> 15 May 2024 (15:00)</p><p><strong>Check-out:</strong> 18 May 2024 (11:30)  ·  3 nights</p>' },

    // Room details
    { id: id('room-bg'), type: 'rect', x: 40, y: 196, width: 515, height: 32,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0, borderRadius: 4 } },
    { id: id('room-txt'), type: 'text', x: 56, y: 206, width: 400, height: 14,
      content: 'Room 1204 — Deluxe Harbour View King  ·  Non-smoking  ·  $420.00 / night',
      style: { fontSize: 10, color: '#ffffff' } },

    // Charges table
    { id: id('charges-lbl'), type: 'text', x: 40, y: 242, width: 200, height: 14,
      content: 'ITEMISED CHARGES', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('tbl'), type: 'table', x: 40, y: 260, width: 515, height: 282,
      style: { rows: 10, columns: 4, borderWidth: 1, borderColor: '#e5e7eb', cellPadding: 8 },
      headerRow: true, headerBgColor: '#f8fafc', zebraEnabled: true, zebraColor: '#f9fafb',
      columnWidths: [80, 225, 95, 115], columnAlignments: ['center', 'left', 'center', 'right'],
      cellData: [
        ['DATE', 'DESCRIPTION', 'REFERENCE', 'AMOUNT'],
        ['15 May', 'Room rate — Deluxe Harbour View King', 'ROOM', '$420.00'],
        ['15 May', 'City tourism levy', 'TAX', '$12.60'],
        ['15 May', 'Minibar consumption (beer ×2, water ×2)', 'MINI', '$38.00'],
        ['16 May', 'Room rate — Deluxe Harbour View King', 'ROOM', '$420.00'],
        ['16 May', 'City tourism levy', 'TAX', '$12.60'],
        ['16 May', 'In-room dining — Breakfast for two', 'F&B', '$86.00'],
        ['16 May', 'Valet parking (24 h)', 'PARK', '$55.00'],
        ['17 May', 'Room rate — Deluxe Harbour View King', 'ROOM', '$420.00'],
        ['17 May', 'City tourism levy', 'TAX', '$12.60'],
      ] },

    // Totals
    { id: id('sub-l'), type: 'text', x: 350, y: 560, width: 110, height: 18,
      content: 'Room charges', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('sub-v'), type: 'text', x: 470, y: 560, width: 85, height: 18,
      content: '$1,260.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('ext-l'), type: 'text', x: 350, y: 582, width: 110, height: 18,
      content: 'Extras & F&B', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('ext-v'), type: 'text', x: 470, y: 582, width: 85, height: 18,
      content: '$179.00', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('tax-l'), type: 'text', x: 350, y: 604, width: 110, height: 18,
      content: 'Tourism levies', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('tax-v'), type: 'text', x: 470, y: 604, width: 85, height: 18,
      content: '$37.80', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('div2'), type: 'rect', x: 350, y: 628, width: 205, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('tot-bg'), type: 'rect', x: 350, y: 636, width: 205, height: 44,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0, borderRadius: 6 } },
    { id: id('tot-lbl'), type: 'text', x: 362, y: 643, width: 85, height: 14,
      content: 'TOTAL FOLIO', style: { fontSize: 8, color: '#93c5fd', fontWeight: 'bold' } },
    { id: id('tot-val'), type: 'text', x: 362, y: 643, width: 181, height: 24,
      content: '$1,476.80', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('paid-note'), type: 'text', x: 350, y: 688, width: 205, height: 16,
      content: 'Settled: Visa ····3892 on check-out',
      style: { fontSize: 9, color: '#6b7280', textAlign: 'right' } },

    // Footer
    { id: id('fl'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 40, y: 812, width: 515, height: 18,
      content: 'The Meridian Grand · meridiangrand.com · GST included in all rates · ABN 11 222 333 444',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Online Order Confirmation — order card, delivery ETA, QR
// ─────────────────────────────────────────────────────────────
function buildOnlineOrderReceipt(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hbg'), type: 'rect', x: 0, y: 0, width: 595, height: 96,
      style: { backgroundColor: '#4f46e5', borderWidth: 0 } },
    { id: id('brand'), type: 'text', x: 40, y: 24, width: 220, height: 26,
      content: 'NestShop', style: { fontSize: 22, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('brand-tag'), type: 'text', x: 40, y: 54, width: 220, height: 16,
      content: 'Order Confirmation', style: { fontSize: 11, color: '#c7d2fe' } },
    { id: id('ord-num'), type: 'text', x: 310, y: 28, width: 245, height: 18,
      content: 'Order #NS-2024-192847', style: { fontSize: 12, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('ord-date'), type: 'text', x: 310, y: 52, width: 245, height: 16,
      content: 'Placed: 18 May 2024 at 10:14', style: { fontSize: 10, color: '#c7d2fe', textAlign: 'right' } },
    { id: id('ord-status'), type: 'text', x: 310, y: 70, width: 245, height: 16,
      content: '✅  Payment confirmed', style: { fontSize: 10, color: '#a5b4fc', textAlign: 'right' } },

    // ETA banner
    { id: id('eta-bg'), type: 'rect', x: 40, y: 112, width: 515, height: 52,
      style: { backgroundColor: '#eef2ff', borderWidth: 1, borderColor: '#c7d2fe', borderRadius: 8 } },
    { id: id('eta-icon'), type: 'text', x: 56, y: 124, width: 30, height: 24,
      content: '🚚', style: { fontSize: 20 } },
    { id: id('eta-lbl'), type: 'text', x: 90, y: 122, width: 200, height: 14,
      content: 'ESTIMATED DELIVERY', style: { fontSize: 8, color: '#4f46e5', fontWeight: 'bold' } },
    { id: id('eta-val'), type: 'text', x: 90, y: 138, width: 280, height: 18,
      content: 'Monday 20 May 2024  ·  Between 09:00 – 13:00',
      style: { fontSize: 12, color: '#3730a3', fontWeight: 'bold' } },
    { id: id('eta-qr-lbl'), type: 'text', x: 460, y: 120, width: 80, height: 12,
      content: 'TRACK ORDER', style: { fontSize: 7, color: '#6366f1', textAlign: 'center' } },
    { id: id('eta-qr'), type: 'qrcode', x: 462, y: 134, width: 72, height: 72,
      qrValue: 'https://nestshop.com/track/NS-2024-192847' },

    // Customer + shipping
    { id: id('cust-l'), type: 'text', x: 40, y: 182, width: 80, height: 14,
      content: 'ORDERED BY', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('cust-d'), type: 'richtext', x: 40, y: 200, width: 230, height: 52,
      htmlContent: '<p><strong>Sarah Chen</strong></p><p>sarah.chen@email.com  ·  +1 650 555 0199</p>' },
    { id: id('ship-l'), type: 'text', x: 310, y: 182, width: 80, height: 14,
      content: 'DELIVER TO', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('ship-d'), type: 'richtext', x: 310, y: 200, width: 245, height: 52,
      htmlContent: '<p>1428 Elm Street, Apartment 5C</p><p>San Jose, CA 95101, United States</p>' },

    // Divider
    { id: id('div1'), type: 'rect', x: 40, y: 260, width: 515, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },

    // Order items
    { id: id('tbl'), type: 'table', x: 40, y: 276, width: 515, height: 172,
      style: { rows: 5, columns: 4, borderWidth: 1, borderColor: '#e5e7eb', cellPadding: 9 },
      headerRow: true, headerBgColor: '#eef2ff',
      columnWidths: [220, 70, 100, 125], columnAlignments: ['left', 'center', 'right', 'right'],
      cellData: [
        ['ITEM', 'QTY', 'UNIT PRICE', 'TOTAL'],
        ['Bamboo bath towel set (grey, 4-pack)', '1', '$49.99', '$49.99'],
        ['Ceramic pour-over coffee set', '1', '$34.99', '$34.99'],
        ['Beeswax food wraps — medium ×12', '2', '$14.99', '$29.98'],
        ['Recycled glass storage jars (set of 6)', '1', '$28.99', '$28.99'],
      ] },

    // Totals
    { id: id('sub-l'), type: 'text', x: 350, y: 466, width: 110, height: 18,
      content: 'Subtotal', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('sub-v'), type: 'text', x: 470, y: 466, width: 85, height: 18,
      content: '$143.95', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('ship-l'), type: 'text', x: 350, y: 488, width: 110, height: 18,
      content: 'Shipping', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('ship-v'), type: 'text', x: 470, y: 488, width: 85, height: 18,
      content: 'FREE', style: { fontSize: 11, color: '#059669', textAlign: 'right' } },
    { id: id('tax-l'), type: 'text', x: 350, y: 510, width: 110, height: 18,
      content: 'Tax (9.25%)', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('tax-v'), type: 'text', x: 470, y: 510, width: 85, height: 18,
      content: '$13.32', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('div2'), type: 'rect', x: 350, y: 534, width: 205, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('tot-bg'), type: 'rect', x: 350, y: 542, width: 205, height: 44,
      style: { backgroundColor: '#4f46e5', borderWidth: 0, borderRadius: 6 } },
    { id: id('tot-lbl'), type: 'text', x: 362, y: 549, width: 85, height: 14,
      content: 'ORDER TOTAL', style: { fontSize: 8, color: '#c7d2fe', fontWeight: 'bold' } },
    { id: id('tot-val'), type: 'text', x: 362, y: 549, width: 181, height: 24,
      content: '$157.27', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('paid'), type: 'text', x: 350, y: 594, width: 205, height: 16,
      content: 'Paid via Apple Pay', style: { fontSize: 10, color: '#6b7280', textAlign: 'right' } },

    // Returns note
    { id: id('ret-bg'), type: 'rect', x: 40, y: 630, width: 515, height: 44,
      style: { backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#86efac', borderRadius: 6 } },
    { id: id('ret-txt'), type: 'richtext', x: 56, y: 640, width: 490, height: 26,
      htmlContent: '<p>📦 <strong>Free 60-day returns.</strong> Start your return at nestshop.com/returns. Original packaging not required.</p>' },

    { id: id('fl'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 40, y: 812, width: 515, height: 18,
      content: 'NestShop Inc. · support@nestshop.com · nestshop.com · Sustainable shopping, delivered',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Event Ticket Receipt — event name, seat, QR, cancellation
// ─────────────────────────────────────────────────────────────
function buildEventTicketReceipt(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hbg'), type: 'rect', x: 0, y: 0, width: 595, height: 130,
      style: { backgroundColor: '#18181b', borderWidth: 0 } },
    { id: id('event-name'), type: 'text', x: 40, y: 24, width: 400, height: 34,
      content: 'ELECTRA FEST 2024', style: { fontSize: 26, color: '#facc15', fontWeight: 'bold' } },
    { id: id('event-sub'), type: 'text', x: 40, y: 62, width: 400, height: 18,
      content: 'Electronic Music Festival · Sydney Showground', style: { fontSize: 13, color: '#d4d4d8' } },
    { id: id('event-date'), type: 'text', x: 40, y: 84, width: 400, height: 16,
      content: '25 May 2024  ·  Gates open 15:00  ·  All-day event', style: { fontSize: 11, color: '#a1a1aa' } },
    { id: id('receipt-num'), type: 'text', x: 40, y: 104, width: 400, height: 14,
      content: 'Order #EF-2024-58821  ·  Issued: 18 May 2024', style: { fontSize: 9, color: '#71717a' } },

    // QR entry code
    { id: id('qr-bg'), type: 'rect', x: 462, y: 18, width: 93, height: 110,
      style: { backgroundColor: '#ffffff', borderWidth: 0, borderRadius: 6 } },
    { id: id('qr'), type: 'qrcode', x: 468, y: 22, width: 82, height: 82,
      qrValue: 'EF2024-58821-GATE-A-GA' },
    { id: id('qr-lbl'), type: 'text', x: 462, y: 108, width: 93, height: 14,
      content: 'SCAN AT GATE', style: { fontSize: 7, color: '#111827', fontWeight: 'bold', textAlign: 'center' } },

    // Ticket strip
    { id: id('strip-bg'), type: 'rect', x: 40, y: 146, width: 515, height: 110,
      style: { backgroundColor: '#facc15', borderWidth: 0, borderRadius: 8 } },
    { id: id('seat-lbl'), type: 'text', x: 56, y: 158, width: 80, height: 14,
      content: 'SECTION', style: { fontSize: 8, color: '#713f12', fontWeight: 'bold' } },
    { id: id('seat-val'), type: 'text', x: 56, y: 174, width: 100, height: 30,
      content: 'GA', style: { fontSize: 26, color: '#1c1917', fontWeight: 'bold' } },
    { id: id('row-lbl'), type: 'text', x: 180, y: 158, width: 80, height: 14,
      content: 'TICKET TYPE', style: { fontSize: 8, color: '#713f12', fontWeight: 'bold' } },
    { id: id('row-val'), type: 'text', x: 180, y: 174, width: 160, height: 30,
      content: 'General Admission', style: { fontSize: 18, color: '#1c1917', fontWeight: 'bold' } },
    { id: id('gate-lbl'), type: 'text', x: 380, y: 158, width: 80, height: 14,
      content: 'GATE', style: { fontSize: 8, color: '#713f12', fontWeight: 'bold' } },
    { id: id('gate-val'), type: 'text', x: 380, y: 174, width: 80, height: 30,
      content: 'A', style: { fontSize: 26, color: '#1c1917', fontWeight: 'bold' } },
    { id: id('age-lbl'), type: 'text', x: 460, y: 158, width: 80, height: 14,
      content: 'AGE RATING', style: { fontSize: 8, color: '#713f12', fontWeight: 'bold' } },
    { id: id('age-val'), type: 'text', x: 460, y: 174, width: 80, height: 30,
      content: '18+', style: { fontSize: 22, color: '#991b1b', fontWeight: 'bold' } },
    { id: id('name-lbl'), type: 'text', x: 56, y: 216, width: 200, height: 12,
      content: 'TICKET HOLDER', style: { fontSize: 8, color: '#713f12', fontWeight: 'bold' } },
    { id: id('name-val'), type: 'text', x: 56, y: 230, width: 300, height: 16,
      content: 'Jordan Kim', style: { fontSize: 12, color: '#1c1917', fontWeight: 'bold' } },

    // Divider — perforated look
    { id: id('perf1'), type: 'rect', x: 40, y: 266, width: 515, height: 2,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },

    // Booking details
    { id: id('bk-lbl'), type: 'text', x: 40, y: 280, width: 200, height: 14,
      content: 'BOOKING DETAILS', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('tbl'), type: 'table', x: 40, y: 298, width: 515, height: 106,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e5e7eb', cellPadding: 8 },
      headerRow: true, headerBgColor: '#fafafa',
      columnWidths: [200, 180, 135], columnAlignments: ['left', 'left', 'right'],
      cellData: [
        ['TICKET', 'PURCHASER', 'PRICE'],
        ['General Admission × 1 (Jordan Kim)', 'jordan.kim@email.com', '$149.00'],
        ['General Admission × 1 (Alex Park)', 'jordan.kim@email.com', '$149.00'],
        ['Service fee (×2)', '', '$19.80'],
      ] },

    // Total
    { id: id('tot-row'), type: 'text', x: 380, y: 414, width: 175, height: 22,
      content: 'ORDER TOTAL    $317.80', style: { fontSize: 13, color: '#111827', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('paid-row'), type: 'text', x: 380, y: 438, width: 175, height: 16,
      content: 'Paid: Visa ····2029', style: { fontSize: 10, color: '#6b7280', textAlign: 'right' } },

    // Cancellation policy
    { id: id('cancel-bg'), type: 'rect', x: 40, y: 474, width: 515, height: 72,
      style: { backgroundColor: '#fff7ed', borderWidth: 1, borderColor: '#fed7aa', borderRadius: 6 } },
    { id: id('cancel-lbl'), type: 'text', x: 56, y: 482, width: 200, height: 14,
      content: 'CANCELLATION POLICY', style: { fontSize: 8, color: '#c2410c', fontWeight: 'bold' } },
    { id: id('cancel-txt'), type: 'richtext', x: 56, y: 498, width: 490, height: 40,
      htmlContent: '<p>Tickets are <strong>non-refundable</strong> but may be transferred to another attendee up to <strong>24 hours before the event</strong> via electrafest.com/transfer. In the event of cancellation by the organiser, a full refund will be issued automatically.</p>' },

    { id: id('fl'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 40, y: 812, width: 515, height: 18,
      content: 'Electra Fest 2024 · electrafest.com · Promoter: Big Night Events Pty Ltd · ABN 33 111 222 333',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Donation Receipt — charity, amount in words, tax statement
// ─────────────────────────────────────────────────────────────
function buildDonationReceipt(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hbg'), type: 'rect', x: 0, y: 0, width: 595, height: 110,
      style: { backgroundColor: '#065f46', borderWidth: 0 } },
    { id: id('org-name'), type: 'text', x: 40, y: 24, width: 320, height: 28,
      content: 'GreenEarth Foundation', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('org-tag'), type: 'text', x: 40, y: 56, width: 320, height: 16,
      content: 'Registered Charity · Environmental Conservation', style: { fontSize: 11, color: '#6ee7b7' } },
    { id: id('org-reg'), type: 'text', x: 40, y: 76, width: 320, height: 16,
      content: 'Charity No: 1098765 · EIN: 47-1234567', style: { fontSize: 9, color: '#34d399' } },
    { id: id('receipt-lbl'), type: 'text', x: 400, y: 30, width: 155, height: 20,
      content: 'DONATION RECEIPT', style: { fontSize: 12, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('receipt-num'), type: 'text', x: 400, y: 56, width: 155, height: 16,
      content: '#GEF-2024-D-8821', style: { fontSize: 10, color: '#6ee7b7', textAlign: 'right' } },
    { id: id('receipt-date'), type: 'text', x: 400, y: 76, width: 155, height: 16,
      content: '18 May 2024', style: { fontSize: 10, color: '#34d399', textAlign: 'right' } },

    // Donor info
    { id: id('donor-lbl'), type: 'text', x: 40, y: 128, width: 80, height: 14,
      content: 'DONOR', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('donor-d'), type: 'richtext', x: 40, y: 146, width: 300, height: 56,
      htmlContent: '<p><strong>Margaret & William Hartley</strong></p><p>margaret.hartley@email.com</p><p>14 Oak Lane, Edinburgh EH1 2AB, United Kingdom</p>' },

    // Divider
    { id: id('div1'), type: 'rect', x: 40, y: 210, width: 515, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },

    // Donation amount highlight
    { id: id('amt-bg'), type: 'rect', x: 40, y: 226, width: 515, height: 80,
      style: { backgroundColor: '#ecfdf5', borderWidth: 2, borderColor: '#6ee7b7', borderRadius: 8 } },
    { id: id('amt-lbl'), type: 'text', x: 56, y: 238, width: 200, height: 14,
      content: 'DONATION AMOUNT', style: { fontSize: 8, color: '#065f46', fontWeight: 'bold' } },
    { id: id('amt-val'), type: 'text', x: 56, y: 256, width: 200, height: 34,
      content: '£500.00', style: { fontSize: 28, color: '#065f46', fontWeight: 'bold' } },
    { id: id('amt-words'), type: 'text', x: 270, y: 256, width: 270, height: 34,
      content: 'FIVE HUNDRED POUNDS STERLING', style: { fontSize: 11, color: '#047857', fontWeight: 'bold' } },
    { id: id('amt-type'), type: 'text', x: 270, y: 278, width: 270, height: 16,
      content: 'One-time donation · via Bank Transfer', style: { fontSize: 9, color: '#059669' } },

    // Campaign allocation
    { id: id('camp-lbl'), type: 'text', x: 40, y: 322, width: 200, height: 14,
      content: 'DONATION ALLOCATION', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('tbl'), type: 'table', x: 40, y: 340, width: 515, height: 84,
      style: { rows: 3, columns: 3, borderWidth: 1, borderColor: '#d1fae5', cellPadding: 9 },
      headerRow: true, headerBgColor: '#ecfdf5',
      columnWidths: [240, 140, 135], columnAlignments: ['left', 'center', 'right'],
      cellData: [
        ['PROGRAMME', 'ALLOCATION', 'AMOUNT'],
        ['Amazon Reforestation Fund', '60%', '£300.00'],
        ['Ocean Plastic Clean-up Initiative', '40%', '£200.00'],
      ] },

    // Tax deduction statement
    { id: id('tax-bg'), type: 'rect', x: 40, y: 442, width: 515, height: 100,
      style: { backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#bbf7d0', borderRadius: 6 } },
    { id: id('tax-lbl'), type: 'text', x: 56, y: 452, width: 300, height: 14,
      content: 'TAX DEDUCTION STATEMENT', style: { fontSize: 8, color: '#065f46', fontWeight: 'bold' } },
    { id: id('tax-txt'), type: 'richtext', x: 56, y: 470, width: 480, height: 64,
      htmlContent: '<p>GreenEarth Foundation is a registered charity under the Charities Act 2011 (Charity No. 1098765). This donation may be eligible for <strong>Gift Aid</strong> (UK taxpayers) or tax deductions under your country\'s applicable law. Please retain this receipt for your tax records.</p><p><strong>Gift Aid declaration:</strong> If you are a UK taxpayer and have completed a Gift Aid declaration, we can claim an additional 25p per £1 donated at no cost to you.</p>' },

    // Impact note
    { id: id('impact-bg'), type: 'rect', x: 40, y: 556, width: 515, height: 60,
      style: { backgroundColor: '#065f46', borderWidth: 0, borderRadius: 6 } },
    { id: id('impact-txt'), type: 'richtext', x: 56, y: 566, width: 490, height: 42,
      htmlContent: '<p style="color:#ffffff"><strong>Your impact:</strong> Your £500 will plant approximately <strong>250 trees</strong> in the Amazon and fund the removal of <strong>125 kg of ocean plastic</strong>. Thank you for making a real difference.</p>' },

    { id: id('fl'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 40, y: 812, width: 515, height: 18,
      content: 'GreenEarth Foundation · donate@greenearth.org · greenearth.org · Charity No. 1098765',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Parking / Toll Receipt — entry/exit times, plate, payment
// ─────────────────────────────────────────────────────────────
function buildParkingReceipt(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('pg-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#1c1917', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: RX, y: 30, width: RW, height: 660,
      style: { backgroundColor: '#ffffff', borderWidth: 0, borderRadius: 8 } },

    // Header
    { id: id('hbg'), type: 'rect', x: RX, y: 30, width: RW, height: 80,
      style: { backgroundColor: '#f59e0b', borderWidth: 0, borderRadius: 8 } },
    { id: id('park-name'), type: 'text', x: RX, y: 48, width: RW, height: 24,
      content: 'CityPark', style: { fontSize: 20, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('park-loc'), type: 'text', x: RX, y: 74, width: RW, height: 14,
      content: 'Central Station Car Park · Level B2', style: { fontSize: 9, color: '#78350f', textAlign: 'center' } },

    // Receipt meta
    { id: id('meta'), type: 'text', x: RX + 10, y: 120, width: RW - 20, height: 12,
      content: 'Receipt #CPK-2024-0049918  ·  18 May 2024',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
    { id: id('div0'), type: 'rect', x: RX + 10, y: 138, width: RW - 20, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },

    // Plate
    { id: id('plate-bg'), type: 'rect', x: RX + 20, y: 150, width: RW - 40, height: 50,
      style: { backgroundColor: '#fef3c7', borderWidth: 2, borderColor: '#f59e0b', borderRadius: 6 } },
    { id: id('plate-lbl'), type: 'text', x: RX + 20, y: 156, width: RW - 40, height: 14,
      content: 'VEHICLE REGISTRATION', style: { fontSize: 7, color: '#92400e', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('plate-val'), type: 'text', x: RX + 20, y: 172, width: RW - 40, height: 22,
      content: 'AB 12 XYZ', style: { fontSize: 18, color: '#1c1917', fontWeight: 'bold', textAlign: 'center' } },

    // Time info
    { id: id('div1'), type: 'rect', x: RX + 10, y: 214, width: RW - 20, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('entry-lbl'), type: 'text', x: RX + 10, y: 224, width: (RW - 20) / 2, height: 12,
      content: 'ENTRY', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('exit-lbl'), type: 'text', x: RX + 10 + (RW - 20) / 2, y: 224, width: (RW - 20) / 2, height: 12,
      content: 'EXIT', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('entry-val'), type: 'text', x: RX + 10, y: 238, width: (RW - 20) / 2, height: 22,
      content: '09:14', style: { fontSize: 18, color: '#111827', fontWeight: 'bold' } },
    { id: id('exit-val'), type: 'text', x: RX + 10 + (RW - 20) / 2, y: 238, width: (RW - 20) / 2, height: 22,
      content: '13:47', style: { fontSize: 18, color: '#111827', fontWeight: 'bold' } },
    { id: id('entry-date'), type: 'text', x: RX + 10, y: 262, width: (RW - 20) / 2, height: 14,
      content: '18 May 2024', style: { fontSize: 10, color: '#6b7280' } },
    { id: id('exit-date'), type: 'text', x: RX + 10 + (RW - 20) / 2, y: 262, width: (RW - 20) / 2, height: 14,
      content: '18 May 2024', style: { fontSize: 10, color: '#6b7280' } },

    // Duration
    { id: id('dur-bg'), type: 'rect', x: RX + 20, y: 286, width: RW - 40, height: 44,
      style: { backgroundColor: '#111827', borderWidth: 0, borderRadius: 6 } },
    { id: id('dur-lbl'), type: 'text', x: RX + 20, y: 294, width: RW - 40, height: 14,
      content: 'TOTAL DURATION', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('dur-val'), type: 'text', x: RX + 20, y: 308, width: RW - 40, height: 18,
      content: '4 hours 33 minutes', style: { fontSize: 14, color: '#f59e0b', fontWeight: 'bold', textAlign: 'center' } },

    // Tariff
    { id: id('div2'), type: 'rect', x: RX + 10, y: 342, width: RW - 20, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('tar-lbl'), type: 'text', x: RX + 10, y: 350, width: RW - 20, height: 12,
      content: 'TARIFF APPLIED', style: { fontSize: 7, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('tbl'), type: 'table', x: RX + 10, y: 366, width: RW - 20, height: 84,
      style: { rows: 4, columns: 2, borderWidth: 0, cellPadding: 4 },
      headerRow: false, columnWidths: [150, 115], columnAlignments: ['left', 'right'],
      cellData: [
        ['First 2 hours', '$4.00'],
        ['Additional hours (2 × $3.50)', '$7.00'],
        ['Weekend rate discount', '-$1.00'],
        ['Subtotal (excl. VAT)', '$10.00'],
      ] },
    { id: id('vat-row'), type: 'text', x: RX + 10, y: 456, width: RW - 20, height: 16,
      content: 'VAT (20%)                         $2.00',
      style: { fontSize: 10, color: '#374151' } },
    { id: id('div3'), type: 'rect', x: RX + 10, y: 476, width: RW - 20, height: 1,
      style: { backgroundColor: '#d1d5db', borderWidth: 0 } },
    { id: id('tot-row'), type: 'text', x: RX + 10, y: 484, width: RW - 20, height: 22,
      content: 'TOTAL PAID              $12.00',
      style: { fontSize: 14, color: '#111827', fontWeight: 'bold' } },
    { id: id('method'), type: 'text', x: RX + 10, y: 508, width: RW - 20, height: 14,
      content: 'Contactless · Visa ····5511', style: { fontSize: 9, color: '#6b7280' } },

    // Barcode
    { id: id('bc'), type: 'barcode', x: RX + 20, y: 534, width: RW - 40, height: 56,
      barcodeValue: 'CPK2024004991818052024', barcodeType: 'code128' },

    // Footer
    { id: id('ft'), type: 'text', x: RX, y: 604, width: RW, height: 28,
      content: 'CityPark Ltd · info@citypark.co.uk\ncitypark.co.uk · VAT No. GB 987 654 321',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Healthcare / Pharmacy Receipt — Rx items, insurance vs copay
// ─────────────────────────────────────────────────────────────
function buildPharmacyReceipt(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hbg'), type: 'rect', x: 0, y: 0, width: 595, height: 106,
      style: { backgroundColor: '#0369a1', borderWidth: 0 } },
    { id: id('pharm-name'), type: 'text', x: 40, y: 22, width: 300, height: 26,
      content: 'MediCare Pharmacy', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('pharm-addr'), type: 'text', x: 40, y: 52, width: 300, height: 16,
      content: '200 Health Ave, Suite 1, Chicago IL 60601', style: { fontSize: 10, color: '#bae6fd' } },
    { id: id('pharm-tel'), type: 'text', x: 40, y: 72, width: 300, height: 16,
      content: 'Ph: (312) 555-0190  ·  Pharmacist: R. Patel, PharmD', style: { fontSize: 9, color: '#7dd3fc' } },
    { id: id('rx-lbl'), type: 'text', x: 390, y: 26, width: 165, height: 20,
      content: 'PHARMACY RECEIPT', style: { fontSize: 12, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('rx-num'), type: 'text', x: 390, y: 52, width: 165, height: 16,
      content: 'Receipt #PMC-2024-44821', style: { fontSize: 10, color: '#bae6fd', textAlign: 'right' } },
    { id: id('rx-date'), type: 'text', x: 390, y: 72, width: 165, height: 16,
      content: '18 May 2024  ·  14:22', style: { fontSize: 9, color: '#7dd3fc', textAlign: 'right' } },

    // Patient info (masked for privacy)
    { id: id('pat-bg'), type: 'rect', x: 40, y: 122, width: 515, height: 52,
      style: { backgroundColor: '#f0f9ff', borderWidth: 1, borderColor: '#bae6fd', borderRadius: 6 } },
    { id: id('pat-lbl'), type: 'text', x: 56, y: 130, width: 100, height: 14,
      content: 'PATIENT', style: { fontSize: 8, color: '#0369a1', fontWeight: 'bold' } },
    { id: id('pat-d'), type: 'richtext', x: 56, y: 148, width: 260, height: 18,
      htmlContent: '<p><strong>J. *** (DOB: **./**/19**)</strong>  ·  Member ID: BCBS-****-8821</p>' },
    { id: id('ins-lbl'), type: 'text', x: 340, y: 130, width: 200, height: 14,
      content: 'INSURANCE', style: { fontSize: 8, color: '#0369a1', fontWeight: 'bold' } },
    { id: id('ins-d'), type: 'text', x: 340, y: 148, width: 200, height: 18,
      content: 'Blue Cross Blue Shield (PPO)', style: { fontSize: 10, color: '#0c4a6e' } },

    // Divider
    { id: id('div1'), type: 'rect', x: 40, y: 182, width: 515, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },

    // Rx items table
    { id: id('rx-items-lbl'), type: 'text', x: 40, y: 196, width: 200, height: 14,
      content: 'PRESCRIPTION ITEMS', style: { fontSize: 8, color: '#9ca3af', fontWeight: 'bold' } },
    { id: id('tbl'), type: 'table', x: 40, y: 214, width: 515, height: 172,
      style: { rows: 5, columns: 5, borderWidth: 1, borderColor: '#e0f2fe', cellPadding: 8 },
      headerRow: true, headerBgColor: '#f0f9ff', zebraEnabled: true, zebraColor: '#f8fcff',
      columnWidths: [130, 80, 80, 110, 115], columnAlignments: ['left', 'center', 'center', 'right', 'right'],
      cellData: [
        ['DRUG / GENERIC NAME', 'Rx #', 'DAYS', 'INSUR. PAYS', 'YOUR COPAY'],
        ['Atorvastatin 40 mg tabs ×30', '7821049', '30', '$48.00', '$10.00'],
        ['Metformin 500 mg tabs ×60', '7821050', '30', '$22.00', '$5.00'],
        ['Lisinopril 10 mg tabs ×30', '7821051', '30', '$18.00', '$5.00'],
        ['Loratadine 10 mg tabs ×30 OTC', 'OTC', '30', '$0.00', '$12.49'],
      ] },

    // Totals
    { id: id('ins-tot-l'), type: 'text', x: 310, y: 404, width: 150, height: 18,
      content: 'Insurance covered', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('ins-tot-v'), type: 'text', x: 470, y: 404, width: 85, height: 18,
      content: '$88.00', style: { fontSize: 11, color: '#0369a1', textAlign: 'right' } },
    { id: id('otc-l'), type: 'text', x: 310, y: 426, width: 150, height: 18,
      content: 'OTC (not covered)', style: { fontSize: 11, color: '#6b7280' } },
    { id: id('otc-v'), type: 'text', x: 470, y: 426, width: 85, height: 18,
      content: '$12.49', style: { fontSize: 11, color: '#111827', textAlign: 'right' } },
    { id: id('div2'), type: 'rect', x: 310, y: 450, width: 245, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('tot-bg'), type: 'rect', x: 310, y: 458, width: 245, height: 44,
      style: { backgroundColor: '#0369a1', borderWidth: 0, borderRadius: 6 } },
    { id: id('tot-lbl'), type: 'text', x: 322, y: 465, width: 120, height: 14,
      content: 'YOUR TOTAL TODAY', style: { fontSize: 8, color: '#bae6fd', fontWeight: 'bold' } },
    { id: id('tot-val'), type: 'text', x: 322, y: 465, width: 221, height: 24,
      content: '$32.49', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('paid-note'), type: 'text', x: 310, y: 510, width: 245, height: 16,
      content: 'Paid: FSA card ····3317', style: { fontSize: 10, color: '#6b7280', textAlign: 'right' } },

    // Counselling & refill info
    { id: id('ref-bg'), type: 'rect', x: 40, y: 544, width: 515, height: 72,
      style: { backgroundColor: '#f0f9ff', borderWidth: 1, borderColor: '#bae6fd', borderRadius: 6 } },
    { id: id('ref-lbl'), type: 'text', x: 56, y: 552, width: 200, height: 14,
      content: 'REFILL INFORMATION', style: { fontSize: 8, color: '#0369a1', fontWeight: 'bold' } },
    { id: id('ref-d'), type: 'richtext', x: 56, y: 568, width: 490, height: 40,
      htmlContent: '<p>Atorvastatin: <strong>2 refills remaining</strong>  ·  Next fill after: 15 Jun 2024  ·  Auto-refill: ✅ enrolled</p><p>Questions? Speak to your pharmacist or call (312) 555-0190. Keep all medications out of reach of children.</p>' },

    { id: id('fl'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e5e7eb', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 40, y: 812, width: 515, height: 18,
      content: 'MediCare Pharmacy · medicare-pharmacy.com · DEA: PM1234563 · This is a valid insurance claim record',
      style: { fontSize: 8, color: '#9ca3af', textAlign: 'center' } },
  ];
}

// ═══════════════════════════════════════════════════════════════
// BUSINESS CARDS (Section 4)
// ═══════════════════════════════════════════════════════════════

function buildMinimalistCard(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f8fafc', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: 171, y: 330, width: 252, height: 144,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 3 } },
    { id: id('acc'), type: 'rect', x: 171, y: 330, width: 4, height: 144,
      style: { backgroundColor: '#3b82f6', borderWidth: 0 } },
    { id: id('name'), type: 'text', x: 185, y: 356, width: 230, height: 22,
      content: 'Jordan Lee', style: { fontSize: 16, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('ttl'), type: 'text', x: 185, y: 380, width: 230, height: 16,
      content: 'Product Designer', style: { fontSize: 10, color: '#3b82f6' } },
    { id: id('div'), type: 'rect', x: 185, y: 402, width: 120, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('eml'), type: 'text', x: 185, y: 410, width: 230, height: 14,
      content: 'jordan.lee@example.com', style: { fontSize: 8.5, color: '#475569' } },
    { id: id('ph'), type: 'text', x: 185, y: 426, width: 230, height: 14,
      content: '+1 (555) 012-3456', style: { fontSize: 8.5, color: '#475569' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Business Card — mirrored from buildMinimalistCard: accent bar
// moves from the card's left edge to its right edge, and all text
// (previously left-aligned, no textAlign set) becomes right-aligned.
// ─────────────────────────────────────────────────────────────
function buildCardArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f8fafc', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: 172, y: 330, width: 252, height: 144,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 3 } },
    { id: id('acc'), type: 'rect', x: 420, y: 330, width: 4, height: 144,
      style: { backgroundColor: '#3b82f6', borderWidth: 0 } },
    { id: id('name'), type: 'text', x: 180, y: 356, width: 230, height: 22,
      content: 'سارة عبدالرحمن', style: { fontSize: 16, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('ttl'), type: 'text', x: 180, y: 380, width: 230, height: 16,
      content: 'مصممة منتجات', style: { fontSize: 10, color: '#3b82f6', textAlign: 'right' }, ...rtl },
    { id: id('div'), type: 'rect', x: 290, y: 402, width: 120, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('eml'), type: 'text', x: 180, y: 410, width: 230, height: 14,
      content: 'sara.abdulrahman@example.com', style: { fontSize: 8.5, color: '#475569', textAlign: 'right' }, ...rtl },
    { id: id('ph'), type: 'text', x: 180, y: 426, width: 230, height: 14,
      content: '+966 50 123 4567', style: { fontSize: 8.5, color: '#475569', textAlign: 'right' }, ...rtl },
  ];
}

function buildDoubleSidedCard(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f1f5f9', borderWidth: 0 } },
    { id: id('fl'), type: 'text', x: 40, y: 318, width: 252, height: 14,
      content: 'FRONT', style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'center' } },
    { id: id('cf'), type: 'rect', x: 40, y: 334, width: 252, height: 144,
      style: { backgroundColor: '#1e293b', borderWidth: 0, borderRadius: 4 } },
    { id: id('logo-bg'), type: 'rect', x: 60, y: 352, width: 36, height: 36,
      style: { backgroundColor: '#3b82f6', borderWidth: 0, borderRadius: 4 } },
    { id: id('logo-t'), type: 'text', x: 60, y: 352, width: 36, height: 36,
      content: 'AC', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('co'), type: 'text', x: 104, y: 356, width: 178, height: 18,
      content: 'Acme Corporation', style: { fontSize: 13, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('co-tag'), type: 'text', x: 104, y: 376, width: 178, height: 14,
      content: 'Enterprise Solutions', style: { fontSize: 8.5, color: '#93c5fd' } },
    { id: id('div1'), type: 'rect', x: 60, y: 404, width: 212, height: 1,
      style: { backgroundColor: '#334155', borderWidth: 0 } },
    { id: id('name-f'), type: 'text', x: 60, y: 412, width: 212, height: 18,
      content: 'Sarah Chen', style: { fontSize: 13, color: '#f1f5f9', fontWeight: 'bold' } },
    { id: id('ttl-f'), type: 'text', x: 60, y: 432, width: 212, height: 14,
      content: 'Senior Account Manager', style: { fontSize: 8.5, color: '#94a3b8' } },
    { id: id('eml-f'), type: 'text', x: 60, y: 448, width: 212, height: 14,
      content: 's.chen@acme.com', style: { fontSize: 8, color: '#64748b' } },
    { id: id('bl'), type: 'text', x: 303, y: 318, width: 252, height: 14,
      content: 'BACK', style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'center' } },
    { id: id('cb'), type: 'rect', x: 303, y: 334, width: 252, height: 144,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4 } },
    { id: id('qr'), type: 'qrcode', x: 316, y: 350, width: 80, height: 80,
      qrValue: 'https://linkedin.com/in/sarahchen' },
    { id: id('qr-l'), type: 'text', x: 316, y: 434, width: 80, height: 12,
      content: 'LinkedIn', style: { fontSize: 7, color: '#94a3b8', textAlign: 'center' } },
    { id: id('addr-l'), type: 'text', x: 408, y: 354, width: 138, height: 14,
      content: 'Acme Corporation', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('addr1'), type: 'text', x: 408, y: 370, width: 138, height: 14,
      content: '100 Innovation Drive', style: { fontSize: 8, color: '#475569' } },
    { id: id('addr2'), type: 'text', x: 408, y: 384, width: 138, height: 14,
      content: 'Suite 500, San Francisco', style: { fontSize: 8, color: '#475569' } },
    { id: id('addr3'), type: 'text', x: 408, y: 398, width: 138, height: 14,
      content: 'CA 94105', style: { fontSize: 8, color: '#475569' } },
    { id: id('web'), type: 'text', x: 408, y: 420, width: 138, height: 14,
      content: 'www.acme.com', style: { fontSize: 8, color: '#3b82f6' } },
    { id: id('ph-b'), type: 'text', x: 408, y: 436, width: 138, height: 14,
      content: '+1 (415) 555-0123', style: { fontSize: 8, color: '#64748b' } },
  ];
}

function buildCreativeCard(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: 171, y: 330, width: 252, height: 144,
      style: { backgroundColor: '#1e293b', borderWidth: 0, borderRadius: 6 } },
    { id: id('acc'), type: 'rect', x: 171, y: 330, width: 252, height: 4,
      style: { backgroundColor: '#a855f7', borderWidth: 0, borderRadius: 2 } },
    { id: id('name'), type: 'text', x: 185, y: 348, width: 180, height: 26,
      content: 'Alex Rivera', style: { fontSize: 20, color: '#a855f7', fontWeight: 'bold' } },
    { id: id('ttl'), type: 'text', x: 185, y: 376, width: 180, height: 16,
      content: 'UI/UX Designer & Developer', style: { fontSize: 9, color: '#94a3b8' } },
    { id: id('div'), type: 'rect', x: 185, y: 398, width: 140, height: 1,
      style: { backgroundColor: '#334155', borderWidth: 0 } },
    { id: id('url'), type: 'text', x: 185, y: 406, width: 150, height: 14,
      content: 'alexrivera.design', style: { fontSize: 9, color: '#c4b5fd' } },
    { id: id('eml'), type: 'text', x: 185, y: 422, width: 150, height: 14,
      content: 'hello@alexrivera.design', style: { fontSize: 8.5, color: '#64748b' } },
    { id: id('qr'), type: 'qrcode', x: 375, y: 346, width: 38, height: 38,
      qrValue: 'https://alexrivera.design' },
    { id: id('qr-l'), type: 'text', x: 368, y: 386, width: 52, height: 10,
      content: 'Portfolio', style: { fontSize: 6.5, color: '#475569', textAlign: 'center' } },
    { id: id('gfx1'), type: 'circle', x: 340, y: 408, width: 56, height: 56,
      style: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#334155' } },
    { id: id('gfx2'), type: 'circle', x: 356, y: 424, width: 24, height: 24,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
  ];
}

function buildVerticalCard(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#fafafa', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: 225, y: 295, width: 144, height: 252,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4 } },
    { id: id('hdr'), type: 'rect', x: 225, y: 295, width: 144, height: 72,
      style: { backgroundColor: '#1d4ed8', borderWidth: 0, borderRadius: 4 } },
    { id: id('ini-bg'), type: 'circle', x: 257, y: 314, width: 40, height: 40,
      style: { backgroundColor: 'rgba(255,255,255,0.15)', borderWidth: 0 } },
    { id: id('ini'), type: 'text', x: 257, y: 314, width: 40, height: 40,
      content: 'ML', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('co-t'), type: 'text', x: 225, y: 358, width: 144, height: 12,
      content: 'Nova Digital', style: { fontSize: 7.5, color: '#bfdbfe', textAlign: 'center' } },
    { id: id('name'), type: 'text', x: 225, y: 384, width: 144, height: 22,
      content: 'Marcus Liu', style: { fontSize: 16, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('ttl'), type: 'text', x: 225, y: 408, width: 144, height: 16,
      content: 'Head of Strategy', style: { fontSize: 9, color: '#1d4ed8', textAlign: 'center' } },
    { id: id('div'), type: 'rect', x: 247, y: 430, width: 100, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('eml'), type: 'text', x: 225, y: 440, width: 144, height: 14,
      content: 'm.liu@novadigital.io', style: { fontSize: 8, color: '#475569', textAlign: 'center' } },
    { id: id('ph'), type: 'text', x: 225, y: 456, width: 144, height: 14,
      content: '+44 7700 900123', style: { fontSize: 8, color: '#475569', textAlign: 'center' } },
    { id: id('web'), type: 'text', x: 225, y: 472, width: 144, height: 14,
      content: 'novadigital.io', style: { fontSize: 8, color: '#1d4ed8', textAlign: 'center' } },
    { id: id('bc'), type: 'barcode', x: 247, y: 502, width: 100, height: 28,
      barcodeValue: 'NOVADIGITAL-ML' },
  ];
}

function buildRealEstateCard(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f5f5f4', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: 171, y: 330, width: 252, height: 144,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e7e5e4', borderRadius: 4 } },
    { id: id('strip'), type: 'rect', x: 171, y: 330, width: 252, height: 44,
      style: { backgroundColor: '#d6d3d1', borderWidth: 0, borderRadius: 4 } },
    { id: id('strip-l'), type: 'text', x: 171, y: 341, width: 252, height: 22,
      content: 'PROPERTY PHOTO', style: { fontSize: 9, color: '#a8a29e', textAlign: 'center' } },
    { id: id('hs'), type: 'circle', x: 180, y: 358, width: 48, height: 48,
      style: { backgroundColor: '#78716c', borderWidth: 2, borderColor: '#ffffff' } },
    { id: id('hs-l'), type: 'text', x: 180, y: 370, width: 48, height: 24,
      content: 'Photo', style: { fontSize: 7, color: '#e7e5e4', textAlign: 'center' } },
    { id: id('name'), type: 'text', x: 240, y: 382, width: 174, height: 18,
      content: 'Patricia Walsh', style: { fontSize: 13, color: '#1c1917', fontWeight: 'bold' } },
    { id: id('ttl'), type: 'text', x: 240, y: 402, width: 174, height: 14,
      content: 'Realtor®  ·  DRE #02145678', style: { fontSize: 8, color: '#78716c' } },
    { id: id('co'), type: 'text', x: 240, y: 418, width: 80, height: 12,
      content: 'SUMMIT REALTY', style: { fontSize: 8, color: '#b45309', fontWeight: 'bold' } },
    { id: id('div'), type: 'rect', x: 180, y: 420, width: 232, height: 1,
      style: { backgroundColor: '#e7e5e4', borderWidth: 0 } },
    { id: id('cell'), type: 'text', x: 180, y: 428, width: 110, height: 14,
      content: 'Cell: (714) 555-9812', style: { fontSize: 8, color: '#44403c' } },
    { id: id('off'), type: 'text', x: 302, y: 428, width: 110, height: 14,
      content: 'Off: (714) 555-2000', style: { fontSize: 8, color: '#44403c' } },
    { id: id('web'), type: 'text', x: 180, y: 446, width: 232, height: 14,
      content: 'patricia.summitrealty.com', style: { fontSize: 8, color: '#b45309' } },
  ];
}

function buildMedicalCard(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f0f9ff', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: 171, y: 330, width: 252, height: 144,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#bae6fd', borderRadius: 4 } },
    { id: id('cross-bg'), type: 'circle', x: 182, y: 340, width: 44, height: 44,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0 } },
    { id: id('cross-h'), type: 'rect', x: 200, y: 356, width: 8, height: 12,
      style: { backgroundColor: '#ffffff', borderWidth: 0 } },
    { id: id('cross-v'), type: 'rect', x: 196, y: 360, width: 16, height: 4,
      style: { backgroundColor: '#ffffff', borderWidth: 0 } },
    { id: id('name'), type: 'text', x: 238, y: 344, width: 175, height: 20,
      content: 'Dr. Priya Sharma', style: { fontSize: 14, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('creds'), type: 'text', x: 238, y: 366, width: 175, height: 14,
      content: 'MD, FACS  ·  Cardiology', style: { fontSize: 9, color: '#0ea5e9', fontWeight: 'bold' } },
    { id: id('div'), type: 'rect', x: 182, y: 398, width: 230, height: 1,
      style: { backgroundColor: '#e0f2fe', borderWidth: 0 } },
    { id: id('clinic'), type: 'text', x: 182, y: 406, width: 160, height: 14,
      content: 'HeartCare Medical Centre', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('hours'), type: 'text', x: 182, y: 422, width: 160, height: 14,
      content: 'Mon–Fri: 8:00 am – 5:00 pm', style: { fontSize: 8, color: '#475569' } },
    { id: id('ph'), type: 'text', x: 182, y: 438, width: 110, height: 14,
      content: '(213) 555-7744', style: { fontSize: 8.5, color: '#0ea5e9' } },
    { id: id('qr'), type: 'qrcode', x: 382, y: 406, width: 36, height: 36,
      qrValue: 'https://heartcare.example.com/book' },
    { id: id('qr-l'), type: 'text', x: 375, y: 444, width: 50, height: 10,
      content: 'Book appt.', style: { fontSize: 6.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildFreelancerCard(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#1e1b4b', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: 171, y: 330, width: 252, height: 144,
      style: { backgroundColor: '#312e81', borderWidth: 1, borderColor: '#4338ca', borderRadius: 6 } },
    { id: id('name'), type: 'text', x: 182, y: 346, width: 230, height: 22,
      content: 'Tomás García', style: { fontSize: 16, color: '#e0e7ff', fontWeight: 'bold' } },
    { id: id('ttl'), type: 'text', x: 182, y: 370, width: 230, height: 14,
      content: 'Full-Stack Developer  ·  Open to Projects', style: { fontSize: 8, color: '#a5b4fc' } },
    { id: id('tag1-bg'), type: 'rect', x: 182, y: 390, width: 44, height: 18,
      style: { backgroundColor: '#1e40af', borderWidth: 0, borderRadius: 3 } },
    { id: id('tag1-t'), type: 'text', x: 182, y: 393, width: 44, height: 12,
      content: 'React', style: { fontSize: 7.5, color: '#93c5fd', textAlign: 'center' } },
    { id: id('tag2-bg'), type: 'rect', x: 232, y: 390, width: 48, height: 18,
      style: { backgroundColor: '#065f46', borderWidth: 0, borderRadius: 3 } },
    { id: id('tag2-t'), type: 'text', x: 232, y: 393, width: 48, height: 12,
      content: 'Node.js', style: { fontSize: 7.5, color: '#6ee7b7', textAlign: 'center' } },
    { id: id('tag3-bg'), type: 'rect', x: 286, y: 390, width: 56, height: 18,
      style: { backgroundColor: '#1e3a8a', borderWidth: 0, borderRadius: 3 } },
    { id: id('tag3-t'), type: 'text', x: 286, y: 393, width: 56, height: 12,
      content: 'TypeScript', style: { fontSize: 7.5, color: '#93c5fd', textAlign: 'center' } },
    { id: id('div'), type: 'rect', x: 182, y: 416, width: 230, height: 1,
      style: { backgroundColor: '#4338ca', borderWidth: 0 } },
    { id: id('gh'), type: 'text', x: 182, y: 426, width: 120, height: 14,
      content: 'github.com/tgarcia', style: { fontSize: 8, color: '#818cf8' } },
    { id: id('be'), type: 'text', x: 182, y: 442, width: 120, height: 14,
      content: 'behance.net/tgarcia', style: { fontSize: 8, color: '#818cf8' } },
    { id: id('rt'), type: 'text', x: 318, y: 426, width: 96, height: 14,
      content: 'Rate on request', style: { fontSize: 8, color: '#6366f1' } },
    { id: id('eml'), type: 'text', x: 318, y: 442, width: 96, height: 14,
      content: 'hi@tgarcia.dev', style: { fontSize: 8, color: '#a5b4fc' } },
  ];
}

function buildQrOnlyCard(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f8fafc', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: 171, y: 316, width: 252, height: 172,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4 } },
    { id: id('qr'), type: 'qrcode', x: 222, y: 330, width: 100, height: 100,
      qrValue: 'https://jsmith.me' },
    { id: id('hint'), type: 'text', x: 336, y: 358, width: 76, height: 44,
      content: 'Scan to\nconnect', style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'center' } },
    { id: id('name'), type: 'text', x: 171, y: 438, width: 252, height: 16,
      content: 'J. Smith  ·  jsmith.me', style: { fontSize: 8.5, color: '#475569', textAlign: 'center' } },
    { id: id('note'), type: 'text', x: 171, y: 456, width: 252, height: 14,
      content: 'No clutter. Just connect.', style: { fontSize: 7.5, color: '#cbd5e1', textAlign: 'center' } },
  ];
}

function buildCompanyCard(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f1f5f9', borderWidth: 0 } },
    { id: id('fl'), type: 'text', x: 40, y: 318, width: 252, height: 14,
      content: 'FRONT', style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'center' } },
    { id: id('cf'), type: 'rect', x: 40, y: 334, width: 252, height: 144,
      style: { backgroundColor: '#0f172a', borderWidth: 0, borderRadius: 4 } },
    { id: id('logo-bg'), type: 'rect', x: 120, y: 380, width: 92, height: 48,
      style: { backgroundColor: '#1e293b', borderWidth: 1, borderColor: '#334155', borderRadius: 4 } },
    { id: id('logo-t'), type: 'text', x: 120, y: 380, width: 92, height: 48,
      content: 'BRAND', style: { fontSize: 18, color: '#94a3b8', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('co'), type: 'text', x: 40, y: 432, width: 252, height: 20,
      content: 'GlobalTech Inc.', style: { fontSize: 11, color: '#e2e8f0', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('tag'), type: 'text', x: 40, y: 452, width: 252, height: 16,
      content: 'Technology · Innovation · Growth', style: { fontSize: 7, color: '#475569', textAlign: 'center' } },
    { id: id('bl'), type: 'text', x: 303, y: 318, width: 252, height: 14,
      content: 'BACK', style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'center' } },
    { id: id('cb'), type: 'rect', x: 303, y: 334, width: 252, height: 144,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4 } },
    { id: id('nf-l'), type: 'text', x: 316, y: 350, width: 220, height: 14,
      content: 'Name:', style: { fontSize: 8.5, color: '#94a3b8' } },
    { id: id('nf-v'), type: 'text', x: 316, y: 366, width: 220, height: 16,
      content: '___________________________________', style: { fontSize: 9, color: '#1e293b' } },
    { id: id('tf-l'), type: 'text', x: 316, y: 390, width: 220, height: 14,
      content: 'Title:', style: { fontSize: 8.5, color: '#94a3b8' } },
    { id: id('tf-v'), type: 'text', x: 316, y: 406, width: 220, height: 16,
      content: '___________________________________', style: { fontSize: 9, color: '#1e293b' } },
    { id: id('ef-l'), type: 'text', x: 316, y: 430, width: 220, height: 14,
      content: 'Email / Phone:', style: { fontSize: 8.5, color: '#94a3b8' } },
    { id: id('ef-v'), type: 'text', x: 316, y: 446, width: 220, height: 16,
      content: '___________________________________', style: { fontSize: 9, color: '#1e293b' } },
  ];
}

// ═══════════════════════════════════════════════════════════════
// LETTERHEADS (Section 5)
// ═══════════════════════════════════════════════════════════════

function buildStandardLetterhead(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 108,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('logo-bg'), type: 'rect', x: 40, y: 22, width: 48, height: 48,
      style: { backgroundColor: '#3b82f6', borderWidth: 0, borderRadius: 4 } },
    { id: id('logo'), type: 'text', x: 40, y: 22, width: 48, height: 48,
      content: 'CO', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('co-name'), type: 'text', x: 100, y: 26, width: 300, height: 24,
      content: 'Acme Corporation Ltd.', style: { fontSize: 17, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('co-tag'), type: 'text', x: 100, y: 52, width: 300, height: 14,
      content: 'Enterprise Solutions & Consulting', style: { fontSize: 10, color: '#93c5fd' } },
    { id: id('co-reg'), type: 'text', x: 100, y: 68, width: 300, height: 12,
      content: 'Reg. No. 12345678  ·  VAT: GB123456789', style: { fontSize: 8, color: '#60a5fa' } },
    { id: id('date-l'), type: 'text', x: 440, y: 32, width: 115, height: 14,
      content: 'DATE', style: { fontSize: 7.5, color: '#93c5fd', textAlign: 'right' } },
    { id: id('date-v'), type: 'text', x: 440, y: 48, width: 115, height: 18,
      content: '18 May 2026', style: { fontSize: 11, color: '#ffffff', textAlign: 'right' } },
    { id: id('ref'), type: 'text', x: 440, y: 68, width: 115, height: 12,
      content: 'REF: ACM-2026-001', style: { fontSize: 8, color: '#93c5fd', textAlign: 'right' } },
    { id: id('acc'), type: 'rect', x: 0, y: 108, width: 595, height: 4,
      style: { backgroundColor: '#3b82f6', borderWidth: 0 } },
    { id: id('to-l'), type: 'text', x: 40, y: 130, width: 80, height: 14,
      content: 'TO:', style: { fontSize: 9, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('to-name'), type: 'text', x: 40, y: 148, width: 300, height: 18,
      content: 'Mr. John Smith', style: { fontSize: 13, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('to-co'), type: 'text', x: 40, y: 168, width: 300, height: 14,
      content: 'Smith & Partners', style: { fontSize: 10, color: '#475569' } },
    { id: id('to-addr'), type: 'richtext', x: 40, y: 184, width: 260, height: 56,
      htmlContent: '<p>42 Business Park, Suite 200<br>London, EC2V 8RF<br>United Kingdom</p>' },
    { id: id('subj-l'), type: 'text', x: 40, y: 256, width: 80, height: 14,
      content: 'SUBJECT:', style: { fontSize: 9, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('subj'), type: 'text', x: 40, y: 274, width: 515, height: 18,
      content: 'Re: Proposal for Enterprise Software Implementation', style: { fontSize: 13, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('body'), type: 'richtext', x: 40, y: 308, width: 515, height: 380,
      htmlContent: '<p>Dear Mr. Smith,</p><p>We are pleased to submit our proposal for the enterprise software implementation project discussed during our meeting on 10 May 2026. This letter outlines the key terms, scope of work, and our commitment to delivering a solution tailored to your business requirements.</p><p>Our team brings over 15 years of experience in enterprise software deployment. We are confident that our proposed approach will align with your strategic objectives while delivering measurable ROI within the first 12 months.</p><p>We look forward to discussing this further. Please do not hesitate to contact us should you require any additional information.</p><p>Yours sincerely,</p>' },
    { id: id('sig-name'), type: 'text', x: 40, y: 710, width: 200, height: 18,
      content: 'David Harris', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('sig-ttl'), type: 'text', x: 40, y: 730, width: 200, height: 14,
      content: 'Managing Director', style: { fontSize: 9, color: '#64748b' } },
    { id: id('ft-line'), type: 'rect', x: 0, y: 778, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 788, width: 595, height: 14,
      content: '100 Innovation Drive, London, EC1A 1BB  ·  Tel: +44 20 7123 4567  ·  info@acme.com  ·  www.acme.com',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Letterhead — mirrored from buildStandardLetterhead: logo/company
// block swaps from the left header to the right, date/ref swaps from right
// to left; recipient block moves from left to right; signature moves from
// left to right. Subject/body already span nearly the full symmetric width
// so they don't need repositioning, just right-aligned text.
// ─────────────────────────────────────────────────────────────
function buildLetterArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 108,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('logo-bg'), type: 'rect', x: 507, y: 22, width: 48, height: 48,
      style: { backgroundColor: '#3b82f6', borderWidth: 0, borderRadius: 4 } },
    { id: id('logo'), type: 'text', x: 507, y: 22, width: 48, height: 48,
      content: 'شم', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
    { id: id('co-name'), type: 'text', x: 195, y: 26, width: 300, height: 24,
      content: 'شركة المسار المحدودة', style: { fontSize: 17, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('co-tag'), type: 'text', x: 195, y: 52, width: 300, height: 14,
      content: 'حلول مؤسسية واستشارات', style: { fontSize: 10, color: '#93c5fd', textAlign: 'right' }, ...rtl },
    { id: id('co-reg'), type: 'text', x: 195, y: 68, width: 300, height: 12,
      content: 'رقم السجل: 12345678  ·  الرقم الضريبي: SA123456789', style: { fontSize: 8, color: '#60a5fa', textAlign: 'right' }, ...rtl },
    { id: id('date-l'), type: 'text', x: 40, y: 32, width: 115, height: 14,
      content: 'التاريخ', style: { fontSize: 7.5, color: '#93c5fd', textAlign: 'left' }, ...rtl },
    { id: id('date-v'), type: 'text', x: 40, y: 48, width: 115, height: 18,
      content: '18 مايو 2026', style: { fontSize: 11, color: '#ffffff', textAlign: 'left' }, ...rtl },
    { id: id('ref'), type: 'text', x: 40, y: 68, width: 115, height: 12,
      content: 'المرجع: ACM-2026-001', style: { fontSize: 8, color: '#93c5fd', textAlign: 'left' }, ...rtl },
    { id: id('acc'), type: 'rect', x: 0, y: 108, width: 595, height: 4,
      style: { backgroundColor: '#3b82f6', borderWidth: 0 } },
    { id: id('to-l'), type: 'text', x: 475, y: 130, width: 80, height: 14,
      content: 'إلى:', style: { fontSize: 9, color: '#94a3b8', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('to-name'), type: 'text', x: 255, y: 148, width: 300, height: 18,
      content: 'الأستاذ/ محمد العتيبي', style: { fontSize: 13, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('to-co'), type: 'text', x: 255, y: 168, width: 300, height: 14,
      content: 'مؤسسة العتيبي وشركاه', style: { fontSize: 10, color: '#475569', textAlign: 'right' }, ...rtl },
    { id: id('to-addr'), type: 'richtext', x: 295, y: 184, width: 260, height: 56,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>مجمع الأعمال، الطابق الثاني<br>الرياض 12211<br>المملكة العربية السعودية</p></div>',
      ...rtl },
    { id: id('subj-l'), type: 'text', x: 475, y: 256, width: 80, height: 14,
      content: 'الموضوع:', style: { fontSize: 9, color: '#94a3b8', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('subj'), type: 'text', x: 40, y: 274, width: 515, height: 18,
      content: 'بخصوص: مقترح لتنفيذ نظام برمجي مؤسسي', style: { fontSize: 13, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('body'), type: 'richtext', x: 40, y: 308, width: 515, height: 380,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>الأستاذ الفاضل/ محمد العتيبي المحترم،</p><p>يسرنا أن نتقدم بمقترحنا لتنفيذ مشروع النظام البرمجي المؤسسي الذي تمت مناقشته خلال اجتماعنا بتاريخ 10 مايو 2026. توضح هذه الرسالة الشروط الرئيسية ونطاق العمل والتزامنا بتقديم حل يتناسب مع متطلبات أعمالكم.</p><p>يمتلك فريقنا خبرة تزيد عن 15 عامًا في تنفيذ الأنظمة البرمجية المؤسسية، ونحن واثقون من أن النهج المقترح سيتوافق مع أهدافكم الاستراتيجية مع تحقيق عائد استثمار ملموس خلال الأشهر الاثني عشر الأولى.</p><p>نتطلع لمناقشة هذا الأمر معكم، ولا تترددوا في التواصل معنا في حال احتجتم لأي معلومات إضافية.</p><p>وتفضلوا بقبول فائق الاحترام والتقدير،</p></div>',
      ...rtl },
    { id: id('sig-name'), type: 'text', x: 355, y: 710, width: 200, height: 18,
      content: 'خالد الفهد', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('sig-ttl'), type: 'text', x: 355, y: 730, width: 200, height: 14,
      content: 'المدير العام', style: { fontSize: 9, color: '#64748b', textAlign: 'right' }, ...rtl },
    { id: id('ft-line'), type: 'rect', x: 0, y: 778, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 788, width: 595, height: 14,
      content: 'طريق الابتكار 100، الرياض 12211، المملكة العربية السعودية  ·  هاتف: +966 11 234 5678  ·  info@almasar.com  ·  www.almasar.com',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' }, ...rtl },
  ];
}

function buildExecutiveLetterhead(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('border-top'), type: 'rect', x: 0, y: 0, width: 595, height: 6,
      style: { backgroundColor: '#92400e', borderWidth: 0 } },
    { id: id('border-bot'), type: 'rect', x: 0, y: 836, width: 595, height: 6,
      style: { backgroundColor: '#92400e', borderWidth: 0 } },
    { id: id('hdr-inner'), type: 'rect', x: 40, y: 22, width: 515, height: 100,
      style: { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#d4a853', borderRadius: 2 } },
    { id: id('logo-bg'), type: 'rect', x: 56, y: 38, width: 60, height: 68,
      style: { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#d4a853', borderRadius: 2 } },
    { id: id('logo'), type: 'text', x: 56, y: 38, width: 60, height: 68,
      content: 'VX', style: { fontSize: 28, color: '#92400e', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('co-name'), type: 'text', x: 130, y: 44, width: 350, height: 26,
      content: 'Vexford & Associates', style: { fontSize: 20, color: '#1c1917', fontWeight: 'bold' } },
    { id: id('ceo-name'), type: 'text', x: 130, y: 74, width: 350, height: 18,
      content: 'Victoria Harmon, CEO & Managing Partner', style: { fontSize: 11, color: '#78716c' } },
    { id: id('ceo-title'), type: 'text', x: 130, y: 94, width: 350, height: 14,
      content: 'Executive Correspondence', style: { fontSize: 8.5, color: '#d4a853', fontWeight: 'bold' } },
    { id: id('date-ref'), type: 'text', x: 400, y: 48, width: 140, height: 14,
      content: '18 May 2026  ·  EX-2026-042', style: { fontSize: 8, color: '#78716c', textAlign: 'right' } },
    { id: id('body'), type: 'richtext', x: 56, y: 148, width: 482, height: 580,
      htmlContent: '<p>Dear [Recipient Name],</p><p>[Executive letter body. This premium letterhead is pre-printed with the CEO\'s name and title, conveying authority and prestige. The embossed-style double border reinforces the executive positioning of the correspondence.]</p><p>[Continue letter body here.]</p><p>Respectfully,</p>' },
    { id: id('sig-name'), type: 'text', x: 56, y: 748, width: 240, height: 18,
      content: 'Victoria Harmon', style: { fontSize: 13, color: '#1c1917', fontWeight: 'bold' } },
    { id: id('sig-ttl'), type: 'text', x: 56, y: 768, width: 240, height: 14,
      content: 'CEO & Managing Partner', style: { fontSize: 9, color: '#78716c' } },
    { id: id('ft-line'), type: 'rect', x: 40, y: 802, width: 515, height: 1,
      style: { backgroundColor: '#d4a853', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 40, y: 810, width: 515, height: 14,
      content: 'One Executive Plaza, Suite 4200  ·  New York, NY 10005  ·  v.harmon@vexford.com',
      style: { fontSize: 7.5, color: '#78716c', textAlign: 'center' } },
  ];
}

function buildLawFirmLetterhead(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-top'), type: 'rect', x: 0, y: 0, width: 595, height: 4,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('firm-name'), type: 'text', x: 40, y: 18, width: 350, height: 30,
      content: 'Morrison, Blake & Grant LLP', style: { fontSize: 22, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('firm-tag'), type: 'text', x: 40, y: 50, width: 350, height: 14,
      content: 'Attorneys at Law  ·  Established 1987', style: { fontSize: 9, color: '#64748b' } },
    { id: id('sidebar'), type: 'rect', x: 435, y: 12, width: 120, height: 200,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 2 } },
    { id: id('partner-l'), type: 'text', x: 445, y: 20, width: 100, height: 14,
      content: 'PARTNERS', style: { fontSize: 7.5, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('p1'), type: 'text', x: 445, y: 36, width: 100, height: 14,
      content: 'R. Morrison, Esq.', style: { fontSize: 8, color: '#1e293b' } },
    { id: id('p2'), type: 'text', x: 445, y: 52, width: 100, height: 14,
      content: 'C. Blake, Esq.', style: { fontSize: 8, color: '#1e293b' } },
    { id: id('p3'), type: 'text', x: 445, y: 68, width: 100, height: 14,
      content: 'S. Grant, Esq.', style: { fontSize: 8, color: '#1e293b' } },
    { id: id('assoc-l'), type: 'text', x: 445, y: 94, width: 100, height: 14,
      content: 'ASSOCIATES', style: { fontSize: 7.5, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('a1'), type: 'text', x: 445, y: 110, width: 100, height: 14,
      content: 'T. Nakamura', style: { fontSize: 8, color: '#475569' } },
    { id: id('a2'), type: 'text', x: 445, y: 126, width: 100, height: 14,
      content: 'A. Patel', style: { fontSize: 8, color: '#475569' } },
    { id: id('a3'), type: 'text', x: 445, y: 142, width: 100, height: 14,
      content: 'M. Delacroix', style: { fontSize: 8, color: '#475569' } },
    { id: id('ref-l'), type: 'text', x: 445, y: 170, width: 100, height: 14,
      content: 'MATTER REF:', style: { fontSize: 7.5, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('ref-v'), type: 'text', x: 445, y: 186, width: 100, height: 14,
      content: 'MBG-2026-1042', style: { fontSize: 8, color: '#0f172a' } },
    { id: id('div-hdr'), type: 'rect', x: 40, y: 70, width: 385, height: 1,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('date'), type: 'text', x: 40, y: 82, width: 385, height: 14,
      content: '18 May 2026', style: { fontSize: 9, color: '#64748b' } },
    { id: id('body'), type: 'richtext', x: 40, y: 232, width: 515, height: 500,
      htmlContent: '<p>Re: [Matter Description]</p><p>Dear [Recipient],</p><p>[Letter body. This law firm letterhead features a partner list sidebar, practice areas in the footer, and a matter reference number field.]</p><p>Yours faithfully,</p>' },
    { id: id('sig-name'), type: 'text', x: 40, y: 750, width: 200, height: 18,
      content: 'R. Morrison, Esq.', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('ft-line'), type: 'rect', x: 0, y: 790, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft-prac'), type: 'text', x: 0, y: 800, width: 595, height: 12,
      content: 'PRACTICE AREAS: Corporate Law  ·  Mergers & Acquisitions  ·  Litigation  ·  Real Estate  ·  Employment',
      style: { fontSize: 7, color: '#94a3b8', textAlign: 'center' } },
    { id: id('ft-addr'), type: 'text', x: 0, y: 814, width: 595, height: 12,
      content: '200 Park Avenue, 35th Floor, New York, NY 10166  ·  Tel: +1 (212) 555-0100  ·  www.mbglaw.com',
      style: { fontSize: 7, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildMedicalLetterhead(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 116,
      style: { backgroundColor: '#f0f9ff', borderWidth: 0 } },
    { id: id('cross-bg'), type: 'circle', x: 40, y: 22, width: 64, height: 64,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0 } },
    { id: id('cross-h'), type: 'rect', x: 68, y: 40, width: 8, height: 28,
      style: { backgroundColor: '#ffffff', borderWidth: 0 } },
    { id: id('cross-v'), type: 'rect', x: 56, y: 52, width: 32, height: 8,
      style: { backgroundColor: '#ffffff', borderWidth: 0 } },
    { id: id('dr-name'), type: 'text', x: 116, y: 24, width: 350, height: 26,
      content: 'Dr. Maria Kowalski', style: { fontSize: 20, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('creds'), type: 'text', x: 116, y: 52, width: 350, height: 16,
      content: 'MD, PhD, FACS  ·  Internal Medicine & Endocrinology', style: { fontSize: 10, color: '#0ea5e9', fontWeight: 'bold' } },
    { id: id('prescriber'), type: 'text', x: 116, y: 70, width: 350, height: 14,
      content: 'Prescriber ID: MED-4521889  ·  NPI: 1234567890', style: { fontSize: 8, color: '#64748b' } },
    { id: id('reg'), type: 'text', x: 116, y: 86, width: 350, height: 14,
      content: 'Clinic: MedPath Health Group  ·  Reg. No. HC-2200-4521', style: { fontSize: 8, color: '#64748b' } },
    { id: id('date-l'), type: 'text', x: 460, y: 30, width: 95, height: 12,
      content: 'Date:', style: { fontSize: 8, color: '#94a3b8' } },
    { id: id('date-v'), type: 'text', x: 460, y: 44, width: 95, height: 16,
      content: '18 May 2026', style: { fontSize: 10, color: '#0f172a' } },
    { id: id('pt-l'), type: 'text', x: 460, y: 66, width: 95, height: 12,
      content: 'Patient:', style: { fontSize: 8, color: '#94a3b8' } },
    { id: id('pt-v'), type: 'text', x: 460, y: 80, width: 95, height: 16,
      content: '______________', style: { fontSize: 10, color: '#0f172a' } },
    { id: id('acc'), type: 'rect', x: 0, y: 116, width: 595, height: 3,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0 } },
    { id: id('body'), type: 'richtext', x: 40, y: 134, width: 515, height: 580,
      htmlContent: '<p>To Whom It May Concern,</p><p>[Medical letter or referral body. This letterhead includes the doctor\'s name and credentials, clinic logo, prescriber ID, and patient/date fields for quick completion.]</p><p>Yours sincerely,</p>' },
    { id: id('sig-name'), type: 'text', x: 40, y: 730, width: 220, height: 18,
      content: 'Dr. Maria Kowalski', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('sig-creds'), type: 'text', x: 40, y: 750, width: 220, height: 14,
      content: 'MD, PhD, FACS', style: { fontSize: 9, color: '#64748b' } },
    { id: id('ft-line'), type: 'rect', x: 0, y: 790, width: 595, height: 1,
      style: { backgroundColor: '#bae6fd', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 800, width: 595, height: 14,
      content: 'MedPath Health Group  ·  200 Wellness Blvd, Chicago, IL 60601  ·  (312) 555-7200  ·  medpath.health',
      style: { fontSize: 7.5, color: '#7dd3fc', textAlign: 'center' } },
  ];
}

function buildNonprofitLetterhead(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 104,
      style: { backgroundColor: '#f0fdf4', borderWidth: 0 } },
    { id: id('logo-bg'), type: 'circle', x: 40, y: 20, width: 64, height: 64,
      style: { backgroundColor: '#16a34a', borderWidth: 0 } },
    { id: id('logo-t'), type: 'text', x: 40, y: 20, width: 64, height: 64,
      content: '♡', style: { fontSize: 28, color: '#ffffff', textAlign: 'center' } },
    { id: id('org-name'), type: 'text', x: 116, y: 22, width: 360, height: 26,
      content: 'Bright Futures Foundation', style: { fontSize: 20, color: '#14532d', fontWeight: 'bold' } },
    { id: id('mission'), type: 'text', x: 116, y: 50, width: 360, height: 14,
      content: 'Empowering communities through education and opportunity', style: { fontSize: 9, color: '#16a34a' } },
    { id: id('reg'), type: 'text', x: 116, y: 68, width: 360, height: 12,
      content: 'Charity Reg. No. 1234567  ·  501(c)(3) Tax-Exempt Organisation', style: { fontSize: 7.5, color: '#86efac' } },
    { id: id('acc'), type: 'rect', x: 0, y: 104, width: 595, height: 3,
      style: { backgroundColor: '#16a34a', borderWidth: 0 } },
    { id: id('body'), type: 'richtext', x: 40, y: 124, width: 515, height: 580,
      htmlContent: '<p>Dear [Donor / Partner Name],</p><p>[Letter body. This non-profit letterhead features the mission statement tagline, charity registration number, and a donation call-to-action in the footer.]</p><p>With gratitude,</p>' },
    { id: id('sig-name'), type: 'text', x: 40, y: 718, width: 220, height: 18,
      content: 'Eleanor Frost', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('sig-ttl'), type: 'text', x: 40, y: 738, width: 220, height: 14,
      content: 'Executive Director', style: { fontSize: 9, color: '#64748b' } },
    { id: id('ft-line'), type: 'rect', x: 0, y: 780, width: 595, height: 1,
      style: { backgroundColor: '#bbf7d0', borderWidth: 0 } },
    { id: id('ft-donate'), type: 'text', x: 0, y: 792, width: 595, height: 14,
      content: '🌱  Support our mission — donate at brightfutures.org/give  ·  Every contribution changes a life.',
      style: { fontSize: 8, color: '#16a34a', textAlign: 'center' } },
    { id: id('ft-addr'), type: 'text', x: 0, y: 808, width: 595, height: 12,
      content: '45 Hope Street, Suite 100, Boston, MA 02115  ·  hello@brightfutures.org  ·  (617) 555-0200',
      style: { fontSize: 7, color: '#86efac', textAlign: 'center' } },
  ];
}

function buildGovtLetterhead(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('crest-bg'), type: 'circle', x: 257, y: 18, width: 60, height: 60,
      style: { backgroundColor: '#1e3a5f', borderWidth: 2, borderColor: '#d4a853' } },
    { id: id('crest-t'), type: 'text', x: 257, y: 18, width: 60, height: 60,
      content: '★', style: { fontSize: 32, color: '#d4a853', textAlign: 'center' } },
    { id: id('country'), type: 'text', x: 40, y: 82, width: 515, height: 22,
      content: 'DEPARTMENT OF COMMERCE AND TRADE', style: { fontSize: 16, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('ministry'), type: 'text', x: 40, y: 106, width: 515, height: 14,
      content: 'Office of the Deputy Minister — Trade Policy Division', style: { fontSize: 9, color: '#64748b', textAlign: 'center' } },
    { id: id('div-hdr'), type: 'rect', x: 40, y: 126, width: 515, height: 2,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('ref-l'), type: 'text', x: 40, y: 140, width: 200, height: 14,
      content: 'Reference Number:', style: { fontSize: 8.5, color: '#94a3b8' } },
    { id: id('ref-v'), type: 'text', x: 200, y: 140, width: 200, height: 14,
      content: 'DCT/TP/2026/00142', style: { fontSize: 8.5, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('date-l'), type: 'text', x: 400, y: 140, width: 60, height: 14,
      content: 'Date:', style: { fontSize: 8.5, color: '#94a3b8' } },
    { id: id('date-v'), type: 'text', x: 455, y: 140, width: 100, height: 14,
      content: '18 May 2026', style: { fontSize: 8.5, color: '#0f172a' } },
    { id: id('body'), type: 'richtext', x: 40, y: 172, width: 515, height: 560,
      htmlContent: '<p>To: [Recipient Name and Title]</p><p>[Government letter body. This official letterhead features the departmental crest centered at top, the department name in formal capitals, and a reference number field.]</p><p>This letter is issued in accordance with [relevant legislation / regulation].</p><p>Yours faithfully,</p>' },
    { id: id('sig-name'), type: 'text', x: 40, y: 748, width: 250, height: 18,
      content: 'Dr. Patricia Nguyen', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('sig-ttl'), type: 'text', x: 40, y: 768, width: 250, height: 14,
      content: 'Deputy Minister, Trade Policy', style: { fontSize: 9, color: '#64748b' } },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 2,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 808, width: 595, height: 14,
      content: 'Government Offices, 1 Parliament Square, London, SW1A 1AA  ·  Switchboard: +44 20 7123 0000',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
    { id: id('ft2'), type: 'text', x: 0, y: 822, width: 595, height: 12,
      content: 'This document is issued under the authority of the Department of Commerce and Trade Act 2020.',
      style: { fontSize: 6.5, color: '#cbd5e1', textAlign: 'center' } },
  ];
}

function buildConfidentialLetterhead(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 96,
      style: { backgroundColor: '#fef2f2', borderWidth: 0 } },
    { id: id('logo-bg'), type: 'rect', x: 40, y: 18, width: 48, height: 48,
      style: { backgroundColor: '#dc2626', borderWidth: 0, borderRadius: 4 } },
    { id: id('logo'), type: 'text', x: 40, y: 18, width: 48, height: 48,
      content: 'CF', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('co-name'), type: 'text', x: 100, y: 24, width: 300, height: 22,
      content: 'Apex Capital Group', style: { fontSize: 17, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('doc-id'), type: 'text', x: 100, y: 48, width: 300, height: 14,
      content: 'Document ID: ACG-CONF-2026-0412', style: { fontSize: 8, color: '#64748b' } },
    { id: id('conf-badge'), type: 'rect', x: 400, y: 22, width: 155, height: 32,
      style: { backgroundColor: '#dc2626', borderWidth: 0, borderRadius: 4 } },
    { id: id('conf-t'), type: 'text', x: 400, y: 22, width: 155, height: 32,
      content: 'CONFIDENTIAL', style: { fontSize: 11, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('restricted'), type: 'text', x: 400, y: 58, width: 155, height: 14,
      content: 'Restricted distribution', style: { fontSize: 7.5, color: '#dc2626', textAlign: 'center' } },
    { id: id('watermark-bg'), type: 'rect', x: 80, y: 340, width: 435, height: 60,
      style: { backgroundColor: 'transparent', borderWidth: 0 } },
    { id: id('watermark'), type: 'text', x: 80, y: 340, width: 435, height: 60,
      content: 'CONFIDENTIAL', style: { fontSize: 60, color: '#fecaca', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('acc'), type: 'rect', x: 0, y: 96, width: 595, height: 3,
      style: { backgroundColor: '#dc2626', borderWidth: 0 } },
    { id: id('body'), type: 'richtext', x: 40, y: 116, width: 515, height: 580,
      htmlContent: '<p>STRICTLY CONFIDENTIAL — NOT FOR DISTRIBUTION</p><p>Dear [Recipient],</p><p>[Letter body. This confidential letterhead features a diagonal watermark, a red CONFIDENTIAL badge, a restricted distribution notice, and a unique document ID for tracking.]</p><p>Yours faithfully,</p>' },
    { id: id('sig-name'), type: 'text', x: 40, y: 712, width: 200, height: 18,
      content: 'Oliver Bancroft', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('sig-ttl'), type: 'text', x: 40, y: 732, width: 200, height: 14,
      content: 'Chief Strategy Officer', style: { fontSize: 9, color: '#64748b' } },
    { id: id('ft-line'), type: 'rect', x: 0, y: 776, width: 595, height: 1,
      style: { backgroundColor: '#fecaca', borderWidth: 0 } },
    { id: id('ft-warn'), type: 'text', x: 0, y: 786, width: 595, height: 12,
      content: 'CONFIDENTIAL: This document contains privileged and confidential information. Unauthorised disclosure is prohibited.',
      style: { fontSize: 7, color: '#dc2626', textAlign: 'center' } },
    { id: id('ft-addr'), type: 'text', x: 0, y: 800, width: 595, height: 12,
      content: 'Apex Capital Group  ·  50 Finance Street, London EC2V 8LA  ·  compliance@apexcapital.com',
      style: { fontSize: 7, color: '#94a3b8', textAlign: 'center' } },
  ];
}


// ═══════════════════════════════════════════════════════════════
// REPORTS (Section 6)
// ═══════════════════════════════════════════════════════════════

function buildKpiReport(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 70,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 16, width: 350, height: 24,
      content: 'Monthly KPI Dashboard', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('period'), type: 'text', x: 40, y: 42, width: 350, height: 16,
      content: 'Period: May 2026', style: { fontSize: 10, color: '#94a3b8' } },
    { id: id('ts'), type: 'text', x: 440, y: 28, width: 115, height: 16,
      content: 'Generated: 18 May 2026', style: { fontSize: 8, color: '#64748b', textAlign: 'right' } },
    // KPI cards row
    { id: id('kpi1-bg'), type: 'rect', x: 40, y: 90, width: 118, height: 72,
      style: { backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#bbf7d0', borderRadius: 6 } },
    { id: id('kpi1-l'), type: 'text', x: 48, y: 98, width: 102, height: 14,
      content: 'REVENUE', style: { fontSize: 7.5, color: '#16a34a', fontWeight: 'bold' } },
    { id: id('kpi1-v'), type: 'text', x: 48, y: 114, width: 102, height: 24,
      content: '$842K', style: { fontSize: 18, color: '#14532d', fontWeight: 'bold' } },
    { id: id('kpi1-d'), type: 'text', x: 48, y: 140, width: 102, height: 14,
      content: '▲ +12% vs target', style: { fontSize: 8, color: '#16a34a' } },
    { id: id('kpi2-bg'), type: 'rect', x: 166, y: 90, width: 118, height: 72,
      style: { backgroundColor: '#fef9c3', borderWidth: 1, borderColor: '#fde047', borderRadius: 6 } },
    { id: id('kpi2-l'), type: 'text', x: 174, y: 98, width: 102, height: 14,
      content: 'NEW CUSTOMERS', style: { fontSize: 7.5, color: '#ca8a04', fontWeight: 'bold' } },
    { id: id('kpi2-v'), type: 'text', x: 174, y: 114, width: 102, height: 24,
      content: '1,240', style: { fontSize: 18, color: '#713f12', fontWeight: 'bold' } },
    { id: id('kpi2-d'), type: 'text', x: 174, y: 140, width: 102, height: 14,
      content: '▼ –3% vs target', style: { fontSize: 8, color: '#ca8a04' } },
    { id: id('kpi3-bg'), type: 'rect', x: 292, y: 90, width: 118, height: 72,
      style: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 6 } },
    { id: id('kpi3-l'), type: 'text', x: 300, y: 98, width: 102, height: 14,
      content: 'CHURN RATE', style: { fontSize: 7.5, color: '#dc2626', fontWeight: 'bold' } },
    { id: id('kpi3-v'), type: 'text', x: 300, y: 114, width: 102, height: 24,
      content: '4.8%', style: { fontSize: 18, color: '#7f1d1d', fontWeight: 'bold' } },
    { id: id('kpi3-d'), type: 'text', x: 300, y: 140, width: 102, height: 14,
      content: '▲ +1.2% vs target', style: { fontSize: 8, color: '#dc2626' } },
    { id: id('kpi4-bg'), type: 'rect', x: 418, y: 90, width: 137, height: 72,
      style: { backgroundColor: '#f0f9ff', borderWidth: 1, borderColor: '#bae6fd', borderRadius: 6 } },
    { id: id('kpi4-l'), type: 'text', x: 426, y: 98, width: 121, height: 14,
      content: 'NPS SCORE', style: { fontSize: 7.5, color: '#0284c7', fontWeight: 'bold' } },
    { id: id('kpi4-v'), type: 'text', x: 426, y: 114, width: 121, height: 24,
      content: '72', style: { fontSize: 18, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('kpi4-d'), type: 'text', x: 426, y: 140, width: 121, height: 14,
      content: '▲ +4 pts vs target', style: { fontSize: 8, color: '#0284c7' } },
    // Trend table
    { id: id('trend-l'), type: 'text', x: 40, y: 182, width: 250, height: 18,
      content: 'Revenue Trend (Jan–May 2026)', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('tbl'), type: 'table', x: 40, y: 204, width: 515, height: 152,
      style: { rows: 6, columns: 6, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#0f172a', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [80, 87, 87, 87, 87, 87], columnAlignments: ['left', 'right', 'right', 'right', 'right', 'right'],
      cellData: [
        ['METRIC', 'JAN', 'FEB', 'MAR', 'APR', 'MAY'],
        ['Revenue ($K)', '695', '712', '758', '810', '842'],
        ['New Customers', '980', '1,040', '1,110', '1,180', '1,240'],
        ['Churn Rate (%)', '3.2', '3.5', '3.8', '4.1', '4.8'],
        ['NPS Score', '68', '69', '70', '71', '72'],
        ['Avg. Deal Size ($)', '4,200', '4,350', '4,480', '4,600', '4,720'],
      ] },
    { id: id('off-target'), type: 'rect', x: 40, y: 376, width: 515, height: 36,
      style: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 4 } },
    { id: id('off-t'), type: 'richtext', x: 52, y: 380, width: 491, height: 28,
      htmlContent: '<p><strong>⚠ Off-Target:</strong> Churn Rate exceeded target by +1.2 pp in May. Retention team to review cohort data and action plan by 25 May 2026.</p>' },
    { id: id('commentary-l'), type: 'text', x: 40, y: 432, width: 300, height: 18,
      content: 'Executive Commentary', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('commentary'), type: 'richtext', x: 40, y: 454, width: 515, height: 120,
      htmlContent: '<p>Overall performance in May was strong, with revenue exceeding the monthly target by 12% and NPS reaching an all-time high of 72. Customer acquisition remained healthy, though slightly below the stretch target of 1,280.</p><p>The key area of concern is churn, which has trended upward over the quarter. The growth team has initiated a retention sprint targeting at-risk accounts in the SMB segment.</p>' },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 810, width: 595, height: 14,
      content: 'CONFIDENTIAL  ·  Monthly KPI Dashboard  ·  Acme Corp  ·  Page 1 of 1',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Report — mirrored from buildKpiReport. Each KPI card's own x is
// mirrored individually, which automatically reverses their reading order
// too (revenue ends up rightmost, matching where it read first in the LTR
// original). The trend table's columns are rotated so the label column
// ends up rightmost while the month columns keep their internal
// chronological order (a common bidi convention — dates/numbers often stay
// left-to-right even inside an RTL document).
// ─────────────────────────────────────────────────────────────
function buildReportArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 70,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 205, y: 16, width: 350, height: 24,
      content: 'لوحة مؤشرات الأداء الشهرية', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('period'), type: 'text', x: 205, y: 42, width: 350, height: 16,
      content: 'الفترة: مايو 2026', style: { fontSize: 10, color: '#94a3b8', textAlign: 'right' }, ...rtl },
    { id: id('ts'), type: 'text', x: 40, y: 28, width: 115, height: 16,
      content: 'تاريخ الإنشاء: 18 مايو 2026', style: { fontSize: 8, color: '#64748b', textAlign: 'left' }, ...rtl },

    { id: id('kpi1-bg'), type: 'rect', x: 437, y: 90, width: 118, height: 72,
      style: { backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#bbf7d0', borderRadius: 6 } },
    { id: id('kpi1-l'), type: 'text', x: 445, y: 98, width: 102, height: 14,
      content: 'الإيرادات', style: { fontSize: 7.5, color: '#16a34a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('kpi1-v'), type: 'text', x: 445, y: 114, width: 102, height: 24,
      content: '842 ألف ر.س', style: { fontSize: 16, color: '#14532d', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('kpi1-d'), type: 'text', x: 445, y: 140, width: 102, height: 14,
      content: '▲ +12% عن المستهدف', style: { fontSize: 8, color: '#16a34a', textAlign: 'right' }, ...rtl },

    { id: id('kpi2-bg'), type: 'rect', x: 311, y: 90, width: 118, height: 72,
      style: { backgroundColor: '#fef9c3', borderWidth: 1, borderColor: '#fde047', borderRadius: 6 } },
    { id: id('kpi2-l'), type: 'text', x: 319, y: 98, width: 102, height: 14,
      content: 'عملاء جدد', style: { fontSize: 7.5, color: '#ca8a04', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('kpi2-v'), type: 'text', x: 319, y: 114, width: 102, height: 24,
      content: '1,240', style: { fontSize: 18, color: '#713f12', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('kpi2-d'), type: 'text', x: 319, y: 140, width: 102, height: 14,
      content: '▼ -3% عن المستهدف', style: { fontSize: 8, color: '#ca8a04', textAlign: 'right' }, ...rtl },

    { id: id('kpi3-bg'), type: 'rect', x: 193, y: 90, width: 118, height: 72,
      style: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 6 } },
    { id: id('kpi3-l'), type: 'text', x: 201, y: 98, width: 102, height: 14,
      content: 'معدل التسرب', style: { fontSize: 7.5, color: '#dc2626', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('kpi3-v'), type: 'text', x: 201, y: 114, width: 102, height: 24,
      content: '4.8%', style: { fontSize: 18, color: '#7f1d1d', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('kpi3-d'), type: 'text', x: 201, y: 140, width: 102, height: 14,
      content: '▲ +1.2% عن المستهدف', style: { fontSize: 8, color: '#dc2626', textAlign: 'right' }, ...rtl },

    { id: id('kpi4-bg'), type: 'rect', x: 40, y: 90, width: 137, height: 72,
      style: { backgroundColor: '#f0f9ff', borderWidth: 1, borderColor: '#bae6fd', borderRadius: 6 } },
    { id: id('kpi4-l'), type: 'text', x: 48, y: 98, width: 121, height: 14,
      content: 'مؤشر رضا العملاء', style: { fontSize: 7.5, color: '#0284c7', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('kpi4-v'), type: 'text', x: 48, y: 114, width: 121, height: 24,
      content: '72', style: { fontSize: 18, color: '#0c4a6e', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('kpi4-d'), type: 'text', x: 48, y: 140, width: 121, height: 14,
      content: '▲ +4 نقاط عن المستهدف', style: { fontSize: 8, color: '#0284c7', textAlign: 'right' }, ...rtl },

    { id: id('trend-l'), type: 'text', x: 305, y: 182, width: 250, height: 18,
      content: 'اتجاه الإيرادات (يناير – مايو 2026)', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('tbl'), type: 'table', x: 40, y: 204, width: 515, height: 152,
      style: { rows: 6, columns: 6, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#0f172a', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [87, 87, 87, 87, 87, 80], columnAlignments: ['right', 'right', 'right', 'right', 'right', 'right'],
      cellData: [
        ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'المؤشر'],
        ['695', '712', '758', '810', '842', 'الإيرادات (بالآلاف)'],
        ['980', '1,040', '1,110', '1,180', '1,240', 'عملاء جدد'],
        ['3.2', '3.5', '3.8', '4.1', '4.8', 'معدل التسرب (%)'],
        ['68', '69', '70', '71', '72', 'مؤشر رضا العملاء'],
        ['4,200', '4,350', '4,480', '4,600', '4,720', 'متوسط قيمة الصفقة (ر.س)'],
      ], ...rtl },

    { id: id('off-target'), type: 'rect', x: 40, y: 376, width: 515, height: 36,
      style: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 4 } },
    { id: id('off-t'), type: 'richtext', x: 52, y: 380, width: 491, height: 28,
      htmlContent: '<div style="text-align:right; direction:rtl"><p><strong>⚠ تنبيه — خارج المستهدف:</strong> تجاوز معدل التسرب المستهدف بمقدار 1.2 نقطة مئوية في مايو. سيقوم فريق الاحتفاظ بالعملاء بمراجعة بيانات الفئات ووضع خطة عمل بحلول 25 مايو 2026.</p></div>',
      ...rtl },
    { id: id('commentary-l'), type: 'text', x: 255, y: 432, width: 300, height: 18,
      content: 'التعليق التنفيذي', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('commentary'), type: 'richtext', x: 40, y: 454, width: 515, height: 120,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>كان الأداء العام في مايو قويًا، حيث تجاوزت الإيرادات المستهدف الشهري بنسبة 12%، ووصل مؤشر رضا العملاء إلى أعلى مستوى له عند 72. ظل اكتساب العملاء الجدد في مستوى جيد، رغم أنه كان أقل قليلًا من الهدف الطموح البالغ 1,280.</p><p>يبقى معدل التسرب هو المجال الأهم للقلق، حيث اتجه للارتفاع خلال الربع. وقد بدأ فريق النمو مبادرة مكثفة للاحتفاظ بالعملاء تستهدف الحسابات المعرضة للخطر في قطاع الشركات الصغيرة والمتوسطة.</p></div>',
      ...rtl },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 810, width: 595, height: 14,
      content: 'سري  ·  لوحة مؤشرات الأداء الشهرية  ·  شركة المسار  ·  صفحة 1 من 1',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' }, ...rtl },
  ];
}

function buildFinancialReport(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 64,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 14, width: 350, height: 22,
      content: 'Quarterly Financial Report — Q1 2026', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('sub'), type: 'text', x: 40, y: 38, width: 350, height: 14,
      content: 'Prepared by: CFO Office  ·  Acme Corporation Ltd.', style: { fontSize: 8.5, color: '#93c5fd' } },
    { id: id('date'), type: 'text', x: 460, y: 26, width: 95, height: 14,
      content: '18 May 2026', style: { fontSize: 8, color: '#60a5fa', textAlign: 'right' } },
    { id: id('tbl-fin'), type: 'table', x: 40, y: 84, width: 515, height: 180,
      style: { rows: 7, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e3a5f', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [200, 105, 105, 105], columnAlignments: ['left', 'right', 'right', 'right'],
      cellData: [
        ['ITEM', 'Q1 2026', 'Q1 2025', 'YoY Δ'],
        ['Total Revenue', '$2,450,000', '$2,110,000', '+16.1%'],
        ['Cost of Goods Sold', '$980,000', '$870,000', '+12.6%'],
        ['Gross Profit', '$1,470,000', '$1,240,000', '+18.5%'],
        ['Operating Expenses', '$820,000', '$780,000', '+5.1%'],
        ['EBIT', '$650,000', '$460,000', '+41.3%'],
        ['Net Profit', '$512,000', '$360,000', '+42.2%'],
      ] },
    { id: id('margin-l'), type: 'text', x: 40, y: 284, width: 515, height: 14,
      content: 'Key Ratios', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('tbl-ratios'), type: 'table', x: 40, y: 302, width: 515, height: 82,
      style: { rows: 3, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#f8fafc',
      columnWidths: [200, 105, 105, 105], columnAlignments: ['left', 'right', 'right', 'right'],
      cellData: [
        ['RATIO', 'Q1 2026', 'Q1 2025', 'TARGET'],
        ['Gross Margin', '60.0%', '58.8%', '59.0%'],
        ['Net Margin', '20.9%', '17.1%', '20.0%'],
      ] },
    { id: id('cfo-l'), type: 'text', x: 40, y: 406, width: 515, height: 16,
      content: "CFO's Commentary", style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('cfo-bg'), type: 'rect', x: 40, y: 426, width: 515, height: 120,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4 } },
    { id: id('cfo-txt'), type: 'richtext', x: 52, y: 434, width: 491, height: 104,
      htmlContent: '<p>Q1 2026 delivered an exceptional performance, with net profit growing 42% YoY to $512K. Revenue growth was driven primarily by enterprise contract renewals and a 22% increase in professional services billings. Gross margin improved by 1.2 pp, reflecting operational efficiencies in our supply chain.</p><p>Working capital remains healthy with a current ratio of 2.4x. The Board has approved a $1.2M investment in technology infrastructure for Q2, which will temporarily impact free cash flow but positions us for H2 2026 growth acceleration.</p>' },
    { id: id('cfo-sig'), type: 'text', x: 52, y: 556, width: 200, height: 14,
      content: '— James Whitfield, CFO', style: { fontSize: 9, color: '#64748b' } },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 810, width: 595, height: 14,
      content: 'CONFIDENTIAL  ·  Quarterly Financial Report Q1 2026  ·  Acme Corporation Ltd.  ·  Page 1',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildProjectReport(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 64,
      style: { backgroundColor: '#1e293b', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 14, width: 350, height: 22,
      content: 'Project Status Report', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('proj'), type: 'text', x: 40, y: 38, width: 350, height: 14,
      content: 'Project: Orion Platform  ·  Code: PRJ-2026-007', style: { fontSize: 8.5, color: '#94a3b8' } },
    { id: id('date'), type: 'text', x: 460, y: 26, width: 95, height: 14,
      content: '18 May 2026', style: { fontSize: 8, color: '#64748b', textAlign: 'right' } },
    { id: id('rag-l'), type: 'text', x: 40, y: 84, width: 300, height: 16,
      content: 'Overall Project Health', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('rag-bg'), type: 'rect', x: 380, y: 84, width: 175, height: 32,
      style: { backgroundColor: '#fef9c3', borderWidth: 1, borderColor: '#fde047', borderRadius: 4 } },
    { id: id('rag-t'), type: 'text', x: 380, y: 84, width: 175, height: 32,
      content: '⚠ AMBER — AT RISK', style: { fontSize: 11, color: '#854d0e', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('milestone-l'), type: 'text', x: 40, y: 134, width: 300, height: 14,
      content: 'Milestone Timeline', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('tbl-ms'), type: 'table', x: 40, y: 152, width: 515, height: 172,
      style: { rows: 6, columns: 5, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e293b', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [160, 90, 90, 90, 85], columnAlignments: ['left', 'center', 'center', 'center', 'center'],
      cellData: [
        ['MILESTONE', 'PLANNED', 'ACTUAL/ETA', 'OWNER', 'STATUS'],
        ['Requirements Sign-off', '14 Jan', '14 Jan', 'A. Patel', '🟢 DONE'],
        ['Architecture Design', '28 Feb', '5 Mar', 'R. Chen', '🟢 DONE'],
        ['Backend API MVP', '15 Apr', '2 May', 'Dev Team', '🟡 DELAYED'],
        ['Frontend Integration', '30 May', '20 Jun', 'Dev Team', '🔴 AT RISK'],
        ['UAT & QA', '20 Jun', '10 Jul', 'QA Team', '⬜ PENDING'],
      ] },
    { id: id('risk-l'), type: 'text', x: 40, y: 344, width: 300, height: 14,
      content: 'Risk Register', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('tbl-risk'), type: 'table', x: 40, y: 362, width: 515, height: 152,
      style: { rows: 5, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#7f1d1d',
      columnWidths: [180, 85, 85, 165], columnAlignments: ['left', 'center', 'center', 'left'],
      cellData: [
        ['RISK', 'LIKELIHOOD', 'IMPACT', 'MITIGATION'],
        ['Frontend delivery delay', 'HIGH', 'HIGH', 'Additional contractor resource secured'],
        ['Third-party API deprecation', 'MEDIUM', 'HIGH', 'Migration plan in progress'],
        ['Key dev resource availability', 'MEDIUM', 'MEDIUM', 'Cover arrangements confirmed'],
        ['Budget overrun (>10%)', 'LOW', 'HIGH', 'Weekly tracking with PMO'],
      ] },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 810, width: 595, height: 14,
      content: 'Project Status Report  ·  Orion Platform PRJ-2026-007  ·  18 May 2026  ·  CONFIDENTIAL',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildSalesReport(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 64,
      style: { backgroundColor: '#065f46', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 14, width: 350, height: 22,
      content: 'Sales Performance Report', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('sub'), type: 'text', x: 40, y: 38, width: 350, height: 14,
      content: 'Q1 2026  ·  All Regions', style: { fontSize: 8.5, color: '#6ee7b7' } },
    { id: id('summary-bg'), type: 'rect', x: 40, y: 84, width: 515, height: 56,
      style: { backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#bbf7d0', borderRadius: 6 } },
    { id: id('sum-rev'), type: 'text', x: 60, y: 96, width: 150, height: 16,
      content: 'Total Revenue: $4.2M', style: { fontSize: 11, color: '#14532d', fontWeight: 'bold' } },
    { id: id('sum-q'), type: 'text', x: 60, y: 114, width: 150, height: 14,
      content: '▲ +18% vs Q1 2025', style: { fontSize: 9, color: '#16a34a' } },
    { id: id('sum-deals'), type: 'text', x: 230, y: 96, width: 150, height: 16,
      content: 'Deals Closed: 142', style: { fontSize: 11, color: '#14532d', fontWeight: 'bold' } },
    { id: id('sum-d2'), type: 'text', x: 230, y: 114, width: 150, height: 14,
      content: 'Avg. Deal: $29,577', style: { fontSize: 9, color: '#16a34a' } },
    { id: id('sum-pipe'), type: 'text', x: 390, y: 96, width: 150, height: 16,
      content: 'Pipeline: $8.9M', style: { fontSize: 11, color: '#14532d', fontWeight: 'bold' } },
    { id: id('sum-p2'), type: 'text', x: 390, y: 114, width: 150, height: 14,
      content: 'Win Rate: 34%', style: { fontSize: 9, color: '#16a34a' } },
    { id: id('top10-l'), type: 'text', x: 40, y: 162, width: 300, height: 14,
      content: 'Top 10 Sales Representatives', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('tbl-reps'), type: 'table', x: 40, y: 180, width: 515, height: 262,
      style: { rows: 11, columns: 5, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#065f46', zebraEnabled: true, zebraColor: '#f0fdf4',
      columnWidths: [40, 160, 95, 80, 140], columnAlignments: ['center', 'left', 'right', 'center', 'right'],
      cellData: [
        ['RANK', 'REP NAME', 'REVENUE', 'DEALS', 'VS TARGET'],
        ['1', 'Michelle Tran', '$380K', '18', '✅ +28%'],
        ['2', 'Damien Schultz', '$364K', '15', '✅ +22%'],
        ['3', 'Priya Kapoor', '$341K', '14', '✅ +14%'],
        ['4', 'James Okafor', '$312K', '13', '✅ +4%'],
        ['5', 'Sophia Müller', '$298K', '12', '✅ +0%'],
        ['6', 'Lucas Ferreira', '$276K', '11', '⚠ –7%'],
        ['7', 'Rachel Kim', '$258K', '10', '⚠ –13%'],
        ['8', 'Thomas Bauer', '$241K', '9', '⚠ –19%'],
        ['9', 'Ana García', '$228K', '9', '🔴 –24%'],
        ['10', 'Connor Walsh', '$214K', '8', '🔴 –28%'],
      ] },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 810, width: 595, height: 14,
      content: 'Sales Performance Report  ·  Q1 2026  ·  Acme Corp  ·  CONFIDENTIAL',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildHrReport(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 64,
      style: { backgroundColor: '#4f46e5', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 14, width: 350, height: 22,
      content: 'HR & Headcount Report', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('sub'), type: 'text', x: 40, y: 38, width: 350, height: 14,
      content: 'Q1 2026  ·  All Departments', style: { fontSize: 8.5, color: '#c7d2fe' } },
    { id: id('hc-cards'), type: 'text', x: 40, y: 82, width: 300, height: 14,
      content: 'Headcount Summary', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('hc1-bg'), type: 'rect', x: 40, y: 100, width: 115, height: 64,
      style: { backgroundColor: '#eef2ff', borderWidth: 1, borderColor: '#c7d2fe', borderRadius: 6 } },
    { id: id('hc1-l'), type: 'text', x: 48, y: 108, width: 99, height: 12,
      content: 'TOTAL HEADCOUNT', style: { fontSize: 7, color: '#4f46e5', fontWeight: 'bold' } },
    { id: id('hc1-v'), type: 'text', x: 48, y: 122, width: 99, height: 26,
      content: '842', style: { fontSize: 20, color: '#1e1b4b', fontWeight: 'bold' } },
    { id: id('hc1-d'), type: 'text', x: 48, y: 150, width: 99, height: 12,
      content: '▲ +24 vs Q4 2025', style: { fontSize: 7.5, color: '#6366f1' } },
    { id: id('hc2-bg'), type: 'rect', x: 163, y: 100, width: 115, height: 64,
      style: { backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#bbf7d0', borderRadius: 6 } },
    { id: id('hc2-l'), type: 'text', x: 171, y: 108, width: 99, height: 12,
      content: 'NEW HIRES (Q1)', style: { fontSize: 7, color: '#16a34a', fontWeight: 'bold' } },
    { id: id('hc2-v'), type: 'text', x: 171, y: 122, width: 99, height: 26,
      content: '38', style: { fontSize: 20, color: '#14532d', fontWeight: 'bold' } },
    { id: id('hc2-d'), type: 'text', x: 171, y: 150, width: 99, height: 12,
      content: '24 permanent · 14 contract', style: { fontSize: 7.5, color: '#16a34a' } },
    { id: id('hc3-bg'), type: 'rect', x: 286, y: 100, width: 115, height: 64,
      style: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 6 } },
    { id: id('hc3-l'), type: 'text', x: 294, y: 108, width: 99, height: 12,
      content: 'ATTRITION (Q1)', style: { fontSize: 7, color: '#dc2626', fontWeight: 'bold' } },
    { id: id('hc3-v'), type: 'text', x: 294, y: 122, width: 99, height: 26,
      content: '14', style: { fontSize: 20, color: '#7f1d1d', fontWeight: 'bold' } },
    { id: id('hc3-d'), type: 'text', x: 294, y: 150, width: 99, height: 12,
      content: 'Turnover rate: 1.7%', style: { fontSize: 7.5, color: '#dc2626' } },
    { id: id('hc4-bg'), type: 'rect', x: 409, y: 100, width: 146, height: 64,
      style: { backgroundColor: '#fef9c3', borderWidth: 1, borderColor: '#fde047', borderRadius: 6 } },
    { id: id('hc4-l'), type: 'text', x: 417, y: 108, width: 130, height: 12,
      content: 'OPEN VACANCIES', style: { fontSize: 7, color: '#ca8a04', fontWeight: 'bold' } },
    { id: id('hc4-v'), type: 'text', x: 417, y: 122, width: 130, height: 26,
      content: '22', style: { fontSize: 20, color: '#713f12', fontWeight: 'bold' } },
    { id: id('hc4-d'), type: 'text', x: 417, y: 150, width: 130, height: 12,
      content: 'Avg. time to fill: 34 days', style: { fontSize: 7.5, color: '#ca8a04' } },
    { id: id('dept-l'), type: 'text', x: 40, y: 184, width: 300, height: 14,
      content: 'Headcount by Department', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('tbl-dept'), type: 'table', x: 40, y: 202, width: 515, height: 222,
      style: { rows: 9, columns: 5, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#4f46e5', zebraEnabled: true, zebraColor: '#eef2ff',
      columnWidths: [160, 80, 80, 100, 95], columnAlignments: ['left', 'right', 'right', 'right', 'right'],
      cellData: [
        ['DEPARTMENT', 'CURRENT', 'VS Q4', 'OPEN ROLES', 'TURNOVER'],
        ['Engineering', '248', '+12', '8', '1.2%'],
        ['Sales & Business Dev.', '165', '+6', '5', '2.4%'],
        ['Marketing', '84', '+2', '3', '1.8%'],
        ['Customer Success', '120', '+3', '4', '1.5%'],
        ['Finance & Legal', '58', '0', '0', '0.9%'],
        ['HR & People Ops', '42', '+1', '1', '2.1%'],
        ['IT & Security', '68', '0', '1', '1.1%'],
        ['Operations', '57', '0', '0', '0.8%'],
      ] },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 810, width: 595, height: 14,
      content: 'HR & Headcount Report  ·  Q1 2026  ·  CONFIDENTIAL — People & Culture',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildMarketingReport(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 64,
      style: { backgroundColor: '#7c3aed', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 14, width: 350, height: 22,
      content: 'Marketing Campaign Report', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('sub'), type: 'text', x: 40, y: 38, width: 350, height: 14,
      content: 'Spring Launch Campaign  ·  1–31 May 2026', style: { fontSize: 8.5, color: '#ddd6fe' } },
    { id: id('tbl-ch'), type: 'table', x: 40, y: 84, width: 515, height: 172,
      style: { rows: 6, columns: 6, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#7c3aed', zebraEnabled: true, zebraColor: '#faf5ff',
      columnWidths: [100, 85, 75, 75, 85, 95], columnAlignments: ['left', 'right', 'right', 'right', 'right', 'right'],
      cellData: [
        ['CHANNEL', 'IMPRESSIONS', 'CLICKS', 'CTR', 'CONVERSIONS', 'ROAS'],
        ['Paid Search', '1,240,000', '48,360', '3.9%', '1,451', '4.2x'],
        ['Social Ads', '3,800,000', '76,000', '2.0%', '912', '2.8x'],
        ['Email', '142,000', '21,300', '15.0%', '638', '8.1x'],
        ['Display', '5,600,000', '22,400', '0.4%', '224', '1.2x'],
        ['Influencer', '920,000', '36,800', '4.0%', '552', '3.6x'],
      ] },
    { id: id('total-bg'), type: 'rect', x: 40, y: 276, width: 515, height: 36,
      style: { backgroundColor: '#ede9fe', borderWidth: 1, borderColor: '#ddd6fe', borderRadius: 4 } },
    { id: id('total-t'), type: 'richtext', x: 52, y: 282, width: 491, height: 24,
      htmlContent: '<p><strong>TOTALS:</strong>  11.7M Impressions  ·  204,860 Clicks  ·  1.75% avg CTR  ·  3,777 Conversions  ·  $128K Spend  ·  Overall ROAS: <strong>3.8x</strong></p>' },
    { id: id('campaign-l'), type: 'text', x: 40, y: 334, width: 300, height: 14,
      content: 'Campaign Cards', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('card1'), type: 'rect', x: 40, y: 354, width: 160, height: 88,
      style: { backgroundColor: '#f5f3ff', borderWidth: 1, borderColor: '#ddd6fe', borderRadius: 4 } },
    { id: id('c1-t'), type: 'text', x: 50, y: 364, width: 140, height: 14,
      content: 'SPRING SALE EMAIL', style: { fontSize: 8, color: '#7c3aed', fontWeight: 'bold' } },
    { id: id('c1-v'), type: 'text', x: 50, y: 380, width: 140, height: 22,
      content: '638 conversions', style: { fontSize: 14, color: '#4c1d95', fontWeight: 'bold' } },
    { id: id('c1-d'), type: 'text', x: 50, y: 404, width: 140, height: 14,
      content: 'Best performing channel', style: { fontSize: 8, color: '#6d28d9' } },
    { id: id('card2'), type: 'rect', x: 210, y: 354, width: 160, height: 88,
      style: { backgroundColor: '#faf5ff', borderWidth: 1, borderColor: '#e9d5ff', borderRadius: 4 } },
    { id: id('c2-t'), type: 'text', x: 220, y: 364, width: 140, height: 14,
      content: 'PAID SEARCH', style: { fontSize: 8, color: '#7c3aed', fontWeight: 'bold' } },
    { id: id('c2-v'), type: 'text', x: 220, y: 380, width: 140, height: 22,
      content: '4.2x ROAS', style: { fontSize: 14, color: '#4c1d95', fontWeight: 'bold' } },
    { id: id('c2-d'), type: 'text', x: 220, y: 404, width: 140, height: 14,
      content: 'Highest paid ROI', style: { fontSize: 8, color: '#6d28d9' } },
    { id: id('card3'), type: 'rect', x: 380, y: 354, width: 175, height: 88,
      style: { backgroundColor: '#fdf4ff', borderWidth: 1, borderColor: '#f0abfc', borderRadius: 4 } },
    { id: id('c3-t'), type: 'text', x: 390, y: 364, width: 155, height: 14,
      content: 'INFLUENCER', style: { fontSize: 8, color: '#7c3aed', fontWeight: 'bold' } },
    { id: id('c3-v'), type: 'text', x: 390, y: 380, width: 155, height: 22,
      content: '920K reach', style: { fontSize: 14, color: '#4c1d95', fontWeight: 'bold' } },
    { id: id('c3-d'), type: 'text', x: 390, y: 404, width: 155, height: 14,
      content: '3.6x ROAS, 4% CTR', style: { fontSize: 8, color: '#6d28d9' } },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 810, width: 595, height: 14,
      content: 'Marketing Campaign Report  ·  Spring Launch 2026  ·  Marketing Dept.',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildIncidentReport(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 64,
      style: { backgroundColor: '#7f1d1d', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 12, width: 350, height: 22,
      content: 'IT / Security Incident Report', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('badge'), type: 'rect', x: 430, y: 14, width: 125, height: 28,
      style: { backgroundColor: '#dc2626', borderWidth: 0, borderRadius: 4 } },
    { id: id('badge-t'), type: 'text', x: 430, y: 14, width: 125, height: 28,
      content: 'SEVERITY: P1', style: { fontSize: 10, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sub'), type: 'text', x: 40, y: 38, width: 380, height: 14,
      content: 'Incident ID: INC-2026-0418  ·  Reported: 18 May 2026 14:22 UTC', style: { fontSize: 8.5, color: '#fca5a5' } },
    { id: id('info-bg'), type: 'rect', x: 40, y: 84, width: 515, height: 64,
      style: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 4 } },
    { id: id('info-t'), type: 'richtext', x: 52, y: 90, width: 491, height: 52,
      htmlContent: '<p><strong>Incident Summary:</strong> Unauthorised access detected on production API gateway at 14:18 UTC. Approximately 3,400 customer records may have been exposed. Service was isolated within 7 minutes of detection. Investigation ongoing.</p>' },
    { id: id('tbl-timeline'), type: 'table', x: 40, y: 170, width: 515, height: 172,
      style: { rows: 7, columns: 3, borderWidth: 1, borderColor: '#fecaca', cellPadding: 8 },
      headerRow: true, headerBgColor: '#7f1d1d', zebraEnabled: true, zebraColor: '#fff7f7',
      columnWidths: [120, 100, 295], columnAlignments: ['left', 'center', 'left'],
      cellData: [
        ['EVENT', 'TIME (UTC)', 'DESCRIPTION'],
        ['Initial Detection', '14:18', 'Anomalous API traffic detected by SIEM alerting'],
        ['Incident Declared', '14:22', 'On-call engineer escalated to P1; incident room opened'],
        ['Service Isolated', '14:25', 'API gateway taken offline; traffic rerouted'],
        ['Leadership Notified', '14:40', 'CTO, CISO, Legal and DPO briefed'],
        ['Root Cause Identified', '16:10', 'Compromised API key traced to third-party integration'],
        ['Service Restored', '17:45', 'Patched API key, service restored with enhanced monitoring'],
      ] },
    { id: id('rc-l'), type: 'text', x: 40, y: 364, width: 300, height: 14,
      content: 'Root Cause & Impact', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('rc-t'), type: 'richtext', x: 40, y: 382, width: 515, height: 80,
      htmlContent: '<p><strong>Root Cause:</strong> An API key with excessive permissions was embedded in a third-party analytics SDK. A malicious actor used this key to make authenticated requests to the production API.</p><p><strong>Impact:</strong> An estimated 3,400 customer records (names, emails) may have been exposed. No payment data or passwords were accessed. DPA notification is required within 72 hours.</p>' },
    { id: id('actions-l'), type: 'text', x: 40, y: 484, width: 300, height: 14,
      content: 'Immediate Actions & Next Steps', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('tbl-actions'), type: 'table', x: 40, y: 502, width: 515, height: 112,
      style: { rows: 4, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e293b',
      columnWidths: [220, 90, 110, 95], columnAlignments: ['left', 'left', 'left', 'center'],
      cellData: [
        ['ACTION', 'OWNER', 'DUE DATE', 'STATUS'],
        ['Rotate all API keys; audit integrations', 'Security Team', '18 May', '✅ DONE'],
        ['Notify affected customers', 'DPO / Legal', '19 May', '🔄 IN PROGRESS'],
        ['DPA / Regulator notification', 'DPO', '21 May', '⬜ PENDING'],
        ['Post-incident review (PIR)', 'CISO', '25 May', '⬜ PENDING'],
      ] },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#fecaca', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 810, width: 595, height: 14,
      content: 'CONFIDENTIAL — INCIDENT REPORT INC-2026-0418  ·  IT & Security  ·  18 May 2026',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildSustainabilityReport(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 64,
      style: { backgroundColor: '#14532d', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 14, width: 350, height: 22,
      content: 'Sustainability & ESG Report 2026', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('sub'), type: 'text', x: 40, y: 38, width: 350, height: 14,
      content: 'Annual Progress Report  ·  Acme Corporation', style: { fontSize: 8.5, color: '#6ee7b7' } },
    { id: id('co2-l'), type: 'text', x: 40, y: 82, width: 300, height: 14,
      content: 'Climate & Carbon Metrics', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('co2-1-bg'), type: 'rect', x: 40, y: 100, width: 158, height: 72,
      style: { backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#bbf7d0', borderRadius: 6 } },
    { id: id('co2-1-l'), type: 'text', x: 50, y: 108, width: 138, height: 14,
      content: 'SCOPE 1 EMISSIONS', style: { fontSize: 7.5, color: '#16a34a', fontWeight: 'bold' } },
    { id: id('co2-1-v'), type: 'text', x: 50, y: 124, width: 138, height: 22,
      content: '4,820 tCO₂e', style: { fontSize: 15, color: '#14532d', fontWeight: 'bold' } },
    { id: id('co2-1-d'), type: 'text', x: 50, y: 148, width: 138, height: 14,
      content: '▼ –18% vs 2025', style: { fontSize: 8, color: '#16a34a' } },
    { id: id('co2-2-bg'), type: 'rect', x: 206, y: 100, width: 158, height: 72,
      style: { backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#bbf7d0', borderRadius: 6 } },
    { id: id('co2-2-l'), type: 'text', x: 216, y: 108, width: 138, height: 14,
      content: 'SCOPE 2 EMISSIONS', style: { fontSize: 7.5, color: '#16a34a', fontWeight: 'bold' } },
    { id: id('co2-2-v'), type: 'text', x: 216, y: 124, width: 138, height: 22,
      content: '2,140 tCO₂e', style: { fontSize: 15, color: '#14532d', fontWeight: 'bold' } },
    { id: id('co2-2-d'), type: 'text', x: 216, y: 148, width: 138, height: 14,
      content: '▼ –31% vs 2025', style: { fontSize: 8, color: '#16a34a' } },
    { id: id('re-bg'), type: 'rect', x: 372, y: 100, width: 183, height: 72,
      style: { backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#6ee7b7', borderRadius: 6 } },
    { id: id('re-l'), type: 'text', x: 382, y: 108, width: 163, height: 14,
      content: 'RENEWABLE ENERGY', style: { fontSize: 7.5, color: '#16a34a', fontWeight: 'bold' } },
    { id: id('re-v'), type: 'text', x: 382, y: 124, width: 163, height: 22,
      content: '78% of total use', style: { fontSize: 15, color: '#14532d', fontWeight: 'bold' } },
    { id: id('re-d'), type: 'text', x: 382, y: 148, width: 163, height: 14,
      content: 'Target: 100% by 2030', style: { fontSize: 8, color: '#16a34a' } },
    { id: id('prog-l'), type: 'text', x: 40, y: 194, width: 300, height: 14,
      content: 'Progress Toward 2030 Net-Zero Targets', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('tbl-prog'), type: 'table', x: 40, y: 212, width: 515, height: 152,
      style: { rows: 5, columns: 4, borderWidth: 1, borderColor: '#bbf7d0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#14532d', zebraEnabled: true, zebraColor: '#f0fdf4',
      columnWidths: [200, 100, 100, 115], columnAlignments: ['left', 'right', 'right', 'center'],
      cellData: [
        ['TARGET', '2025 BASELINE', '2026 ACTUAL', 'PROGRESS'],
        ['Total GHG Emissions (tCO₂e)', '8,100', '6,960', '▲ –14% ✅'],
        ['Renewable Energy Share', '52%', '78%', '▲ +26pp ✅'],
        ['Water Usage Reduction', '0%', '–8%', '▲ On Track ✅'],
        ['Waste Diverted from Landfill', '62%', '71%', '▲ On Track ✅'],
      ] },
    { id: id('sdg-l'), type: 'text', x: 40, y: 386, width: 300, height: 14,
      content: 'SDG Alignment', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('sdg-t'), type: 'richtext', x: 40, y: 406, width: 515, height: 60,
      htmlContent: '<p>Our sustainability programme aligns with the following UN Sustainable Development Goals: <strong>SDG 7</strong> (Affordable and Clean Energy)  ·  <strong>SDG 12</strong> (Responsible Consumption and Production)  ·  <strong>SDG 13</strong> (Climate Action)  ·  <strong>SDG 17</strong> (Partnerships for the Goals).</p>' },
    { id: id('sdg-badges'), type: 'richtext', x: 40, y: 470, width: 515, height: 44,
      htmlContent: '<p style="font-size:22px">🟡  7  ·  🟠  12  ·  🟢  13  ·  🔵  17</p>' },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#bbf7d0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 810, width: 595, height: 14,
      content: 'Sustainability & ESG Report 2026  ·  Acme Corporation  ·  Verified by EY Climate Advisory',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildExecutiveSummary(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 64,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 14, width: 350, height: 22,
      content: 'Executive Summary', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('sub'), type: 'text', x: 40, y: 38, width: 350, height: 14,
      content: 'Topic: Strategic Growth Initiative — Market Expansion', style: { fontSize: 8.5, color: '#94a3b8' } },
    { id: id('date'), type: 'text', x: 430, y: 26, width: 125, height: 14,
      content: '18 May 2026  ·  1 page', style: { fontSize: 8, color: '#64748b', textAlign: 'right' } },
    { id: id('s1-l'), type: 'text', x: 40, y: 84, width: 60, height: 16,
      content: 'SITUATION', style: { fontSize: 8.5, color: '#3b82f6', fontWeight: 'bold' } },
    { id: id('s1-line'), type: 'rect', x: 40, y: 102, width: 515, height: 2,
      style: { backgroundColor: '#3b82f6', borderWidth: 0 } },
    { id: id('s1-t'), type: 'richtext', x: 40, y: 110, width: 515, height: 80,
      htmlContent: '<p>The European market represents a $2.4B addressable opportunity for our enterprise product suite. Current market share stands at 3.2%. Three competitors entered the market in the past 12 months, increasing pricing pressure and reducing average deal values by an estimated 8%.</p><p>Customer acquisition costs in the region are 40% higher than in North America due to fragmented distribution channels and limited brand recognition.</p>' },
    { id: id('s2-l'), type: 'text', x: 40, y: 210, width: 80, height: 16,
      content: 'KEY FINDINGS', style: { fontSize: 8.5, color: '#f59e0b', fontWeight: 'bold' } },
    { id: id('s2-line'), type: 'rect', x: 40, y: 228, width: 515, height: 2,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('s2-t'), type: 'richtext', x: 40, y: 236, width: 515, height: 80,
      htmlContent: '<p>1. Our product scores highest on feature parity (NPS: 72) but lowest on localization (customer satisfaction: 54%). Local language support is the top unmet need across 6 of 8 focus group markets.</p><p>2. Three reseller partners in DACH and Benelux have expressed interest in exclusive distribution agreements, which could reduce CAC by an estimated 35%.</p><p>3. Competitor pricing is 12–18% below ours in the mid-market segment.</p>' },
    { id: id('s3-l'), type: 'text', x: 40, y: 336, width: 120, height: 16,
      content: 'RECOMMENDATION', style: { fontSize: 8.5, color: '#16a34a', fontWeight: 'bold' } },
    { id: id('s3-line'), type: 'rect', x: 40, y: 354, width: 515, height: 2,
      style: { backgroundColor: '#16a34a', borderWidth: 0 } },
    { id: id('s3-t'), type: 'richtext', x: 40, y: 362, width: 515, height: 80,
      htmlContent: '<p>Approve a €2.1M investment in: (1) full localization into German, French and Dutch by Q4 2026; (2) a reseller channel programme targeting 5 DACH/Benelux partners; (3) a 12-month introductory pricing tier positioned at –10% vs. current list to win mid-market volume.</p><p>Expected outcome: 8% market share by end of 2027, generating incremental revenue of €19M over 3 years at a 2.4x ROI.</p>' },
    { id: id('s4-l'), type: 'text', x: 40, y: 462, width: 80, height: 16,
      content: 'NEXT STEPS', style: { fontSize: 8.5, color: '#dc2626', fontWeight: 'bold' } },
    { id: id('s4-line'), type: 'rect', x: 40, y: 480, width: 515, height: 2,
      style: { backgroundColor: '#dc2626', borderWidth: 0 } },
    { id: id('s4-t'), type: 'richtext', x: 40, y: 488, width: 515, height: 80,
      htmlContent: '<p>1. Board approval sought at 28 May 2026 meeting.<br>2. Appoint VP of EMEA Growth by 30 June 2026.<br>3. Localization sprint kick-off: 7 July 2026.<br>4. First reseller agreements signed by end of Q3 2026.<br>5. Pricing pilot launched in DACH by 1 October 2026.</p>' },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 810, width: 595, height: 14,
      content: 'Executive Summary  ·  Strategic Growth Initiative  ·  CONFIDENTIAL  ·  18 May 2026',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}


// ═══════════════════════════════════════════════════════════════
// LABELS (Section 7)
// ═══════════════════════════════════════════════════════════════

function buildFoodLabel(id: (k: string) => string): SimpleElement[] {
  // Label: 200×310, centered on page (x=197, y=266)
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f1f5f9', borderWidth: 0 } },
    { id: id('lbl'), type: 'rect', x: 197, y: 266, width: 200, height: 310,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 4 } },
    { id: id('header'), type: 'rect', x: 197, y: 266, width: 200, height: 60,
      style: { backgroundColor: '#dc2626', borderWidth: 0, borderRadius: 4 } },
    { id: id('brand'), type: 'text', x: 197, y: 272, width: 200, height: 22,
      content: 'VERDE', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('prod'), type: 'text', x: 197, y: 296, width: 200, height: 14,
      content: 'Organic Green Tea', style: { fontSize: 10, color: '#fecaca', textAlign: 'center' } },
    { id: id('wt'), type: 'text', x: 197, y: 312, width: 200, height: 14,
      content: 'Net Weight: 100g / 3.5 oz', style: { fontSize: 8, color: '#fee2e2', textAlign: 'center' } },
    { id: id('div1'), type: 'rect', x: 207, y: 334, width: 180, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ing-l'), type: 'text', x: 207, y: 340, width: 180, height: 14,
      content: 'INGREDIENTS', style: { fontSize: 7.5, color: '#dc2626', fontWeight: 'bold' } },
    { id: id('ing-t'), type: 'richtext', x: 207, y: 356, width: 180, height: 44,
      htmlContent: '<p style="font-size:7.5px">Green tea leaves (Camellia sinensis), natural lemon flavouring. <strong>Allergen information:</strong> May contain traces of nuts.</p>' },
    { id: id('nutr-l'), type: 'text', x: 207, y: 408, width: 180, height: 14,
      content: 'NUTRITION (per 100ml)', style: { fontSize: 7.5, color: '#dc2626', fontWeight: 'bold' } },
    { id: id('nutr-tbl'), type: 'table', x: 207, y: 424, width: 180, height: 88,
      style: { rows: 5, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 4 },
      headerRow: true, headerBgColor: '#fee2e2',
      columnWidths: [100, 80], columnAlignments: ['left', 'right'],
      cellData: [
        ['NUTRIENT', 'PER 100ml'],
        ['Energy', '2 kcal'],
        ['Fat (of which saturates)', '0g (0g)'],
        ['Carbohydrates (sugars)', '0.3g (0g)'],
        ['Protein', '0.1g'],
      ] },
    { id: id('allergen'), type: 'rect', x: 207, y: 520, width: 180, height: 20,
      style: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 2 } },
    { id: id('allerg-t'), type: 'text', x: 207, y: 523, width: 180, height: 14,
      content: '⚠ CONTAINS: None declared', style: { fontSize: 7, color: '#dc2626', textAlign: 'center' } },
    { id: id('bc'), type: 'barcode', x: 225, y: 548, width: 144, height: 24,
      barcodeValue: '5900123456789' },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Label — mirrored from buildFoodLabel. This label is nearly
// symmetric already (centered on the page), so positions barely move —
// the main change is the nutrition table's 2 columns swapping order and
// every label going right-aligned.
// ─────────────────────────────────────────────────────────────
function buildLabelArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f1f5f9', borderWidth: 0 } },
    { id: id('lbl'), type: 'rect', x: 198, y: 266, width: 200, height: 310,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 4 } },
    { id: id('header'), type: 'rect', x: 198, y: 266, width: 200, height: 60,
      style: { backgroundColor: '#dc2626', borderWidth: 0, borderRadius: 4 } },
    { id: id('brand'), type: 'text', x: 198, y: 272, width: 200, height: 22,
      content: 'VERDE', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('prod'), type: 'text', x: 198, y: 296, width: 200, height: 14,
      content: 'شاي أخضر عضوي', style: { fontSize: 10, color: '#fecaca', textAlign: 'center' }, ...rtl },
    { id: id('wt'), type: 'text', x: 198, y: 312, width: 200, height: 14,
      content: 'الوزن الصافي: 100 جم / 3.5 أونصة', style: { fontSize: 8, color: '#fee2e2', textAlign: 'center' }, ...rtl },
    { id: id('div1'), type: 'rect', x: 208, y: 334, width: 180, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ing-l'), type: 'text', x: 208, y: 340, width: 180, height: 14,
      content: 'المكونات', style: { fontSize: 7.5, color: '#dc2626', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('ing-t'), type: 'richtext', x: 208, y: 356, width: 180, height: 44,
      htmlContent: '<div style="text-align:right; direction:rtl"><p style="font-size:7.5px">أوراق الشاي الأخضر (كاميليا سينينسيس)، نكهة الليمون الطبيعية. <strong>معلومات الحساسية:</strong> قد يحتوي على آثار من المكسرات.</p></div>',
      ...rtl },
    { id: id('nutr-l'), type: 'text', x: 208, y: 408, width: 180, height: 14,
      content: 'القيمة الغذائية (لكل 100 مل)', style: { fontSize: 7.5, color: '#dc2626', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('nutr-tbl'), type: 'table', x: 208, y: 424, width: 180, height: 88,
      style: { rows: 5, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 4 },
      headerRow: true, headerBgColor: '#fee2e2',
      columnWidths: [80, 100], columnAlignments: ['right', 'right'],
      cellData: [
        ['لكل 100 مل', 'العنصر الغذائي'],
        ['2 سعرة', 'الطاقة'],
        ['0 جم (0 جم)', 'الدهون (منها المشبعة)'],
        ['0.3 جم (0 جم)', 'الكربوهيدرات (السكريات)'],
        ['0.1 جم', 'البروتين'],
      ], ...rtl },
    { id: id('allergen'), type: 'rect', x: 208, y: 520, width: 180, height: 20,
      style: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 2 } },
    { id: id('allerg-t'), type: 'text', x: 208, y: 523, width: 180, height: 14,
      content: '⚠ يحتوي على: لا شيء مصرّح به', style: { fontSize: 7, color: '#dc2626', textAlign: 'center' }, ...rtl },
    { id: id('bc'), type: 'barcode', x: 226, y: 548, width: 144, height: 24,
      barcodeValue: '5900123456789' },
  ];
}

function buildCosmeticsLabel(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#fdf4ff', borderWidth: 0 } },
    { id: id('lbl'), type: 'rect', x: 177, y: 241, width: 240, height: 360,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e9d5ff', borderRadius: 8 } },
    { id: id('hdr'), type: 'rect', x: 177, y: 241, width: 240, height: 80,
      style: { backgroundColor: '#6d28d9', borderWidth: 0, borderRadius: 8 } },
    { id: id('brand'), type: 'text', x: 177, y: 252, width: 240, height: 28,
      content: 'LUMIÈRE', style: { fontSize: 22, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('prod'), type: 'text', x: 177, y: 282, width: 240, height: 16,
      content: 'Radiance Moisturising Cream', style: { fontSize: 9, color: '#ddd6fe', textAlign: 'center' } },
    { id: id('vol'), type: 'text', x: 177, y: 300, width: 240, height: 14,
      content: '50ml / 1.7 fl oz', style: { fontSize: 8, color: '#c4b5fd', textAlign: 'center' } },
    { id: id('inci-l'), type: 'text', x: 187, y: 332, width: 220, height: 14,
      content: 'INGREDIENTS (INCI)', style: { fontSize: 7.5, color: '#6d28d9', fontWeight: 'bold' } },
    { id: id('inci-t'), type: 'richtext', x: 187, y: 348, width: 220, height: 72,
      htmlContent: '<p style="font-size:7px">Aqua, Glycerin, Cetyl Alcohol, Niacinamide, Sodium Hyaluronate, Butyrospermum Parkii Butter, Tocopheryl Acetate, Allantoin, Carbomer, Sodium Hydroxide, Phenoxyethanol, Ethylhexylglycerin. [Bold = ALLERGENS].</p>' },
    { id: id('usage-l'), type: 'text', x: 187, y: 428, width: 220, height: 14,
      content: 'USAGE', style: { fontSize: 7.5, color: '#6d28d9', fontWeight: 'bold' } },
    { id: id('usage-t'), type: 'richtext', x: 187, y: 444, width: 220, height: 44,
      htmlContent: '<p style="font-size:7.5px">Apply morning and evening to cleansed skin. Avoid eye area. For external use only. If irritation occurs, discontinue use.</p>' },
    { id: id('batch-l'), type: 'text', x: 187, y: 496, width: 110, height: 14,
      content: 'Batch: B2026-0512', style: { fontSize: 7.5, color: '#475569' } },
    { id: id('exp-l'), type: 'text', x: 187, y: 512, width: 110, height: 14,
      content: 'Best before: 05/2028', style: { fontSize: 7.5, color: '#475569' } },
    { id: id('recycle'), type: 'text', x: 340, y: 496, width: 68, height: 30,
      content: '♻ 50ml', style: { fontSize: 12, color: '#6d28d9', textAlign: 'center' } },
    { id: id('bc'), type: 'barcode', x: 207, y: 540, width: 180, height: 24,
      barcodeValue: '8699123456789' },
    { id: id('origin'), type: 'text', x: 187, y: 572, width: 220, height: 12,
      content: 'Made in France  ·  EU Responsible Person: Lumière SAS, Paris', style: { fontSize: 6.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildPharmaLabel(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f0f9ff', borderWidth: 0 } },
    { id: id('lbl'), type: 'rect', x: 147, y: 221, width: 300, height: 400,
      style: { backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#0284c7', borderRadius: 4 } },
    { id: id('hdr'), type: 'rect', x: 147, y: 221, width: 300, height: 56,
      style: { backgroundColor: '#0284c7', borderWidth: 0, borderRadius: 4 } },
    { id: id('rxsymbol'), type: 'text', x: 152, y: 229, width: 40, height: 40,
      content: 'Rx', style: { fontSize: 22, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('drug-name'), type: 'text', x: 196, y: 229, width: 245, height: 22,
      content: 'Atorvastatin', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('strength'), type: 'text', x: 196, y: 253, width: 245, height: 16,
      content: '40 mg Tablets', style: { fontSize: 10, color: '#bae6fd' } },
    { id: id('active-l'), type: 'text', x: 157, y: 290, width: 280, height: 14,
      content: 'ACTIVE INGREDIENT', style: { fontSize: 7.5, color: '#0284c7', fontWeight: 'bold' } },
    { id: id('active-v'), type: 'text', x: 157, y: 306, width: 280, height: 14,
      content: 'Atorvastatin calcium (equiv. to 40 mg atorvastatin)', style: { fontSize: 8.5, color: '#0f172a' } },
    { id: id('dosage-l'), type: 'text', x: 157, y: 330, width: 280, height: 14,
      content: 'DOSAGE', style: { fontSize: 7.5, color: '#0284c7', fontWeight: 'bold' } },
    { id: id('dosage-v'), type: 'richtext', x: 157, y: 346, width: 280, height: 44,
      htmlContent: '<p style="font-size:8px">Adults: 1 tablet once daily, with or without food. Take at the same time each day. Swallow whole — do not crush or chew.</p>' },
    { id: id('warn-bg'), type: 'rect', x: 157, y: 398, width: 280, height: 48,
      style: { backgroundColor: '#fff7ed', borderWidth: 1, borderColor: '#fed7aa', borderRadius: 4 } },
    { id: id('warn-t'), type: 'richtext', x: 164, y: 404, width: 266, height: 36,
      htmlContent: '<p style="font-size:7.5px"><strong>⚠ WARNING:</strong> May cause muscle pain or weakness. Avoid grapefruit juice. Not for use in pregnancy. Seek medical advice immediately if you experience unexplained muscle pain.</p>' },
    { id: id('lot-l'), type: 'text', x: 157, y: 458, width: 140, height: 14,
      content: 'Lot: AT40-2026-0512', style: { fontSize: 8, color: '#475569' } },
    { id: id('exp-l'), type: 'text', x: 157, y: 474, width: 140, height: 14,
      content: 'Exp: 05/2028', style: { fontSize: 8, color: '#475569' } },
    { id: id('mfg-l'), type: 'text', x: 157, y: 490, width: 280, height: 14,
      content: 'Mfg: PharmaCo Ltd, Dublin, Ireland', style: { fontSize: 7.5, color: '#64748b' } },
    { id: id('bc'), type: 'barcode', x: 167, y: 514, width: 200, height: 28,
      barcodeValue: '05410527001427' },
    { id: id('qr'), type: 'qrcode', x: 390, y: 444, width: 52, height: 52,
      qrValue: 'https://emc.medicines.ie/atorvastatin' },
    { id: id('qr-l'), type: 'text', x: 385, y: 498, width: 62, height: 12,
      content: 'Full leaflet', style: { fontSize: 6.5, color: '#94a3b8', textAlign: 'center' } },
    { id: id('tab-count'), type: 'text', x: 157, y: 550, width: 280, height: 18,
      content: '30 Tablets  ·  POM — Keep out of reach of children', style: { fontSize: 8.5, color: '#0284c7', textAlign: 'center' } },
  ];
}

function buildCandleLabel(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#fef3c7', borderWidth: 0 } },
    { id: id('lbl'), type: 'rect', x: 197, y: 276, width: 200, height: 290,
      style: { backgroundColor: '#fffbeb', borderWidth: 2, borderColor: '#d97706', borderRadius: 6 } },
    { id: id('flame'), type: 'text', x: 197, y: 284, width: 200, height: 40,
      content: '🕯', style: { fontSize: 32, textAlign: 'center' } },
    { id: id('brand'), type: 'text', x: 197, y: 328, width: 200, height: 20,
      content: 'EMBER & OAK', style: { fontSize: 14, color: '#92400e', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('scent'), type: 'text', x: 197, y: 350, width: 200, height: 26,
      content: 'Sandalwood & Amber', style: { fontSize: 18, color: '#78350f', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('desc'), type: 'text', x: 207, y: 380, width: 180, height: 28,
      content: 'A warm, woody fragrance\nwith notes of vanilla and musk', style: { fontSize: 8, color: '#92400e', textAlign: 'center' } },
    { id: id('div'), type: 'rect', x: 217, y: 416, width: 160, height: 1,
      style: { backgroundColor: '#fcd34d', borderWidth: 0 } },
    { id: id('burn'), type: 'text', x: 197, y: 424, width: 200, height: 14,
      content: 'Burn time: 45–55 hours  ·  Net wt: 220g', style: { fontSize: 8, color: '#b45309', textAlign: 'center' } },
    { id: id('safety-l'), type: 'text', x: 207, y: 446, width: 180, height: 12,
      content: 'SAFETY INFORMATION', style: { fontSize: 7, color: '#92400e', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('safety-t'), type: 'richtext', x: 207, y: 460, width: 180, height: 64,
      htmlContent: '<p style="font-size:7px; text-align:center">🔥 Keep away from flammable materials. Never leave burning candle unattended. Keep out of reach of children and pets. Trim wick to 5mm before each use. Place on heat-resistant surface. Do not burn for more than 4 hours at a time.</p>' },
    { id: id('bc'), type: 'barcode', x: 223, y: 530, width: 148, height: 22,
      barcodeValue: '5012345678901' },
    { id: id('origin'), type: 'text', x: 197, y: 558, width: 200, height: 10,
      content: 'Hand-poured in England  ·  emberandoak.co.uk', style: { fontSize: 6.5, color: '#b45309', textAlign: 'center' } },
  ];
}

function buildWineLabel(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#1c0d0d', borderWidth: 0 } },
    { id: id('lbl'), type: 'rect', x: 197, y: 241, width: 200, height: 360,
      style: { backgroundColor: '#1c1407', borderWidth: 2, borderColor: '#92400e', borderRadius: 4 } },
    { id: id('inner'), type: 'rect', x: 205, y: 249, width: 184, height: 344,
      style: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#78350f', borderRadius: 2 } },
    { id: id('estate'), type: 'text', x: 197, y: 263, width: 200, height: 14,
      content: 'CHÂTEAU VALDORMAIN', style: { fontSize: 11, color: '#d4a853', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('region-badge'), type: 'rect', x: 230, y: 282, width: 134, height: 20,
      style: { backgroundColor: '#92400e', borderWidth: 0 } },
    { id: id('region'), type: 'text', x: 230, y: 282, width: 134, height: 20,
      content: 'Bordeaux AOC', style: { fontSize: 9, color: '#fde68a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('vintage'), type: 'text', x: 197, y: 316, width: 200, height: 48,
      content: '2021', style: { fontSize: 42, color: '#fef3c7', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('grape'), type: 'text', x: 197, y: 366, width: 200, height: 16,
      content: 'Cabernet Sauvignon 75%  ·  Merlot 25%', style: { fontSize: 8, color: '#d4a853', textAlign: 'center' } },
    { id: id('desc'), type: 'richtext', x: 215, y: 392, width: 164, height: 64,
      htmlContent: '<p style="color:#c4a44a;font-size:8px;text-align:center">A structured and elegant wine with aromas of blackcurrant, cedar and spice. Long, velvety finish.</p>' },
    { id: id('abv'), type: 'text', x: 197, y: 464, width: 200, height: 16,
      content: 'Alc. 13.5% vol  ·  750ml', style: { fontSize: 9, color: '#d4a853', textAlign: 'center' } },
    { id: id('qr'), type: 'qrcode', x: 245, y: 488, width: 44, height: 44,
      qrValue: 'https://valdormain.fr/2021' },
    { id: id('qr-l'), type: 'text', x: 238, y: 534, width: 58, height: 12,
      content: 'Tasting notes', style: { fontSize: 7, color: '#78350f', textAlign: 'center' } },
    { id: id('sulfites'), type: 'text', x: 197, y: 552, width: 200, height: 12,
      content: 'Contains sulphites  ·  Mis en bouteille au château', style: { fontSize: 7, color: '#78350f', textAlign: 'center' } },
    { id: id('bc'), type: 'barcode', x: 223, y: 570, width: 148, height: 22,
      barcodeValue: '3760012345678' },
  ];
}

function buildHazmatLabel(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f8fafc', borderWidth: 0 } },
    { id: id('lbl'), type: 'rect', x: 147, y: 221, width: 300, height: 400,
      style: { backgroundColor: '#ffffff', borderWidth: 3, borderColor: '#dc2626', borderRadius: 0 } },
    { id: id('danger'), type: 'rect', x: 147, y: 221, width: 300, height: 48,
      style: { backgroundColor: '#dc2626', borderWidth: 0 } },
    { id: id('danger-t'), type: 'text', x: 147, y: 221, width: 300, height: 48,
      content: '⚠ DANGER', style: { fontSize: 28, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('product-name'), type: 'text', x: 157, y: 280, width: 280, height: 22,
      content: 'Sodium Hydroxide Solution', style: { fontSize: 16, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('conc'), type: 'text', x: 157, y: 304, width: 280, height: 14,
      content: 'Concentration: 40% w/w  ·  CAS: 1310-73-2', style: { fontSize: 8.5, color: '#475569', textAlign: 'center' } },
    { id: id('ghs-corr'), type: 'rect', x: 172, y: 330, width: 60, height: 60,
      style: { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#dc2626' } },
    { id: id('ghs-corr-t'), type: 'text', x: 172, y: 330, width: 60, height: 60,
      content: '🧪', style: { fontSize: 28, textAlign: 'center' } },
    { id: id('ghs-corr-l'), type: 'text', x: 172, y: 392, width: 60, height: 14,
      content: 'Corrosive', style: { fontSize: 6.5, color: '#475569', textAlign: 'center' } },
    { id: id('ghs-env'), type: 'rect', x: 267, y: 330, width: 60, height: 60,
      style: { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#dc2626' } },
    { id: id('ghs-env-t'), type: 'text', x: 267, y: 330, width: 60, height: 60,
      content: '☠', style: { fontSize: 28, textAlign: 'center' } },
    { id: id('ghs-env-l'), type: 'text', x: 267, y: 392, width: 60, height: 14,
      content: 'Toxic', style: { fontSize: 6.5, color: '#475569', textAlign: 'center' } },
    { id: id('hazard-l'), type: 'text', x: 157, y: 418, width: 280, height: 14,
      content: 'HAZARD STATEMENTS', style: { fontSize: 8, color: '#dc2626', fontWeight: 'bold' } },
    { id: id('hazard-t'), type: 'richtext', x: 157, y: 434, width: 280, height: 52,
      htmlContent: '<p style="font-size:7.5px">H290: May be corrosive to metals. H314: Causes severe skin burns and eye damage. H318: Causes serious eye damage. H400: Very toxic to aquatic life.</p>' },
    { id: id('unna-l'), type: 'text', x: 157, y: 494, width: 280, height: 14,
      content: 'UN No.: UN1824  ·  Packing Group: II  ·  Class: 8', style: { fontSize: 8, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('supplier-l'), type: 'text', x: 157, y: 514, width: 280, height: 14,
      content: 'Supplier: ChemCo International Ltd', style: { fontSize: 7.5, color: '#475569' } },
    { id: id('supplier-addr'), type: 'text', x: 157, y: 530, width: 280, height: 14,
      content: 'Lot: CC-2026-0512  ·  25 kg net', style: { fontSize: 7.5, color: '#475569' } },
    { id: id('sds'), type: 'text', x: 157, y: 552, width: 280, height: 14,
      content: 'SDS available at: chemco-intl.com/sds', style: { fontSize: 7.5, color: '#0284c7' } },
    { id: id('emer'), type: 'rect', x: 157, y: 572, width: 280, height: 42,
      style: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 2 } },
    { id: id('emer-t'), type: 'richtext', x: 164, y: 576, width: 266, height: 34,
      htmlContent: '<p style="font-size:7.5px"><strong>Emergency: +44 1234 567890 (24h)</strong><br>In case of skin/eye contact: rinse immediately with plenty of water for 15+ minutes. Call emergency services.</p>' },
  ];
}

function buildShippingLabel(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f8fafc', borderWidth: 0 } },
    { id: id('lbl'), type: 'rect', x: 97, y: 181, width: 400, height: 480,
      style: { backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#1e293b', borderRadius: 4 } },
    { id: id('carrier-bg'), type: 'rect', x: 97, y: 181, width: 400, height: 56,
      style: { backgroundColor: '#1e293b', borderWidth: 0, borderRadius: 4 } },
    { id: id('carrier'), type: 'text', x: 97, y: 181, width: 200, height: 56,
      content: 'SWIFT EXPRESS', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('service'), type: 'text', x: 297, y: 181, width: 200, height: 56,
      content: 'EXPRESS 24H', style: { fontSize: 14, color: '#fbbf24', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('from-l'), type: 'text', x: 112, y: 252, width: 80, height: 14,
      content: 'FROM:', style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('from-name'), type: 'text', x: 112, y: 268, width: 370, height: 16,
      content: 'Acme Corporation Ltd.', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('from-addr'), type: 'richtext', x: 112, y: 286, width: 370, height: 44,
      htmlContent: '<p>100 Innovation Drive, Suite 500<br>San Francisco, CA 94105, USA</p>' },
    { id: id('div1'), type: 'rect', x: 112, y: 338, width: 370, height: 2,
      style: { backgroundColor: '#1e293b', borderWidth: 0 } },
    { id: id('to-l'), type: 'text', x: 112, y: 350, width: 80, height: 14,
      content: 'TO:', style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('to-name'), type: 'text', x: 112, y: 366, width: 370, height: 22,
      content: 'Mr. John Smith', style: { fontSize: 16, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('to-addr'), type: 'richtext', x: 112, y: 390, width: 370, height: 52,
      htmlContent: '<p>42 Business Park, Suite 200<br>London, EC2V 8RF<br>United Kingdom</p>' },
    { id: id('to-phone'), type: 'text', x: 112, y: 444, width: 370, height: 14,
      content: 'Tel: +44 20 7123 4567', style: { fontSize: 9, color: '#475569' } },
    { id: id('div2'), type: 'rect', x: 112, y: 468, width: 370, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('tracking-bc'), type: 'barcode', x: 132, y: 480, width: 280, height: 48,
      barcodeValue: '1Z999AA10123456784' },
    { id: id('tracking-t'), type: 'text', x: 112, y: 532, width: 370, height: 14,
      content: 'Track: 1Z999AA10123456784', style: { fontSize: 9, color: '#475569', textAlign: 'center' } },
    { id: id('icons'), type: 'richtext', x: 112, y: 556, width: 370, height: 24,
      htmlContent: '<p style="text-align:center;font-size:18px">📦  🫡  ☂️</p>' },
    { id: id('icon-l'), type: 'text', x: 112, y: 580, width: 370, height: 14,
      content: 'FRAGILE  ·  HANDLE WITH CARE  ·  KEEP DRY', style: { fontSize: 7.5, color: '#64748b', textAlign: 'center' } },
    { id: id('weight'), type: 'text', x: 112, y: 600, width: 370, height: 14,
      content: 'Weight: 2.4 kg  ·  Dims: 30×20×15 cm', style: { fontSize: 8, color: '#94a3b8', textAlign: 'center' } },
    { id: id('date'), type: 'text', x: 112, y: 616, width: 370, height: 14,
      content: 'Ship date: 18 May 2026', style: { fontSize: 8, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildAssetLabel(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f1f5f9', borderWidth: 0 } },
    { id: id('lbl'), type: 'rect', x: 197, y: 296, width: 200, height: 250,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#94a3b8', borderRadius: 4 } },
    { id: id('hdr'), type: 'rect', x: 197, y: 296, width: 200, height: 40,
      style: { backgroundColor: '#0f172a', borderWidth: 0, borderRadius: 4 } },
    { id: id('hdr-t'), type: 'text', x: 197, y: 296, width: 200, height: 40,
      content: 'ASSET TAG', style: { fontSize: 12, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('asset-id'), type: 'text', x: 197, y: 346, width: 200, height: 26,
      content: 'AST-2026-04521', style: { fontSize: 18, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('qr'), type: 'qrcode', x: 247, y: 378, width: 100, height: 100,
      qrValue: 'https://assets.acme.com/AST-2026-04521' },
    { id: id('dept-l'), type: 'text', x: 207, y: 486, width: 180, height: 14,
      content: 'Department: Engineering', style: { fontSize: 8, color: '#475569' } },
    { id: id('service-l'), type: 'text', x: 207, y: 502, width: 180, height: 14,
      content: 'Last Service: 14 Mar 2026', style: { fontSize: 8, color: '#475569' } },
    { id: id('resp-l'), type: 'text', x: 207, y: 518, width: 180, height: 14,
      content: 'Responsible: R. Chen', style: { fontSize: 8, color: '#475569' } },
    { id: id('scan-l'), type: 'text', x: 197, y: 536, width: 200, height: 12,
      content: 'Scan QR to view asset record', style: { fontSize: 7, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildPriceTag(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#fafafa', borderWidth: 0 } },
    { id: id('tag'), type: 'rect', x: 222, y: 271, width: 150, height: 300,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 6 } },
    { id: id('hole'), type: 'circle', x: 282, y: 279, width: 18, height: 18,
      style: { backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#cbd5e1' } },
    { id: id('brand'), type: 'text', x: 222, y: 308, width: 150, height: 16,
      content: 'NOVA STUDIO', style: { fontSize: 10, color: '#64748b', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('div1'), type: 'rect', x: 240, y: 330, width: 114, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('prod'), type: 'text', x: 222, y: 340, width: 150, height: 22,
      content: 'Merino Wool Scarf', style: { fontSize: 13, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('variant'), type: 'text', x: 222, y: 364, width: 150, height: 14,
      content: 'Size: One Size  ·  Colour: Navy', style: { fontSize: 8, color: '#64748b', textAlign: 'center' } },
    { id: id('price-bg'), type: 'rect', x: 242, y: 390, width: 110, height: 44,
      style: { backgroundColor: '#0f172a', borderWidth: 0, borderRadius: 4 } },
    { id: id('price'), type: 'text', x: 242, y: 390, width: 110, height: 44,
      content: '£ 38.00', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('orig-price'), type: 'text', x: 222, y: 438, width: 150, height: 16,
      content: 'Was: £52.00', style: { fontSize: 9, color: '#94a3b8', textAlign: 'center' } },
    { id: id('care'), type: 'richtext', x: 232, y: 462, width: 130, height: 36,
      htmlContent: '<p style="font-size:7px;text-align:center">🌿 100% Merino Wool<br>Hand wash cold · Lay flat to dry</p>' },
    { id: id('bc'), type: 'barcode', x: 243, y: 510, width: 108, height: 24,
      barcodeValue: '5012345009123' },
    { id: id('sku'), type: 'text', x: 222, y: 538, width: 150, height: 12,
      content: 'SKU: NS-SCARF-NVY-OS', style: { fontSize: 6.5, color: '#94a3b8', textAlign: 'center' } },
    { id: id('made'), type: 'text', x: 222, y: 552, width: 150, height: 12,
      content: 'Made in Scotland', style: { fontSize: 7, color: '#94a3b8', textAlign: 'center' } },
  ];
}


// ═══════════════════════════════════════════════════════════════
// RESUMES (Section 8)
// ═══════════════════════════════════════════════════════════════

function buildClassicResume(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('name'), type: 'text', x: 40, y: 36, width: 515, height: 34,
      content: 'Jonathan M. Carter', style: { fontSize: 26, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('contact'), type: 'text', x: 40, y: 74, width: 515, height: 16,
      content: 'jonathan.carter@email.com  ·  +1 (415) 555-0142  ·  San Francisco, CA  ·  linkedin.com/in/jcarter',
      style: { fontSize: 9, color: '#64748b', textAlign: 'center' } },
    { id: id('div-hdr'), type: 'rect', x: 40, y: 96, width: 515, height: 2,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('exp-l'), type: 'text', x: 40, y: 108, width: 515, height: 18,
      content: 'PROFESSIONAL EXPERIENCE', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('div-exp'), type: 'rect', x: 40, y: 128, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('job1-co'), type: 'text', x: 40, y: 136, width: 380, height: 18,
      content: 'Acme Technology  —  Senior Product Manager', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('job1-dt'), type: 'text', x: 420, y: 136, width: 135, height: 18,
      content: 'Mar 2022 – Present', style: { fontSize: 9, color: '#64748b', textAlign: 'right' } },
    { id: id('job1-desc'), type: 'richtext', x: 40, y: 156, width: 515, height: 72,
      htmlContent: '<ul><li>Led cross-functional team of 14 to deliver enterprise SaaS platform, achieving 140% of ARR target ($4.2M).</li><li>Defined product roadmap for 3 flagship products; drove 28% improvement in customer retention through data-led prioritisation.</li><li>Launched mobile SDK adopted by 200+ enterprise clients within 90 days of GA release.</li></ul>' },
    { id: id('job2-co'), type: 'text', x: 40, y: 236, width: 380, height: 18,
      content: 'Nexus Labs  —  Product Manager', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('job2-dt'), type: 'text', x: 420, y: 236, width: 135, height: 18,
      content: 'Jun 2019 – Feb 2022', style: { fontSize: 9, color: '#64748b', textAlign: 'right' } },
    { id: id('job2-desc'), type: 'richtext', x: 40, y: 256, width: 515, height: 56,
      htmlContent: '<ul><li>Owned B2C product vertical ($18M revenue), managing end-to-end lifecycle from concept to launch.</li><li>Implemented A/B testing framework that improved conversion by 22% across checkout flow.</li></ul>' },
    { id: id('edu-l'), type: 'text', x: 40, y: 326, width: 515, height: 18,
      content: 'EDUCATION', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('div-edu'), type: 'rect', x: 40, y: 346, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('edu1'), type: 'text', x: 40, y: 354, width: 380, height: 18,
      content: 'University of California, Berkeley  —  MBA, Technology Management', style: { fontSize: 11, color: '#0f172a' } },
    { id: id('edu1-dt'), type: 'text', x: 420, y: 354, width: 135, height: 18,
      content: '2017 – 2019', style: { fontSize: 9, color: '#64748b', textAlign: 'right' } },
    { id: id('edu2'), type: 'text', x: 40, y: 376, width: 380, height: 18,
      content: 'Stanford University  —  BSc Computer Science (GPA: 3.8)', style: { fontSize: 11, color: '#0f172a' } },
    { id: id('edu2-dt'), type: 'text', x: 420, y: 376, width: 135, height: 18,
      content: '2013 – 2017', style: { fontSize: 9, color: '#64748b', textAlign: 'right' } },
    { id: id('skills-l'), type: 'text', x: 40, y: 412, width: 515, height: 18,
      content: 'SKILLS', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('div-sk'), type: 'rect', x: 40, y: 432, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('skills'), type: 'richtext', x: 40, y: 440, width: 515, height: 40,
      htmlContent: '<p>Product Strategy  ·  Agile / Scrum  ·  Data Analysis  ·  OKRs  ·  Stakeholder Management  ·  SQL  ·  Tableau  ·  Figma  ·  JIRA  ·  A/B Testing  ·  Roadmapping</p>' },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Resume — mirrored from buildClassicResume. The repeated
// title-left/date-right pattern (job entries, education) swaps to
// title-right/date-left; header/section-label text spans the full
// symmetric width so it doesn't need repositioning, just right-alignment.
// ─────────────────────────────────────────────────────────────
function buildResumeArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('name'), type: 'text', x: 40, y: 36, width: 515, height: 34,
      content: 'عبدالله سالم القحطاني', style: { fontSize: 26, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
    { id: id('contact'), type: 'text', x: 40, y: 74, width: 515, height: 16,
      content: 'abdullah.qahtani@email.com  ·  +966 50 123 4567  ·  الرياض، السعودية  ·  linkedin.com/in/aqahtani',
      style: { fontSize: 9, color: '#64748b', textAlign: 'center' }, ...rtl },
    { id: id('div-hdr'), type: 'rect', x: 40, y: 96, width: 515, height: 2,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('exp-l'), type: 'text', x: 40, y: 108, width: 515, height: 18,
      content: 'الخبرة المهنية', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('div-exp'), type: 'rect', x: 40, y: 128, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('job1-co'), type: 'text', x: 175, y: 136, width: 380, height: 18,
      content: 'شركة أكمي للتقنية  —  مدير منتج أول', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('job1-dt'), type: 'text', x: 40, y: 136, width: 135, height: 18,
      content: 'مارس 2022 – حتى الآن', style: { fontSize: 9, color: '#64748b', textAlign: 'left' }, ...rtl },
    { id: id('job1-desc'), type: 'richtext', x: 40, y: 156, width: 515, height: 72,
      htmlContent: '<div style="text-align:right; direction:rtl"><ul><li>قاد فريقًا متعدد التخصصات مكونًا من 14 شخصًا لتقديم منصة SaaS مؤسسية، محققًا 140% من مستهدف الإيرادات السنوية (4.2 مليون دولار).</li><li>وضع خارطة طريق المنتج لثلاثة منتجات رئيسية؛ وقاد تحسنًا بنسبة 28% في الاحتفاظ بالعملاء عبر إعطاء الأولوية القائمة على البيانات.</li><li>أطلق حزمة تطوير برمجي للجوال اعتمدتها أكثر من 200 شركة خلال 90 يومًا من الإطلاق الرسمي.</li></ul></div>',
      ...rtl },
    { id: id('job2-co'), type: 'text', x: 175, y: 236, width: 380, height: 18,
      content: 'مختبرات نيكسس  —  مدير منتج', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('job2-dt'), type: 'text', x: 40, y: 236, width: 135, height: 18,
      content: 'يونيو 2019 – فبراير 2022', style: { fontSize: 9, color: '#64748b', textAlign: 'left' }, ...rtl },
    { id: id('job2-desc'), type: 'richtext', x: 40, y: 256, width: 515, height: 56,
      htmlContent: '<div style="text-align:right; direction:rtl"><ul><li>تولى مسؤولية قطاع منتجات المستهلكين (إيرادات 18 مليون دولار)، بإدارة دورة الحياة الكاملة من الفكرة حتى الإطلاق.</li><li>طبّق إطار اختبار A/B حسّن التحويل بنسبة 22% عبر مسار الدفع.</li></ul></div>',
      ...rtl },
    { id: id('edu-l'), type: 'text', x: 40, y: 326, width: 515, height: 18,
      content: 'التعليم', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('div-edu'), type: 'rect', x: 40, y: 346, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('edu1'), type: 'text', x: 175, y: 354, width: 380, height: 18,
      content: 'جامعة كاليفورنيا، بيركلي  —  ماجستير إدارة الأعمال، إدارة التقنية', style: { fontSize: 11, color: '#0f172a', textAlign: 'right' }, ...rtl },
    { id: id('edu1-dt'), type: 'text', x: 40, y: 354, width: 135, height: 18,
      content: '2017 – 2019', style: { fontSize: 9, color: '#64748b', textAlign: 'left' }, ...rtl },
    { id: id('edu2'), type: 'text', x: 175, y: 376, width: 380, height: 18,
      content: 'جامعة ستانفورد  —  بكالوريوس علوم الحاسب (المعدل: 3.8)', style: { fontSize: 11, color: '#0f172a', textAlign: 'right' }, ...rtl },
    { id: id('edu2-dt'), type: 'text', x: 40, y: 376, width: 135, height: 18,
      content: '2013 – 2017', style: { fontSize: 9, color: '#64748b', textAlign: 'left' }, ...rtl },
    { id: id('skills-l'), type: 'text', x: 40, y: 412, width: 515, height: 18,
      content: 'المهارات', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('div-sk'), type: 'rect', x: 40, y: 432, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('skills'), type: 'richtext', x: 40, y: 440, width: 515, height: 40,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>استراتيجية المنتج  ·  أجايل / سكرم  ·  تحليل البيانات  ·  مؤشرات الأداء (OKRs)  ·  إدارة أصحاب المصلحة  ·  SQL  ·  Tableau  ·  Figma  ·  JIRA  ·  اختبار A/B  ·  التخطيط الاستراتيجي</p></div>',
      ...rtl },
  ];
}

function buildTwoColumnResume(id: (k: string) => string): SimpleElement[] {
  // Left sidebar: 175px, right content: 380px
  return [
    { id: id('sidebar-bg'), type: 'rect', x: 0, y: 0, width: 185, height: 842,
      style: { backgroundColor: '#1e293b', borderWidth: 0 } },
    { id: id('photo-bg'), type: 'circle', x: 52, y: 30, width: 80, height: 80,
      style: { backgroundColor: '#334155', borderWidth: 3, borderColor: '#64748b' } },
    { id: id('photo-t'), type: 'text', x: 52, y: 30, width: 80, height: 80,
      content: 'Photo', style: { fontSize: 11, color: '#64748b', textAlign: 'center' } },
    { id: id('s-name'), type: 'text', x: 10, y: 122, width: 165, height: 24,
      content: 'Aisha K. Novak', style: { fontSize: 16, color: '#f1f5f9', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('s-ttl'), type: 'text', x: 10, y: 148, width: 165, height: 14,
      content: 'UX Designer', style: { fontSize: 9, color: '#93c5fd', textAlign: 'center' } },
    { id: id('s-div'), type: 'rect', x: 20, y: 170, width: 145, height: 1,
      style: { backgroundColor: '#334155', borderWidth: 0 } },
    { id: id('s-contact-l'), type: 'text', x: 12, y: 180, width: 165, height: 14,
      content: 'CONTACT', style: { fontSize: 8, color: '#93c5fd', fontWeight: 'bold' } },
    { id: id('s-email'), type: 'text', x: 12, y: 196, width: 165, height: 14,
      content: 'aisha@novakdesign.io', style: { fontSize: 8, color: '#94a3b8' } },
    { id: id('s-phone'), type: 'text', x: 12, y: 212, width: 165, height: 14,
      content: '+49 30 1234 5678', style: { fontSize: 8, color: '#94a3b8' } },
    { id: id('s-city'), type: 'text', x: 12, y: 228, width: 165, height: 14,
      content: 'Berlin, Germany', style: { fontSize: 8, color: '#94a3b8' } },
    { id: id('s-li'), type: 'text', x: 12, y: 244, width: 165, height: 14,
      content: 'linkedin.com/in/aishanvk', style: { fontSize: 8, color: '#60a5fa' } },
    { id: id('s-skills-l'), type: 'text', x: 12, y: 272, width: 165, height: 14,
      content: 'SKILLS', style: { fontSize: 8, color: '#93c5fd', fontWeight: 'bold' } },
    { id: id('s-skills'), type: 'richtext', x: 12, y: 288, width: 165, height: 120,
      htmlContent: '<p style="color:#94a3b8;font-size:8px">Figma · Adobe XD<br>Prototyping<br>User Research<br>Design Systems<br>Accessibility (WCAG)<br>HTML / CSS<br>Usability Testing<br>Motion Design</p>' },
    { id: id('s-lang-l'), type: 'text', x: 12, y: 420, width: 165, height: 14,
      content: 'LANGUAGES', style: { fontSize: 8, color: '#93c5fd', fontWeight: 'bold' } },
    { id: id('s-lang'), type: 'richtext', x: 12, y: 436, width: 165, height: 70,
      htmlContent: '<p style="color:#94a3b8;font-size:8px">English — Fluent<br>German — Native<br>Croatian — Conversational</p>' },
    { id: id('main-name'), type: 'text', x: 205, y: 30, width: 370, height: 28,
      content: 'Aisha K. Novak', style: { fontSize: 22, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('main-ttl'), type: 'text', x: 205, y: 60, width: 370, height: 16,
      content: 'Senior UX Designer  ·  10 Years Experience', style: { fontSize: 10, color: '#3b82f6' } },
    { id: id('main-div'), type: 'rect', x: 205, y: 82, width: 370, height: 2,
      style: { backgroundColor: '#3b82f6', borderWidth: 0 } },
    { id: id('exp-l'), type: 'text', x: 205, y: 94, width: 370, height: 14,
      content: 'EXPERIENCE', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('j1-co'), type: 'text', x: 205, y: 114, width: 280, height: 16,
      content: 'Zalando  —  Lead UX Designer', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('j1-dt'), type: 'text', x: 485, y: 114, width: 90, height: 16,
      content: '2022–Present', style: { fontSize: 8, color: '#64748b', textAlign: 'right' } },
    { id: id('j1-d'), type: 'richtext', x: 205, y: 132, width: 370, height: 60,
      htmlContent: '<ul><li>Led design of checkout redesign that improved conversion by 18%.</li><li>Built and maintained design system used by 60 product teams across 5 markets.</li><li>Managed 3-person design team; ran user research programme with 200+ participants.</li></ul>' },
    { id: id('j2-co'), type: 'text', x: 205, y: 200, width: 280, height: 16,
      content: 'N26  —  Senior UX Designer', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('j2-dt'), type: 'text', x: 485, y: 200, width: 90, height: 16,
      content: '2019–2022', style: { fontSize: 8, color: '#64748b', textAlign: 'right' } },
    { id: id('j2-d'), type: 'richtext', x: 205, y: 218, width: 370, height: 44,
      htmlContent: '<ul><li>Redesigned mobile onboarding; reduced drop-off by 34%.</li><li>Established WCAG 2.1 AA compliance across all product surfaces.</li></ul>' },
    { id: id('edu-l'), type: 'text', x: 205, y: 278, width: 370, height: 14,
      content: 'EDUCATION', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('edu-div'), type: 'rect', x: 205, y: 294, width: 370, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('edu1'), type: 'richtext', x: 205, y: 302, width: 370, height: 36,
      htmlContent: '<p><strong>UdK Berlin</strong>  —  MFA Visual Communication · 2019<br><strong>FH Potsdam</strong>  —  BA Interaction Design · 2016</p>' },
  ];
}

function buildCreativeResume(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 140,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('acc-bar'), type: 'rect', x: 0, y: 0, width: 8, height: 842,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    { id: id('name'), type: 'text', x: 32, y: 30, width: 400, height: 38,
      content: 'Diego Ramirez', style: { fontSize: 30, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('ttl'), type: 'text', x: 32, y: 72, width: 400, height: 18,
      content: 'Creative Director  ·  Brand Strategist', style: { fontSize: 12, color: '#a855f7' } },
    { id: id('contact'), type: 'text', x: 32, y: 94, width: 500, height: 14,
      content: 'diego@studiorama.com  ·  +34 91 555 0142  ·  Madrid, Spain  ·  studiorama.com', style: { fontSize: 8.5, color: '#94a3b8' } },
    { id: id('portfolio-lbl'), type: 'text', x: 32, y: 110, width: 180, height: 14,
      content: 'Portfolio:', style: { fontSize: 8.5, color: '#94a3b8' } },
    { id: id('portfolio-url'), type: 'text', x: 88, y: 110, width: 200, height: 14,
      content: 'studiorama.com/work', style: { fontSize: 8.5, color: '#c4b5fd' } },
    { id: id('qr'), type: 'qrcode', x: 530, y: 30, width: 55, height: 55,
      qrValue: 'https://studiorama.com/work' },
    { id: id('exp-l'), type: 'text', x: 32, y: 158, width: 300, height: 16,
      content: 'EXPERIENCE', style: { fontSize: 10, color: '#a855f7', fontWeight: 'bold' } },
    { id: id('exp-div'), type: 'rect', x: 32, y: 176, width: 550, height: 1,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    { id: id('j1-co'), type: 'text', x: 32, y: 184, width: 360, height: 16,
      content: 'STUDIORAMA  —  Founder & Creative Director', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('j1-dt'), type: 'text', x: 400, y: 184, width: 150, height: 16,
      content: '2020 – Present', style: { fontSize: 8, color: '#94a3b8', textAlign: 'right' } },
    { id: id('j1-d'), type: 'richtext', x: 32, y: 202, width: 550, height: 60,
      htmlContent: '<ul><li>Grew independent studio from 0 to €1.8M revenue in 4 years with clients including Nike, Spotify, and UN agencies.</li><li>Directed brand identity projects for 40+ global clients across fashion, tech and hospitality sectors.</li></ul>' },
    { id: id('proj-l'), type: 'text', x: 32, y: 278, width: 300, height: 16,
      content: 'SELECTED PROJECTS', style: { fontSize: 10, color: '#a855f7', fontWeight: 'bold' } },
    { id: id('proj-div'), type: 'rect', x: 32, y: 296, width: 550, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('p1-bg'), type: 'rect', x: 32, y: 304, width: 172, height: 80,
      style: { backgroundColor: '#1e293b', borderWidth: 0, borderRadius: 4 } },
    { id: id('p1-t'), type: 'text', x: 42, y: 316, width: 152, height: 14,
      content: 'Nike — Air Max 2025', style: { fontSize: 9, color: '#a855f7', fontWeight: 'bold' } },
    { id: id('p1-d'), type: 'text', x: 42, y: 332, width: 152, height: 44,
      content: 'Brand identity & launch campaign. 2.3M social impressions in week 1.', style: { fontSize: 7.5, color: '#94a3b8' } },
    { id: id('p2-bg'), type: 'rect', x: 214, y: 304, width: 172, height: 80,
      style: { backgroundColor: '#1e293b', borderWidth: 0, borderRadius: 4 } },
    { id: id('p2-t'), type: 'text', x: 224, y: 316, width: 152, height: 14,
      content: 'Spotify — PVADE Art', style: { fontSize: 9, color: '#a855f7', fontWeight: 'bold' } },
    { id: id('p2-d'), type: 'text', x: 224, y: 332, width: 152, height: 44,
      content: 'Art direction for 120 animated track visuals. Deployed to 602M users globally.', style: { fontSize: 7.5, color: '#94a3b8' } },
    { id: id('p3-bg'), type: 'rect', x: 396, y: 304, width: 172, height: 80,
      style: { backgroundColor: '#1e293b', borderWidth: 0, borderRadius: 4 } },
    { id: id('p3-t'), type: 'text', x: 406, y: 316, width: 152, height: 14,
      content: 'UN Women — Report', style: { fontSize: 9, color: '#a855f7', fontWeight: 'bold' } },
    { id: id('p3-d'), type: 'text', x: 406, y: 332, width: 152, height: 44,
      content: 'Annual global impact report design. Won D&AD Wood Pencil 2025.', style: { fontSize: 7.5, color: '#94a3b8' } },
    { id: id('edu-l'), type: 'text', x: 32, y: 402, width: 300, height: 16,
      content: 'EDUCATION', style: { fontSize: 10, color: '#a855f7', fontWeight: 'bold' } },
    { id: id('edu-div'), type: 'rect', x: 32, y: 420, width: 550, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('edu1'), type: 'richtext', x: 32, y: 428, width: 550, height: 28,
      htmlContent: '<p><strong>Central Saint Martins, London</strong>  —  MA Communication Design · 2019 &nbsp;&nbsp; | &nbsp;&nbsp; <strong>ESNE Madrid</strong>  —  BA Graphic Design · 2017</p>' },
  ];
}

function buildAcademicCv(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('name'), type: 'text', x: 40, y: 30, width: 515, height: 30,
      content: 'Prof. Elena S. Marchetti, PhD', style: { fontSize: 22, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('contact'), type: 'text', x: 40, y: 64, width: 515, height: 14,
      content: 'Department of Molecular Biology  ·  University of Edinburgh  ·  e.marchetti@ed.ac.uk  ·  ORCID: 0000-0001-2345-6789',
      style: { fontSize: 8.5, color: '#64748b', textAlign: 'center' } },
    { id: id('div'), type: 'rect', x: 40, y: 84, width: 515, height: 2,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('app-l'), type: 'text', x: 40, y: 96, width: 515, height: 16,
      content: 'ACADEMIC APPOINTMENTS', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('app-div'), type: 'rect', x: 40, y: 114, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('app1'), type: 'richtext', x: 40, y: 122, width: 515, height: 52,
      htmlContent: '<p><strong>Professor of Molecular Biology</strong>, University of Edinburgh (2020–Present)<br><strong>Associate Professor</strong>, Imperial College London (2016–2020)<br><strong>Lecturer</strong>, University of Cambridge (2012–2016)</p>' },
    { id: id('pub-l'), type: 'text', x: 40, y: 186, width: 515, height: 16,
      content: 'SELECTED PUBLICATIONS', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('pub-div'), type: 'rect', x: 40, y: 204, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('pub-t'), type: 'richtext', x: 40, y: 212, width: 515, height: 100,
      htmlContent: '<p>1. Marchetti ES, Chen L, Yamada T (2025). "CRISPR-mediated correction of BRCA1 missense variants in vivo." <em>Nature Genetics</em>, 57(3), 418–431. DOI: 10.1038/ng.2025.12.<br>2. Marchetti ES, Okafor BN (2024). "Epigenetic remodelling in triple-negative breast cancer." <em>Cell</em>, 189(4), 822–839.<br>3. Marchetti ES, Pereira JF (2023). "High-throughput ATAC-seq profiling of primary tumour specimens." <em>Science</em>, 379(6630), 1102–1108.<br><em>37 peer-reviewed publications total  ·  H-index: 24  ·  Citations: 4,800+</em></p>' },
    { id: id('grants-l'), type: 'text', x: 40, y: 326, width: 515, height: 16,
      content: 'GRANTS & AWARDS', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('grants-div'), type: 'rect', x: 40, y: 344, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('grants-t'), type: 'richtext', x: 40, y: 352, width: 515, height: 70,
      htmlContent: '<p>• ERC Consolidator Grant, £1.9M (2023–2028)<br>• Wellcome Trust Investigator Award, £1.2M (2020–2025)<br>• EMBO Young Investigator Award (2019)<br>• MRC Career Development Award, £750K (2016–2021)</p>' },
    { id: id('conf-l'), type: 'text', x: 40, y: 436, width: 515, height: 16,
      content: 'CONFERENCE PRESENTATIONS (SELECTED)', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('conf-div'), type: 'rect', x: 40, y: 454, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('conf-t'), type: 'richtext', x: 40, y: 462, width: 515, height: 52,
      htmlContent: '<p>• Plenary Speaker, AACR Annual Meeting, Chicago, 2025<br>• Keynote, Cold Spring Harbor Genome Biology, 2024<br>• Invited Speaker, EMBO Workshop on Epigenomics, Heidelberg, 2023</p>' },
    { id: id('ref-l'), type: 'text', x: 40, y: 530, width: 515, height: 16,
      content: 'REFEREES', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('ref-div'), type: 'rect', x: 40, y: 548, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ref-t'), type: 'richtext', x: 40, y: 556, width: 515, height: 44,
      htmlContent: '<p>Prof. James Harwood, FRS — University of Oxford — j.harwood@ox.ac.uk<br>Prof. Yuki Tanaka — Broad Institute, MIT — ytanaka@broadinstitute.org</p>' },
  ];
}

function buildDeveloperResume(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 120,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('name'), type: 'text', x: 40, y: 24, width: 380, height: 30,
      content: 'Kenji Watanabe', style: { fontSize: 24, color: '#f1f5f9', fontWeight: 'bold' } },
    { id: id('ttl'), type: 'text', x: 40, y: 58, width: 380, height: 18,
      content: 'Senior Software Engineer  ·  Backend & Cloud', style: { fontSize: 11, color: '#60a5fa' } },
    { id: id('contact'), type: 'text', x: 40, y: 80, width: 380, height: 14,
      content: 'kenji@dev.io  ·  +81 3 1234 5678  ·  Tokyo, Japan', style: { fontSize: 8.5, color: '#94a3b8' } },
    { id: id('gh-txt'), type: 'text', x: 40, y: 96, width: 200, height: 14,
      content: 'github.com/kenjiwatanabe', style: { fontSize: 8.5, color: '#60a5fa' } },
    { id: id('qr'), type: 'qrcode', x: 506, y: 18, width: 70, height: 70,
      qrValue: 'https://github.com/kenjiwatanabe' },
    { id: id('qr-l'), type: 'text', x: 506, y: 90, width: 70, height: 14,
      content: 'GitHub', style: { fontSize: 7, color: '#64748b', textAlign: 'center' } },
    { id: id('tech-l'), type: 'text', x: 40, y: 136, width: 300, height: 14,
      content: 'TECH STACK', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('tech-tags'), type: 'richtext', x: 40, y: 154, width: 515, height: 36,
      htmlContent: '<p><code>Go</code> · <code>Python</code> · <code>TypeScript</code> · <code>PostgreSQL</code> · <code>Redis</code> · <code>Kafka</code> · <code>Kubernetes</code> · <code>AWS</code> · <code>Terraform</code> · <code>gRPC</code> · <code>GraphQL</code> · <code>Docker</code></p>' },
    { id: id('exp-l'), type: 'text', x: 40, y: 206, width: 300, height: 14,
      content: 'EXPERIENCE', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('exp-div'), type: 'rect', x: 40, y: 222, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('j1-co'), type: 'text', x: 40, y: 230, width: 360, height: 16,
      content: 'Mercari Inc.  —  Staff Software Engineer', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('j1-dt'), type: 'text', x: 400, y: 230, width: 155, height: 16,
      content: 'Apr 2021 – Present', style: { fontSize: 8, color: '#64748b', textAlign: 'right' } },
    { id: id('j1-d'), type: 'richtext', x: 40, y: 248, width: 515, height: 64,
      htmlContent: '<ul><li>Architected event-driven microservices platform handling 2.4M daily transactions with 99.98% uptime SLA.</li><li>Reduced API p99 latency from 420ms to 38ms through query optimisation and Redis caching strategy.</li><li>Led migration of monolith to 18 Go microservices; cut infrastructure cost by 31%.</li></ul>' },
    { id: id('j2-co'), type: 'text', x: 40, y: 320, width: 360, height: 16,
      content: 'LINE Corporation  —  Software Engineer', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('j2-dt'), type: 'text', x: 400, y: 320, width: 155, height: 16,
      content: 'Jun 2018 – Mar 2021', style: { fontSize: 8, color: '#64748b', textAlign: 'right' } },
    { id: id('j2-d'), type: 'richtext', x: 40, y: 338, width: 515, height: 44,
      htmlContent: '<ul><li>Built real-time notification system serving 50M+ active users across 6 countries.</li><li>Contributed 8 PRs to Apache Kafka open-source project (4,200+ GitHub stars).</li></ul>' },
    { id: id('oss-l'), type: 'text', x: 40, y: 398, width: 300, height: 14,
      content: 'OPEN SOURCE', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('oss-div'), type: 'rect', x: 40, y: 414, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('oss-t'), type: 'richtext', x: 40, y: 422, width: 515, height: 36,
      htmlContent: '<p><strong>gostream</strong> (GitHub: ⭐ 3.1K) — High-performance Go event streaming library. Apache 2.0 licensed.<br><strong>Kubernetes SIG Contributor</strong> — 14 merged PRs to k8s/client-go and k8s/api packages.</p>' },
    { id: id('cert-l'), type: 'text', x: 40, y: 474, width: 300, height: 14,
      content: 'CERTIFICATIONS', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('cert-div'), type: 'rect', x: 40, y: 490, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('cert-t'), type: 'richtext', x: 40, y: 498, width: 515, height: 28,
      htmlContent: '<p>AWS Solutions Architect Professional (2024)  ·  CKA — Certified Kubernetes Administrator (2023)  ·  Google Cloud Professional Data Engineer (2022)</p>' },
    { id: id('edu-l'), type: 'text', x: 40, y: 542, width: 300, height: 14,
      content: 'EDUCATION', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('edu-div'), type: 'rect', x: 40, y: 558, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('edu1'), type: 'richtext', x: 40, y: 566, width: 515, height: 28,
      htmlContent: '<p><strong>Tokyo Institute of Technology</strong>  —  BEng Computer Science · 2018 · GPA: 3.9/4.0</p>' },
  ];
}

function buildExecutiveCv(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('border-top'), type: 'rect', x: 0, y: 0, width: 595, height: 6,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('name'), type: 'text', x: 40, y: 26, width: 515, height: 34,
      content: 'Catherine O. Pemberton', style: { fontSize: 26, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('ttl'), type: 'text', x: 40, y: 62, width: 515, height: 18,
      content: 'Chief Executive Officer  ·  Board Director  ·  Strategic Transformation Leader', style: { fontSize: 11, color: '#64748b' } },
    { id: id('contact'), type: 'text', x: 40, y: 84, width: 515, height: 14,
      content: 'c.pemberton@executive.io  ·  +44 7700 900201  ·  London & New York  ·  linkedin.com/in/cpemberton',
      style: { fontSize: 8.5, color: '#94a3b8' } },
    { id: id('div'), type: 'rect', x: 40, y: 104, width: 515, height: 2,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('profile-l'), type: 'text', x: 40, y: 116, width: 515, height: 16,
      content: 'EXECUTIVE PROFILE', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('profile-t'), type: 'richtext', x: 40, y: 136, width: 515, height: 68,
      htmlContent: '<p>FTSE 250 CEO with 25 years of experience leading complex, multi-geography organisations through high-growth and transformation phases. Proven track record of delivering £2B+ shareholder value. Non-executive director at two listed companies; ex-McKinsey partner. Deep expertise in M&A, digital transformation, and P&L ownership across TMT, financial services and retail sectors.</p>' },
    { id: id('exp-l'), type: 'text', x: 40, y: 220, width: 515, height: 16,
      content: 'EXECUTIVE APPOINTMENTS', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('exp-div'), type: 'rect', x: 40, y: 238, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('j1-co'), type: 'text', x: 40, y: 246, width: 380, height: 18,
      content: 'VERTEX RETAIL GROUP PLC  —  Group CEO', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('j1-dt'), type: 'text', x: 420, y: 246, width: 135, height: 18,
      content: '2020 – Present', style: { fontSize: 9, color: '#64748b', textAlign: 'right' } },
    { id: id('j1-d'), type: 'richtext', x: 40, y: 266, width: 515, height: 72,
      htmlContent: '<p><em>FTSE 250 omnichannel retailer · 14,000 employees · £1.8B revenue</em></p><ul><li>Led strategic reset delivering 38% TSR over 3 years, outperforming FTSE 250 benchmark by 19pp.</li><li>Executed £420M divestiture of non-core assets and deployed proceeds into digital infrastructure.</li><li>Reduced group cost base by £85M through operational excellence programme.</li></ul>' },
    { id: id('j2-co'), type: 'text', x: 40, y: 348, width: 380, height: 18,
      content: 'CLARITY FINANCIAL SERVICES  —  Managing Director, UK&I', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('j2-dt'), type: 'text', x: 420, y: 348, width: 135, height: 18,
      content: '2015 – 2020', style: { fontSize: 9, color: '#64748b', textAlign: 'right' } },
    { id: id('j2-d'), type: 'richtext', x: 40, y: 368, width: 515, height: 52,
      htmlContent: '<ul><li>Grew UK revenue from £320M to £640M (100% increase in 5 years) through organic growth and two bolt-on acquisitions.</li><li>Negotiated and integrated £185M acquisition of CompliTech; achieved synergy target 9 months ahead of schedule.</li></ul>' },
    { id: id('board-l'), type: 'text', x: 40, y: 436, width: 515, height: 16,
      content: 'BOARD APPOINTMENTS & GOVERNANCE', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('board-div'), type: 'rect', x: 40, y: 454, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('board-t'), type: 'richtext', x: 40, y: 462, width: 515, height: 52,
      htmlContent: '<p>Non-Executive Director, <strong>TechGrowth Plc</strong> (2023–Present)  ·  Audit & Remuneration Committees<br>Non-Executive Director, <strong>PrimeCare NHS Trust</strong> (2021–Present)  ·  Finance Committee Chair<br>Former NED, <strong>Meridian Capital Group</strong> (2018–2022)</p>' },
    { id: id('edu-l'), type: 'text', x: 40, y: 530, width: 515, height: 16,
      content: 'EDUCATION', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('edu-div'), type: 'rect', x: 40, y: 548, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('edu-t'), type: 'richtext', x: 40, y: 556, width: 515, height: 36,
      htmlContent: '<p><strong>Harvard Business School</strong>  —  MBA, Baker Scholar · 2000  &nbsp;|&nbsp;  <strong>University of Oxford, Balliol</strong>  —  BA PPE, First Class Honours · 1997</p>' },
  ];
}

function buildGraduateResume(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 100,
      style: { backgroundColor: '#1d4ed8', borderWidth: 0 } },
    { id: id('name'), type: 'text', x: 40, y: 18, width: 515, height: 30,
      content: 'Sophie L. Brennan', style: { fontSize: 24, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('ttl'), type: 'text', x: 40, y: 52, width: 515, height: 16,
      content: 'Graduate  ·  Business Analytics  ·  Seeking Graduate Analyst Role', style: { fontSize: 10, color: '#bfdbfe', textAlign: 'center' } },
    { id: id('contact'), type: 'text', x: 40, y: 72, width: 515, height: 14,
      content: 'sophie.brennan@email.com  ·  +353 87 123 4567  ·  Dublin, Ireland  ·  linkedin.com/in/sophiebrennan',
      style: { fontSize: 8.5, color: '#93c5fd', textAlign: 'center' } },
    { id: id('edu-l'), type: 'text', x: 40, y: 118, width: 515, height: 16,
      content: 'EDUCATION', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('edu-div'), type: 'rect', x: 40, y: 136, width: 515, height: 1,
      style: { backgroundColor: '#1d4ed8', borderWidth: 0 } },
    { id: id('edu1-co'), type: 'text', x: 40, y: 144, width: 380, height: 18,
      content: 'University College Dublin  —  BSc Business Analytics (1st Class Honours)', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('edu1-dt'), type: 'text', x: 420, y: 144, width: 135, height: 18,
      content: 'Sep 2021 – May 2025', style: { fontSize: 9, color: '#64748b', textAlign: 'right' } },
    { id: id('edu1-d'), type: 'richtext', x: 40, y: 164, width: 515, height: 44,
      htmlContent: '<p>Overall Grade: 1st Class Honours (GPA: 3.9)  ·  Final Year Project: Predicting SME churn using ML — awarded Best Dissertation Prize 2025.<br>Relevant modules: Machine Learning, Statistical Modelling, Data Visualisation, Corporate Finance, Supply Chain Analytics.</p>' },
    { id: id('intern-l'), type: 'text', x: 40, y: 224, width: 515, height: 16,
      content: 'INTERNSHIPS', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('intern-div'), type: 'rect', x: 40, y: 242, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('int1-co'), type: 'text', x: 40, y: 250, width: 380, height: 16,
      content: 'Accenture  —  Analytics Intern (Strategy & Consulting)', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('int1-dt'), type: 'text', x: 420, y: 250, width: 135, height: 16,
      content: 'Jun–Sep 2024', style: { fontSize: 8, color: '#64748b', textAlign: 'right' } },
    { id: id('int1-d'), type: 'richtext', x: 40, y: 268, width: 515, height: 40,
      htmlContent: '<ul><li>Built Power BI dashboard for FMCG client reducing weekly reporting time by 6 hours.</li><li>Supported team of 5 consultants on cost reduction analysis for €200M procurement project.</li></ul>' },
    { id: id('extra-l'), type: 'text', x: 40, y: 326, width: 515, height: 16,
      content: 'EXTRACURRICULAR & ACHIEVEMENTS', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('extra-div'), type: 'rect', x: 40, y: 344, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('extra-t'), type: 'richtext', x: 40, y: 352, width: 515, height: 64,
      htmlContent: '<ul><li><strong>President</strong>, UCD Business Society (2023–2024) — grew membership from 200 to 450; organised 12 industry events.</li><li><strong>National Finalist</strong>, CFA Institute Research Challenge 2024.</li><li><strong>Volunteer Analyst</strong>, Enactus UCD — built financial model for NGO charity raffle, raising €18K.</li></ul>' },
    { id: id('skills-l'), type: 'text', x: 40, y: 434, width: 515, height: 16,
      content: 'SKILLS', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('skills-div'), type: 'rect', x: 40, y: 452, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('skills-t'), type: 'richtext', x: 40, y: 460, width: 515, height: 36,
      htmlContent: '<p><strong>Technical:</strong> Python (pandas, scikit-learn) · SQL · Power BI · Tableau · Excel (advanced) · R<br><strong>Soft skills:</strong> Presentation · Project management · Client-facing communication · Teamwork</p>' },
  ];
}

function buildMinimalistResume(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('acc-l'), type: 'rect', x: 0, y: 0, width: 4, height: 842,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('name'), type: 'text', x: 48, y: 48, width: 500, height: 36,
      content: 'Maya Okonkwo', style: { fontSize: 28, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('ttl'), type: 'text', x: 48, y: 88, width: 500, height: 18,
      content: 'Marketing Manager', style: { fontSize: 13, color: '#64748b' } },
    { id: id('contact'), type: 'text', x: 48, y: 112, width: 500, height: 14,
      content: 'maya@example.com  ·  +234 80 1234 5678  ·  Lagos, Nigeria', style: { fontSize: 9, color: '#94a3b8' } },
    { id: id('div'), type: 'rect', x: 48, y: 138, width: 500, height: 1,
      style: { backgroundColor: '#f1f5f9', borderWidth: 0 } },
    { id: id('exp-l'), type: 'text', x: 48, y: 160, width: 500, height: 14,
      content: 'Experience', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('j1-co'), type: 'text', x: 48, y: 184, width: 380, height: 16,
      content: 'Flutterwave  —  Senior Marketing Manager', style: { fontSize: 11, color: '#0f172a' } },
    { id: id('j1-dt'), type: 'text', x: 430, y: 184, width: 118, height: 16,
      content: '2022 – Present', style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'right' } },
    { id: id('j1-d'), type: 'richtext', x: 48, y: 204, width: 500, height: 44,
      htmlContent: '<p>Led pan-African growth campaigns across 12 markets. Grew MQL pipeline by 140% YoY. Managed £800K annual marketing budget across digital and OOH channels.</p>' },
    { id: id('j2-co'), type: 'text', x: 48, y: 262, width: 380, height: 16,
      content: 'Paystack  —  Marketing Manager', style: { fontSize: 11, color: '#0f172a' } },
    { id: id('j2-dt'), type: 'text', x: 430, y: 262, width: 118, height: 16,
      content: '2019 – 2022', style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'right' } },
    { id: id('j2-d'), type: 'richtext', x: 48, y: 282, width: 500, height: 36,
      htmlContent: '<p>Built content marketing function from scratch. Produced 80 pieces of content/month. Email list grew from 12K to 120K subscribers.</p>' },
    { id: id('edu-l'), type: 'text', x: 48, y: 338, width: 500, height: 14,
      content: 'Education', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('edu1'), type: 'text', x: 48, y: 362, width: 380, height: 16,
      content: 'University of Lagos  —  BSc Mass Communication', style: { fontSize: 11, color: '#0f172a' } },
    { id: id('edu1-dt'), type: 'text', x: 430, y: 362, width: 118, height: 16,
      content: '2015 – 2019', style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'right' } },
    { id: id('skills-l'), type: 'text', x: 48, y: 410, width: 500, height: 14,
      content: 'Skills', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('skills-t'), type: 'text', x: 48, y: 434, width: 500, height: 14,
      content: 'Performance Marketing  ·  Content Strategy  ·  SEO  ·  HubSpot  ·  Salesforce  ·  Google Analytics  ·  Budget Management',
      style: { fontSize: 9, color: '#64748b' } },
  ];
}

function buildFunctionalResume(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('name'), type: 'text', x: 40, y: 30, width: 515, height: 32,
      content: 'Robert M. Adeyemi', style: { fontSize: 24, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('ttl'), type: 'text', x: 40, y: 66, width: 515, height: 16,
      content: 'Project Manager  |  Career Changer from Engineering', style: { fontSize: 11, color: '#64748b', textAlign: 'center' } },
    { id: id('contact'), type: 'text', x: 40, y: 86, width: 515, height: 14,
      content: 'r.adeyemi@email.com  ·  +234 70 9876 5432  ·  Abuja, Nigeria',
      style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'center' } },
    { id: id('summary-bg'), type: 'rect', x: 40, y: 112, width: 515, height: 56,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4 } },
    { id: id('summary-t'), type: 'richtext', x: 52, y: 120, width: 491, height: 40,
      htmlContent: '<p>Mechanical engineer transitioning to project management. 8 years delivering complex infrastructure projects. PMP certified. Seeking PM roles in construction, infrastructure or technology sectors.</p>' },
    { id: id('skill-l'), type: 'text', x: 40, y: 186, width: 515, height: 16,
      content: 'CORE COMPETENCIES', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('skill-div'), type: 'rect', x: 40, y: 204, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('sk1-l'), type: 'text', x: 40, y: 214, width: 250, height: 16,
      content: 'Project Leadership & Delivery', style: { fontSize: 10, color: '#1d4ed8', fontWeight: 'bold' } },
    { id: id('sk1-d'), type: 'richtext', x: 40, y: 232, width: 250, height: 60,
      htmlContent: '<ul><li>Delivered 12 infrastructure projects totalling £180M on time and within budget.</li><li>Managed cross-functional teams of up to 45 people.</li><li>Implemented Agile/Scrum methodology in engineering context.</li></ul>' },
    { id: id('sk2-l'), type: 'text', x: 310, y: 214, width: 245, height: 16,
      content: 'Stakeholder Management', style: { fontSize: 10, color: '#1d4ed8', fontWeight: 'bold' } },
    { id: id('sk2-d'), type: 'richtext', x: 310, y: 232, width: 245, height: 60,
      htmlContent: '<ul><li>Primary liaison for government clients, contractors and regulators.</li><li>Delivered 200+ executive-level presentations and reports.</li><li>Negotiated contracts reducing scope creep costs by 18%.</li></ul>' },
    { id: id('sk3-l'), type: 'text', x: 40, y: 310, width: 250, height: 16,
      content: 'Risk & Quality Management', style: { fontSize: 10, color: '#1d4ed8', fontWeight: 'bold' } },
    { id: id('sk3-d'), type: 'richtext', x: 40, y: 328, width: 250, height: 60,
      htmlContent: '<ul><li>Zero LTI safety record across all managed projects.</li><li>Implemented ISO 9001 QMS; achieved certification in 6 months.</li><li>Developed risk frameworks adopted across 3 business units.</li></ul>' },
    { id: id('sk4-l'), type: 'text', x: 310, y: 310, width: 245, height: 16,
      content: 'Technical Skills', style: { fontSize: 10, color: '#1d4ed8', fontWeight: 'bold' } },
    { id: id('sk4-d'), type: 'richtext', x: 310, y: 328, width: 245, height: 60,
      htmlContent: '<p>MS Project · Primavera P6 · AutoCAD<br>Jira · Confluence · PowerPoint<br>Power BI · Excel (advanced)</p>' },
    { id: id('work-l'), type: 'text', x: 40, y: 406, width: 515, height: 16,
      content: 'EMPLOYMENT HISTORY', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('work-div'), type: 'rect', x: 40, y: 424, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('work-t'), type: 'richtext', x: 40, y: 432, width: 515, height: 60,
      htmlContent: '<p><strong>Julius Berger Nigeria Plc</strong> — Senior Mechanical Engineer (2016–2024)<br><strong>Flour Mills Nigeria</strong> — Plant Engineer (2014–2016)</p>' },
    { id: id('certs-l'), type: 'text', x: 40, y: 508, width: 515, height: 16,
      content: 'EDUCATION & CERTIFICATIONS', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('certs-div'), type: 'rect', x: 40, y: 526, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('certs-t'), type: 'richtext', x: 40, y: 534, width: 515, height: 44,
      htmlContent: '<p>BEng Mechanical Engineering, University of Lagos (2014) · First Class Honours<br>PMP Certification, PMI (2024) · Agile/Scrum Master, Scrum Alliance (2023)</p>' },
  ];
}


// ═══════════════════════════════════════════════════════════════
// PROPOSALS (Section 9)
// ═══════════════════════════════════════════════════════════════

function buildServiceProposal(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('cover-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 220,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('acc'), type: 'rect', x: 0, y: 0, width: 595, height: 6,
      style: { backgroundColor: '#3b82f6', borderWidth: 0 } },
    { id: id('logo-bg'), type: 'rect', x: 40, y: 32, width: 48, height: 48,
      style: { backgroundColor: '#3b82f6', borderWidth: 0, borderRadius: 6 } },
    { id: id('logo-t'), type: 'text', x: 40, y: 32, width: 48, height: 48,
      content: 'AC', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('co-name'), type: 'text', x: 100, y: 40, width: 300, height: 22,
      content: 'Acme Consulting Group', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('co-tag'), type: 'text', x: 100, y: 64, width: 300, height: 14,
      content: 'Strategy  ·  Technology  ·  Growth', style: { fontSize: 9, color: '#93c5fd' } },
    { id: id('for-lbl'), type: 'text', x: 40, y: 108, width: 200, height: 14,
      content: 'PROPOSAL PREPARED FOR', style: { fontSize: 8, color: '#64748b', fontWeight: 'bold' } },
    { id: id('client-name'), type: 'text', x: 40, y: 126, width: 400, height: 34,
      content: 'Meridian Capital Ltd.', style: { fontSize: 26, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('proposal-title'), type: 'text', x: 40, y: 162, width: 500, height: 22,
      content: 'Digital Transformation Strategy & Implementation', style: { fontSize: 14, color: '#93c5fd' } },
    { id: id('date'), type: 'text', x: 40, y: 188, width: 300, height: 14,
      content: 'Prepared: 19 May 2026  ·  Valid until: 19 Jun 2026', style: { fontSize: 8.5, color: '#64748b' } },
    { id: id('exec-l'), type: 'text', x: 40, y: 242, width: 515, height: 16,
      content: 'EXECUTIVE SUMMARY', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('exec-div'), type: 'rect', x: 40, y: 260, width: 515, height: 2,
      style: { backgroundColor: '#3b82f6', borderWidth: 0 } },
    { id: id('exec-t'), type: 'richtext', x: 40, y: 268, width: 515, height: 68,
      htmlContent: '<p>Acme Consulting proposes a 9-month digital transformation engagement to modernise Meridian Capital\'s core operating systems, automate manual workflows, and establish a data-driven decision-making culture. Our approach has delivered an average 34% operational efficiency gain for comparable financial services clients.</p>' },
    { id: id('scope-l'), type: 'text', x: 40, y: 354, width: 515, height: 16,
      content: 'SCOPE OF WORK', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('scope-div'), type: 'rect', x: 40, y: 372, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('scope-t'), type: 'richtext', x: 40, y: 380, width: 515, height: 80,
      htmlContent: '<p><strong>Phase 1 — Discovery & Strategy (Months 1–2):</strong> Current-state assessment, stakeholder interviews, target operating model design.</p><p><strong>Phase 2 — Implementation (Months 3–7):</strong> System integration, process automation, change management programme.</p><p><strong>Phase 3 — Optimisation (Months 8–9):</strong> Performance measurement, user training, handover documentation.</p>' },
    { id: id('timeline-l'), type: 'text', x: 40, y: 478, width: 515, height: 16,
      content: 'HIGH-LEVEL TIMELINE', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('timeline-div'), type: 'rect', x: 40, y: 496, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('tbl-tl'), type: 'table', x: 40, y: 504, width: 515, height: 82,
      style: { rows: 3, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#0f172a',
      columnWidths: [200, 100, 100, 115], columnAlignments: ['left', 'center', 'center', 'center'],
      cellData: [
        ['PHASE', 'START', 'END', 'DURATION'],
        ['Phase 1 — Discovery & Strategy', 'Jun 2026', 'Jul 2026', '2 months'],
        ['Phase 2 — Implementation', 'Aug 2026', 'Dec 2026', '5 months'],
      ] },
    { id: id('price-l'), type: 'text', x: 40, y: 604, width: 515, height: 16,
      content: 'INVESTMENT SUMMARY', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('price-div'), type: 'rect', x: 40, y: 622, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('tbl-price'), type: 'table', x: 40, y: 630, width: 515, height: 102,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#f8fafc',
      columnWidths: [270, 115, 130], columnAlignments: ['left', 'right', 'right'],
      cellData: [
        ['SERVICE', 'RATE', 'TOTAL'],
        ['Phase 1 — Discovery & Strategy', '$24,000 / month', '$48,000'],
        ['Phase 2 — Implementation', '$32,000 / month', '$160,000'],
        ['Phase 3 — Optimisation', '$24,000 / month', '$48,000'],
      ] },
    { id: id('total-bg'), type: 'rect', x: 40, y: 740, width: 515, height: 36,
      style: { backgroundColor: '#0f172a', borderWidth: 0, borderRadius: 4 } },
    { id: id('total-l'), type: 'text', x: 52, y: 746, width: 300, height: 24,
      content: 'TOTAL ENGAGEMENT VALUE', style: { fontSize: 9, color: '#93c5fd', fontWeight: 'bold' } },
    { id: id('total-v'), type: 'text', x: 350, y: 746, width: 194, height: 24,
      content: '$256,000', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('cta'), type: 'richtext', x: 40, y: 786, width: 515, height: 36,
      htmlContent: '<p style="text-align:center">To accept this proposal, please sign and return by <strong>19 June 2026</strong>. Contact: proposals@acmeconsulting.com  ·  +1 (415) 555-0100</p>' },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Proposal — mirrored from buildServiceProposal. Cover header
// (logo/company left, client/title block) mirrors to the right; the total-
// value bar swaps its label/value pair; both tables have their column
// order reversed. Body sections already span the full symmetric width.
// ─────────────────────────────────────────────────────────────
function buildProposalArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('cover-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 220,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('acc'), type: 'rect', x: 0, y: 0, width: 595, height: 6,
      style: { backgroundColor: '#3b82f6', borderWidth: 0 } },
    { id: id('logo-bg'), type: 'rect', x: 507, y: 32, width: 48, height: 48,
      style: { backgroundColor: '#3b82f6', borderWidth: 0, borderRadius: 6 } },
    { id: id('logo-t'), type: 'text', x: 507, y: 32, width: 48, height: 48,
      content: 'أك', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
    { id: id('co-name'), type: 'text', x: 195, y: 40, width: 300, height: 22,
      content: 'مجموعة أكمي للاستشارات', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('co-tag'), type: 'text', x: 195, y: 64, width: 300, height: 14,
      content: 'الاستراتيجية  ·  التقنية  ·  النمو', style: { fontSize: 9, color: '#93c5fd', textAlign: 'right' }, ...rtl },
    { id: id('for-lbl'), type: 'text', x: 355, y: 108, width: 200, height: 14,
      content: 'المقترح مُعد لـ', style: { fontSize: 8, color: '#64748b', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('client-name'), type: 'text', x: 155, y: 126, width: 400, height: 34,
      content: 'شركة ميريديان كابيتال المحدودة', style: { fontSize: 22, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('proposal-title'), type: 'text', x: 55, y: 162, width: 500, height: 22,
      content: 'استراتيجية التحول الرقمي وتنفيذها', style: { fontSize: 14, color: '#93c5fd', textAlign: 'right' }, ...rtl },
    { id: id('date'), type: 'text', x: 255, y: 188, width: 300, height: 14,
      content: 'تاريخ الإعداد: 19 مايو 2026  ·  صالح حتى: 19 يونيو 2026', style: { fontSize: 8.5, color: '#64748b', textAlign: 'right' }, ...rtl },
    { id: id('exec-l'), type: 'text', x: 40, y: 242, width: 515, height: 16,
      content: 'الملخص التنفيذي', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('exec-div'), type: 'rect', x: 40, y: 260, width: 515, height: 2,
      style: { backgroundColor: '#3b82f6', borderWidth: 0 } },
    { id: id('exec-t'), type: 'richtext', x: 40, y: 268, width: 515, height: 68,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>تقترح أكمي للاستشارات مشروع تحول رقمي مدته 9 أشهر لتحديث الأنظمة التشغيلية الأساسية لشركة ميريديان كابيتال، وأتمتة سير العمل اليدوي، وترسيخ ثقافة اتخاذ القرار القائمة على البيانات. حقق نهجنا في المتوسط تحسنًا بنسبة 34% في الكفاءة التشغيلية لعملاء مماثلين في قطاع الخدمات المالية.</p></div>',
      ...rtl },
    { id: id('scope-l'), type: 'text', x: 40, y: 354, width: 515, height: 16,
      content: 'نطاق العمل', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('scope-div'), type: 'rect', x: 40, y: 372, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('scope-t'), type: 'richtext', x: 40, y: 380, width: 515, height: 80,
      htmlContent: '<div style="text-align:right; direction:rtl"><p><strong>المرحلة الأولى — الاكتشاف والاستراتيجية (الشهر 1–2):</strong> تقييم الوضع الحالي، مقابلات أصحاب المصلحة، تصميم نموذج التشغيل المستهدف.</p><p><strong>المرحلة الثانية — التنفيذ (الشهر 3–7):</strong> تكامل الأنظمة، أتمتة العمليات، برنامج إدارة التغيير.</p><p><strong>المرحلة الثالثة — التحسين (الشهر 8–9):</strong> قياس الأداء، تدريب المستخدمين، توثيق التسليم.</p></div>',
      ...rtl },
    { id: id('timeline-l'), type: 'text', x: 40, y: 478, width: 515, height: 16,
      content: 'الجدول الزمني العام', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('timeline-div'), type: 'rect', x: 40, y: 496, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('tbl-tl'), type: 'table', x: 40, y: 504, width: 515, height: 82,
      style: { rows: 3, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#0f172a',
      columnWidths: [115, 100, 100, 200], columnAlignments: ['center', 'center', 'center', 'right'],
      cellData: [
        ['المدة', 'النهاية', 'البداية', 'المرحلة'],
        ['شهران', 'يوليو 2026', 'يونيو 2026', 'المرحلة الأولى — الاكتشاف والاستراتيجية'],
        ['5 أشهر', 'ديسمبر 2026', 'أغسطس 2026', 'المرحلة الثانية — التنفيذ'],
      ], ...rtl },
    { id: id('price-l'), type: 'text', x: 40, y: 604, width: 515, height: 16,
      content: 'ملخص الاستثمار', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('price-div'), type: 'rect', x: 40, y: 622, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('tbl-price'), type: 'table', x: 40, y: 630, width: 515, height: 102,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#f8fafc',
      columnWidths: [130, 115, 270], columnAlignments: ['right', 'right', 'right'],
      cellData: [
        ['الإجمالي', 'السعر', 'الخدمة'],
        ['48,000 ر.س', '24,000 ر.س / شهر', 'المرحلة الأولى — الاكتشاف والاستراتيجية'],
        ['160,000 ر.س', '32,000 ر.س / شهر', 'المرحلة الثانية — التنفيذ'],
        ['48,000 ر.س', '24,000 ر.س / شهر', 'المرحلة الثالثة — التحسين'],
      ], ...rtl },
    { id: id('total-bg'), type: 'rect', x: 40, y: 740, width: 515, height: 36,
      style: { backgroundColor: '#0f172a', borderWidth: 0, borderRadius: 4 } },
    { id: id('total-l'), type: 'text', x: 243, y: 746, width: 300, height: 24,
      content: 'إجمالي قيمة المشروع', style: { fontSize: 9, color: '#93c5fd', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('total-v'), type: 'text', x: 51, y: 746, width: 194, height: 24,
      content: '256,000 ر.س', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'left' }, ...rtl },
    { id: id('cta'), type: 'richtext', x: 40, y: 786, width: 515, height: 36,
      htmlContent: '<div style="text-align:center; direction:rtl"><p>لقبول هذا المقترح، يُرجى التوقيع وإعادته بحلول <strong>19 يونيو 2026</strong>. للتواصل: proposals@acmeconsulting.com  ·  +966 11 234 5678</p></div>',
      ...rtl },
  ];
}

function buildProductQuotation(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 90,
      style: { backgroundColor: '#f8fafc', borderWidth: 0 } },
    { id: id('logo-bg'), type: 'rect', x: 40, y: 20, width: 48, height: 48,
      style: { backgroundColor: '#0284c7', borderWidth: 0, borderRadius: 4 } },
    { id: id('logo-t'), type: 'text', x: 40, y: 20, width: 48, height: 48,
      content: 'SL', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('co-name'), type: 'text', x: 100, y: 26, width: 280, height: 22,
      content: 'SupplyLink Distribution Ltd.', style: { fontSize: 16, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('co-addr'), type: 'text', x: 100, y: 50, width: 280, height: 14,
      content: '45 Trade Park, Manchester M1 2AB  ·  sales@supplylink.co.uk', style: { fontSize: 8, color: '#64748b' } },
    { id: id('qt-title'), type: 'text', x: 400, y: 20, width: 155, height: 26,
      content: 'QUOTATION', style: { fontSize: 18, color: '#0284c7', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('qt-no'), type: 'text', x: 400, y: 50, width: 155, height: 14,
      content: 'QT-2026-0892', style: { fontSize: 9, color: '#64748b', textAlign: 'right' } },
    { id: id('qt-date'), type: 'text', x: 400, y: 66, width: 155, height: 14,
      content: 'Date: 19 May 2026', style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'right' } },
    { id: id('hdr-line'), type: 'rect', x: 0, y: 90, width: 595, height: 2,
      style: { backgroundColor: '#0284c7', borderWidth: 0 } },
    { id: id('to-bg'), type: 'rect', x: 40, y: 106, width: 250, height: 80,
      style: { backgroundColor: '#f0f9ff', borderWidth: 1, borderColor: '#bae6fd', borderRadius: 4 } },
    { id: id('to-l'), type: 'text', x: 52, y: 114, width: 226, height: 14,
      content: 'QUOTE FOR:', style: { fontSize: 8, color: '#0284c7', fontWeight: 'bold' } },
    { id: id('to-name'), type: 'text', x: 52, y: 130, width: 226, height: 18,
      content: 'BuildRight Construction Ltd.', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('to-addr'), type: 'richtext', x: 52, y: 150, width: 226, height: 32,
      htmlContent: '<p style="font-size:8px">Attn: Michael O\'Brien<br>12 Builder\'s Row, Dublin 2, Ireland</p>' },
    { id: id('validity-bg'), type: 'rect', x: 310, y: 106, width: 245, height: 80,
      style: { backgroundColor: '#fef9c3', borderWidth: 1, borderColor: '#fde047', borderRadius: 4 } },
    { id: id('val-l'), type: 'text', x: 322, y: 114, width: 221, height: 14,
      content: 'VALIDITY & PAYMENT', style: { fontSize: 8, color: '#ca8a04', fontWeight: 'bold' } },
    { id: id('val-v'), type: 'richtext', x: 322, y: 130, width: 221, height: 52,
      htmlContent: '<p style="font-size:8px">Valid until: <strong>19 June 2026</strong><br>Payment terms: Net 30 days<br>Currency: EUR  ·  Ex-works Manchester</p>' },
    { id: id('tbl'), type: 'table', x: 40, y: 206, width: 515, height: 232,
      style: { rows: 7, columns: 6, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#0284c7', zebraEnabled: true, zebraColor: '#f0f9ff',
      columnWidths: [50, 175, 65, 70, 65, 90], columnAlignments: ['center', 'left', 'right', 'right', 'right', 'right'],
      cellData: [
        ['LINE', 'DESCRIPTION', 'QTY', 'UNIT PRICE', 'DISCOUNT', 'TOTAL'],
        ['1', 'Heavy-duty shelving unit (2000×1000mm)', '20', '€185.00', '10%', '€3,330.00'],
        ['2', 'Steel storage cabinet, lockable', '10', '€320.00', '10%', '€2,880.00'],
        ['3', 'Pallet racking starter bay', '5', '€640.00', '5%', '€3,040.00'],
        ['4', 'Industrial workbench (1800mm)', '8', '€450.00', '5%', '€3,420.00'],
        ['5', 'LED floodlight 200W (IP65)', '30', '€72.00', '0%', '€2,160.00'],
        ['6', 'Delivery & installation', '1', '€850.00', '0%', '€850.00'],
      ] },
    { id: id('sub-l'), type: 'text', x: 350, y: 454, width: 115, height: 14,
      content: 'Subtotal (excl. VAT)', style: { fontSize: 9, color: '#475569' } },
    { id: id('sub-v'), type: 'text', x: 465, y: 454, width: 90, height: 14,
      content: '€15,680.00', style: { fontSize: 9, color: '#0f172a', textAlign: 'right' } },
    { id: id('vat-l'), type: 'text', x: 350, y: 472, width: 115, height: 14,
      content: 'VAT (23%)', style: { fontSize: 9, color: '#475569' } },
    { id: id('vat-v'), type: 'text', x: 465, y: 472, width: 90, height: 14,
      content: '€3,606.40', style: { fontSize: 9, color: '#0f172a', textAlign: 'right' } },
    { id: id('tot-bg'), type: 'rect', x: 350, y: 492, width: 205, height: 36,
      style: { backgroundColor: '#0284c7', borderWidth: 0, borderRadius: 4 } },
    { id: id('tot-l'), type: 'text', x: 362, y: 500, width: 100, height: 20,
      content: 'TOTAL', style: { fontSize: 11, color: '#bae6fd', fontWeight: 'bold' } },
    { id: id('tot-v'), type: 'text', x: 362, y: 500, width: 181, height: 20,
      content: '€19,286.40', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('terms'), type: 'richtext', x: 40, y: 546, width: 515, height: 36,
      htmlContent: '<p style="font-size:7.5px">Terms & Conditions: Prices include delivery to site within 100km of Manchester. Installation quoted separately if required on-site. SupplyLink Distribution Ltd. reserves the right to adjust pricing after the validity date. For queries, contact sales@supplylink.co.uk.</p>' },
  ];
}

function buildSoftwareProposal(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 100,
      style: { backgroundColor: '#1e1b4b', borderWidth: 0 } },
    { id: id('acc'), type: 'rect', x: 0, y: 0, width: 595, height: 5,
      style: { backgroundColor: '#818cf8', borderWidth: 0 } },
    { id: id('logo-bg'), type: 'rect', x: 40, y: 24, width: 44, height: 44,
      style: { backgroundColor: '#4f46e5', borderWidth: 0, borderRadius: 6 } },
    { id: id('logo-t'), type: 'text', x: 40, y: 24, width: 44, height: 44,
      content: 'BD', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('co-name'), type: 'text', x: 96, y: 28, width: 300, height: 20,
      content: 'BuildDev Solutions', style: { fontSize: 15, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('co-tag'), type: 'text', x: 96, y: 50, width: 300, height: 14,
      content: 'Custom Software & Platform Engineering', style: { fontSize: 9, color: '#a5b4fc' } },
    { id: id('prop-for'), type: 'text', x: 96, y: 68, width: 300, height: 14,
      content: 'Proposal for: Nova Logistics Ltd.  ·  REF: BD-2026-142', style: { fontSize: 8.5, color: '#6366f1' } },
    { id: id('date'), type: 'text', x: 436, y: 48, width: 119, height: 14,
      content: '19 May 2026', style: { fontSize: 8, color: '#64748b', textAlign: 'right' } },
    { id: id('problem-l'), type: 'text', x: 40, y: 120, width: 515, height: 16,
      content: 'PROBLEM STATEMENT', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('problem-div'), type: 'rect', x: 40, y: 138, width: 515, height: 1,
      style: { backgroundColor: '#4f46e5', borderWidth: 0 } },
    { id: id('problem-t'), type: 'richtext', x: 40, y: 146, width: 515, height: 56,
      htmlContent: '<p>Nova Logistics currently manages fleet operations across 3 systems (TMS, ERP and a legacy spreadsheet layer). This fragmentation causes data inconsistency, 4-hour average reporting lag, and an estimated 12% route inefficiency. A unified real-time logistics platform would address these root causes and reduce operational costs by an estimated €2.1M annually.</p>' },
    { id: id('solution-l'), type: 'text', x: 40, y: 222, width: 515, height: 16,
      content: 'PROPOSED SOLUTION', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('solution-div'), type: 'rect', x: 40, y: 240, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('solution-t'), type: 'richtext', x: 40, y: 248, width: 515, height: 72,
      htmlContent: '<p>We propose a <strong>cloud-native logistics platform</strong> built on a microservices architecture with real-time GPS tracking, AI-powered route optimisation, and a unified operations dashboard. The platform will integrate with your existing ERP via REST API and support 500+ concurrent fleet managers.</p><p><strong>Tech Stack:</strong> React (frontend) · Node.js / Go (backend) · PostgreSQL + Redis · AWS (ECS, RDS, ElastiCache) · WebSockets for real-time tracking</p>' },
    { id: id('team-l'), type: 'text', x: 40, y: 340, width: 515, height: 16,
      content: 'PROJECT TEAM', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('team-div'), type: 'rect', x: 40, y: 358, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('tbl-team'), type: 'table', x: 40, y: 366, width: 515, height: 112,
      style: { rows: 4, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e1b4b',
      columnWidths: [160, 130, 115, 110], columnAlignments: ['left', 'left', 'center', 'right'],
      cellData: [
        ['ROLE', 'NAME', 'ALLOCATION', 'RATE/DAY'],
        ['Project Manager', 'Sarah Kim', '50%', '€800'],
        ['Lead Engineer', 'Lucas Ferreira', '100%', '€1,100'],
        ['UX Designer', 'Ana Molina', '75%', '€850'],
      ] },
    { id: id('pricing-l'), type: 'text', x: 40, y: 498, width: 515, height: 16,
      content: 'PHASED PRICING', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('pricing-div'), type: 'rect', x: 40, y: 516, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('tbl-price'), type: 'table', x: 40, y: 524, width: 515, height: 112,
      style: { rows: 4, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#4f46e5', zebraEnabled: true, zebraColor: '#eef2ff',
      columnWidths: [200, 95, 95, 125], columnAlignments: ['left', 'center', 'center', 'right'],
      cellData: [
        ['PHASE', 'DURATION', 'TEAM', 'INVESTMENT'],
        ['Phase 1 — Discovery & Architecture', '6 weeks', '3 people', '€42,000'],
        ['Phase 2 — Core Platform Build', '16 weeks', '5 people', '€198,000'],
        ['Phase 3 — Integration & Testing', '6 weeks', '4 people', '€58,000'],
      ] },
    { id: id('total-bg'), type: 'rect', x: 350, y: 644, width: 205, height: 36,
      style: { backgroundColor: '#4f46e5', borderWidth: 0, borderRadius: 4 } },
    { id: id('total-l'), type: 'text', x: 362, y: 652, width: 80, height: 20,
      content: 'TOTAL', style: { fontSize: 11, color: '#c7d2fe', fontWeight: 'bold' } },
    { id: id('total-v'), type: 'text', x: 362, y: 652, width: 181, height: 20,
      content: '€298,000', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
  ];
}

function buildMarketingPitch(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 90,
      style: { backgroundColor: '#7c3aed', borderWidth: 0 } },
    { id: id('agency-name'), type: 'text', x: 40, y: 20, width: 300, height: 26,
      content: 'Spark Creative Agency', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('pitch-for'), type: 'text', x: 40, y: 50, width: 300, height: 16,
      content: 'Marketing Pitch for: HorizonFit Ltd.', style: { fontSize: 10, color: '#ddd6fe' } },
    { id: id('date'), type: 'text', x: 40, y: 68, width: 300, height: 14,
      content: '19 May 2026', style: { fontSize: 8.5, color: '#a78bfa' } },
    { id: id('obj-l'), type: 'text', x: 40, y: 110, width: 515, height: 16,
      content: 'CAMPAIGN OBJECTIVE', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('obj-div'), type: 'rect', x: 40, y: 128, width: 515, height: 2,
      style: { backgroundColor: '#7c3aed', borderWidth: 0 } },
    { id: id('obj-t'), type: 'richtext', x: 40, y: 136, width: 515, height: 44,
      htmlContent: '<p>Position HorizonFit as the #1 fitness app for professionals aged 28–45 in the UK and Ireland. Drive 50,000 new app installs within 90 days at a target CPI of ≤£3.20, achieving a minimum 35% 30-day retention rate.</p>' },
    { id: id('audience-l'), type: 'text', x: 40, y: 200, width: 515, height: 16,
      content: 'TARGET AUDIENCE', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('audience-div'), type: 'rect', x: 40, y: 218, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('aud-t'), type: 'richtext', x: 40, y: 226, width: 515, height: 44,
      htmlContent: '<p><strong>Primary:</strong> Professionals, 28–45, UK/IE, household income £50K+, interest in fitness, wellness, productivity. <strong>Secondary:</strong> Fitness enthusiasts who already use competing apps (Strava, MyFitnessPal) — retargeting with differentiated messaging on AI coaching features.</p>' },
    { id: id('channels-l'), type: 'text', x: 40, y: 290, width: 515, height: 16,
      content: 'CHANNEL PLAN', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('channels-div'), type: 'rect', x: 40, y: 308, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('tbl-ch'), type: 'table', x: 40, y: 316, width: 515, height: 152,
      style: { rows: 5, columns: 4, borderWidth: 1, borderColor: '#ede9fe', cellPadding: 8 },
      headerRow: true, headerBgColor: '#7c3aed', zebraEnabled: true, zebraColor: '#faf5ff',
      columnWidths: [140, 145, 115, 115], columnAlignments: ['left', 'left', 'right', 'right'],
      cellData: [
        ['CHANNEL', 'STRATEGY', 'BUDGET', 'TARGET CPI'],
        ['Meta (Instagram/FB) Ads', 'Lookalike audiences + retargeting', '£28,000', '£3.00'],
        ['TikTok Ads', 'UGC creative, Spark Ads', '£18,000', '£2.80'],
        ['Google App Campaigns', 'Broad + competitor keywords', '£20,000', '£3.50'],
        ['Influencer Partnerships', '6 micro-influencers, fitness niche', '£14,000', '£2.50'],
      ] },
    { id: id('deliv-l'), type: 'text', x: 40, y: 488, width: 515, height: 16,
      content: 'DELIVERABLES', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('deliv-div'), type: 'rect', x: 40, y: 506, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('deliv-t'), type: 'richtext', x: 40, y: 514, width: 515, height: 56,
      htmlContent: '<ul><li>Full creative suite: 12 ad variations (static + video), 3 landing pages, 6 influencer briefs</li><li>Weekly performance reports with channel-level optimisation recommendations</li><li>End-of-campaign full attribution report with retention cohort analysis</li></ul>' },
    { id: id('retainer-bg'), type: 'rect', x: 40, y: 584, width: 515, height: 48,
      style: { backgroundColor: '#4c1d95', borderWidth: 0, borderRadius: 4 } },
    { id: id('retainer-l'), type: 'text', x: 52, y: 594, width: 300, height: 16,
      content: 'MONTHLY RETAINER', style: { fontSize: 9, color: '#ddd6fe', fontWeight: 'bold' } },
    { id: id('retainer-v'), type: 'text', x: 52, y: 594, width: 491, height: 28,
      content: '£8,500 / month  (excl. media spend)', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('retainer-note'), type: 'text', x: 52, y: 610, width: 350, height: 16,
      content: 'Minimum 3-month commitment. Media spend billed at cost + 12% handling fee.', style: { fontSize: 8, color: '#a78bfa' } },
  ];
}

function buildConsultingEngagement(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 80,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 16, width: 515, height: 24,
      content: 'Consulting Engagement Letter', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sub'), type: 'text', x: 40, y: 44, width: 515, height: 14,
      content: 'Vertex Advisory Partners LLP  ·  ENG-2026-0088', style: { fontSize: 9, color: '#94a3b8', textAlign: 'center' } },
    { id: id('parties'), type: 'richtext', x: 40, y: 100, width: 515, height: 56,
      htmlContent: '<p>This Engagement Letter is entered into between <strong>Vertex Advisory Partners LLP</strong> ("Adviser") and <strong>Horizon Capital Management Ltd.</strong> ("Client") on <strong>19 May 2026</strong>, and sets out the terms of the consulting engagement described herein.</p>' },
    { id: id('scope-l'), type: 'text', x: 40, y: 170, width: 515, height: 16,
      content: '1.  ENGAGEMENT SCOPE', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('scope-div'), type: 'rect', x: 40, y: 188, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('scope-t'), type: 'richtext', x: 40, y: 196, width: 515, height: 52,
      htmlContent: '<p>The Adviser will provide strategic advisory services relating to the Client\'s proposed acquisition of BrightPath Asset Management, including (i) commercial due diligence; (ii) integration planning; (iii) post-merger synergy analysis. The engagement commences on 1 June 2026.</p>' },
    { id: id('method-l'), type: 'text', x: 40, y: 262, width: 515, height: 16,
      content: '2.  METHODOLOGY', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('method-div'), type: 'rect', x: 40, y: 280, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('method-t'), type: 'richtext', x: 40, y: 288, width: 515, height: 44,
      htmlContent: '<p>Services will be delivered through a combination of on-site workshops (minimum 8 days), remote working sessions, structured data requests and analysis, and written deliverables including an integration roadmap and commercial due diligence report.</p>' },
    { id: id('fee-l'), type: 'text', x: 40, y: 346, width: 515, height: 16,
      content: '3.  FEE STRUCTURE', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('fee-div'), type: 'rect', x: 40, y: 364, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('tbl-fee'), type: 'table', x: 40, y: 372, width: 515, height: 112,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#0f172a',
      columnWidths: [240, 135, 140], columnAlignments: ['left', 'right', 'right'],
      cellData: [
        ['COMPONENT', 'RATE', 'ESTIMATED TOTAL'],
        ['Retainer fee (2 months)', '£22,000 / month', '£44,000'],
        ['On-site advisory days', '£3,500 / day', '£28,000 (est.)'],
        ['Expenses (capped)', 'At cost', '£3,500 (cap)'],
      ] },
    { id: id('conf-l'), type: 'text', x: 40, y: 498, width: 515, height: 16,
      content: '4.  CONFIDENTIALITY', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('conf-div'), type: 'rect', x: 40, y: 516, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('conf-t'), type: 'richtext', x: 40, y: 524, width: 515, height: 44,
      htmlContent: '<p>Both parties agree to maintain strict confidentiality over all information exchanged during this engagement. Neither party shall disclose any confidential information to third parties without prior written consent. This obligation survives termination of the engagement for a period of 3 years.</p>' },
    { id: id('sig-l'), type: 'text', x: 40, y: 584, width: 515, height: 14,
      content: 'AGREED AND ACCEPTED', style: { fontSize: 9, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('sig-div'), type: 'rect', x: 40, y: 600, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('sig1-line'), type: 'rect', x: 40, y: 660, width: 210, height: 1,
      style: { backgroundColor: '#334155', borderWidth: 0 } },
    { id: id('sig1-name'), type: 'text', x: 40, y: 668, width: 210, height: 16,
      content: 'For Vertex Advisory Partners LLP', style: { fontSize: 9, color: '#475569' } },
    { id: id('sig2-line'), type: 'rect', x: 345, y: 660, width: 210, height: 1,
      style: { backgroundColor: '#334155', borderWidth: 0 } },
    { id: id('sig2-name'), type: 'text', x: 345, y: 668, width: 210, height: 16,
      content: 'For Horizon Capital Management Ltd.', style: { fontSize: 9, color: '#475569' } },
    { id: id('sig1'), type: 'signature', x: 40, y: 610, width: 220, height: 52, signatureLabel: 'Adviser Signature' },
    { id: id('sig2'), type: 'signature', x: 345, y: 610, width: 220, height: 52, signatureLabel: 'Client Signature' },
  ];
}

// ═══════════════════════════════════════════════════════════════
// FORMS (Section 11)
// ═══════════════════════════════════════════════════════════════

function buildJobApplicationForm(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 80,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 18, width: 515, height: 26,
      content: 'Job Application Form', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sub'), type: 'text', x: 40, y: 48, width: 515, height: 14,
      content: 'Acme Corporation  ·  Human Resources Department', style: { fontSize: 9, color: '#93c5fd', textAlign: 'center' } },
    { id: id('s1-l'), type: 'text', x: 40, y: 100, width: 515, height: 16,
      content: 'PERSONAL DETAILS', style: { fontSize: 10, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('s1-div'), type: 'rect', x: 40, y: 118, width: 515, height: 2,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('f-fname'), type: 'field', x: 40, y: 130, width: 248, height: 52,
      fieldLabel: 'First Name', fieldName: 'first_name', required: true },
    { id: id('f-lname'), type: 'field', x: 307, y: 130, width: 248, height: 52,
      fieldLabel: 'Last Name', fieldName: 'last_name', required: true },
    { id: id('f-email'), type: 'field', x: 40, y: 194, width: 248, height: 52,
      fieldLabel: 'Email Address', fieldName: 'email', required: true },
    { id: id('f-phone'), type: 'field', x: 307, y: 194, width: 248, height: 52,
      fieldLabel: 'Phone Number', fieldName: 'phone', required: true },
    { id: id('f-addr'), type: 'field', x: 40, y: 258, width: 515, height: 52,
      fieldLabel: 'Home Address', fieldName: 'address', required: false },
    { id: id('s2-l'), type: 'text', x: 40, y: 326, width: 515, height: 16,
      content: 'POSITION APPLIED FOR', style: { fontSize: 10, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('s2-div'), type: 'rect', x: 40, y: 344, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('f-pos'), type: 'field', x: 40, y: 354, width: 340, height: 52,
      fieldLabel: 'Position Title', fieldName: 'position', required: true },
    { id: id('f-dept'), type: 'field', x: 394, y: 354, width: 161, height: 52,
      fieldLabel: 'Department', fieldName: 'department', required: false },
    { id: id('s3-l'), type: 'text', x: 40, y: 422, width: 515, height: 16,
      content: 'EDUCATION HISTORY', style: { fontSize: 10, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('s3-div'), type: 'rect', x: 40, y: 440, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('f-edu1-inst'), type: 'field', x: 40, y: 450, width: 248, height: 52,
      fieldLabel: 'Institution Name', fieldName: 'edu_institution', required: false },
    { id: id('f-edu1-deg'), type: 'field', x: 307, y: 450, width: 248, height: 52,
      fieldLabel: 'Qualification / Degree', fieldName: 'edu_qualification', required: false },
    { id: id('f-edu1-yr'), type: 'field', x: 40, y: 514, width: 120, height: 52,
      fieldLabel: 'Year Completed', fieldName: 'edu_year', required: false },
    { id: id('s4-l'), type: 'text', x: 40, y: 582, width: 515, height: 16,
      content: 'REFERENCES', style: { fontSize: 10, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('s4-div'), type: 'rect', x: 40, y: 600, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('f-ref1'), type: 'field', x: 40, y: 610, width: 248, height: 52,
      fieldLabel: 'Reference 1 — Name & Contact', fieldName: 'ref1', required: false },
    { id: id('f-ref2'), type: 'field', x: 307, y: 610, width: 248, height: 52,
      fieldLabel: 'Reference 2 — Name & Contact', fieldName: 'ref2', required: false },
    { id: id('cb-decl'), type: 'checkbox', x: 40, y: 678, width: 515, height: 36,
      fieldLabel: 'I declare that the information provided is accurate and complete to the best of my knowledge.',
      fieldName: 'declaration', required: true },
    { id: id('sig'), type: 'signature', x: 40, y: 726, width: 280, height: 64,
      signatureLabel: 'Applicant Signature' },
    { id: id('sig-date'), type: 'field', x: 360, y: 748, width: 195, height: 52,
      fieldLabel: 'Date', fieldName: 'signature_date', required: true },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Form — mirrored from buildJobApplicationForm. The cleanest mirror
// of the whole set: the entire body is a strict 2-column field grid at
// x:40/x:307, so mirroring is exactly swapping those two x values pair by
// pair — no other repositioning logic needed. Full-width fields/dividers
// are already symmetric.
// ─────────────────────────────────────────────────────────────
function buildFormArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 80,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 18, width: 515, height: 26,
      content: 'نموذج طلب توظيف', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
    { id: id('sub'), type: 'text', x: 40, y: 48, width: 515, height: 14,
      content: 'شركة أكمي  ·  إدارة الموارد البشرية', style: { fontSize: 9, color: '#93c5fd', textAlign: 'center' }, ...rtl },
    { id: id('s1-l'), type: 'text', x: 40, y: 100, width: 515, height: 16,
      content: 'البيانات الشخصية', style: { fontSize: 10, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('s1-div'), type: 'rect', x: 40, y: 118, width: 515, height: 2,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('f-fname'), type: 'field', x: 307, y: 130, width: 248, height: 52,
      fieldLabel: 'الاسم الأول', fieldName: 'first_name', required: true, ...rtl },
    { id: id('f-lname'), type: 'field', x: 40, y: 130, width: 248, height: 52,
      fieldLabel: 'اسم العائلة', fieldName: 'last_name', required: true, ...rtl },
    { id: id('f-email'), type: 'field', x: 307, y: 194, width: 248, height: 52,
      fieldLabel: 'البريد الإلكتروني', fieldName: 'email', required: true, ...rtl },
    { id: id('f-phone'), type: 'field', x: 40, y: 194, width: 248, height: 52,
      fieldLabel: 'رقم الهاتف', fieldName: 'phone', required: true, ...rtl },
    { id: id('f-addr'), type: 'field', x: 40, y: 258, width: 515, height: 52,
      fieldLabel: 'عنوان السكن', fieldName: 'address', required: false, ...rtl },
    { id: id('s2-l'), type: 'text', x: 40, y: 326, width: 515, height: 16,
      content: 'الوظيفة المتقدم لها', style: { fontSize: 10, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('s2-div'), type: 'rect', x: 40, y: 344, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('f-pos'), type: 'field', x: 215, y: 354, width: 340, height: 52,
      fieldLabel: 'المسمى الوظيفي', fieldName: 'position', required: true, ...rtl },
    { id: id('f-dept'), type: 'field', x: 40, y: 354, width: 161, height: 52,
      fieldLabel: 'القسم', fieldName: 'department', required: false, ...rtl },
    { id: id('s3-l'), type: 'text', x: 40, y: 422, width: 515, height: 16,
      content: 'المؤهل التعليمي', style: { fontSize: 10, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('s3-div'), type: 'rect', x: 40, y: 440, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('f-edu1-inst'), type: 'field', x: 307, y: 450, width: 248, height: 52,
      fieldLabel: 'اسم المؤسسة التعليمية', fieldName: 'edu_institution', required: false, ...rtl },
    { id: id('f-edu1-deg'), type: 'field', x: 40, y: 450, width: 248, height: 52,
      fieldLabel: 'المؤهل / الدرجة العلمية', fieldName: 'edu_qualification', required: false, ...rtl },
    { id: id('f-edu1-yr'), type: 'field', x: 435, y: 514, width: 120, height: 52,
      fieldLabel: 'سنة التخرج', fieldName: 'edu_year', required: false, ...rtl },
    { id: id('s4-l'), type: 'text', x: 40, y: 582, width: 515, height: 16,
      content: 'المراجع', style: { fontSize: 10, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('s4-div'), type: 'rect', x: 40, y: 600, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('f-ref1'), type: 'field', x: 307, y: 610, width: 248, height: 52,
      fieldLabel: 'المرجع 1 — الاسم وبيانات التواصل', fieldName: 'ref1', required: false, ...rtl },
    { id: id('f-ref2'), type: 'field', x: 40, y: 610, width: 248, height: 52,
      fieldLabel: 'المرجع 2 — الاسم وبيانات التواصل', fieldName: 'ref2', required: false, ...rtl },
    { id: id('cb-decl'), type: 'checkbox', x: 40, y: 678, width: 515, height: 36,
      fieldLabel: 'أقر بأن المعلومات المقدمة دقيقة وكاملة على حد علمي.',
      fieldName: 'declaration', required: true, ...rtl },
    { id: id('sig'), type: 'signature', x: 275, y: 726, width: 280, height: 64,
      signatureLabel: 'توقيع المتقدم', ...rtl },
    { id: id('sig-date'), type: 'field', x: 40, y: 748, width: 195, height: 52,
      fieldLabel: 'التاريخ', fieldName: 'signature_date', required: true, ...rtl },
  ];
}

function buildLeaveRequestForm(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 72,
      style: { backgroundColor: '#065f46', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 16, width: 515, height: 24,
      content: 'Leave Request Form', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sub'), type: 'text', x: 40, y: 44, width: 515, height: 14,
      content: 'Please complete all fields and submit to your line manager', style: { fontSize: 9, color: '#6ee7b7', textAlign: 'center' } },
    { id: id('s1-l'), type: 'text', x: 40, y: 94, width: 515, height: 14,
      content: 'EMPLOYEE INFORMATION', style: { fontSize: 9, color: '#065f46', fontWeight: 'bold' } },
    { id: id('s1-div'), type: 'rect', x: 40, y: 110, width: 515, height: 1,
      style: { backgroundColor: '#bbf7d0', borderWidth: 0 } },
    { id: id('f-name'), type: 'field', x: 40, y: 120, width: 248, height: 52,
      fieldLabel: 'Employee Full Name', fieldName: 'employee_name', required: true },
    { id: id('f-empno'), type: 'field', x: 307, y: 120, width: 130, height: 52,
      fieldLabel: 'Employee No.', fieldName: 'employee_number', required: true },
    { id: id('f-dept'), type: 'field', x: 40, y: 184, width: 248, height: 52,
      fieldLabel: 'Department', fieldName: 'department', required: true },
    { id: id('f-mgr'), type: 'field', x: 307, y: 184, width: 248, height: 52,
      fieldLabel: 'Line Manager', fieldName: 'line_manager', required: true },
    { id: id('s2-l'), type: 'text', x: 40, y: 252, width: 515, height: 14,
      content: 'LEAVE DETAILS', style: { fontSize: 9, color: '#065f46', fontWeight: 'bold' } },
    { id: id('s2-div'), type: 'rect', x: 40, y: 268, width: 515, height: 1,
      style: { backgroundColor: '#bbf7d0', borderWidth: 0 } },
    { id: id('leave-type-l'), type: 'text', x: 40, y: 278, width: 515, height: 14,
      content: 'Leave Type:', style: { fontSize: 9, color: '#475569' } },
    { id: id('cb-annual'), type: 'checkbox', x: 40, y: 296, width: 130, height: 28,
      fieldLabel: 'Annual Leave', fieldName: 'leave_annual', required: false },
    { id: id('cb-sick'), type: 'checkbox', x: 180, y: 296, width: 100, height: 28,
      fieldLabel: 'Sick Leave', fieldName: 'leave_sick', required: false },
    { id: id('cb-maternity'), type: 'checkbox', x: 290, y: 296, width: 120, height: 28,
      fieldLabel: 'Parental Leave', fieldName: 'leave_parental', required: false },
    { id: id('cb-other'), type: 'checkbox', x: 420, y: 296, width: 100, height: 28,
      fieldLabel: 'Other', fieldName: 'leave_other', required: false },
    { id: id('f-from'), type: 'field', x: 40, y: 334, width: 160, height: 52,
      fieldLabel: 'Leave From (date)', fieldName: 'leave_from', required: true },
    { id: id('f-to'), type: 'field', x: 218, y: 334, width: 160, height: 52,
      fieldLabel: 'Leave To (date)', fieldName: 'leave_to', required: true },
    { id: id('f-days'), type: 'field', x: 396, y: 334, width: 159, height: 52,
      fieldLabel: 'No. of Working Days', fieldName: 'leave_days', required: true },
    { id: id('f-reason'), type: 'field', x: 40, y: 398, width: 515, height: 64,
      fieldLabel: 'Reason / Notes (if applicable)', fieldName: 'leave_reason', required: false },
    { id: id('s3-l'), type: 'text', x: 40, y: 480, width: 515, height: 14,
      content: 'EMPLOYEE DECLARATION', style: { fontSize: 9, color: '#065f46', fontWeight: 'bold' } },
    { id: id('s3-div'), type: 'rect', x: 40, y: 496, width: 515, height: 1,
      style: { backgroundColor: '#bbf7d0', borderWidth: 0 } },
    { id: id('emp-sig'), type: 'signature', x: 40, y: 510, width: 248, height: 64,
      signatureLabel: 'Employee Signature' },
    { id: id('f-emp-date'), type: 'field', x: 307, y: 530, width: 248, height: 52,
      fieldLabel: 'Date', fieldName: 'employee_date', required: true },
    { id: id('s4-l'), type: 'text', x: 40, y: 590, width: 515, height: 14,
      content: 'MANAGER APPROVAL', style: { fontSize: 9, color: '#065f46', fontWeight: 'bold' } },
    { id: id('s4-div'), type: 'rect', x: 40, y: 606, width: 515, height: 1,
      style: { backgroundColor: '#bbf7d0', borderWidth: 0 } },
    { id: id('cb-approved'), type: 'checkbox', x: 40, y: 618, width: 120, height: 28,
      fieldLabel: 'Approved', fieldName: 'mgr_approved', required: false },
    { id: id('cb-declined'), type: 'checkbox', x: 180, y: 618, width: 120, height: 28,
      fieldLabel: 'Declined', fieldName: 'mgr_declined', required: false },
    { id: id('mgr-sig'), type: 'signature', x: 40, y: 656, width: 248, height: 64,
      signatureLabel: 'Manager Signature' },
    { id: id('f-mgr-date'), type: 'field', x: 307, y: 676, width: 248, height: 52,
      fieldLabel: 'Date', fieldName: 'manager_date', required: false },
  ];
}

function buildExpenseClaimForm(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 72,
      style: { backgroundColor: '#92400e', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 16, width: 515, height: 24,
      content: 'Expense Claim Form', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sub'), type: 'text', x: 40, y: 44, width: 515, height: 14,
      content: 'Attach all receipts and submit within 30 days of expenditure', style: { fontSize: 9, color: '#fcd34d', textAlign: 'center' } },
    { id: id('f-name'), type: 'field', x: 40, y: 94, width: 248, height: 52,
      fieldLabel: 'Employee Name', fieldName: 'employee_name', required: true },
    { id: id('f-empid'), type: 'field', x: 307, y: 94, width: 130, height: 52,
      fieldLabel: 'Employee ID', fieldName: 'employee_id', required: true },
    { id: id('f-dept'), type: 'field', x: 40, y: 158, width: 248, height: 52,
      fieldLabel: 'Department', fieldName: 'department', required: true },
    { id: id('f-period'), type: 'field', x: 307, y: 158, width: 248, height: 52,
      fieldLabel: 'Claim Period (e.g. May 2026)', fieldName: 'claim_period', required: true },
    { id: id('tbl'), type: 'table', x: 40, y: 224, width: 515, height: 262,
      style: { rows: 9, columns: 5, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#92400e', zebraEnabled: true, zebraColor: '#fffbeb',
      columnWidths: [80, 170, 85, 80, 100], columnAlignments: ['center', 'left', 'center', 'right', 'right'],
      cellData: [
        ['DATE', 'DESCRIPTION', 'RECEIPT #', 'CATEGORY', 'AMOUNT (£)'],
        ['01/05/26', 'Train — London to Manchester return', 'R-0041', 'Travel', '£124.50'],
        ['02/05/26', 'Client dinner — 3 pax, Nobu Restaurant', 'R-0042', 'Entertainment', '£198.00'],
        ['03/05/26', 'Uber — hotel to office', 'R-0043', 'Travel', '£18.40'],
        ['05/05/26', 'Hotel (2 nights) — Premier Inn Manchester', 'R-0044', 'Accommodation', '£192.00'],
        ['06/05/26', 'Office supplies — stationery', 'R-0045', 'Office', '£24.99'],
        ['08/05/26', 'Conference fee — PMI Summit', 'R-0046', 'Training', '£350.00'],
        ['', '', '', '', ''],
        ['', '', '', '', ''],
      ] },
    { id: id('total-l'), type: 'text', x: 390, y: 498, width: 90, height: 16,
      content: 'TOTAL CLAIM:', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('total-v'), type: 'text', x: 480, y: 498, width: 75, height: 16,
      content: '£907.89', style: { fontSize: 12, color: '#92400e', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('cb-decl'), type: 'checkbox', x: 40, y: 528, width: 515, height: 28,
      fieldLabel: 'I confirm that all expenses claimed are business-related and supported by valid receipts.',
      fieldName: 'declaration', required: true },
    { id: id('emp-sig'), type: 'signature', x: 40, y: 568, width: 248, height: 64,
      signatureLabel: 'Employee Signature' },
    { id: id('f-emp-date'), type: 'field', x: 307, y: 588, width: 248, height: 52,
      fieldLabel: 'Date Submitted', fieldName: 'submission_date', required: true },
    { id: id('mgr-sig'), type: 'signature', x: 40, y: 650, width: 248, height: 64,
      signatureLabel: 'Authorised By (Manager)' },
    { id: id('f-mgr-date'), type: 'field', x: 307, y: 670, width: 248, height: 52,
      fieldLabel: 'Date Approved', fieldName: 'approval_date', required: false },
    { id: id('finance-note'), type: 'text', x: 40, y: 728, width: 515, height: 14,
      content: 'Finance use only: Cost Centre ________ · GL Code ________ · Processed by ________ · Date ________',
      style: { fontSize: 8, color: '#94a3b8' } },
  ];
}

function buildFeedbackForm(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 80,
      style: { backgroundColor: '#7c3aed', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 16, width: 515, height: 26,
      content: 'Customer Feedback Survey', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sub'), type: 'text', x: 40, y: 46, width: 515, height: 14,
      content: 'Your feedback helps us improve. This survey takes approximately 3 minutes.',
      style: { fontSize: 9, color: '#ddd6fe', textAlign: 'center' } },
    { id: id('q1-l'), type: 'text', x: 40, y: 104, width: 515, height: 16,
      content: '1.  How would you rate your overall experience?', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('rating-bg'), type: 'rect', x: 40, y: 128, width: 515, height: 52,
      style: { backgroundColor: '#faf5ff', borderWidth: 1, borderColor: '#ede9fe', borderRadius: 4 } },
    { id: id('rating-t'), type: 'richtext', x: 52, y: 140, width: 491, height: 28,
      htmlContent: '<p style="font-size:22px;text-align:center">☆ &nbsp; ☆ &nbsp; ☆ &nbsp; ☆ &nbsp; ☆</p>' },
    { id: id('rating-labels'), type: 'richtext', x: 52, y: 164, width: 491, height: 12,
      htmlContent: '<p style="font-size:7px;color:#94a3b8;text-align:center">Very Poor &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Excellent</p>' },
    { id: id('q2-l'), type: 'text', x: 40, y: 200, width: 515, height: 16,
      content: '2.  How satisfied were you with the following? (1 = Not at all · 5 = Extremely)', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('tbl-sat'), type: 'table', x: 40, y: 220, width: 515, height: 172,
      style: { rows: 6, columns: 6, borderWidth: 1, borderColor: '#ede9fe', cellPadding: 8 },
      headerRow: true, headerBgColor: '#7c3aed', zebraEnabled: true, zebraColor: '#faf5ff',
      columnWidths: [200, 63, 63, 63, 63, 63], columnAlignments: ['left', 'center', 'center', 'center', 'center', 'center'],
      cellData: [
        ['ASPECT', '1', '2', '3', '4', '5'],
        ['Product / Service Quality', '○', '○', '○', '○', '○'],
        ['Ease of Use / Experience', '○', '○', '○', '○', '○'],
        ['Customer Support', '○', '○', '○', '○', '○'],
        ['Value for Money', '○', '○', '○', '○', '○'],
        ['Communication & Updates', '○', '○', '○', '○', '○'],
      ] },
    { id: id('q3-l'), type: 'text', x: 40, y: 412, width: 515, height: 16,
      content: '3.  What did we do well?', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('f-well'), type: 'field', x: 40, y: 432, width: 515, height: 72,
      fieldLabel: 'Your answer', fieldName: 'feedback_well', required: false },
    { id: id('q4-l'), type: 'text', x: 40, y: 520, width: 515, height: 16,
      content: '4.  What could we improve?', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('f-improve'), type: 'field', x: 40, y: 540, width: 515, height: 72,
      fieldLabel: 'Your answer', fieldName: 'feedback_improve', required: false },
    { id: id('nps-l'), type: 'text', x: 40, y: 630, width: 515, height: 16,
      content: '5.  How likely are you to recommend us to a friend or colleague? (0 = Not at all · 10 = Extremely likely)',
      style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('nps-bg'), type: 'rect', x: 40, y: 654, width: 515, height: 44,
      style: { backgroundColor: '#faf5ff', borderWidth: 1, borderColor: '#ede9fe', borderRadius: 4 } },
    { id: id('nps-t'), type: 'richtext', x: 52, y: 662, width: 491, height: 28,
      htmlContent: '<p style="font-size:12px;text-align:center">0 &nbsp; 1 &nbsp; 2 &nbsp; 3 &nbsp; 4 &nbsp; 5 &nbsp; 6 &nbsp; 7 &nbsp; 8 &nbsp; 9 &nbsp; 10</p>' },
    { id: id('f-name'), type: 'field', x: 40, y: 714, width: 248, height: 52,
      fieldLabel: 'Your Name (optional)', fieldName: 'respondent_name', required: false },
    { id: id('f-date'), type: 'field', x: 307, y: 714, width: 248, height: 52,
      fieldLabel: 'Date', fieldName: 'submission_date', required: false },
    { id: id('ft'), type: 'text', x: 40, y: 778, width: 515, height: 14,
      content: 'Thank you for taking the time to complete this survey. Your feedback is invaluable to us.',
      style: { fontSize: 8, color: '#a78bfa', textAlign: 'center' } },
  ];
}

function buildIncidentReportForm(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 72,
      style: { backgroundColor: '#7f1d1d', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 16, width: 515, height: 24,
      content: 'Incident / Accident Report Form', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sub'), type: 'text', x: 40, y: 44, width: 515, height: 14,
      content: 'Complete immediately following any incident. Submit to HSE Officer within 24 hours.',
      style: { fontSize: 8.5, color: '#fca5a5', textAlign: 'center' } },
    { id: id('s1-l'), type: 'text', x: 40, y: 94, width: 515, height: 14,
      content: 'INCIDENT DETAILS', style: { fontSize: 9, color: '#7f1d1d', fontWeight: 'bold' } },
    { id: id('s1-div'), type: 'rect', x: 40, y: 110, width: 515, height: 1,
      style: { backgroundColor: '#fecaca', borderWidth: 0 } },
    { id: id('f-date'), type: 'field', x: 40, y: 120, width: 160, height: 52,
      fieldLabel: 'Date of Incident', fieldName: 'incident_date', required: true },
    { id: id('f-time'), type: 'field', x: 218, y: 120, width: 160, height: 52,
      fieldLabel: 'Time of Incident', fieldName: 'incident_time', required: true },
    { id: id('f-loc'), type: 'field', x: 396, y: 120, width: 159, height: 52,
      fieldLabel: 'Location / Site', fieldName: 'incident_location', required: true },
    { id: id('f-type-l'), type: 'text', x: 40, y: 184, width: 515, height: 14,
      content: 'Incident Type:', style: { fontSize: 9, color: '#475569' } },
    { id: id('cb-accident'), type: 'checkbox', x: 40, y: 202, width: 110, height: 26,
      fieldLabel: 'Accident', fieldName: 'type_accident', required: false },
    { id: id('cb-nearMiss'), type: 'checkbox', x: 160, y: 202, width: 110, height: 26,
      fieldLabel: 'Near Miss', fieldName: 'type_nearmiss', required: false },
    { id: id('cb-hazard'), type: 'checkbox', x: 280, y: 202, width: 110, height: 26,
      fieldLabel: 'Hazard', fieldName: 'type_hazard', required: false },
    { id: id('cb-property'), type: 'checkbox', x: 400, y: 202, width: 155, height: 26,
      fieldLabel: 'Property Damage', fieldName: 'type_property', required: false },
    { id: id('f-desc'), type: 'field', x: 40, y: 238, width: 515, height: 80,
      fieldLabel: 'Description of Incident (what happened, how, any contributing factors)', fieldName: 'incident_description', required: true },
    { id: id('s2-l'), type: 'text', x: 40, y: 334, width: 515, height: 14,
      content: 'PERSONS INVOLVED / WITNESSES', style: { fontSize: 9, color: '#7f1d1d', fontWeight: 'bold' } },
    { id: id('s2-div'), type: 'rect', x: 40, y: 350, width: 515, height: 1,
      style: { backgroundColor: '#fecaca', borderWidth: 0 } },
    { id: id('f-person'), type: 'field', x: 40, y: 360, width: 248, height: 52,
      fieldLabel: 'Name of Person(s) Involved', fieldName: 'persons_involved', required: true },
    { id: id('f-witness'), type: 'field', x: 307, y: 360, width: 248, height: 52,
      fieldLabel: 'Witness Name(s)', fieldName: 'witnesses', required: false },
    { id: id('s3-l'), type: 'text', x: 40, y: 428, width: 515, height: 14,
      content: 'INJURY CHECKLIST', style: { fontSize: 9, color: '#7f1d1d', fontWeight: 'bold' } },
    { id: id('s3-div'), type: 'rect', x: 40, y: 444, width: 515, height: 1,
      style: { backgroundColor: '#fecaca', borderWidth: 0 } },
    { id: id('cb-no-injury'), type: 'checkbox', x: 40, y: 454, width: 110, height: 26,
      fieldLabel: 'No injury', fieldName: 'injury_none', required: false },
    { id: id('cb-minor'), type: 'checkbox', x: 160, y: 454, width: 110, height: 26,
      fieldLabel: 'Minor injury', fieldName: 'injury_minor', required: false },
    { id: id('cb-firstaid'), type: 'checkbox', x: 280, y: 454, width: 130, height: 26,
      fieldLabel: 'First aid required', fieldName: 'injury_firstaid', required: false },
    { id: id('cb-hospital'), type: 'checkbox', x: 420, y: 454, width: 135, height: 26,
      fieldLabel: 'Hospitalisation', fieldName: 'injury_hospital', required: false },
    { id: id('f-injury-desc'), type: 'field', x: 40, y: 490, width: 515, height: 64,
      fieldLabel: 'Nature of Injuries (if any)', fieldName: 'injury_description', required: false },
    { id: id('f-immediate'), type: 'field', x: 40, y: 568, width: 515, height: 64,
      fieldLabel: 'Immediate Actions Taken', fieldName: 'immediate_actions', required: true },
    { id: id('rep-sig'), type: 'signature', x: 40, y: 650, width: 248, height: 64,
      signatureLabel: 'Reporter Signature' },
    { id: id('f-rep-date'), type: 'field', x: 307, y: 670, width: 248, height: 52,
      fieldLabel: 'Date Reported', fieldName: 'report_date', required: true },
    { id: id('ft'), type: 'text', x: 40, y: 728, width: 515, height: 14,
      content: 'Forward completed form to: hse@acme.com  ·  HSE Officer will conduct follow-up review within 5 working days.',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}


// ═══════════════════════════════════════════════════════════════
// ID CARDS (Section 13)
// ═══════════════════════════════════════════════════════════════

function buildEmployeeId(id: (k: string) => string): SimpleElement[] {
  // CR80 card: 244×154 centered on page (x=175, y=344)
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f1f5f9', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: 175, y: 344, width: 244, height: 154,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 6 } },
    { id: id('hdr'), type: 'rect', x: 175, y: 344, width: 244, height: 40,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0, borderRadius: 6 } },
    { id: id('co-name'), type: 'text', x: 175, y: 344, width: 186, height: 40,
      content: 'ACME CORPORATION', style: { fontSize: 10, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('photo-bg'), type: 'rect', x: 185, y: 392, width: 52, height: 64,
      style: { backgroundColor: '#94a3b8', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 2 } },
    { id: id('photo-t'), type: 'text', x: 185, y: 414, width: 52, height: 20,
      content: 'Photo', style: { fontSize: 8, color: '#f1f5f9', textAlign: 'center' } },
    { id: id('name'), type: 'text', x: 248, y: 394, width: 162, height: 18,
      content: 'Sarah Chen', style: { fontSize: 13, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('ttl'), type: 'text', x: 248, y: 414, width: 162, height: 14,
      content: 'Product Manager', style: { fontSize: 8.5, color: '#3b82f6' } },
    { id: id('dept'), type: 'text', x: 248, y: 430, width: 162, height: 14,
      content: 'Dept: Engineering', style: { fontSize: 8, color: '#64748b' } },
    { id: id('emp-no'), type: 'text', x: 248, y: 446, width: 162, height: 14,
      content: 'EMP-004821', style: { fontSize: 8, color: '#64748b' } },
    { id: id('bc'), type: 'barcode', x: 185, y: 462, width: 200, height: 28,
      barcodeValue: 'ACME-EMP-004821' },
    { id: id('logo-bg'), type: 'rect', x: 391, y: 354, width: 22, height: 22,
      style: { backgroundColor: '#3b82f6', borderWidth: 0, borderRadius: 2 } },
    { id: id('logo-t'), type: 'text', x: 391, y: 354, width: 22, height: 22,
      content: 'AC', style: { fontSize: 8, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic ID Card — mirrored from buildEmployeeId. Photo moves from the
// card's left side to the right, the name/title detail block moves from
// right to left, and the small corner logo badge moves from the header's
// right side to its left (with the company-name text truncated on the
// opposite side to leave room for it, same as the original).
// ─────────────────────────────────────────────────────────────
function buildIdArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f1f5f9', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: 176, y: 344, width: 244, height: 154,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 6 } },
    { id: id('hdr'), type: 'rect', x: 176, y: 344, width: 244, height: 40,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0, borderRadius: 6 } },
    { id: id('co-name'), type: 'text', x: 234, y: 344, width: 186, height: 40,
      content: 'شركة أكمي', style: { fontSize: 12, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
    { id: id('photo-bg'), type: 'rect', x: 358, y: 392, width: 52, height: 64,
      style: { backgroundColor: '#94a3b8', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 2 } },
    { id: id('photo-t'), type: 'text', x: 358, y: 414, width: 52, height: 20,
      content: 'صورة', style: { fontSize: 8, color: '#f1f5f9', textAlign: 'center' }, ...rtl },
    { id: id('name'), type: 'text', x: 185, y: 394, width: 162, height: 18,
      content: 'سارة الشهري', style: { fontSize: 13, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('ttl'), type: 'text', x: 185, y: 414, width: 162, height: 14,
      content: 'مديرة منتج', style: { fontSize: 8.5, color: '#3b82f6', textAlign: 'right' }, ...rtl },
    { id: id('dept'), type: 'text', x: 185, y: 430, width: 162, height: 14,
      content: 'القسم: الهندسة', style: { fontSize: 8, color: '#64748b', textAlign: 'right' }, ...rtl },
    { id: id('emp-no'), type: 'text', x: 185, y: 446, width: 162, height: 14,
      content: 'الرقم الوظيفي: 004821', style: { fontSize: 8, color: '#64748b', textAlign: 'right' }, ...rtl },
    { id: id('bc'), type: 'barcode', x: 210, y: 462, width: 200, height: 28,
      barcodeValue: 'ACME-EMP-004821' },
    { id: id('logo-bg'), type: 'rect', x: 182, y: 354, width: 22, height: 22,
      style: { backgroundColor: '#3b82f6', borderWidth: 0, borderRadius: 2 } },
    { id: id('logo-t'), type: 'text', x: 182, y: 354, width: 22, height: 22,
      content: 'أك', style: { fontSize: 7, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
  ];
}

function buildConferenceBadge(id: (k: string) => string): SimpleElement[] {
  // Larger badge: 220×280, portrait, centered (x=187, y=281)
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#fafafa', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: 187, y: 281, width: 220, height: 280,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 6 } },
    { id: id('event-band'), type: 'rect', x: 187, y: 281, width: 220, height: 56,
      style: { backgroundColor: '#1d4ed8', borderWidth: 0, borderRadius: 6 } },
    { id: id('event-name'), type: 'text', x: 187, y: 285, width: 220, height: 20,
      content: 'TechConf 2026', style: { fontSize: 13, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('event-date'), type: 'text', x: 187, y: 307, width: 220, height: 14,
      content: '19–21 May 2026 · San Francisco', style: { fontSize: 8, color: '#bfdbfe', textAlign: 'center' } },
    { id: id('track-band'), type: 'rect', x: 187, y: 337, width: 220, height: 20,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    { id: id('track-t'), type: 'text', x: 187, y: 337, width: 220, height: 20,
      content: 'SPEAKER', style: { fontSize: 10, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('att-name'), type: 'text', x: 187, y: 374, width: 220, height: 30,
      content: 'Dr. Anya Patel', style: { fontSize: 22, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('att-co'), type: 'text', x: 187, y: 406, width: 220, height: 16,
      content: 'Head of AI Research', style: { fontSize: 11, color: '#1d4ed8', textAlign: 'center' } },
    { id: id('att-org'), type: 'text', x: 187, y: 424, width: 220, height: 14,
      content: 'DeepMind', style: { fontSize: 10, color: '#64748b', textAlign: 'center' } },
    { id: id('div'), type: 'rect', x: 207, y: 446, width: 180, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('qr'), type: 'qrcode', x: 247, y: 458, width: 100, height: 100,
      qrValue: 'https://techconf2026.io/checkin/AP-2026-0142' },
    { id: id('qr-l'), type: 'text', x: 187, y: 560, width: 220, height: 12,
      content: 'Scan for entry check-in', style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

function buildVisitorBadge(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f8fafc', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: 187, y: 296, width: 220, height: 250,
      style: { backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#f59e0b', borderRadius: 6 } },
    { id: id('visitor-band'), type: 'rect', x: 187, y: 296, width: 220, height: 52,
      style: { backgroundColor: '#f59e0b', borderWidth: 0, borderRadius: 6 } },
    { id: id('visitor-t'), type: 'text', x: 187, y: 296, width: 220, height: 52,
      content: 'VISITOR', style: { fontSize: 28, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('vis-name-l'), type: 'text', x: 207, y: 362, width: 180, height: 14,
      content: 'VISITOR NAME', style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('vis-name'), type: 'text', x: 187, y: 378, width: 220, height: 24,
      content: 'Michael O\'Brien', style: { fontSize: 18, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('vis-co'), type: 'text', x: 187, y: 404, width: 220, height: 16,
      content: 'BuildRight Construction Ltd.', style: { fontSize: 10, color: '#64748b', textAlign: 'center' } },
    { id: id('host-l'), type: 'text', x: 207, y: 430, width: 180, height: 14,
      content: 'VISITING', style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('host-name'), type: 'text', x: 187, y: 446, width: 220, height: 16,
      content: 'Sarah Chen, Engineering', style: { fontSize: 11, color: '#0f172a', textAlign: 'center' } },
    { id: id('valid-l'), type: 'text', x: 207, y: 470, width: 180, height: 14,
      content: 'VALID DATE', style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('valid-v'), type: 'text', x: 187, y: 486, width: 220, height: 16,
      content: '19 May 2026 only', style: { fontSize: 11, color: '#0f172a', textAlign: 'center' } },
    { id: id('return-bg'), type: 'rect', x: 187, y: 512, width: 220, height: 28,
      style: { backgroundColor: '#fef3c7', borderWidth: 0 } },
    { id: id('return-t'), type: 'text', x: 187, y: 512, width: 220, height: 28,
      content: '⚠ Return badge at Reception', style: { fontSize: 9, color: '#92400e', textAlign: 'center' } },
  ];
}

function buildStudentId(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f0f9ff', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: 175, y: 344, width: 244, height: 154,
      style: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#bae6fd', borderRadius: 6 } },
    { id: id('hdr'), type: 'rect', x: 175, y: 344, width: 244, height: 40,
      style: { backgroundColor: '#0284c7', borderWidth: 0, borderRadius: 6 } },
    { id: id('uni-name'), type: 'text', x: 175, y: 344, width: 200, height: 40,
      content: 'NORTHBROOK UNIVERSITY', style: { fontSize: 9, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('photo-bg'), type: 'rect', x: 185, y: 392, width: 52, height: 64,
      style: { backgroundColor: '#94a3b8', borderWidth: 1, borderColor: '#bae6fd', borderRadius: 2 } },
    { id: id('photo-t'), type: 'text', x: 185, y: 414, width: 52, height: 20,
      content: 'Photo', style: { fontSize: 8, color: '#f1f5f9', textAlign: 'center' } },
    { id: id('stu-name'), type: 'text', x: 246, y: 394, width: 164, height: 18,
      content: 'Sophie L. Brennan', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('stu-no'), type: 'text', x: 246, y: 414, width: 164, height: 14,
      content: 'Student No: 2021-04821', style: { fontSize: 8, color: '#64748b' } },
    { id: id('stu-course'), type: 'text', x: 246, y: 430, width: 164, height: 14,
      content: 'BSc Business Analytics', style: { fontSize: 8.5, color: '#0284c7' } },
    { id: id('stu-yr'), type: 'text', x: 246, y: 446, width: 164, height: 14,
      content: 'Year: 2025–2026', style: { fontSize: 8, color: '#64748b' } },
    { id: id('lib-bc'), type: 'barcode', x: 185, y: 462, width: 200, height: 24,
      barcodeValue: '20210482100' },
    { id: id('lib-l'), type: 'text', x: 185, y: 488, width: 200, height: 12,
      content: 'Library barcode', style: { fontSize: 6.5, color: '#94a3b8', textAlign: 'center' } },
    { id: id('logo-bg'), type: 'rect', x: 391, y: 354, width: 22, height: 22,
      style: { backgroundColor: '#0284c7', borderWidth: 0, borderRadius: 2 } },
    { id: id('logo-t'), type: 'text', x: 391, y: 354, width: 22, height: 22,
      content: 'NU', style: { fontSize: 8, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
  ];
}

function buildMembershipCard(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('pg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#fef9c3', borderWidth: 0 } },
    { id: id('card'), type: 'rect', x: 175, y: 344, width: 244, height: 154,
      style: { backgroundColor: '#0f172a', borderWidth: 0, borderRadius: 8 } },
    { id: id('card-bg-acc'), type: 'rect', x: 175, y: 344, width: 244, height: 6,
      style: { backgroundColor: '#d4a853', borderWidth: 0, borderRadius: 6 } },
    { id: id('tier-badge'), type: 'rect', x: 360, y: 354, width: 54, height: 22,
      style: { backgroundColor: '#d4a853', borderWidth: 0, borderRadius: 3 } },
    { id: id('tier-t'), type: 'text', x: 360, y: 354, width: 54, height: 22,
      content: 'GOLD', style: { fontSize: 8.5, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('org-name'), type: 'text', x: 185, y: 360, width: 170, height: 16,
      content: 'NOVA EXECUTIVE CLUB', style: { fontSize: 9, color: '#d4a853', fontWeight: 'bold' } },
    { id: id('mem-name'), type: 'text', x: 185, y: 388, width: 224, height: 22,
      content: 'Victoria Harmon', style: { fontSize: 16, color: '#f1f5f9', fontWeight: 'bold' } },
    { id: id('mem-since'), type: 'text', x: 185, y: 412, width: 224, height: 14,
      content: 'Member since: January 2022', style: { fontSize: 8, color: '#94a3b8' } },
    { id: id('mem-id'), type: 'text', x: 185, y: 428, width: 224, height: 14,
      content: 'Member ID: NEC-GOLD-04821', style: { fontSize: 8, color: '#94a3b8' } },
    { id: id('renewal'), type: 'text', x: 185, y: 444, width: 224, height: 14,
      content: 'Renewal: 31 Jan 2027', style: { fontSize: 8, color: '#d4a853' } },
    { id: id('qr'), type: 'qrcode', x: 370, y: 388, width: 44, height: 44,
      qrValue: 'https://novaclub.io/member/NEC-GOLD-04821' },
    { id: id('bc'), type: 'barcode', x: 185, y: 462, width: 180, height: 24,
      barcodeValue: 'NECGOLD04821' },
    { id: id('card-bot-acc'), type: 'rect', x: 175, y: 492, width: 244, height: 6,
      style: { backgroundColor: '#d4a853', borderWidth: 0, borderRadius: 3 } },
  ];
}

// ═══════════════════════════════════════════════════════════════
// DELIVERY NOTES (Section 14)
// ═══════════════════════════════════════════════════════════════

function buildPackingSlip(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 80,
      style: { backgroundColor: '#f8fafc', borderWidth: 0 } },
    { id: id('logo-bg'), type: 'rect', x: 40, y: 18, width: 44, height: 44,
      style: { backgroundColor: '#0f172a', borderWidth: 0, borderRadius: 4 } },
    { id: id('logo-t'), type: 'text', x: 40, y: 18, width: 44, height: 44,
      content: 'SL', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('co-name'), type: 'text', x: 96, y: 22, width: 250, height: 20,
      content: 'SupplyLink Distribution', style: { fontSize: 15, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('doc-title'), type: 'text', x: 380, y: 22, width: 175, height: 22,
      content: 'PACKING SLIP', style: { fontSize: 16, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('order-no'), type: 'text', x: 380, y: 48, width: 175, height: 14,
      content: 'Order #: ORD-2026-08421', style: { fontSize: 9, color: '#64748b', textAlign: 'right' } },
    { id: id('date'), type: 'text', x: 380, y: 64, width: 175, height: 12,
      content: 'Ship date: 19 May 2026', style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'right' } },
    { id: id('hdr-line'), type: 'rect', x: 0, y: 80, width: 595, height: 2,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('ship-to-bg'), type: 'rect', x: 40, y: 96, width: 250, height: 80,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4 } },
    { id: id('ship-to-l'), type: 'text', x: 52, y: 104, width: 226, height: 14,
      content: 'SHIP TO:', style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('ship-to-name'), type: 'text', x: 52, y: 120, width: 226, height: 18,
      content: 'BuildRight Construction Ltd.', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('ship-to-addr'), type: 'richtext', x: 52, y: 140, width: 226, height: 32,
      htmlContent: '<p style="font-size:8.5px">12 Builder\'s Row, Dublin 2, Ireland<br>Attn: Michael O\'Brien</p>' },
    { id: id('tbl'), type: 'table', x: 40, y: 196, width: 515, height: 232,
      style: { rows: 7, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#0f172a', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [80, 235, 100, 100], columnAlignments: ['center', 'left', 'center', 'center'],
      cellData: [
        ['SKU', 'DESCRIPTION', 'ORDERED', 'SHIPPED'],
        ['SL-SHV-2000', 'Heavy-duty shelving unit 2000×1000mm', '20', '20'],
        ['SL-CAB-LK', 'Steel storage cabinet, lockable', '10', '10'],
        ['SL-PRK-STR', 'Pallet racking starter bay', '5', '5'],
        ['SL-WBN-1800', 'Industrial workbench 1800mm', '8', '8'],
        ['SL-LED-200W', 'LED floodlight 200W IP65', '30', '28'],
        ['', '(2 units backordered — to follow within 5 days)', '', ''],
      ] },
    { id: id('pkg-info'), type: 'richtext', x: 40, y: 446, width: 515, height: 36,
      htmlContent: '<p><strong>Package count:</strong> 4 of 4 &nbsp;&nbsp; | &nbsp;&nbsp; <strong>Total weight:</strong> 284 kg &nbsp;&nbsp; | &nbsp;&nbsp; <strong>Carrier:</strong> Swift Express &nbsp;&nbsp; | &nbsp;&nbsp; <strong>Tracking:</strong> 1Z999AA10123456784</p>' },
    { id: id('note'), type: 'richtext', x: 40, y: 494, width: 515, height: 36,
      htmlContent: '<p style="font-size:8px"><strong>Note:</strong> No pricing is shown on this document. For invoice, refer to INV-2026-0892. Please inspect all items upon receipt and report any discrepancies within 48 hours to returns@supplylink.co.uk.</p>' },
    { id: id('ft-line'), type: 'rect', x: 0, y: 780, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 790, width: 595, height: 14,
      content: 'SupplyLink Distribution Ltd.  ·  45 Trade Park, Manchester M1 2AB  ·  +44 161 555 0200  ·  supplylink.co.uk',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Delivery Note — mirrored from buildPackingSlip. Header logo/
// company block swaps sides with the document-title/order-info block; the
// one-sided "SHIP TO" box moves to the mirrored side; the item table's
// columns are reversed.
// ─────────────────────────────────────────────────────────────
function buildDeliveryArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 80,
      style: { backgroundColor: '#f8fafc', borderWidth: 0 } },
    { id: id('logo-bg'), type: 'rect', x: 511, y: 18, width: 44, height: 44,
      style: { backgroundColor: '#0f172a', borderWidth: 0, borderRadius: 4 } },
    { id: id('logo-t'), type: 'text', x: 511, y: 18, width: 44, height: 44,
      content: 'سل', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
    { id: id('co-name'), type: 'text', x: 249, y: 22, width: 250, height: 20,
      content: 'سبلاي لينك للتوزيع', style: { fontSize: 15, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('doc-title'), type: 'text', x: 40, y: 22, width: 175, height: 22,
      content: 'إذن استلام البضاعة', style: { fontSize: 14, color: '#0f172a', fontWeight: 'bold', textAlign: 'left' }, ...rtl },
    { id: id('order-no'), type: 'text', x: 40, y: 48, width: 175, height: 14,
      content: 'رقم الطلب: ORD-2026-08421', style: { fontSize: 9, color: '#64748b', textAlign: 'left' }, ...rtl },
    { id: id('date'), type: 'text', x: 40, y: 64, width: 175, height: 12,
      content: 'تاريخ الشحن: 19 مايو 2026', style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'left' }, ...rtl },
    { id: id('hdr-line'), type: 'rect', x: 0, y: 80, width: 595, height: 2,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('ship-to-bg'), type: 'rect', x: 305, y: 96, width: 250, height: 80,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4 } },
    { id: id('ship-to-l'), type: 'text', x: 317, y: 104, width: 226, height: 14,
      content: 'الشحن إلى:', style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('ship-to-name'), type: 'text', x: 317, y: 120, width: 226, height: 18,
      content: 'مؤسسة البناء المتين المحدودة', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('ship-to-addr'), type: 'richtext', x: 317, y: 140, width: 226, height: 32,
      htmlContent: '<div style="text-align:right; direction:rtl"><p style="font-size:8.5px">طريق البنائين 12، الرياض<br>عناية: محمد العتيبي</p></div>',
      ...rtl },
    { id: id('tbl'), type: 'table', x: 40, y: 196, width: 515, height: 232,
      style: { rows: 7, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#0f172a', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [100, 100, 235, 80], columnAlignments: ['center', 'center', 'right', 'center'],
      cellData: [
        ['المشحون', 'المطلوب', 'الوصف', 'رمز الصنف'],
        ['20', '20', 'وحدة رفوف للخدمة الشاقة 2000×1000 مم', 'SL-SHV-2000'],
        ['10', '10', 'خزانة تخزين فولاذية قابلة للقفل', 'SL-CAB-LK'],
        ['5', '5', 'قاعدة تخزين بالطبليات', 'SL-PRK-STR'],
        ['8', '8', 'طاولة عمل صناعية 1800 مم', 'SL-WBN-1800'],
        ['28', '30', 'كشاف إضاءة LED بقوة 200 واط IP65', 'SL-LED-200W'],
        ['', '', '(وحدتان معلقتان — ستصلان خلال 5 أيام)', ''],
      ], ...rtl },
    { id: id('pkg-info'), type: 'richtext', x: 40, y: 446, width: 515, height: 36,
      htmlContent: '<div style="text-align:right; direction:rtl"><p><strong>عدد الطرود:</strong> 4 من 4 &nbsp;&nbsp;|&nbsp;&nbsp; <strong>الوزن الإجمالي:</strong> 284 كجم &nbsp;&nbsp;|&nbsp;&nbsp; <strong>شركة الشحن:</strong> سويفت إكسبرس &nbsp;&nbsp;|&nbsp;&nbsp; <strong>رقم التتبع:</strong> 1Z999AA10123456784</p></div>',
      ...rtl },
    { id: id('note'), type: 'richtext', x: 40, y: 494, width: 515, height: 36,
      htmlContent: '<div style="text-align:right; direction:rtl"><p style="font-size:8px"><strong>ملاحظة:</strong> لا تظهر الأسعار في هذا المستند. للاطلاع على الفاتورة، يُرجى الرجوع إلى INV-2026-0892. يُرجى فحص جميع الأصناف عند الاستلام والإبلاغ عن أي تناقضات خلال 48 ساعة إلى returns@supplylink.com.</p></div>',
      ...rtl },
    { id: id('ft-line'), type: 'rect', x: 0, y: 780, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 790, width: 595, height: 14,
      content: 'شركة سبلاي لينك للتوزيع المحدودة  ·  طريق التجارة 45، الرياض  ·  +966 11 555 0200  ·  supplylink.com',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' }, ...rtl },
  ];
}

function buildDeliveryNote(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 72,
      style: { backgroundColor: '#1e293b', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 16, width: 350, height: 22,
      content: 'Delivery Note', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('dn-no'), type: 'text', x: 40, y: 40, width: 350, height: 14,
      content: 'DN-2026-04821  ·  19 May 2026', style: { fontSize: 9, color: '#94a3b8' } },
    { id: id('driver-bg'), type: 'rect', x: 300, y: 10, width: 255, height: 52,
      style: { backgroundColor: '#334155', borderWidth: 0, borderRadius: 4 } },
    { id: id('driver-l'), type: 'text', x: 312, y: 18, width: 231, height: 14,
      content: 'DRIVER INFORMATION', style: { fontSize: 7.5, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('driver-name'), type: 'text', x: 312, y: 34, width: 231, height: 16,
      content: 'James Okafor  ·  Plate: M1 2AB', style: { fontSize: 10, color: '#f1f5f9', fontWeight: 'bold' } },
    { id: id('deliver-to-bg'), type: 'rect', x: 40, y: 92, width: 250, height: 80,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4 } },
    { id: id('deliver-to-l'), type: 'text', x: 52, y: 100, width: 226, height: 14,
      content: 'DELIVER TO:', style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('deliver-to-name'), type: 'text', x: 52, y: 116, width: 226, height: 18,
      content: 'BuildRight Construction Ltd.', style: { fontSize: 12, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('deliver-to-addr'), type: 'richtext', x: 52, y: 136, width: 226, height: 32,
      htmlContent: '<p style="font-size:8.5px">12 Builder\'s Row, Dublin 2, Ireland<br>Attn: Michael O\'Brien · Tel: +353 1 555 0100</p>' },
    { id: id('tbl'), type: 'table', x: 40, y: 192, width: 515, height: 202,
      style: { rows: 6, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e293b', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [80, 265, 85, 85], columnAlignments: ['center', 'left', 'center', 'center'],
      cellData: [
        ['SKU', 'DESCRIPTION', 'QTY DELIVERED', 'CONDITION'],
        ['SL-SHV-2000', 'Heavy-duty shelving unit', '20', 'Good ✓'],
        ['SL-CAB-LK', 'Steel storage cabinet', '10', 'Good ✓'],
        ['SL-PRK-STR', 'Pallet racking starter bay', '5', 'Good ✓'],
        ['SL-WBN-1800', 'Industrial workbench', '8', 'Good ✓'],
        ['SL-LED-200W', 'LED floodlight 200W', '28', 'Good ✓'],
      ] },
    { id: id('sig-l'), type: 'text', x: 40, y: 412, width: 515, height: 14,
      content: 'RECIPIENT ACKNOWLEDGEMENT', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('sig-note'), type: 'text', x: 40, y: 430, width: 515, height: 14,
      content: 'By signing below, I confirm that the above goods have been received in the stated condition.',
      style: { fontSize: 8, color: '#64748b' } },
    { id: id('rec-sig'), type: 'signature', x: 40, y: 452, width: 280, height: 72,
      signatureLabel: 'Recipient Signature' },
    { id: id('f-rec-name'), type: 'field', x: 40, y: 536, width: 248, height: 52,
      fieldLabel: 'Recipient Name (print)', fieldName: 'recipient_name', required: true },
    { id: id('f-del-time'), type: 'field', x: 307, y: 536, width: 248, height: 52,
      fieldLabel: 'Delivery Date & Time', fieldName: 'delivery_datetime', required: true },
    { id: id('driver-sig'), type: 'signature', x: 307, y: 452, width: 248, height: 72,
      signatureLabel: 'Driver Signature' },
  ];
}

function buildCustomsInvoice(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 72,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 16, width: 515, height: 22,
      content: 'International Customs Invoice', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sub'), type: 'text', x: 40, y: 42, width: 515, height: 14,
      content: 'For Customs Declaration Purposes Only  ·  CI-2026-00142', style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'center' } },
    { id: id('exp-bg'), type: 'rect', x: 40, y: 92, width: 250, height: 96,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4 } },
    { id: id('exp-l'), type: 'text', x: 52, y: 100, width: 226, height: 14,
      content: 'EXPORTER / SELLER', style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('exp-name'), type: 'text', x: 52, y: 116, width: 226, height: 18,
      content: 'SupplyLink Distribution Ltd.', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('exp-addr'), type: 'richtext', x: 52, y: 136, width: 226, height: 48,
      htmlContent: '<p style="font-size:8px">45 Trade Park, Manchester M1 2AB, United Kingdom<br>EORI: GB123456789000<br>VAT: GB123456789</p>' },
    { id: id('imp-bg'), type: 'rect', x: 305, y: 92, width: 250, height: 96,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4 } },
    { id: id('imp-l'), type: 'text', x: 317, y: 100, width: 226, height: 14,
      content: 'IMPORTER / BUYER', style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('imp-name'), type: 'text', x: 317, y: 116, width: 226, height: 18,
      content: 'BuildRight Construction Ltd.', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('imp-addr'), type: 'richtext', x: 317, y: 136, width: 226, height: 48,
      htmlContent: '<p style="font-size:8px">12 Builder\'s Row, Dublin 2, Ireland<br>EORI: IE1234567AB<br>VAT: IE1234567B</p>' },
    { id: id('ship-info'), type: 'richtext', x: 40, y: 204, width: 515, height: 28,
      htmlContent: '<p><strong>Incoterms:</strong> DAP Dublin  &nbsp;|&nbsp;  <strong>Country of Export:</strong> United Kingdom  &nbsp;|&nbsp;  <strong>Country of Origin:</strong> United Kingdom  &nbsp;|&nbsp;  <strong>Currency:</strong> EUR</p>' },
    { id: id('tbl'), type: 'table', x: 40, y: 244, width: 515, height: 212,
      style: { rows: 6, columns: 6, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 7 },
      headerRow: true, headerBgColor: '#0f172a',
      columnWidths: [90, 160, 65, 60, 70, 70], columnAlignments: ['center', 'left', 'center', 'right', 'right', 'right'],
      cellData: [
        ['HS CODE', 'DESCRIPTION', 'COUNTRY\nORIGIN', 'QTY', 'UNIT VALUE', 'TOTAL VALUE'],
        ['9403.20', 'Metal shelving units, heavy duty', 'GB', '20', '€185.00', '€3,700.00'],
        ['9403.20', 'Steel storage cabinets, lockable', 'GB', '10', '€320.00', '€3,200.00'],
        ['9403.20', 'Pallet racking, starter bays', 'GB', '5', '€640.00', '€3,200.00'],
        ['9403.20', 'Industrial workbenches, 1800mm', 'GB', '8', '€450.00', '€3,600.00'],
        ['8539.50', 'LED floodlights, 200W IP65', 'GB', '28', '€72.00', '€2,016.00'],
      ] },
    { id: id('totals-bg'), type: 'rect', x: 390, y: 464, width: 165, height: 52,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4 } },
    { id: id('declared-l'), type: 'text', x: 400, y: 472, width: 145, height: 14,
      content: 'DECLARED VALUE:', style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold' } },
    { id: id('declared-v'), type: 'text', x: 400, y: 488, width: 145, height: 20,
      content: '€15,716.00', style: { fontSize: 14, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('cert'), type: 'richtext', x: 40, y: 528, width: 515, height: 40,
      htmlContent: '<p style="font-size:8px">I/We hereby certify that the information on this invoice is true and correct and that the contents and value of this shipment are as stated above. This shipment does not contain any dangerous goods.</p>' },
    { id: id('exp-sig'), type: 'signature', x: 40, y: 578, width: 248, height: 64,
      signatureLabel: 'Authorised Exporter Signature' },
    { id: id('f-sig-date'), type: 'field', x: 307, y: 598, width: 248, height: 52,
      fieldLabel: 'Date', fieldName: 'signature_date', required: true },
  ];
}

function buildProofOfDelivery(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 72,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 16, width: 515, height: 22,
      content: 'Proof of Delivery (POD)', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sub'), type: 'text', x: 40, y: 42, width: 515, height: 14,
      content: 'POD-2026-04821  ·  Legal document — retain for 7 years', style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'center' } },
    { id: id('info-tbl'), type: 'table', x: 40, y: 92, width: 515, height: 112,
      style: { rows: 4, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: false, zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [115, 145, 115, 140], columnAlignments: ['left', 'left', 'left', 'left'],
      cellData: [
        ['Order No.:', 'ORD-2026-08421', 'Carrier:', 'Swift Express Ltd.'],
        ['Delivery Address:', '12 Builder\'s Row, Dublin 2', 'Vehicle Plate:', 'M1 2AB SE'],
        ['Driver Name:', 'James Okafor', 'Route Code:', 'IE-DUB-002'],
        ['Delivery Date:', '19 May 2026', 'Delivery Time:', '14:32 local'],
      ] },
    { id: id('items-l'), type: 'text', x: 40, y: 222, width: 515, height: 14,
      content: 'ITEMS DELIVERED', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('items-div'), type: 'rect', x: 40, y: 238, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('tbl-items'), type: 'table', x: 40, y: 246, width: 515, height: 152,
      style: { rows: 5, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e293b',
      columnWidths: [80, 275, 160], columnAlignments: ['center', 'left', 'center'],
      cellData: [
        ['SKU', 'DESCRIPTION', 'QTY / CONDITION'],
        ['SL-SHV-2000', 'Heavy-duty shelving unit 2000×1000mm', '20 / Good'],
        ['SL-CAB-LK', 'Steel storage cabinet, lockable', '10 / Good'],
        ['SL-WBN-1800', 'Industrial workbench 1800mm', '8 / Good'],
        ['SL-LED-200W', 'LED floodlight 200W IP65', '28 / Good'],
      ] },
    { id: id('gps-bg'), type: 'rect', x: 40, y: 416, width: 515, height: 36,
      style: { backgroundColor: '#f0f9ff', borderWidth: 1, borderColor: '#bae6fd', borderRadius: 4 } },
    { id: id('gps-t'), type: 'richtext', x: 52, y: 424, width: 491, height: 20,
      htmlContent: '<p><strong>GPS Coordinates at Delivery:</strong> 53.3331° N, 6.2489° W &nbsp;|&nbsp; <strong>Timestamp:</strong> 2026-05-19T14:32:07Z &nbsp;|&nbsp; <strong>Accuracy:</strong> ±5m</p>' },
    { id: id('rec-sig'), type: 'signature', x: 40, y: 468, width: 300, height: 80,
      signatureLabel: 'Recipient Signature' },
    { id: id('f-rec-name'), type: 'field', x: 40, y: 560, width: 248, height: 52,
      fieldLabel: 'Recipient Name (print clearly)', fieldName: 'recipient_name', required: true },
    { id: id('f-rec-date'), type: 'field', x: 307, y: 560, width: 248, height: 52,
      fieldLabel: 'Date & Time of Signature', fieldName: 'signature_datetime', required: true },
    { id: id('driver-sig'), type: 'signature', x: 355, y: 468, width: 200, height: 80,
      signatureLabel: 'Driver Confirmation' },
    { id: id('bc-track'), type: 'barcode', x: 147, y: 624, width: 300, height: 36,
      barcodeValue: '1Z999AA10123456784' },
    { id: id('track-l'), type: 'text', x: 40, y: 664, width: 515, height: 14,
      content: 'Tracking: 1Z999AA10123456784', style: { fontSize: 8.5, color: '#64748b', textAlign: 'center' } },
  ];
}

// ═══════════════════════════════════════════════════════════════
// MEETING AGENDA / MINUTES (Section 15)
// ═══════════════════════════════════════════════════════════════

function buildSimpleAgenda(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 72,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 14, width: 515, height: 24,
      content: 'Meeting Agenda', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('meeting-name'), type: 'text', x: 40, y: 42, width: 515, height: 16,
      content: 'Q2 2026 Planning Session — Product & Engineering', style: { fontSize: 10, color: '#93c5fd', textAlign: 'center' } },
    { id: id('meta-tbl'), type: 'table', x: 40, y: 92, width: 515, height: 82,
      style: { rows: 3, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: false, zebraEnabled: true, zebraColor: '#f0f9ff',
      columnWidths: [80, 175, 80, 180], columnAlignments: ['left', 'left', 'left', 'left'],
      cellData: [
        ['Date:', '19 May 2026', 'Location:', 'Board Room 3, Floor 4'],
        ['Time:', '10:00 – 12:00', 'Facilitator:', 'Sarah Chen'],
        ['Duration:', '2 hours', 'Note-taker:', 'Marcus Liu'],
      ] },
    { id: id('att-l'), type: 'text', x: 40, y: 192, width: 515, height: 14,
      content: 'ATTENDEES', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('att-div'), type: 'rect', x: 40, y: 208, width: 515, height: 1,
      style: { backgroundColor: '#bfdbfe', borderWidth: 0 } },
    { id: id('att-t'), type: 'richtext', x: 40, y: 216, width: 515, height: 36,
      htmlContent: '<p>Sarah Chen (Chair) · Marcus Liu · Priya Kapoor · James Okafor · Rachel Kim · Lucas Ferreira · Ana Molina<br><em>Apologies:</em> Thomas Bauer (holiday)</p>' },
    { id: id('agenda-l'), type: 'text', x: 40, y: 268, width: 515, height: 14,
      content: 'AGENDA ITEMS', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('agenda-div'), type: 'rect', x: 40, y: 284, width: 515, height: 1,
      style: { backgroundColor: '#bfdbfe', borderWidth: 0 } },
    { id: id('tbl-agenda'), type: 'table', x: 40, y: 292, width: 515, height: 302,
      style: { rows: 9, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e3a5f', zebraEnabled: true, zebraColor: '#f0f9ff',
      columnWidths: [40, 270, 80, 125], columnAlignments: ['center', 'left', 'center', 'left'],
      cellData: [
        ['#', 'AGENDA ITEM', 'DURATION', 'LED BY'],
        ['1', 'Welcome & introductions', '5 min', 'Sarah Chen'],
        ['2', 'Review of Q1 2026 OKR outcomes', '20 min', 'Marcus Liu'],
        ['3', 'Q2 2026 product roadmap review', '25 min', 'Priya Kapoor'],
        ['4', 'Engineering capacity planning', '20 min', 'James Okafor'],
        ['5', 'Design system updates', '15 min', 'Ana Molina'],
        ['6', 'Risk & dependencies review', '10 min', 'Sarah Chen'],
        ['7', 'Any Other Business (AOB)', '15 min', 'All'],
        ['8', 'Summary & action items', '10 min', 'Sarah Chen'],
      ] },
    { id: id('pre-l'), type: 'text', x: 40, y: 612, width: 515, height: 14,
      content: 'PRE-READING', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('pre-div'), type: 'rect', x: 40, y: 628, width: 515, height: 1,
      style: { backgroundColor: '#bfdbfe', borderWidth: 0 } },
    { id: id('pre-t'), type: 'richtext', x: 40, y: 636, width: 515, height: 36,
      htmlContent: '<p>Attendees are requested to review the Q1 OKR tracker (link in calendar invite) and the draft Q2 roadmap slides ahead of the meeting.</p>' },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 810, width: 595, height: 14,
      content: 'Meeting Agenda  ·  Q2 Planning Session  ·  19 May 2026  ·  Circulated by: Sarah Chen',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Meeting Agenda — mirrored from buildSimpleAgenda. Every element
// already spans the full symmetric page width, so nothing needs x
// repositioning — the mirroring here is entirely about reversing each
// table's column order (whole rows reversed, so scanning strictly right-
// to-left reproduces the original left-to-right reading order) and right-
// aligning text that was previously left-aligned by default.
// ─────────────────────────────────────────────────────────────
function buildMeetingArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 72,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 14, width: 515, height: 24,
      content: 'جدول أعمال الاجتماع', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
    { id: id('meeting-name'), type: 'text', x: 40, y: 42, width: 515, height: 16,
      content: 'جلسة تخطيط الربع الثاني 2026 — المنتج والهندسة', style: { fontSize: 10, color: '#93c5fd', textAlign: 'center' }, ...rtl },
    { id: id('meta-tbl'), type: 'table', x: 40, y: 92, width: 515, height: 82,
      style: { rows: 3, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: false, zebraEnabled: true, zebraColor: '#f0f9ff',
      columnWidths: [180, 80, 175, 80], columnAlignments: ['right', 'right', 'right', 'right'],
      cellData: [
        ['قاعة الاجتماعات 3، الطابق 4', 'الموقع:', '19 مايو 2026', 'التاريخ:'],
        ['سارة الشهري', 'الميسر:', '10:00 – 12:00', 'الوقت:'],
        ['ماجد العتيبي', 'مدوّن الملاحظات:', 'ساعتان', 'المدة:'],
      ], ...rtl },
    { id: id('att-l'), type: 'text', x: 40, y: 192, width: 515, height: 14,
      content: 'الحضور', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('att-div'), type: 'rect', x: 40, y: 208, width: 515, height: 1,
      style: { backgroundColor: '#bfdbfe', borderWidth: 0 } },
    { id: id('att-t'), type: 'richtext', x: 40, y: 216, width: 515, height: 36,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>سارة الشهري (رئيسة الاجتماع) · ماجد العتيبي · بريا كابور · جيمس أوكافور · راشيل كيم · لوكاس فيريرا · آنا مولينا<br><em>اعتذار عن الحضور:</em> توماس باور (إجازة)</p></div>',
      ...rtl },
    { id: id('agenda-l'), type: 'text', x: 40, y: 268, width: 515, height: 14,
      content: 'بنود جدول الأعمال', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('agenda-div'), type: 'rect', x: 40, y: 284, width: 515, height: 1,
      style: { backgroundColor: '#bfdbfe', borderWidth: 0 } },
    { id: id('tbl-agenda'), type: 'table', x: 40, y: 292, width: 515, height: 302,
      style: { rows: 9, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e3a5f', zebraEnabled: true, zebraColor: '#f0f9ff',
      columnWidths: [125, 80, 270, 40], columnAlignments: ['right', 'center', 'right', 'center'],
      cellData: [
        ['بواسطة', 'المدة', 'بند جدول الأعمال', '#'],
        ['سارة الشهري', '5 دقائق', 'الترحيب والتعريف بالحضور', '1'],
        ['ماجد العتيبي', '20 دقيقة', 'مراجعة نتائج مؤشرات الأداء للربع الأول 2026', '2'],
        ['بريا كابور', '25 دقيقة', 'مراجعة خارطة طريق المنتج للربع الثاني 2026', '3'],
        ['جيمس أوكافور', '20 دقيقة', 'تخطيط الطاقة الهندسية', '4'],
        ['آنا مولينا', '15 دقيقة', 'تحديثات نظام التصميم', '5'],
        ['سارة الشهري', '10 دقائق', 'مراجعة المخاطر والتبعيات', '6'],
        ['الجميع', '15 دقيقة', 'مواضيع أخرى', '7'],
        ['سارة الشهري', '10 دقائق', 'الملخص وبنود العمل', '8'],
      ], ...rtl },
    { id: id('pre-l'), type: 'text', x: 40, y: 612, width: 515, height: 14,
      content: 'القراءة المسبقة', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('pre-div'), type: 'rect', x: 40, y: 628, width: 515, height: 1,
      style: { backgroundColor: '#bfdbfe', borderWidth: 0 } },
    { id: id('pre-t'), type: 'richtext', x: 40, y: 636, width: 515, height: 36,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>يُرجى من الحضور مراجعة متتبع مؤشرات الأداء للربع الأول (الرابط في دعوة التقويم) وشرائح خارطة طريق الربع الثاني المسودة قبل الاجتماع.</p></div>',
      ...rtl },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 810, width: 595, height: 14,
      content: 'جدول أعمال الاجتماع  ·  جلسة تخطيط الربع الثاني  ·  19 مايو 2026  ·  التوزيع: سارة الشهري',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' }, ...rtl },
  ];
}

function buildFormalMinutes(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 64,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 14, width: 515, height: 22,
      content: 'Meeting Minutes', style: { fontSize: 17, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('meeting-name'), type: 'text', x: 40, y: 40, width: 515, height: 14,
      content: 'Q2 2026 Planning Session — Confirmed minutes', style: { fontSize: 9, color: '#94a3b8', textAlign: 'center' } },
    { id: id('meta-tbl'), type: 'table', x: 40, y: 84, width: 515, height: 82,
      style: { rows: 3, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: false, zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [80, 175, 80, 180], columnAlignments: ['left', 'left', 'left', 'left'],
      cellData: [
        ['Date:', '19 May 2026', 'Location:', 'Board Room 3, Floor 4'],
        ['Time:', '10:00 – 12:00', 'Chair:', 'Sarah Chen'],
        ['Minutes by:', 'Marcus Liu', 'Approved by:', 'Sarah Chen'],
      ] },
    { id: id('att-l'), type: 'text', x: 40, y: 184, width: 515, height: 14,
      content: 'ATTENDEES', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('att-div'), type: 'rect', x: 40, y: 200, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('att-t'), type: 'richtext', x: 40, y: 208, width: 515, height: 28,
      htmlContent: '<p><strong>Present:</strong> Sarah Chen · Marcus Liu · Priya Kapoor · James Okafor · Rachel Kim · Lucas Ferreira · Ana Molina  &nbsp;|&nbsp;  <strong>Apologies:</strong> Thomas Bauer</p>' },
    { id: id('items-l'), type: 'text', x: 40, y: 254, width: 515, height: 14,
      content: 'ITEMS DISCUSSED', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('items-div'), type: 'rect', x: 40, y: 270, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('item1'), type: 'richtext', x: 40, y: 278, width: 515, height: 52,
      htmlContent: '<p><strong>1. Q1 OKR Review</strong> (led by Marcus Liu)</p><p>OKRs were reviewed. Revenue target was exceeded (112% of goal). Engineering velocity was slightly below target at 91%. Root cause identified as delayed onboarding of 3 new engineers. No corrective action required — Q2 ramp expected to recover velocity.</p>' },
    { id: id('item2'), type: 'richtext', x: 40, y: 336, width: 515, height: 52,
      htmlContent: '<p><strong>2. Q2 Roadmap</strong> (led by Priya Kapoor)</p><p>Q2 roadmap was presented and approved with minor amendments. The AI search feature was deprioritised from Q2 to Q3 due to engineering capacity constraints. Mobile checkout v2 remains the top priority for Q2.</p>' },
    { id: id('dec-l'), type: 'text', x: 40, y: 406, width: 515, height: 14,
      content: 'DECISIONS RECORDED', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('dec-div'), type: 'rect', x: 40, y: 422, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('dec-t'), type: 'richtext', x: 40, y: 430, width: 515, height: 44,
      htmlContent: '<p>• AI search feature moved to Q3 2026 backlog. Decision: unanimous.<br>• Mobile checkout v2 confirmed as #1 Q2 priority. Decision: unanimous.<br>• Engineering hiring target increased by 2 FTE for H2. Decision: unanimous.</p>' },
    { id: id('actions-l'), type: 'text', x: 40, y: 492, width: 515, height: 14,
      content: 'ACTION TABLE', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('actions-div'), type: 'rect', x: 40, y: 508, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('tbl-actions'), type: 'table', x: 40, y: 516, width: 515, height: 132,
      style: { rows: 5, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#0f172a', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [220, 100, 100, 95], columnAlignments: ['left', 'left', 'center', 'center'],
      cellData: [
        ['ACTION', 'OWNER', 'DUE DATE', 'STATUS'],
        ['Update Q2 roadmap with AI feature removal', 'Priya Kapoor', '22 May', '⬜ Pending'],
        ['Draft JD for 2 additional engineers', 'Rachel Kim', '26 May', '⬜ Pending'],
        ['Share updated roadmap with all stakeholders', 'Marcus Liu', '23 May', '⬜ Pending'],
        ['Book next monthly planning session', 'Ana Molina', '24 May', '⬜ Pending'],
      ] },
    { id: id('next-l'), type: 'text', x: 40, y: 666, width: 515, height: 14,
      content: 'NEXT MEETING', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('next-div'), type: 'rect', x: 40, y: 682, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('next-t'), type: 'text', x: 40, y: 690, width: 515, height: 14,
      content: 'Monthly Planning — 23 June 2026, 10:00–12:00, Board Room 3',
      style: { fontSize: 9, color: '#475569' } },
    { id: id('sec-sig'), type: 'signature', x: 40, y: 724, width: 248, height: 60,
      signatureLabel: 'Minutes Secretary' },
    { id: id('chair-sig'), type: 'signature', x: 307, y: 724, width: 248, height: 60,
      signatureLabel: 'Chair Approval' },
  ];
}

function buildKickoffAgenda(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 80,
      style: { backgroundColor: '#1e293b', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 14, width: 515, height: 24,
      content: 'Project Kick-off Agenda', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('proj-name'), type: 'text', x: 40, y: 42, width: 515, height: 16,
      content: 'Project Orion  ·  Code: PRJ-2026-007  ·  19 May 2026', style: { fontSize: 10, color: '#94a3b8', textAlign: 'center' } },
    { id: id('meta-tbl'), type: 'table', x: 40, y: 100, width: 515, height: 66,
      style: { rows: 2, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: false, zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [80, 175, 80, 180], columnAlignments: ['left', 'left', 'left', 'left'],
      cellData: [
        ['Date:', '19 May 2026, 09:00–13:00', 'PM:', 'Sarah Chen'],
        ['Location:', 'Innovation Hub, Floor 6', 'Sponsor:', 'David Harris, CTO'],
      ] },
    { id: id('stake-l'), type: 'text', x: 40, y: 184, width: 515, height: 14,
      content: 'STAKEHOLDER INTRODUCTIONS', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('stake-div'), type: 'rect', x: 40, y: 200, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('tbl-stake'), type: 'table', x: 40, y: 208, width: 515, height: 132,
      style: { rows: 5, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 7 },
      headerRow: true, headerBgColor: '#1e293b',
      columnWidths: [140, 140, 115, 120], columnAlignments: ['left', 'left', 'left', 'left'],
      cellData: [
        ['NAME', 'ROLE', 'TEAM', 'RESPONSIBILITY'],
        ['David Harris', 'Executive Sponsor', 'Leadership', 'Strategic decisions'],
        ['Sarah Chen', 'Project Manager', 'PMO', 'Delivery & reporting'],
        ['Priya Kapoor', 'Product Owner', 'Product', 'Requirements & backlog'],
        ['James Okafor', 'Tech Lead', 'Engineering', 'Architecture & build'],
      ] },
    { id: id('scope-l'), type: 'text', x: 40, y: 358, width: 515, height: 14,
      content: 'SCOPE OVERVIEW', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('scope-div'), type: 'rect', x: 40, y: 374, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('scope-t'), type: 'richtext', x: 40, y: 382, width: 515, height: 44,
      htmlContent: '<p>Project Orion will deliver a cloud-native logistics platform replacing 3 legacy systems. In scope: fleet tracking, route optimisation, unified ops dashboard, ERP integration. Out of scope: mobile consumer app, third-party billing integrations (Phase 2).</p>' },
    { id: id('raci-l'), type: 'text', x: 40, y: 444, width: 515, height: 14,
      content: 'RACI MATRIX (KEY DELIVERABLES)', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('raci-div'), type: 'rect', x: 40, y: 460, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('tbl-raci'), type: 'table', x: 40, y: 468, width: 515, height: 132,
      style: { rows: 5, columns: 6, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 7 },
      headerRow: true, headerBgColor: '#334155',
      columnWidths: [165, 70, 70, 70, 70, 70], columnAlignments: ['left', 'center', 'center', 'center', 'center', 'center'],
      cellData: [
        ['DELIVERABLE', 'Sponsor', 'PM', 'PO', 'Tech Lead', 'QA'],
        ['Requirements & Backlog', 'I', 'C', 'R', 'C', 'I'],
        ['Technical Architecture', 'I', 'C', 'I', 'R', 'C'],
        ['UAT Sign-off', 'A', 'R', 'C', 'C', 'R'],
        ['Go-Live Approval', 'A', 'R', 'C', 'C', 'I'],
      ] },
    { id: id('next-l'), type: 'text', x: 40, y: 618, width: 515, height: 14,
      content: 'NEXT STEPS', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('next-div'), type: 'rect', x: 40, y: 634, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('tbl-next'), type: 'table', x: 40, y: 642, width: 515, height: 112,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e293b',
      columnWidths: [250, 130, 135], columnAlignments: ['left', 'left', 'center'],
      cellData: [
        ['ACTION', 'OWNER', 'DUE DATE'],
        ['Distribute kick-off notes to all stakeholders', 'Sarah Chen', '20 May 2026'],
        ['Set up project tracking in Jira', 'James Okafor', '21 May 2026'],
        ['Schedule weekly stand-up cadence', 'Sarah Chen', '20 May 2026'],
      ] },
  ];
}

function buildStandupLog(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr'), type: 'rect', x: 0, y: 0, width: 595, height: 64,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 40, y: 14, width: 515, height: 22,
      content: 'Daily Stand-up Log', style: { fontSize: 17, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('meta'), type: 'text', x: 40, y: 40, width: 515, height: 14,
      content: 'Team: Project Orion Engineering  ·  Date: 19 May 2026  ·  Duration: 15 min  ·  Facilitator: James Okafor',
      style: { fontSize: 8.5, color: '#94a3b8', textAlign: 'center' } },
    { id: id('tbl'), type: 'table', x: 40, y: 84, width: 515, height: 512,
      style: { rows: 8, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#0f172a', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [110, 155, 155, 95], columnAlignments: ['left', 'left', 'left', 'left'],
      cellData: [
        ['TEAM MEMBER', 'YESTERDAY', 'TODAY', 'BLOCKERS'],
        ['Priya Kapoor', 'Finalised Q2 roadmap slides; sent for review', 'Review feedback session with Sarah; update backlog', 'None'],
        ['James Okafor', 'Completed API auth module code review', 'Start fleet tracking WebSocket implementation', 'Needs AWS IAM role access — raising ticket'],
        ['Lucas Ferreira', 'Merged dashboard front-end PR; reviewed by 2 peers', 'Fix reported UI bug on filter panel; write unit tests', 'None'],
        ['Ana Molina', 'Completed design system token documentation', 'Handoff component specs to dev team; start mobile wireframes', 'None'],
        ['Rachel Kim', 'Conducted 3 user interviews for checkout flow', 'Synthesise interview insights; share summary by EOD', 'None'],
        ['Connor Walsh', 'Fixed database migration script issue', 'Write integration tests for route optimisation module', 'Waiting on updated spec from PO'],
        ['', '', '', ''],
      ] },
    { id: id('blockers-l'), type: 'text', x: 40, y: 614, width: 515, height: 14,
      content: 'BLOCKER ACTIONS', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('blockers-div'), type: 'rect', x: 40, y: 630, width: 515, height: 1,
      style: { backgroundColor: '#fecaca', borderWidth: 0 } },
    { id: id('tbl-blockers'), type: 'table', x: 40, y: 638, width: 515, height: 82,
      style: { rows: 3, columns: 4, borderWidth: 1, borderColor: '#fecaca', cellPadding: 8 },
      headerRow: true, headerBgColor: '#7f1d1d',
      columnWidths: [120, 195, 100, 100], columnAlignments: ['left', 'left', 'left', 'center'],
      cellData: [
        ['BLOCKER', 'ACTION', 'OWNER', 'DUE'],
        ['AWS IAM role missing', 'Raise ticket to DevOps; escalate if not resolved by EOD', 'James Okafor', 'Today'],
        ['PO spec outstanding', 'Priya to send updated route spec to Connor', 'Priya Kapoor', 'By 12:00'],
      ] },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 810, width: 595, height: 14,
      content: 'Daily Stand-up Log  ·  Project Orion  ·  19 May 2026  ·  Facilitator: James Okafor',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}


// ═══════════════════════════════════════════════════════════════
// MULTI-LANGUAGE LETTERHEAD
// ═══════════════════════════════════════════════════════════════

function buildMultilangLetterhead(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hd-left'), type: 'rect', x: 0, y: 0, width: 297, height: 80,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('hd-right'), type: 'rect', x: 298, y: 0, width: 297, height: 80,
      style: { backgroundColor: '#c8a84b', borderWidth: 0 } },
    { id: id('co-ltr'), type: 'text', x: 20, y: 20, width: 257, height: 24,
      content: 'Global Corp International', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('co-rtl'), type: 'text', x: 318, y: 20, width: 257, height: 24,
      content: 'شركة جلوبال كورب الدولية', style: { fontSize: 14, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('tag-ltr'), type: 'text', x: 20, y: 48, width: 257, height: 16,
      content: 'Excellence in Every Language', style: { fontSize: 9, color: '#a0b4c8' } },
    { id: id('tag-rtl'), type: 'text', x: 318, y: 48, width: 257, height: 16,
      content: 'التميز في كل لغة', style: { fontSize: 9, color: '#1e3a5f', textAlign: 'right' } },
    { id: id('div-v'), type: 'rect', x: 295, y: 0, width: 3, height: 80,
      style: { backgroundColor: '#ffffff', borderWidth: 0 } },
    { id: id('date-lbl'), type: 'text', x: 40, y: 108, width: 200, height: 14,
      content: 'Date / التاريخ:', style: { fontSize: 9, color: '#64748b', fontWeight: 'bold' } },
    { id: id('date-val'), type: 'text', x: 240, y: 108, width: 315, height: 14,
      content: '19 May 2026 / ١٩ مايو ٢٠٢٦', style: { fontSize: 9, color: '#374151' } },
    { id: id('ref-lbl'), type: 'text', x: 40, y: 126, width: 200, height: 14,
      content: 'Reference / المرجع:', style: { fontSize: 9, color: '#64748b', fontWeight: 'bold' } },
    { id: id('ref-val'), type: 'text', x: 240, y: 126, width: 315, height: 14,
      content: 'GCI-2026-0042', style: { fontSize: 9, color: '#374151' } },
    { id: id('to-lbl'), type: 'text', x: 40, y: 158, width: 200, height: 14,
      content: 'To / إلى:', style: { fontSize: 9, color: '#64748b', fontWeight: 'bold' } },
    { id: id('to-val'), type: 'richtext', x: 240, y: 152, width: 315, height: 52,
      htmlContent: '<p><strong>Mr. Ahmed Al-Rashid / السيد أحمد الراشد</strong><br/>Director of Operations / مدير العمليات<br/>Al-Rashid Trading Co. / شركة الراشد للتجارة</p>' },
    { id: id('div-h'), type: 'rect', x: 40, y: 218, width: 515, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('body-en'), type: 'richtext', x: 40, y: 232, width: 247, height: 380,
      htmlContent: '<p><strong>Dear Mr. Al-Rashid,</strong></p><p>We are pleased to confirm the terms of our partnership agreement as discussed during our meeting on 15 May 2026.</p><p>Please review the attached documents and return the signed copies at your earliest convenience.</p><p>Should you require any clarification, please do not hesitate to contact our international relations office.</p><p>Yours sincerely,</p>' },
    { id: id('div-v2'), type: 'rect', x: 295, y: 218, width: 1, height: 380,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('body-ar'), type: 'richtext', x: 305, y: 232, width: 250, height: 380,
      htmlContent: '<p><strong>عزيزي السيد الراشد،</strong></p><p>يسعدنا تأكيد شروط اتفاقية شراكتنا كما نوقش خلال اجتماعنا بتاريخ ١٥ مايو ٢٠٢٦.</p><p>يرجى مراجعة المستندات المرفقة وإعادة النسخ الموقعة في أقرب وقت ممكن.</p><p>إذا كنت بحاجة إلى أي توضيح، فلا تتردد في الاتصال بمكتب العلاقات الدولية لدينا.</p><p>مع خالص التقدير،</p>' },
    { id: id('sig-en'), type: 'signature', x: 40, y: 630, width: 220, height: 80,
      signatureLabel: 'Authorised Signature / التوقيع المعتمد' },
    { id: id('ft-left'), type: 'rect', x: 0, y: 812, width: 297, height: 30,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('ft-right'), type: 'rect', x: 298, y: 812, width: 297, height: 30,
      style: { backgroundColor: '#c8a84b', borderWidth: 0 } },
    { id: id('ft-ltr'), type: 'text', x: 10, y: 820, width: 277, height: 12,
      content: 'www.globalcorp.com  |  +1 (555) 000-1234', style: { fontSize: 7, color: '#a0b4c8', textAlign: 'center' } },
    { id: id('ft-rtl'), type: 'text', x: 308, y: 820, width: 277, height: 12,
      content: 'info@globalcorp.com  |  P.O. Box 1234, Dubai, UAE', style: { fontSize: 7, color: '#1e3a5f', textAlign: 'center' } },
  ];
}

// ═══════════════════════════════════════════════════════════════
// ANNUAL BOARD REPORT
// ═══════════════════════════════════════════════════════════════

function buildAnnualBoardReport(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('cover-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 200,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('cover-accent'), type: 'rect', x: 0, y: 190, width: 595, height: 6,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('co'), type: 'text', x: 50, y: 40, width: 495, height: 18,
      content: 'ACME CORPORATION', style: { fontSize: 12, color: '#94a3b8', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('title'), type: 'text', x: 50, y: 70, width: 495, height: 48,
      content: 'Annual Board Report', style: { fontSize: 32, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('year'), type: 'text', x: 50, y: 130, width: 495, height: 28,
      content: 'Fiscal Year 2025', style: { fontSize: 18, color: '#f59e0b', textAlign: 'center' } },
    { id: id('toc-lbl'), type: 'text', x: 50, y: 220, width: 495, height: 16,
      content: 'TABLE OF CONTENTS', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('toc-div'), type: 'rect', x: 50, y: 238, width: 495, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('toc'), type: 'richtext', x: 50, y: 246, width: 495, height: 120,
      htmlContent: '<p>1. Chairman\'s Message ................... 3<br/>2. Financial Highlights ................. 5<br/>3. Business Review ..................... 8<br/>4. Corporate Governance ............... 12<br/>5. Risk Management ................... 15<br/>6. Financial Statements .............. 18<br/>7. Board of Directors ................. 22<br/>8. Appendices ........................ 25</p>' },
    { id: id('highlights-lbl'), type: 'text', x: 50, y: 386, width: 495, height: 16,
      content: 'KEY FINANCIAL HIGHLIGHTS', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('highlights-div'), type: 'rect', x: 50, y: 404, width: 495, height: 1,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('h-tbl'), type: 'table', x: 50, y: 412, width: 495, height: 96,
      style: { rows: 5, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#0f172a', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [200, 148, 147], columnAlignments: ['left', 'right', 'right'],
      cellData: [
        ['METRIC', 'FY 2025', 'FY 2024'],
        ['Total Revenue', '$142.8M', '$128.3M'],
        ['Net Profit', '$21.4M', '$17.6M'],
        ['EBITDA', '$38.2M', '$32.1M'],
        ['Earnings Per Share', '$2.84', '$2.34'],
      ] },
    { id: id('chair-lbl'), type: 'text', x: 50, y: 528, width: 495, height: 16,
      content: "CHAIRMAN'S MESSAGE", style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('chair-div'), type: 'rect', x: 50, y: 546, width: 495, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('chair-body'), type: 'richtext', x: 50, y: 554, width: 495, height: 130,
      htmlContent: '<p>Dear Shareholders,</p><p>It is with great pride that I present the Annual Board Report for Fiscal Year 2025. This year marked a significant milestone in our company\'s journey, with record revenue growth of 11.3% and a strengthened balance sheet that positions us well for the future.</p><p>Our diversified business strategy continued to deliver results, with all three business units contributing to growth. We also made substantial investments in technology and talent that will underpin our next phase of expansion.</p>' },
    { id: id('chair-sig'), type: 'signature', x: 50, y: 698, width: 220, height: 72,
      signatureLabel: 'Chairman of the Board' },
    { id: id('ft-line'), type: 'rect', x: 0, y: 800, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 810, width: 595, height: 14,
      content: 'ACME Corporation Annual Board Report FY2025  ·  Confidential  ·  Page 1',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'center' } },
  ];
}

// ═══════════════════════════════════════════════════════════════
// MULTILINGUAL CV
// ═══════════════════════════════════════════════════════════════

function buildMultilingualCv(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 90,
      style: { backgroundColor: '#1e40af', borderWidth: 0 } },
    { id: id('name-en'), type: 'text', x: 30, y: 18, width: 267, height: 28,
      content: 'María García López', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('title-en'), type: 'text', x: 30, y: 50, width: 267, height: 16,
      content: 'Senior Project Manager', style: { fontSize: 10, color: '#93c5fd' } },
    { id: id('div-v'), type: 'rect', x: 297, y: 10, width: 1, height: 70,
      style: { backgroundColor: '#3b82f6', borderWidth: 0 } },
    { id: id('name-es'), type: 'text', x: 310, y: 18, width: 255, height: 28,
      content: 'María García López', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('title-es'), type: 'text', x: 310, y: 50, width: 255, height: 16,
      content: 'Directora de Proyectos Senior', style: { fontSize: 10, color: '#93c5fd', textAlign: 'right' } },
    { id: id('lang-bar'), type: 'rect', x: 0, y: 90, width: 595, height: 24,
      style: { backgroundColor: '#1d4ed8', borderWidth: 0 } },
    { id: id('lang-lbl-en'), type: 'text', x: 20, y: 96, width: 100, height: 12,
      content: 'ENGLISH', style: { fontSize: 7.5, color: '#bfdbfe', fontWeight: 'bold' } },
    { id: id('lang-lbl-es'), type: 'text', x: 310, y: 96, width: 100, height: 12,
      content: 'ESPAÑOL', style: { fontSize: 7.5, color: '#bfdbfe', fontWeight: 'bold' } },
    { id: id('contact-en'), type: 'richtext', x: 20, y: 126, width: 257, height: 52,
      htmlContent: '<p style="font-size:8px">📧 maria.garcia@email.com | 📞 +34 600 123 456<br/>🌐 linkedin.com/in/mariagarcia | 📍 Barcelona, Spain<br/><strong>Languages:</strong> English (C2), Spanish (Native), French (B2)</p>' },
    { id: id('contact-es'), type: 'richtext', x: 318, y: 126, width: 257, height: 52,
      htmlContent: '<p style="font-size:8px">📧 maria.garcia@email.com | 📞 +34 600 123 456<br/>🌐 linkedin.com/in/mariagarcia | 📍 Barcelona, España<br/><strong>Idiomas:</strong> Inglés (C2), Español (Nativo), Francés (B2)</p>' },
    { id: id('div-v2'), type: 'rect', x: 297, y: 114, width: 1, height: 520,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('exp-lbl-en'), type: 'text', x: 20, y: 188, width: 257, height: 14,
      content: 'PROFESSIONAL EXPERIENCE', style: { fontSize: 8, color: '#1e40af', fontWeight: 'bold' } },
    { id: id('exp-div-en'), type: 'rect', x: 20, y: 204, width: 257, height: 1,
      style: { backgroundColor: '#1e40af', borderWidth: 0 } },
    { id: id('exp-en'), type: 'richtext', x: 20, y: 210, width: 257, height: 190,
      htmlContent: '<p><strong>Head of Project Delivery</strong><br/><em>TechCorp Global · 2021–Present</em></p><ul><li>Led cross-functional team of 18 across 5 countries</li><li>Delivered 12 enterprise projects on time and under budget</li><li>Reduced delivery cycle by 23% through process optimisation</li></ul><p><strong>Project Manager</strong><br/><em>Innovate Solutions · 2018–2021</em></p><ul><li>Managed portfolio of 8 concurrent digital transformation projects</li><li>Achieved 97% client satisfaction rating</li></ul>' },
    { id: id('exp-lbl-es'), type: 'text', x: 318, y: 188, width: 257, height: 14,
      content: 'EXPERIENCIA PROFESIONAL', style: { fontSize: 8, color: '#1e40af', fontWeight: 'bold' } },
    { id: id('exp-div-es'), type: 'rect', x: 318, y: 204, width: 257, height: 1,
      style: { backgroundColor: '#1e40af', borderWidth: 0 } },
    { id: id('exp-es'), type: 'richtext', x: 318, y: 210, width: 257, height: 190,
      htmlContent: '<p><strong>Directora de Entrega de Proyectos</strong><br/><em>TechCorp Global · 2021–Presente</em></p><ul><li>Lideré un equipo multifuncional de 18 personas en 5 países</li><li>Entregué 12 proyectos empresariales a tiempo y dentro del presupuesto</li><li>Reduje el ciclo de entrega en un 23% mediante optimización de procesos</li></ul><p><strong>Gerente de Proyectos</strong><br/><em>Innovate Solutions · 2018–2021</em></p><ul><li>Gestioné cartera de 8 proyectos de transformación digital simultáneos</li><li>Logré un índice de satisfacción del cliente del 97%</li></ul>' },
    { id: id('edu-lbl-en'), type: 'text', x: 20, y: 412, width: 257, height: 14,
      content: 'EDUCATION', style: { fontSize: 8, color: '#1e40af', fontWeight: 'bold' } },
    { id: id('edu-div-en'), type: 'rect', x: 20, y: 428, width: 257, height: 1,
      style: { backgroundColor: '#1e40af', borderWidth: 0 } },
    { id: id('edu-en'), type: 'richtext', x: 20, y: 434, width: 257, height: 80,
      htmlContent: '<p><strong>MBA, International Business</strong><br/><em>IESE Business School · 2016–2018</em></p><p><strong>BSc, Computer Science</strong><br/><em>Universidad Politécnica de Catalunya · 2012–2016</em></p>' },
    { id: id('edu-lbl-es'), type: 'text', x: 318, y: 412, width: 257, height: 14,
      content: 'EDUCACIÓN', style: { fontSize: 8, color: '#1e40af', fontWeight: 'bold' } },
    { id: id('edu-div-es'), type: 'rect', x: 318, y: 428, width: 257, height: 1,
      style: { backgroundColor: '#1e40af', borderWidth: 0 } },
    { id: id('edu-es'), type: 'richtext', x: 318, y: 434, width: 257, height: 80,
      htmlContent: '<p><strong>MBA, Negocios Internacionales</strong><br/><em>IESE Business School · 2016–2018</em></p><p><strong>Licenciatura en Ciencias de la Computación</strong><br/><em>Universidad Politécnica de Catalunya · 2012–2016</em></p>' },
    { id: id('cert-lbl-en'), type: 'text', x: 20, y: 526, width: 257, height: 14,
      content: 'CERTIFICATIONS', style: { fontSize: 8, color: '#1e40af', fontWeight: 'bold' } },
    { id: id('cert-en'), type: 'richtext', x: 20, y: 542, width: 257, height: 56,
      htmlContent: '<p>• PMP – Project Management Professional (PMI)<br/>• PRINCE2 Practitioner (AXELOS)<br/>• Certified Scrum Master (Scrum Alliance)<br/>• AWS Solutions Architect – Associate</p>' },
    { id: id('cert-lbl-es'), type: 'text', x: 318, y: 526, width: 257, height: 14,
      content: 'CERTIFICACIONES', style: { fontSize: 8, color: '#1e40af', fontWeight: 'bold' } },
    { id: id('cert-es'), type: 'richtext', x: 318, y: 542, width: 257, height: 56,
      htmlContent: '<p>• PMP – Project Management Professional (PMI)<br/>• PRINCE2 Practitioner (AXELOS)<br/>• Certified Scrum Master (Scrum Alliance)<br/>• AWS Solutions Architect – Asociado</p>' },
    { id: id('ft-bg'), type: 'rect', x: 0, y: 812, width: 595, height: 30,
      style: { backgroundColor: '#1e40af', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 820, width: 595, height: 14,
      content: 'Curriculum Vitae / Hoja de Vida  ·  María García López  ·  Confidential / Confidencial',
      style: { fontSize: 7.5, color: '#bfdbfe', textAlign: 'center' } },
  ];
}

// ═══════════════════════════════════════════════════════════════
// REMAINING PROPOSALS
// ═══════════════════════════════════════════════════════════════

function buildConstructionEstimate(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 70,
      style: { backgroundColor: '#78350f', borderWidth: 0 } },
    { id: id('co'), type: 'text', x: 30, y: 14, width: 350, height: 20,
      content: 'BuildRight Contractors Ltd.', style: { fontSize: 14, color: '#fef3c7', fontWeight: 'bold' } },
    { id: id('doc-type'), type: 'text', x: 30, y: 38, width: 350, height: 14,
      content: 'CONSTRUCTION ESTIMATE', style: { fontSize: 9, color: '#fcd34d', fontWeight: 'bold' } },
    { id: id('est-no'), type: 'text', x: 400, y: 18, width: 165, height: 14,
      content: 'EST-2026-0089', style: { fontSize: 10, color: '#fef3c7', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('date'), type: 'text', x: 400, y: 36, width: 165, height: 12,
      content: 'Valid Until: 19 Jun 2026', style: { fontSize: 8, color: '#fcd34d', textAlign: 'right' } },
    { id: id('project-lbl'), type: 'text', x: 30, y: 88, width: 200, height: 12,
      content: 'PROJECT:', style: { fontSize: 8, color: '#64748b', fontWeight: 'bold' } },
    { id: id('project-val'), type: 'richtext', x: 30, y: 102, width: 300, height: 56,
      htmlContent: '<p><strong>Residential Extension – 42 Oak Lane</strong><br/>Client: James & Helen Morrison<br/>Address: 42 Oak Lane, Bristol, BS8 2PQ<br/>Architect: Davidson Architectural Studio</p>' },
    { id: id('jobsite'), type: 'richtext', x: 350, y: 88, width: 215, height: 70,
      htmlContent: '<p><strong>Job Site Address:</strong><br/>42 Oak Lane<br/>Bristol, BS8 2PQ<br/>Site Contact: +44 7700 900321</p>' },
    { id: id('desc-lbl'), type: 'text', x: 30, y: 170, width: 495, height: 12,
      content: 'SCOPE OF WORKS', style: { fontSize: 8.5, color: '#78350f', fontWeight: 'bold' } },
    { id: id('desc-div'), type: 'rect', x: 30, y: 184, width: 535, height: 1,
      style: { backgroundColor: '#fcd34d', borderWidth: 0 } },
    { id: id('trade-tbl'), type: 'table', x: 30, y: 190, width: 535, height: 210,
      style: { rows: 9, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#78350f', zebraEnabled: true, zebraColor: '#fffbeb',
      columnWidths: [220, 90, 112, 113], columnAlignments: ['left', 'center', 'right', 'right'],
      cellData: [
        ['TRADE / DESCRIPTION', 'UNIT', 'MATERIALS', 'LABOUR'],
        ['Site preparation & demolition', 'Lump sum', '£1,200', '£3,800'],
        ['Foundations & groundworks', 'm²', '£4,600', '£6,200'],
        ['Structural brickwork & blockwork', 'm²', '£8,400', '£9,600'],
        ['Roof structure & tiling', 'm²', '£5,800', '£7,200'],
        ['Windows & external doors', 'Item', '£6,200', '£2,100'],
        ['Plastering & internal finishes', 'm²', '£3,100', '£5,400'],
        ['Electrical (1st & 2nd fix)', 'Lump sum', '£2,200', '£4,800'],
        ['Plumbing & heating', 'Lump sum', '£3,800', '£5,600'],
      ] },
    { id: id('summary-lbl'), type: 'text', x: 30, y: 414, width: 495, height: 12,
      content: 'COST SUMMARY', style: { fontSize: 8.5, color: '#78350f', fontWeight: 'bold' } },
    { id: id('summary-div'), type: 'rect', x: 30, y: 428, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('sum-tbl'), type: 'table', x: 30, y: 434, width: 535, height: 130,
      style: { rows: 6, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: false, zebraEnabled: false,
      columnWidths: [420, 115], columnAlignments: ['left', 'right'],
      cellData: [
        ['Total Materials', '£35,300'],
        ['Total Labour', '£44,700'],
        ['Subtotal', '£80,000'],
        ['Contingency (10%)', '£8,000'],
        ['VAT (20%)', '£17,600'],
        ['TOTAL ESTIMATE', '£105,600'],
      ] },
    { id: id('excl-lbl'), type: 'text', x: 30, y: 578, width: 495, height: 12,
      content: 'EXCLUSIONS', style: { fontSize: 8.5, color: '#78350f', fontWeight: 'bold' } },
    { id: id('excl'), type: 'richtext', x: 30, y: 592, width: 535, height: 52,
      htmlContent: '<p>The following are excluded from this estimate: planning fees, architect\'s fees, Building Control fees, party wall agreements, landscaping, internal decoration, kitchen/bathroom fixtures, furniture and any specialist structural engineering works.</p>' },
    { id: id('milestone-lbl'), type: 'text', x: 30, y: 656, width: 495, height: 12,
      content: 'PAYMENT MILESTONES', style: { fontSize: 8.5, color: '#78350f', fontWeight: 'bold' } },
    { id: id('milestone-tbl'), type: 'table', x: 30, y: 672, width: 535, height: 86,
      style: { rows: 5, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#92400e',
      columnWidths: [280, 140, 115], columnAlignments: ['left', 'center', 'right'],
      cellData: [
        ['MILESTONE', 'DUE', 'AMOUNT'],
        ['Contract signing (deposit)', 'On signature', '£15,840'],
        ['Foundations complete', 'Week 4', '£26,400'],
        ['Roof watertight', 'Week 10', '£31,680'],
        ['Practical completion', 'Week 18', '£31,680'],
      ] },
    { id: id('sig'), type: 'signature', x: 30, y: 774, width: 220, height: 56,
      signatureLabel: 'Estimator Signature' },
  ];
}

function buildEventProposal(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 88,
      style: { backgroundColor: '#4c1d95', borderWidth: 0 } },
    { id: id('agency'), type: 'text', x: 30, y: 14, width: 350, height: 18,
      content: 'Stellar Events Management', style: { fontSize: 13, color: '#ede9fe', fontWeight: 'bold' } },
    { id: id('doc'), type: 'text', x: 30, y: 36, width: 350, height: 14,
      content: 'EVENT MANAGEMENT PROPOSAL', style: { fontSize: 9, color: '#c4b5fd', fontWeight: 'bold' } },
    { id: id('ref'), type: 'text', x: 400, y: 18, width: 165, height: 14,
      content: 'REF: SEP-2026-049', style: { fontSize: 9, color: '#ede9fe', textAlign: 'right' } },
    { id: id('date'), type: 'text', x: 400, y: 36, width: 165, height: 12,
      content: '19 May 2026', style: { fontSize: 8, color: '#c4b5fd', textAlign: 'right' } },
    { id: id('event-concept-lbl'), type: 'text', x: 30, y: 108, width: 495, height: 14,
      content: 'EVENT CONCEPT', style: { fontSize: 9, color: '#4c1d95', fontWeight: 'bold' } },
    { id: id('concept-div'), type: 'rect', x: 30, y: 124, width: 535, height: 1,
      style: { backgroundColor: '#7c3aed', borderWidth: 0 } },
    { id: id('concept'), type: 'richtext', x: 30, y: 130, width: 535, height: 86,
      htmlContent: '<p><strong>Event:</strong> Hartwell Group Annual Leadership Summit 2026<br/><strong>Date:</strong> 12–13 September 2026<br/><strong>Theme:</strong> "Shaping Tomorrow — Innovation & Leadership"<br/><strong>Format:</strong> Two-day hybrid conference (in-person + live stream)<br/><strong>Expected Attendance:</strong> 350 in-person delegates + 800 remote participants</p>' },
    { id: id('venues-lbl'), type: 'text', x: 30, y: 228, width: 495, height: 14,
      content: 'VENUE OPTIONS', style: { fontSize: 9, color: '#4c1d95', fontWeight: 'bold' } },
    { id: id('venues-div'), type: 'rect', x: 30, y: 244, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('venue-tbl'), type: 'table', x: 30, y: 250, width: 535, height: 86,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#5b21b6',
      columnWidths: [200, 185, 150], columnAlignments: ['left', 'left', 'right'],
      cellData: [
        ['VENUE', 'CAPACITY / FEATURES', 'DAILY RATE'],
        ['The Grand Ballroom, Mayfair', '400 cap, AV included, parking', '£12,500'],
        ['ExCeL London, Hall 3', '500 cap, loading bay, caterers', '£18,200'],
        ['Radisson Blue, Canary Wharf', '320 cap, hotel rooms block', '£9,800'],
      ] },
    { id: id('vendors-lbl'), type: 'text', x: 30, y: 348, width: 495, height: 14,
      content: 'VENDOR & SUPPLIER LIST', style: { fontSize: 9, color: '#4c1d95', fontWeight: 'bold' } },
    { id: id('vendors-div'), type: 'rect', x: 30, y: 364, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('vendor-tbl'), type: 'table', x: 30, y: 370, width: 535, height: 108,
      style: { rows: 6, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#5b21b6',
      columnWidths: [160, 220, 155], columnAlignments: ['left', 'left', 'right'],
      cellData: [
        ['CATEGORY', 'SUPPLIER', 'BUDGET (2 DAYS)'],
        ['Catering (F&B)', 'Prestige Catering Co.', '£24,000'],
        ['AV & Production', 'Apex AV Solutions', '£18,500'],
        ['Photography & Video', 'Capture Studios', '£6,200'],
        ['Live Stream Platform', 'StreamNow Pro', '£3,800'],
        ['Event Branding & Print', 'Creative Print Studio', '£4,500'],
      ] },
    { id: id('budget-lbl'), type: 'text', x: 30, y: 492, width: 495, height: 14,
      content: 'BUDGET SUMMARY', style: { fontSize: 9, color: '#4c1d95', fontWeight: 'bold' } },
    { id: id('budget-div'), type: 'rect', x: 30, y: 508, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('budget-tbl'), type: 'table', x: 30, y: 514, width: 535, height: 130,
      style: { rows: 7, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: false, zebraEnabled: true, zebraColor: '#faf5ff',
      columnWidths: [420, 115], columnAlignments: ['left', 'right'],
      cellData: [
        ['Venue Hire (2 days)', '£25,000'],
        ['Catering & Beverages', '£24,000'],
        ['AV, Production & Streaming', '£22,300'],
        ['Speakers & Entertainment', '£15,000'],
        ['Event Management Fee (15%)', '£12,945'],
        ['Contingency (10%)', '£9,925'],
        ['TOTAL BUDGET ESTIMATE', '£109,170'],
      ] },
    { id: id('cancel-lbl'), type: 'text', x: 30, y: 658, width: 495, height: 14,
      content: 'CANCELLATION POLICY', style: { fontSize: 9, color: '#4c1d95', fontWeight: 'bold' } },
    { id: id('cancel'), type: 'richtext', x: 30, y: 674, width: 535, height: 56,
      htmlContent: '<p><strong>More than 90 days before event:</strong> Full refund minus admin fee (£500)<br/><strong>60–90 days before event:</strong> 50% of total budget retained<br/><strong>30–60 days before event:</strong> 75% of total budget retained<br/><strong>Less than 30 days before event:</strong> 100% of total budget retained</p>' },
    { id: id('sig'), type: 'signature', x: 30, y: 748, width: 220, height: 66,
      signatureLabel: 'Proposal Accepted By' },
  ];
}

function buildGrantProposal(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 80,
      style: { backgroundColor: '#064e3b', borderWidth: 0 } },
    { id: id('org'), type: 'text', x: 30, y: 14, width: 400, height: 18,
      content: 'Community Futures Foundation', style: { fontSize: 13, color: '#d1fae5', fontWeight: 'bold' } },
    { id: id('doc'), type: 'text', x: 30, y: 36, width: 400, height: 14,
      content: 'GRANT / FUNDING PROPOSAL', style: { fontSize: 9, color: '#6ee7b7', fontWeight: 'bold' } },
    { id: id('ref'), type: 'text', x: 400, y: 18, width: 165, height: 14,
      content: 'PROP-2026-G041', style: { fontSize: 9, color: '#d1fae5', textAlign: 'right' } },
    { id: id('submitted'), type: 'text', x: 400, y: 36, width: 165, height: 12,
      content: 'Submitted: 19 May 2026', style: { fontSize: 8, color: '#6ee7b7', textAlign: 'right' } },
    { id: id('funder-lbl'), type: 'text', x: 30, y: 98, width: 200, height: 12,
      content: 'FUNDING BODY:', style: { fontSize: 8, color: '#64748b', fontWeight: 'bold' } },
    { id: id('funder'), type: 'richtext', x: 30, y: 112, width: 300, height: 56,
      htmlContent: '<p><strong>National Community Development Fund</strong><br/>Grant Programme: Social Innovation 2026<br/>Application Reference: NCDF-SIP-2026-0182<br/>Requested Amount: <strong>£85,000</strong></p>' },
    { id: id('summary-lbl'), type: 'text', x: 30, y: 178, width: 495, height: 14,
      content: 'PROJECT SUMMARY', style: { fontSize: 9, color: '#064e3b', fontWeight: 'bold' } },
    { id: id('summary-div'), type: 'rect', x: 30, y: 194, width: 535, height: 1,
      style: { backgroundColor: '#059669', borderWidth: 0 } },
    { id: id('summary'), type: 'richtext', x: 30, y: 200, width: 535, height: 80,
      htmlContent: '<p><strong>Project Title:</strong> Digital Skills for Social Mobility — Bridging the Technology Gap in Underserved Communities<br/><br/><strong>Overview:</strong> This project will deliver structured digital skills training to 500 adults from low-income backgrounds across Bristol over 18 months, equipping participants with competencies in essential digital literacy, online safety, productivity tools, and entry-level coding skills to enhance employment prospects.</p>' },
    { id: id('need-lbl'), type: 'text', x: 30, y: 292, width: 495, height: 14,
      content: 'STATEMENT OF NEED', style: { fontSize: 9, color: '#064e3b', fontWeight: 'bold' } },
    { id: id('need-div'), type: 'rect', x: 30, y: 308, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('need'), type: 'richtext', x: 30, y: 314, width: 535, height: 66,
      htmlContent: '<p>Recent data shows that 38% of adults in our target districts lack basic digital skills, with significant barriers including cost of devices, lack of accessible training, and low digital confidence. This digital exclusion directly correlates with unemployment rates 2.3× higher than the regional average, perpetuating cycles of disadvantage.</p>' },
    { id: id('obj-lbl'), type: 'text', x: 30, y: 392, width: 495, height: 14,
      content: 'OBJECTIVES', style: { fontSize: 9, color: '#064e3b', fontWeight: 'bold' } },
    { id: id('obj-div'), type: 'rect', x: 30, y: 408, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('obj'), type: 'richtext', x: 30, y: 414, width: 535, height: 80,
      htmlContent: '<ul><li>Train 500 adult learners in digital literacy over 18 months</li><li>Achieve 80% course completion rate with certified outcomes</li><li>Place 200+ participants into employment or further education within 6 months of completion</li><li>Partner with 10 local employers to offer paid work experience placements</li></ul>' },
    { id: id('budget-lbl'), type: 'text', x: 30, y: 506, width: 495, height: 14,
      content: 'BUDGET BREAKDOWN', style: { fontSize: 9, color: '#064e3b', fontWeight: 'bold' } },
    { id: id('budget-div'), type: 'rect', x: 30, y: 522, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('budget-tbl'), type: 'table', x: 30, y: 528, width: 535, height: 130,
      style: { rows: 7, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#065f46', zebraEnabled: true, zebraColor: '#f0fdf4',
      columnWidths: [260, 140, 135], columnAlignments: ['left', 'right', 'right'],
      cellData: [
        ['BUDGET LINE', 'REQUESTED', '% OF TOTAL'],
        ['Staff costs (trainer + coordinator)', '£42,000', '49.4%'],
        ['Training facilities & equipment', '£18,500', '21.8%'],
        ['Course materials & digital resources', '£8,200', '9.6%'],
        ['Participant support (transport, childcare)', '£9,500', '11.2%'],
        ['Monitoring & evaluation', '£4,200', '4.9%'],
        ['Administration & overheads (8%)', '£2,600', '3.1%'],
      ] },
    { id: id('eval-lbl'), type: 'text', x: 30, y: 672, width: 495, height: 14,
      content: 'EVALUATION PLAN', style: { fontSize: 9, color: '#064e3b', fontWeight: 'bold' } },
    { id: id('eval-div'), type: 'rect', x: 30, y: 688, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('eval'), type: 'richtext', x: 30, y: 694, width: 535, height: 60,
      htmlContent: '<p>Progress will be measured through monthly learner assessments, pre/post digital skills surveys, employer feedback forms, and 6-month employment tracking. An independent external evaluator will produce a final impact report at project close. Quarterly reporting will be submitted to the funding body.</p>' },
    { id: id('sig'), type: 'signature', x: 30, y: 768, width: 220, height: 60,
      signatureLabel: 'Authorised Signatory' },
  ];
}

function buildInsuranceQuotation(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 80,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('co'), type: 'text', x: 30, y: 14, width: 350, height: 20,
      content: 'SecureShield Insurance Group', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('doc'), type: 'text', x: 30, y: 38, width: 350, height: 14,
      content: 'INSURANCE QUOTATION', style: { fontSize: 9, color: '#93c5fd', fontWeight: 'bold' } },
    { id: id('quote-no'), type: 'text', x: 400, y: 18, width: 165, height: 14,
      content: 'QTE-2026-08821', style: { fontSize: 10, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('valid'), type: 'text', x: 400, y: 36, width: 165, height: 12,
      content: 'Valid Until: 19 Jun 2026', style: { fontSize: 8, color: '#93c5fd', textAlign: 'right' } },
    { id: id('client-lbl'), type: 'text', x: 30, y: 100, width: 200, height: 12,
      content: 'PREPARED FOR:', style: { fontSize: 8, color: '#64748b', fontWeight: 'bold' } },
    { id: id('client'), type: 'richtext', x: 30, y: 114, width: 300, height: 56,
      htmlContent: '<p><strong>Morrison & Partners Solicitors LLP</strong><br/>22 Temple Row, Birmingham, B2 5LG<br/>Contact: James Morrison<br/>Business type: Professional Services</p>' },
    { id: id('coverage-lbl'), type: 'text', x: 30, y: 182, width: 495, height: 14,
      content: 'COVERAGE SUMMARY', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('cov-bg'), type: 'rect', x: 30, y: 198, width: 535, height: 88,
      style: { backgroundColor: '#eff6ff', borderWidth: 1, borderColor: '#bfdbfe' } },
    { id: id('cov-type'), type: 'text', x: 46, y: 210, width: 350, height: 16,
      content: 'Professional Indemnity Insurance — Gold Plan', style: { fontSize: 11, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('cov-limit'), type: 'text', x: 46, y: 230, width: 260, height: 14,
      content: 'Coverage Limit: £5,000,000 per claim', style: { fontSize: 9, color: '#374151' } },
    { id: id('cov-agg'), type: 'text', x: 46, y: 248, width: 260, height: 14,
      content: 'Aggregate Limit: £10,000,000 per year', style: { fontSize: 9, color: '#374151' } },
    { id: id('policy-start'), type: 'text', x: 46, y: 266, width: 260, height: 14,
      content: 'Policy Start Date: 1 July 2026', style: { fontSize: 9, color: '#374151' } },
    { id: id('premium-big'), type: 'text', x: 360, y: 210, width: 189, height: 32,
      content: '£4,820', style: { fontSize: 22, color: '#1e40af', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('premium-lbl'), type: 'text', x: 360, y: 246, width: 189, height: 14,
      content: 'Annual Premium (incl. IPT)', style: { fontSize: 8, color: '#64748b', textAlign: 'right' } },
    { id: id('breakdown-lbl'), type: 'text', x: 30, y: 302, width: 495, height: 14,
      content: 'PREMIUM BREAKDOWN', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('breakdown-div'), type: 'rect', x: 30, y: 318, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('breakdown-tbl'), type: 'table', x: 30, y: 324, width: 535, height: 108,
      style: { rows: 6, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: false, zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [420, 115], columnAlignments: ['left', 'right'],
      cellData: [
        ['Base Premium', '£4,200'],
        ['Legal Expenses Extension (+)', '£320'],
        ['Cyber Liability Add-on (+)', '£480'],
        ['Claims-free Discount (−)', '−£420'],
        ['Net Premium', '£4,580'],
        ['Insurance Premium Tax (IPT @ 12%)', '£550'],
      ] },
    { id: id('excess-lbl'), type: 'text', x: 30, y: 446, width: 495, height: 14,
      content: 'EXCESS / DEDUCTIBLES', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('excess-div'), type: 'rect', x: 30, y: 462, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('excess-tbl'), type: 'table', x: 30, y: 468, width: 535, height: 86,
      style: { rows: 4, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#1e3a5f',
      columnWidths: [380, 155], columnAlignments: ['left', 'right'],
      cellData: [
        ['EXCESS TYPE', 'AMOUNT'],
        ['Standard excess per claim', '£2,500'],
        ['Cyber liability excess', '£5,000'],
        ['Legal expenses excess', '£1,000'],
      ] },
    { id: id('optionals-lbl'), type: 'text', x: 30, y: 568, width: 495, height: 14,
      content: 'IMPORTANT NOTES', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('notes'), type: 'richtext', x: 30, y: 584, width: 535, height: 80,
      htmlContent: '<p>• This quotation is based on the information provided and is subject to underwriter approval.<br/>• Coverage is subject to policy terms and conditions. Please read the policy document carefully.<br/>• Payment options: Annual (full), or 10 monthly instalments of £499/month (0% APR).<br/>• This quotation is valid for 30 days from the date issued.</p>' },
    { id: id('sig'), type: 'signature', x: 30, y: 680, width: 220, height: 66,
      signatureLabel: 'Client Acceptance' },
    { id: id('adviser'), type: 'richtext', x: 310, y: 680, width: 255, height: 66,
      htmlContent: '<p><strong>Your Insurance Adviser</strong><br/>Rebecca Thornton<br/>SecureShield Insurance Group<br/>📞 +44 121 000 8800<br/>r.thornton@secureshield.co.uk</p>' },
  ];
}


// ═══════════════════════════════════════════════════════════════
// CONTRACTS / AGREEMENTS (Section 10)
// ═══════════════════════════════════════════════════════════════

function buildFreelanceAgreement(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 18, width: 535, height: 24,
      content: 'FREELANCE SERVICE AGREEMENT', style: { fontSize: 15, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('parties-lbl'), type: 'text', x: 30, y: 80, width: 495, height: 14,
      content: 'PARTIES', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('parties-div'), type: 'rect', x: 30, y: 96, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('parties'), type: 'richtext', x: 30, y: 102, width: 535, height: 72,
      htmlContent: '<p><strong>Service Provider ("Freelancer"):</strong> [Freelancer Name], [Address], [Email], [Phone]</p><p><strong>Client ("Company"):</strong> [Company Name], [Registered Address], [Company No.], represented by [Name, Title]</p><p>This Agreement is entered into as of <strong>[Date]</strong>.</p>' },
    { id: id('scope-lbl'), type: 'text', x: 30, y: 184, width: 495, height: 14,
      content: '1. SCOPE OF SERVICES', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('scope-div'), type: 'rect', x: 30, y: 200, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('scope'), type: 'richtext', x: 30, y: 206, width: 535, height: 72,
      htmlContent: '<p>The Freelancer agrees to provide the following services ("Services"):<br/><br/>[Detailed description of services to be provided, deliverables, format, and any specific technical requirements]<br/><br/>Any additional work outside this scope must be agreed in writing and may incur additional fees.</p>' },
    { id: id('payment-lbl'), type: 'text', x: 30, y: 288, width: 495, height: 14,
      content: '2. PAYMENT SCHEDULE', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('payment-div'), type: 'rect', x: 30, y: 304, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('payment-tbl'), type: 'table', x: 30, y: 310, width: 535, height: 86,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e293b',
      columnWidths: [210, 175, 150], columnAlignments: ['left', 'center', 'right'],
      cellData: [
        ['MILESTONE', 'DUE DATE', 'AMOUNT'],
        ['Project initiation (deposit)', 'On signing', '[Amount]'],
        ['Mid-project delivery', '[Date]', '[Amount]'],
        ['Final delivery & sign-off', 'On completion', '[Amount]'],
      ] },
    { id: id('ip-lbl'), type: 'text', x: 30, y: 408, width: 495, height: 14,
      content: '3. INTELLECTUAL PROPERTY OWNERSHIP', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('ip-div'), type: 'rect', x: 30, y: 424, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ip'), type: 'richtext', x: 30, y: 430, width: 535, height: 60,
      htmlContent: '<p>Upon receipt of full payment, the Freelancer assigns to the Client all intellectual property rights (including copyright) in the deliverables. The Freelancer retains the right to display the work in their portfolio unless otherwise agreed in writing.</p>' },
    { id: id('termination-lbl'), type: 'text', x: 30, y: 502, width: 495, height: 14,
      content: '4. TERMINATION', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('termination-div'), type: 'rect', x: 30, y: 518, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('termination'), type: 'richtext', x: 30, y: 524, width: 535, height: 60,
      htmlContent: '<p>Either party may terminate this Agreement with [14] days written notice. In the event of termination, the Client shall pay for all work completed to date at the agreed rate. If terminated by the Client without cause after work has commenced, the deposit is non-refundable.</p>' },
    { id: id('confidentiality-lbl'), type: 'text', x: 30, y: 596, width: 495, height: 14,
      content: '5. CONFIDENTIALITY & GOVERNING LAW', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('confidentiality-div'), type: 'rect', x: 30, y: 612, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('confidentiality'), type: 'richtext', x: 30, y: 618, width: 535, height: 52,
      htmlContent: '<p>Both parties agree to keep confidential all non-public information. This Agreement shall be governed by the laws of [Jurisdiction]. Disputes shall be resolved by negotiation or, failing that, mediation.</p>' },
    { id: id('sig-client'), type: 'signature', x: 30, y: 692, width: 230, height: 70,
      signatureLabel: 'Client Signature & Date' },
    { id: id('sig-freelancer'), type: 'signature', x: 335, y: 692, width: 230, height: 70,
      signatureLabel: 'Freelancer Signature & Date' },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Contract — mirrored from buildFreelanceAgreement. The body is a
// single full-width legal-text column already symmetric on the page, so it
// needs no repositioning — only right-alignment, translation, and reversing
// the payment table's columns. The two signature blocks are the one
// genuinely asymmetric pair and swap sides.
// ─────────────────────────────────────────────────────────────
function buildContractArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 18, width: 535, height: 24,
      content: 'اتفاقية خدمات مستقل', style: { fontSize: 15, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' }, ...rtl },
    { id: id('parties-lbl'), type: 'text', x: 30, y: 80, width: 495, height: 14,
      content: 'الأطراف', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('parties-div'), type: 'rect', x: 30, y: 96, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('parties'), type: 'richtext', x: 30, y: 102, width: 535, height: 72,
      htmlContent: '<div style="text-align:right; direction:rtl"><p><strong>مقدم الخدمة ("المستقل"):</strong> [اسم المستقل]، [العنوان]، [البريد الإلكتروني]، [الهاتف]</p><p><strong>العميل ("الشركة"):</strong> [اسم الشركة]، [العنوان المسجل]، [رقم السجل]، ويمثلها [الاسم، المنصب]</p><p>أُبرمت هذه الاتفاقية بتاريخ <strong>[التاريخ]</strong>.</p></div>',
      ...rtl },
    { id: id('scope-lbl'), type: 'text', x: 30, y: 184, width: 495, height: 14,
      content: '1. نطاق الخدمات', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('scope-div'), type: 'rect', x: 30, y: 200, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('scope'), type: 'richtext', x: 30, y: 206, width: 535, height: 72,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>يوافق المستقل على تقديم الخدمات التالية ("الخدمات"):<br/><br/>[وصف تفصيلي للخدمات المقدَّمة، والمخرجات، والصيغة، وأي متطلبات فنية محددة]<br/><br/>يجب الاتفاق كتابيًا على أي عمل إضافي خارج هذا النطاق، وقد يترتب عليه رسوم إضافية.</p></div>',
      ...rtl },
    { id: id('payment-lbl'), type: 'text', x: 30, y: 288, width: 495, height: 14,
      content: '2. جدول الدفعات', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('payment-div'), type: 'rect', x: 30, y: 304, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('payment-tbl'), type: 'table', x: 30, y: 310, width: 535, height: 86,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e293b',
      columnWidths: [150, 175, 210], columnAlignments: ['right', 'center', 'right'],
      cellData: [
        ['المبلغ', 'تاريخ الاستحقاق', 'المرحلة'],
        ['[المبلغ]', 'عند التوقيع', 'بدء المشروع (دفعة مقدمة)'],
        ['[المبلغ]', '[التاريخ]', 'تسليم منتصف المشروع'],
        ['[المبلغ]', 'عند الإنجاز', 'التسليم النهائي والاعتماد'],
      ], ...rtl },
    { id: id('ip-lbl'), type: 'text', x: 30, y: 408, width: 495, height: 14,
      content: '3. ملكية الحقوق الفكرية', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('ip-div'), type: 'rect', x: 30, y: 424, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ip'), type: 'richtext', x: 30, y: 430, width: 535, height: 60,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>عند استلام كامل المبلغ، يتنازل المستقل للعميل عن جميع حقوق الملكية الفكرية (بما في ذلك حقوق النشر) في المخرجات. يحتفظ المستقل بحق عرض العمل في ملفه الشخصي ما لم يُتفق كتابيًا على خلاف ذلك.</p></div>',
      ...rtl },
    { id: id('termination-lbl'), type: 'text', x: 30, y: 502, width: 495, height: 14,
      content: '4. الإنهاء', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('termination-div'), type: 'rect', x: 30, y: 518, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('termination'), type: 'richtext', x: 30, y: 524, width: 535, height: 60,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>يجوز لأي من الطرفين إنهاء هذه الاتفاقية بإشعار كتابي مدته [14] يومًا. في حال الإنهاء، يلتزم العميل بدفع مقابل جميع الأعمال المنجزة حتى تاريخه بالمعدل المتفق عليه. إذا تم الإنهاء من قبل العميل دون سبب بعد بدء العمل، فإن الدفعة المقدمة غير قابلة للاسترداد.</p></div>',
      ...rtl },
    { id: id('confidentiality-lbl'), type: 'text', x: 30, y: 596, width: 495, height: 14,
      content: '5. السرية والقانون الحاكم', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('confidentiality-div'), type: 'rect', x: 30, y: 612, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('confidentiality'), type: 'richtext', x: 30, y: 618, width: 535, height: 52,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>يوافق الطرفان على الحفاظ على سرية جميع المعلومات غير العلنية. تخضع هذه الاتفاقية لقوانين [الجهة القضائية]. تُحل النزاعات عن طريق التفاوض، وإن تعذر ذلك فعبر الوساطة.</p></div>',
      ...rtl },
    { id: id('sig-client'), type: 'signature', x: 335, y: 692, width: 230, height: 70,
      signatureLabel: 'توقيع العميل والتاريخ', ...rtl },
    { id: id('sig-freelancer'), type: 'signature', x: 30, y: 692, width: 230, height: 70,
      signatureLabel: 'توقيع المستقل والتاريخ', ...rtl },
  ];
}

function buildEmploymentContract(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#1a1a2e', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 18, width: 535, height: 24,
      content: 'EMPLOYMENT CONTRACT', style: { fontSize: 15, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('parties'), type: 'richtext', x: 30, y: 78, width: 535, height: 72,
      htmlContent: '<p><strong>Employer:</strong> [Company Name], registered at [Address], Company No. [Number]</p><p><strong>Employee:</strong> [Employee Full Name], residing at [Address], National Insurance No. [NI Number]</p><p>This Employment Contract ("Contract") is entered into on <strong>[Start Date]</strong>.</p>' },
    { id: id('terms-tbl'), type: 'table', x: 30, y: 158, width: 535, height: 174,
      style: { rows: 9, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#1a1a2e',
      columnWidths: [200, 335], columnAlignments: ['left', 'left'],
      cellData: [
        ['TERM', 'DETAILS'],
        ['Job Title', '[Job Title]'],
        ['Department', '[Department Name]'],
        ['Start Date', '[DD/MM/YYYY]'],
        ['Employment Type', 'Full-time / Part-time / Fixed-term'],
        ['Probation Period', '6 months (performance review at end of probation)'],
        ['Annual Salary', '£[Amount] gross, paid monthly on [Date]'],
        ['Hours of Work', '[Hours] per week, [Days], [Start]–[End]'],
        ['Annual Leave', '[25] days per year plus statutory public holidays'],
      ] },
    { id: id('benefits-lbl'), type: 'text', x: 30, y: 344, width: 495, height: 14,
      content: 'BENEFITS', style: { fontSize: 9, color: '#1a1a2e', fontWeight: 'bold' } },
    { id: id('benefits'), type: 'richtext', x: 30, y: 360, width: 535, height: 60,
      htmlContent: '<p>• Pension: Employer contribution of [5%] to auto-enrolment pension scheme<br/>• Healthcare: Private medical insurance after probation period<br/>• Life assurance: 4× annual salary<br/>• Professional development budget: £[Amount] per annum</p>' },
    { id: id('conf-lbl'), type: 'text', x: 30, y: 432, width: 495, height: 14,
      content: 'CONFIDENTIALITY & NOTICE', style: { fontSize: 9, color: '#1a1a2e', fontWeight: 'bold' } },
    { id: id('conf'), type: 'richtext', x: 30, y: 448, width: 535, height: 60,
      htmlContent: '<p>The Employee agrees to maintain strict confidentiality regarding all Company business during and after employment. Notice period: [1 month] during probation; [3 months] thereafter. This Contract is governed by the laws of England and Wales.</p>' },
    { id: id('notice-lbl'), type: 'text', x: 30, y: 520, width: 495, height: 14,
      content: 'GOVERNING LAW & ACCEPTANCE', style: { fontSize: 9, color: '#1a1a2e', fontWeight: 'bold' } },
    { id: id('notice'), type: 'richtext', x: 30, y: 536, width: 535, height: 44,
      htmlContent: '<p>By signing below, both parties confirm they have read, understood and agree to the terms of this Employment Contract. A copy will be retained by each party.</p>' },
    { id: id('sig-employer'), type: 'signature', x: 30, y: 600, width: 230, height: 70,
      signatureLabel: 'Employer Signature, Name & Date' },
    { id: id('sig-employee'), type: 'signature', x: 335, y: 600, width: 230, height: 70,
      signatureLabel: 'Employee Signature & Date' },
  ];
}

function buildNdaAgreement(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#3b0764', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 16, width: 535, height: 28,
      content: 'NON-DISCLOSURE AGREEMENT (NDA)', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('intro'), type: 'richtext', x: 30, y: 76, width: 535, height: 72,
      htmlContent: '<p>This Non-Disclosure Agreement ("Agreement") is entered into as of <strong>[Date]</strong> by and between:</p><p><strong>Disclosing Party:</strong> [Company / Individual Name], [Address]</p><p><strong>Receiving Party:</strong> [Company / Individual Name], [Address]</p><p>Collectively referred to as the "Parties."</p>' },
    { id: id('s1-lbl'), type: 'text', x: 30, y: 158, width: 495, height: 14,
      content: '1. DEFINITION OF CONFIDENTIAL INFORMATION', style: { fontSize: 9, color: '#3b0764', fontWeight: 'bold' } },
    { id: id('s1-div'), type: 'rect', x: 30, y: 174, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('s1'), type: 'richtext', x: 30, y: 180, width: 535, height: 66,
      htmlContent: '<p>"Confidential Information" means any data or information that is proprietary to the Disclosing Party and not generally known to the public, including but not limited to: business plans, financial data, technical specifications, software code, customer lists, trade secrets, pricing information, and any information marked as "CONFIDENTIAL."</p>' },
    { id: id('s2-lbl'), type: 'text', x: 30, y: 256, width: 495, height: 14,
      content: '2. OBLIGATIONS OF RECEIVING PARTY', style: { fontSize: 9, color: '#3b0764', fontWeight: 'bold' } },
    { id: id('s2-div'), type: 'rect', x: 30, y: 272, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('s2'), type: 'richtext', x: 30, y: 278, width: 535, height: 72,
      htmlContent: '<p>The Receiving Party agrees to: (a) hold all Confidential Information in strict confidence; (b) not disclose Confidential Information to any third party without prior written consent; (c) use Confidential Information solely for the purpose of [Purpose]; (d) limit access to employees with a need to know; (e) notify the Disclosing Party immediately of any unauthorised disclosure.</p>' },
    { id: id('s3-lbl'), type: 'text', x: 30, y: 360, width: 495, height: 14,
      content: '3. EXCLUSIONS', style: { fontSize: 9, color: '#3b0764', fontWeight: 'bold' } },
    { id: id('s3-div'), type: 'rect', x: 30, y: 376, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('s3'), type: 'richtext', x: 30, y: 382, width: 535, height: 72,
      htmlContent: '<p>Obligations do not apply to information that: (a) is or becomes publicly available without breach; (b) was lawfully known to the Receiving Party before disclosure; (c) is independently developed without use of Confidential Information; (d) is required to be disclosed by law or court order (with prompt notice to the Disclosing Party).</p>' },
    { id: id('s4-lbl'), type: 'text', x: 30, y: 464, width: 495, height: 14,
      content: '4. TERM & JURISDICTION', style: { fontSize: 9, color: '#3b0764', fontWeight: 'bold' } },
    { id: id('s4-div'), type: 'rect', x: 30, y: 480, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('s4'), type: 'richtext', x: 30, y: 486, width: 535, height: 56,
      htmlContent: '<p>This Agreement shall remain in effect for a period of <strong>[2 years]</strong> from the date of signing, or until the Confidential Information is no longer confidential, whichever occurs first. This Agreement is governed by the laws of <strong>[Jurisdiction]</strong>.</p>' },
    { id: id('sig-disc'), type: 'signature', x: 30, y: 566, width: 230, height: 70,
      signatureLabel: 'Disclosing Party Signature & Date' },
    { id: id('sig-recv'), type: 'signature', x: 335, y: 566, width: 230, height: 70,
      signatureLabel: 'Receiving Party Signature & Date' },
  ];
}

function buildRentalAgreement(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#065f46', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 16, width: 535, height: 28,
      content: 'RESIDENTIAL TENANCY AGREEMENT', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('parties'), type: 'richtext', x: 30, y: 76, width: 535, height: 72,
      htmlContent: '<p><strong>Landlord:</strong> [Landlord Name], [Address], [Email], [Phone]</p><p><strong>Tenant(s):</strong> [Tenant Name(s)], [Current Address], [Email], [Phone]</p><p><strong>Property Address:</strong> [Full Property Address including postcode]</p>' },
    { id: id('terms-lbl'), type: 'text', x: 30, y: 158, width: 495, height: 14,
      content: 'TENANCY TERMS', style: { fontSize: 9, color: '#065f46', fontWeight: 'bold' } },
    { id: id('terms-div'), type: 'rect', x: 30, y: 174, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('terms-tbl'), type: 'table', x: 30, y: 180, width: 535, height: 152,
      style: { rows: 8, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#065f46',
      columnWidths: [200, 335], columnAlignments: ['left', 'left'],
      cellData: [
        ['TERM', 'DETAILS'],
        ['Tenancy Start Date', '[DD/MM/YYYY]'],
        ['Tenancy End Date', '[DD/MM/YYYY] (or rolling monthly)'],
        ['Monthly Rent', '£[Amount], payable on [Day] of each month'],
        ['Security Deposit', '£[Amount] — held in [DPS/TDS/mydeposits] scheme'],
        ['Deposit Registration No.', '[Scheme Reference Number]'],
        ['Permitted Use', 'Private residential use only'],
        ['Notice Period', '[2 months] for landlord; [1 month] for tenant'],
      ] },
    { id: id('maint-lbl'), type: 'text', x: 30, y: 344, width: 495, height: 14,
      content: 'MAINTENANCE RESPONSIBILITIES', style: { fontSize: 9, color: '#065f46', fontWeight: 'bold' } },
    { id: id('maint-div'), type: 'rect', x: 30, y: 360, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('maint'), type: 'richtext', x: 30, y: 366, width: 535, height: 80,
      htmlContent: '<p><strong>Landlord is responsible for:</strong> Structural repairs, roof, external walls, boiler & heating systems, gas & electrical safety checks.<br/><br/><strong>Tenant is responsible for:</strong> Minor maintenance (changing bulbs, unblocking drains), keeping the property clean and tidy, reporting any damage promptly, and not making alterations without written consent.</p>' },
    { id: id('rules-lbl'), type: 'text', x: 30, y: 458, width: 495, height: 14,
      content: 'TENANCY RULES', style: { fontSize: 9, color: '#065f46', fontWeight: 'bold' } },
    { id: id('rules-div'), type: 'rect', x: 30, y: 474, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('rules'), type: 'richtext', x: 30, y: 480, width: 535, height: 66,
      htmlContent: '<p>• No subletting without written consent<br/>• No smoking inside the property<br/>• Pets: [Permitted / Not Permitted] subject to landlord approval<br/>• Tenant to maintain contents insurance for personal belongings<br/>• Right of access for landlord with 24 hours notice for inspections</p>' },
    { id: id('sig-ll'), type: 'signature', x: 30, y: 570, width: 230, height: 70,
      signatureLabel: 'Landlord Signature & Date' },
    { id: id('sig-tn'), type: 'signature', x: 335, y: 570, width: 230, height: 70,
      signatureLabel: 'Tenant Signature & Date' },
  ];
}

function buildSalesAgreement(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 16, width: 535, height: 28,
      content: 'SALES & PURCHASE AGREEMENT', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('parties'), type: 'richtext', x: 30, y: 76, width: 535, height: 72,
      htmlContent: '<p><strong>Seller:</strong> [Seller Name / Company], [Address], [Company No.], ("Seller")</p><p><strong>Buyer:</strong> [Buyer Name / Company], [Address], [Company No.], ("Buyer")</p><p>This Sales & Purchase Agreement is dated <strong>[Date]</strong>.</p>' },
    { id: id('product-lbl'), type: 'text', x: 30, y: 158, width: 495, height: 14,
      content: '1. PRODUCT DESCRIPTION', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('product-div'), type: 'rect', x: 30, y: 174, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('product-tbl'), type: 'table', x: 30, y: 180, width: 535, height: 86,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e3a5f',
      columnWidths: [240, 155, 140], columnAlignments: ['left', 'center', 'right'],
      cellData: [
        ['PRODUCT / DESCRIPTION', 'QUANTITY', 'UNIT PRICE'],
        ['[Product Name & Specification]', '[Qty]', '[£Amount]'],
        ['[Product Name & Specification]', '[Qty]', '[£Amount]'],
        ['TOTAL PURCHASE PRICE', '', '[£Amount]'],
      ] },
    { id: id('delivery-lbl'), type: 'text', x: 30, y: 278, width: 495, height: 14,
      content: '2. DELIVERY TERMS', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('delivery-div'), type: 'rect', x: 30, y: 294, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('delivery'), type: 'richtext', x: 30, y: 300, width: 535, height: 56,
      htmlContent: '<p><strong>Incoterms:</strong> [e.g. DDP / EXW / FOB]<br/><strong>Delivery Address:</strong> [Address]<br/><strong>Expected Delivery Date:</strong> [Date or lead time]<br/><strong>Risk of Loss:</strong> Transfers to Buyer upon delivery to the designated location.</p>' },
    { id: id('warranty-lbl'), type: 'text', x: 30, y: 368, width: 495, height: 14,
      content: '3. WARRANTY', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('warranty-div'), type: 'rect', x: 30, y: 384, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('warranty'), type: 'richtext', x: 30, y: 390, width: 535, height: 52,
      htmlContent: '<p>The Seller warrants that the Products are free from defects in materials and workmanship for a period of <strong>[12 months]</strong> from the date of delivery. This warranty does not cover damage arising from misuse, unauthorised modification, or normal wear and tear.</p>' },
    { id: id('liability-lbl'), type: 'text', x: 30, y: 454, width: 495, height: 14,
      content: '4. LIABILITY LIMITATION', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('liability-div'), type: 'rect', x: 30, y: 470, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('liability'), type: 'richtext', x: 30, y: 476, width: 535, height: 52,
      htmlContent: '<p>In no event shall either party be liable for indirect, incidental, special, or consequential damages. The Seller\'s total liability shall not exceed the total purchase price paid under this Agreement.</p>' },
    { id: id('governing-lbl'), type: 'text', x: 30, y: 540, width: 495, height: 14,
      content: '5. GOVERNING LAW', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('governing'), type: 'richtext', x: 30, y: 556, width: 535, height: 36,
      htmlContent: '<p>This Agreement is governed by the laws of [Jurisdiction]. Disputes shall first be subject to good-faith negotiation, then to binding arbitration under [Arbitration Body] rules.</p>' },
    { id: id('sig-seller'), type: 'signature', x: 30, y: 612, width: 230, height: 70,
      signatureLabel: 'Seller Signature & Date' },
    { id: id('sig-buyer'), type: 'signature', x: 335, y: 612, width: 230, height: 70,
      signatureLabel: 'Buyer Signature & Date' },
  ];
}

function buildPartnershipAgreement(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#713f12', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 16, width: 535, height: 28,
      content: 'PARTNERSHIP AGREEMENT', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('parties'), type: 'richtext', x: 30, y: 76, width: 535, height: 66,
      htmlContent: '<p>This Partnership Agreement is made on <strong>[Date]</strong> between the following partners who agree to carry on business as a general partnership under the name <strong>"[Partnership Name]"</strong>:</p><ul><li><strong>Partner A:</strong> [Name], [Address] — [Contribution: £Amount / Skill set]</li><li><strong>Partner B:</strong> [Name], [Address] — [Contribution: £Amount / Skill set]</li></ul>' },
    { id: id('profit-lbl'), type: 'text', x: 30, y: 152, width: 495, height: 14,
      content: '1. PROFIT & LOSS SHARING', style: { fontSize: 9, color: '#713f12', fontWeight: 'bold' } },
    { id: id('profit-div'), type: 'rect', x: 30, y: 168, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('profit-tbl'), type: 'table', x: 30, y: 174, width: 535, height: 86,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#78350f',
      columnWidths: [200, 167, 168], columnAlignments: ['left', 'center', 'center'],
      cellData: [
        ['PARTNER', 'PROFIT SHARE', 'LOSS SHARE'],
        ['Partner A – [Name]', '[50%]', '[50%]'],
        ['Partner B – [Name]', '[50%]', '[50%]'],
        ['TOTAL', '100%', '100%'],
      ] },
    { id: id('decision-lbl'), type: 'text', x: 30, y: 272, width: 495, height: 14,
      content: '2. DECISION-MAKING', style: { fontSize: 9, color: '#713f12', fontWeight: 'bold' } },
    { id: id('decision-div'), type: 'rect', x: 30, y: 288, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('decision'), type: 'richtext', x: 30, y: 294, width: 535, height: 60,
      htmlContent: '<p>Routine decisions may be made by either partner independently. Major decisions (capital expenditure over £[Amount], entering new contracts, hiring staff, taking on debt) require unanimous written agreement of all partners. Monthly management meetings shall be held.</p>' },
    { id: id('banking-lbl'), type: 'text', x: 30, y: 366, width: 495, height: 14,
      content: '3. BANKING & ACCOUNTS', style: { fontSize: 9, color: '#713f12', fontWeight: 'bold' } },
    { id: id('banking-div'), type: 'rect', x: 30, y: 382, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('banking'), type: 'richtext', x: 30, y: 388, width: 535, height: 52,
      htmlContent: '<p>A partnership bank account shall be maintained requiring dual signatories for transactions over £[Amount]. Financial accounts shall be prepared annually by [Accountant]. Each partner shall receive monthly management accounts within 15 days of month end.</p>' },
    { id: id('dissolution-lbl'), type: 'text', x: 30, y: 452, width: 495, height: 14,
      content: '4. DISSOLUTION CLAUSE', style: { fontSize: 9, color: '#713f12', fontWeight: 'bold' } },
    { id: id('dissolution-div'), type: 'rect', x: 30, y: 468, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('dissolution'), type: 'richtext', x: 30, y: 474, width: 535, height: 66,
      htmlContent: '<p>The Partnership may be dissolved by: (a) unanimous written agreement of all partners; (b) death or incapacity of a partner; (c) material breach of this Agreement. Upon dissolution, assets shall first be used to settle liabilities, with remaining assets distributed per profit share ratios. Each partner has a first right of refusal to purchase the other\'s interest.</p>' },
    { id: id('sig-a'), type: 'signature', x: 30, y: 562, width: 230, height: 70,
      signatureLabel: 'Partner A Signature & Date' },
    { id: id('sig-b'), type: 'signature', x: 335, y: 562, width: 230, height: 70,
      signatureLabel: 'Partner B Signature & Date' },
  ];
}

function buildSlaAgreement(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#0c4a6e', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 16, width: 535, height: 28,
      content: 'SERVICE LEVEL AGREEMENT (SLA)', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('parties'), type: 'richtext', x: 30, y: 76, width: 535, height: 56,
      htmlContent: '<p><strong>Service Provider:</strong> [Provider Company Name], [Address] ("Provider")<br/><strong>Customer:</strong> [Customer Company Name], [Address] ("Customer")<br/>Effective Date: <strong>[Date]</strong> | Review Date: <strong>[Date + 1 year]</strong></p>' },
    { id: id('service-lbl'), type: 'text', x: 30, y: 142, width: 495, height: 14,
      content: '1. SERVICE DESCRIPTION', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('service-div'), type: 'rect', x: 30, y: 158, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('service'), type: 'richtext', x: 30, y: 164, width: 535, height: 52,
      htmlContent: '<p>The Provider agrees to deliver the following services: [Description of services — e.g., managed cloud hosting, IT support helpdesk, software maintenance, network monitoring]. Services are provided [24/7 / during business hours: Mon–Fri 09:00–18:00 GMT].</p>' },
    { id: id('metrics-lbl'), type: 'text', x: 30, y: 228, width: 495, height: 14,
      content: '2. SERVICE LEVEL TARGETS', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('metrics-div'), type: 'rect', x: 30, y: 244, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('metrics-tbl'), type: 'table', x: 30, y: 250, width: 535, height: 108,
      style: { rows: 6, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#075985',
      columnWidths: [220, 175, 140], columnAlignments: ['left', 'center', 'center'],
      cellData: [
        ['METRIC', 'TARGET', 'MEASUREMENT'],
        ['System Uptime', '99.9% monthly', 'Automated monitoring'],
        ['Incident Response (P1)', '< 15 minutes', 'Ticket timestamp'],
        ['Incident Resolution (P1)', '< 4 hours', 'Ticket timestamp'],
        ['Incident Response (P2)', '< 2 hours', 'Ticket timestamp'],
        ['Incident Resolution (P2)', '< 24 hours', 'Ticket timestamp'],
      ] },
    { id: id('penalties-lbl'), type: 'text', x: 30, y: 370, width: 495, height: 14,
      content: '3. SERVICE CREDITS (PENALTIES)', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('penalties-div'), type: 'rect', x: 30, y: 386, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('penalties-tbl'), type: 'table', x: 30, y: 392, width: 535, height: 86,
      style: { rows: 4, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#075985',
      columnWidths: [360, 175], columnAlignments: ['left', 'center'],
      cellData: [
        ['MONTHLY UPTIME ACHIEVED', 'SERVICE CREDIT'],
        ['99.0% – 99.9%', '5% of monthly fee'],
        ['95.0% – 98.9%', '10% of monthly fee'],
        ['Below 95.0%', '25% of monthly fee'],
      ] },
    { id: id('reporting-lbl'), type: 'text', x: 30, y: 490, width: 495, height: 14,
      content: '4. REPORTING & REVIEW', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('reporting-div'), type: 'rect', x: 30, y: 506, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('reporting'), type: 'richtext', x: 30, y: 512, width: 535, height: 52,
      htmlContent: '<p>The Provider will deliver a monthly performance report by the 5th of each month. Quarterly service review meetings shall be held. This SLA may be updated by mutual written agreement with 30 days notice. Either party may terminate this SLA with [90] days written notice.</p>' },
    { id: id('sig-provider'), type: 'signature', x: 30, y: 586, width: 230, height: 70,
      signatureLabel: 'Provider Signature & Date' },
    { id: id('sig-customer'), type: 'signature', x: 335, y: 586, width: 230, height: 70,
      signatureLabel: 'Customer Signature & Date' },
  ];
}

function buildLoanAgreement(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#134e4a', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 16, width: 535, height: 28,
      content: 'LOAN AGREEMENT', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('parties'), type: 'richtext', x: 30, y: 76, width: 535, height: 60,
      htmlContent: '<p><strong>Lender:</strong> [Lender Name / Institution], [Address] ("Lender")<br/><strong>Borrower:</strong> [Borrower Name], [Address], [ID/Passport No.] ("Borrower")<br/>Agreement Date: <strong>[Date]</strong></p>' },
    { id: id('terms-lbl'), type: 'text', x: 30, y: 146, width: 495, height: 14,
      content: 'LOAN TERMS', style: { fontSize: 9, color: '#134e4a', fontWeight: 'bold' } },
    { id: id('terms-div'), type: 'rect', x: 30, y: 162, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('terms-tbl'), type: 'table', x: 30, y: 168, width: 535, height: 130,
      style: { rows: 7, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#134e4a',
      columnWidths: [210, 325], columnAlignments: ['left', 'left'],
      cellData: [
        ['TERM', 'DETAILS'],
        ['Principal Amount', '£[Amount]'],
        ['Annual Interest Rate', '[X]% per annum (fixed / variable)'],
        ['Loan Term', '[Number] months'],
        ['Repayment Frequency', 'Monthly on the [Day] of each month'],
        ['Monthly Repayment', '£[Amount] (principal + interest)'],
        ['Total Amount Repayable', '£[Amount]'],
      ] },
    { id: id('repayment-lbl'), type: 'text', x: 30, y: 310, width: 495, height: 14,
      content: 'REPAYMENT SCHEDULE (FIRST 6 MONTHS)', style: { fontSize: 9, color: '#134e4a', fontWeight: 'bold' } },
    { id: id('repayment-div'), type: 'rect', x: 30, y: 326, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('repayment-tbl'), type: 'table', x: 30, y: 332, width: 535, height: 130,
      style: { rows: 7, columns: 5, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 7 },
      headerRow: true, headerBgColor: '#0f766e',
      columnWidths: [60, 100, 100, 100, 175], columnAlignments: ['center', 'right', 'right', 'right', 'right'],
      cellData: [
        ['MONTH', 'PAYMENT', 'PRINCIPAL', 'INTEREST', 'BALANCE'],
        ['1', '£[Amount]', '£[Amount]', '£[Amount]', '£[Balance]'],
        ['2', '£[Amount]', '£[Amount]', '£[Amount]', '£[Balance]'],
        ['3', '£[Amount]', '£[Amount]', '£[Amount]', '£[Balance]'],
        ['4', '£[Amount]', '£[Amount]', '£[Amount]', '£[Balance]'],
        ['5', '£[Amount]', '£[Amount]', '£[Amount]', '£[Balance]'],
        ['6', '£[Amount]', '£[Amount]', '£[Amount]', '£[Balance]'],
      ] },
    { id: id('late-lbl'), type: 'text', x: 30, y: 474, width: 495, height: 14,
      content: 'LATE PAYMENT & DEFAULT', style: { fontSize: 9, color: '#134e4a', fontWeight: 'bold' } },
    { id: id('late-div'), type: 'rect', x: 30, y: 490, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('late'), type: 'richtext', x: 30, y: 496, width: 535, height: 56,
      htmlContent: '<p>Late payments (beyond 5 days of due date) incur a penalty of [2%] per month on the overdue amount. If the Borrower is in default for more than [30 days], the full outstanding balance becomes immediately due and payable. The Lender reserves the right to pursue legal remedies.</p>' },
    { id: id('sig-lender'), type: 'signature', x: 30, y: 576, width: 230, height: 70,
      signatureLabel: 'Lender Signature & Date' },
    { id: id('sig-borrower'), type: 'signature', x: 335, y: 576, width: 230, height: 70,
      signatureLabel: 'Borrower Signature & Date' },
  ];
}

function buildLicensingAgreement(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#1e1b4b', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 16, width: 535, height: 28,
      content: 'INTELLECTUAL PROPERTY LICENSING AGREEMENT', style: { fontSize: 13, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('parties'), type: 'richtext', x: 30, y: 76, width: 535, height: 60,
      htmlContent: '<p><strong>Licensor:</strong> [Licensor Name / Company], [Address], [Registration No.] ("Licensor")<br/><strong>Licensee:</strong> [Licensee Name / Company], [Address], [Registration No.] ("Licensee")<br/>Effective Date: <strong>[Date]</strong></p>' },
    { id: id('ip-lbl'), type: 'text', x: 30, y: 146, width: 495, height: 14,
      content: '1. LICENSED INTELLECTUAL PROPERTY', style: { fontSize: 9, color: '#1e1b4b', fontWeight: 'bold' } },
    { id: id('ip-div'), type: 'rect', x: 30, y: 162, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ip'), type: 'richtext', x: 30, y: 168, width: 535, height: 56,
      htmlContent: '<p><strong>Licensed IP:</strong> [Description of patent, trademark, copyright, software, brand, or trade secret being licensed]<br/><strong>Registration No. / Reference:</strong> [Patent No. / TM No. / Copyright Ref.]<br/><strong>Permitted Use:</strong> [Specific permitted use — manufacturing, distribution, sub-licensing, etc.]</p>' },
    { id: id('grant-lbl'), type: 'text', x: 30, y: 234, width: 495, height: 14,
      content: '2. GRANT OF LICENSE', style: { fontSize: 9, color: '#1e1b4b', fontWeight: 'bold' } },
    { id: id('grant-div'), type: 'rect', x: 30, y: 250, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('grant-tbl'), type: 'table', x: 30, y: 256, width: 535, height: 86,
      style: { rows: 4, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#3730a3',
      columnWidths: [210, 325], columnAlignments: ['left', 'left'],
      cellData: [
        ['LICENSE TERM', 'DETAILS'],
        ['License Type', 'Exclusive / Non-exclusive / Sole'],
        ['Territory', '[Country / Region / Worldwide]'],
        ['License Duration', '[X years] from Effective Date'],
      ] },
    { id: id('royalty-lbl'), type: 'text', x: 30, y: 354, width: 495, height: 14,
      content: '3. ROYALTY & PAYMENT', style: { fontSize: 9, color: '#1e1b4b', fontWeight: 'bold' } },
    { id: id('royalty-div'), type: 'rect', x: 30, y: 370, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('royalty'), type: 'richtext', x: 30, y: 376, width: 535, height: 66,
      htmlContent: '<p><strong>Upfront License Fee:</strong> £[Amount] (payable on execution)<br/><strong>Royalty Rate:</strong> [X%] of net sales / [£Amount] per unit sold<br/><strong>Minimum Annual Royalty:</strong> £[Amount]<br/><strong>Payment Schedule:</strong> Quarterly, within 30 days of quarter end<br/><strong>Royalty Reports:</strong> Submitted with each payment, showing calculation basis</p>' },
    { id: id('audit-lbl'), type: 'text', x: 30, y: 452, width: 495, height: 14,
      content: '4. AUDIT RIGHTS', style: { fontSize: 9, color: '#1e1b4b', fontWeight: 'bold' } },
    { id: id('audit-div'), type: 'rect', x: 30, y: 468, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('audit'), type: 'richtext', x: 30, y: 474, width: 535, height: 52,
      htmlContent: '<p>The Licensor has the right to audit the Licensee\'s books and records once per calendar year with 30 days notice to verify royalty accuracy. If an audit reveals an underpayment of more than 5%, the Licensee shall pay audit costs plus the underpaid amount with interest.</p>' },
    { id: id('term-lbl'), type: 'text', x: 30, y: 538, width: 495, height: 14,
      content: '5. TERMINATION', style: { fontSize: 9, color: '#1e1b4b', fontWeight: 'bold' } },
    { id: id('term-div'), type: 'rect', x: 30, y: 554, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('term'), type: 'richtext', x: 30, y: 560, width: 535, height: 44,
      htmlContent: '<p>Either party may terminate this Agreement for material breach with 30 days written notice if the breach is not cured. Upon termination, all rights revert to the Licensor and the Licensee shall cease all use of the Licensed IP immediately.</p>' },
    { id: id('sig-licensor'), type: 'signature', x: 30, y: 628, width: 230, height: 70,
      signatureLabel: 'Licensor Signature & Date' },
    { id: id('sig-licensee'), type: 'signature', x: 335, y: 628, width: 230, height: 70,
      signatureLabel: 'Licensee Signature & Date' },
  ];
}

function buildSettlementAgreement(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#7f1d1d', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 16, width: 535, height: 28,
      content: 'SETTLEMENT AGREEMENT', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('wout-prej'), type: 'text', x: 30, y: 68, width: 535, height: 14,
      content: '– WITHOUT PREJUDICE & SUBJECT TO CONTRACT –', style: { fontSize: 8, color: '#991b1b', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('parties'), type: 'richtext', x: 30, y: 90, width: 535, height: 66,
      htmlContent: '<p><strong>Party A ("Claimant"):</strong> [Name], [Address], represented by [Solicitor / Legal Counsel]<br/><strong>Party B ("Respondent"):</strong> [Name / Company], [Address], represented by [Solicitor / Legal Counsel]<br/>This Settlement Agreement is entered into on <strong>[Date]</strong>.</p>' },
    { id: id('dispute-lbl'), type: 'text', x: 30, y: 166, width: 495, height: 14,
      content: '1. BACKGROUND & DISPUTE', style: { fontSize: 9, color: '#7f1d1d', fontWeight: 'bold' } },
    { id: id('dispute-div'), type: 'rect', x: 30, y: 182, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('dispute'), type: 'richtext', x: 30, y: 188, width: 535, height: 60,
      htmlContent: '<p>[Summary of the dispute or claim — e.g., "A dispute has arisen between the parties in connection with [matter description], which the parties now wish to resolve without admission of liability on either side."]</p>' },
    { id: id('settlement-lbl'), type: 'text', x: 30, y: 258, width: 495, height: 14,
      content: '2. SETTLEMENT TERMS', style: { fontSize: 9, color: '#7f1d1d', fontWeight: 'bold' } },
    { id: id('settlement-div'), type: 'rect', x: 30, y: 274, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('settlement-tbl'), type: 'table', x: 30, y: 280, width: 535, height: 86,
      style: { rows: 4, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#991b1b',
      columnWidths: [210, 325], columnAlignments: ['left', 'left'],
      cellData: [
        ['TERM', 'DETAILS'],
        ['Settlement Amount', '£[Amount] (payable by Party B to Party A)'],
        ['Payment Date', '[Date] by bank transfer to [Account details]'],
        ['Additional Terms', '[Any additional non-monetary terms]'],
      ] },
    { id: id('release-lbl'), type: 'text', x: 30, y: 378, width: 495, height: 14,
      content: '3. FULL & FINAL RELEASE OF CLAIMS', style: { fontSize: 9, color: '#7f1d1d', fontWeight: 'bold' } },
    { id: id('release-div'), type: 'rect', x: 30, y: 394, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('release'), type: 'richtext', x: 30, y: 400, width: 535, height: 66,
      htmlContent: '<p>In full and final settlement, Party A agrees to release Party B from all claims, demands, liabilities and causes of action arising from or related to the above dispute, whether known or unknown, past, present or future. This release includes all legal costs and interest.</p>' },
    { id: id('conf-lbl'), type: 'text', x: 30, y: 476, width: 495, height: 14,
      content: '4. CONFIDENTIALITY', style: { fontSize: 9, color: '#7f1d1d', fontWeight: 'bold' } },
    { id: id('conf-div'), type: 'rect', x: 30, y: 492, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('conf'), type: 'richtext', x: 30, y: 498, width: 535, height: 52,
      htmlContent: '<p>Both parties agree to maintain strict confidentiality regarding the existence and terms of this Settlement Agreement. Neither party shall disclose the terms to any third party without the other\'s written consent, except as required by law or to professional advisers.</p>' },
    { id: id('sig-a'), type: 'signature', x: 30, y: 572, width: 230, height: 70,
      signatureLabel: 'Party A (Claimant) Signature & Date' },
    { id: id('sig-b'), type: 'signature', x: 335, y: 572, width: 230, height: 70,
      signatureLabel: 'Party B (Respondent) Signature & Date' },
  ];
}


// ═══════════════════════════════════════════════════════════════
// REMAINING FORMS (Section 11)
// ═══════════════════════════════════════════════════════════════

function buildEventRegistrationForm(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 66,
      style: { backgroundColor: '#4c1d95', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 14, width: 535, height: 22,
      content: 'EVENT REGISTRATION FORM', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('event-name'), type: 'text', x: 30, y: 40, width: 535, height: 14,
      content: '[Event Name] · [Date] · [Venue]', style: { fontSize: 9, color: '#c4b5fd', textAlign: 'center' } },
    { id: id('attendee-lbl'), type: 'text', x: 30, y: 86, width: 495, height: 14,
      content: 'ATTENDEE DETAILS', style: { fontSize: 9, color: '#4c1d95', fontWeight: 'bold' } },
    { id: id('f-name'), type: 'field', x: 30, y: 106, width: 252, height: 54,
      fieldLabel: 'First Name', fieldName: 'first_name', required: true },
    { id: id('f-surname'), type: 'field', x: 313, y: 106, width: 252, height: 54,
      fieldLabel: 'Last Name', fieldName: 'last_name', required: true },
    { id: id('f-email'), type: 'field', x: 30, y: 172, width: 252, height: 54,
      fieldLabel: 'Email Address', fieldName: 'email', required: true },
    { id: id('f-phone'), type: 'field', x: 313, y: 172, width: 252, height: 54,
      fieldLabel: 'Phone Number', fieldName: 'phone', required: false },
    { id: id('f-org'), type: 'field', x: 30, y: 238, width: 535, height: 54,
      fieldLabel: 'Organisation / Company', fieldName: 'organisation', required: false },
    { id: id('f-role'), type: 'field', x: 30, y: 304, width: 252, height: 54,
      fieldLabel: 'Job Title / Role', fieldName: 'job_title', required: false },
    { id: id('sessions-lbl'), type: 'text', x: 30, y: 374, width: 495, height: 14,
      content: 'SESSION SELECTION', style: { fontSize: 9, color: '#4c1d95', fontWeight: 'bold' } },
    { id: id('s-div'), type: 'rect', x: 30, y: 390, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('chk-s1'), type: 'checkbox', x: 30, y: 398, width: 535, height: 36,
      fieldLabel: 'Session A (09:00–10:30) — Opening Keynote & Panel: Innovation in Practice', fieldName: 'session_a', required: false },
    { id: id('chk-s2'), type: 'checkbox', x: 30, y: 436, width: 535, height: 36,
      fieldLabel: 'Session B (11:00–12:30) — Workshop Stream 1: Digital Transformation', fieldName: 'session_b', required: false },
    { id: id('chk-s3'), type: 'checkbox', x: 30, y: 474, width: 535, height: 36,
      fieldLabel: 'Session C (14:00–15:30) — Workshop Stream 2: Leadership & Culture', fieldName: 'session_c', required: false },
    { id: id('chk-s4'), type: 'checkbox', x: 30, y: 512, width: 535, height: 36,
      fieldLabel: 'Session D (16:00–17:30) — Closing Keynote & Networking Reception', fieldName: 'session_d', required: false },
    { id: id('dietary-lbl'), type: 'text', x: 30, y: 562, width: 495, height: 14,
      content: 'DIETARY REQUIREMENTS', style: { fontSize: 9, color: '#4c1d95', fontWeight: 'bold' } },
    { id: id('chk-veg'), type: 'checkbox', x: 30, y: 580, width: 170, height: 36,
      fieldLabel: 'Vegetarian', fieldName: 'dietary_veg', required: false },
    { id: id('chk-vegan'), type: 'checkbox', x: 210, y: 580, width: 170, height: 36,
      fieldLabel: 'Vegan', fieldName: 'dietary_vegan', required: false },
    { id: id('chk-gf'), type: 'checkbox', x: 390, y: 580, width: 175, height: 36,
      fieldLabel: 'Gluten-Free', fieldName: 'dietary_gf', required: false },
    { id: id('f-other-diet'), type: 'field', x: 30, y: 624, width: 535, height: 54,
      fieldLabel: 'Other dietary requirements or allergies', fieldName: 'dietary_other', required: false },
    { id: id('chk-terms'), type: 'checkbox', x: 30, y: 690, width: 535, height: 36,
      fieldLabel: 'I agree to the event terms, cancellation policy, and consent to my details being used for event administration.', fieldName: 'terms_accepted', required: true },
    { id: id('sig'), type: 'signature', x: 30, y: 738, width: 220, height: 66,
      signatureLabel: 'Attendee Signature & Date' },
  ];
}

function buildMembershipApplicationForm(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 66,
      style: { backgroundColor: '#0f4c81', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 14, width: 535, height: 22,
      content: 'MEMBERSHIP APPLICATION FORM', style: { fontSize: 15, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('org-name'), type: 'text', x: 30, y: 40, width: 535, height: 14,
      content: '[Organisation Name]', style: { fontSize: 9, color: '#93c5fd', textAlign: 'center' } },
    { id: id('personal-lbl'), type: 'text', x: 30, y: 86, width: 495, height: 14,
      content: 'PERSONAL INFORMATION', style: { fontSize: 9, color: '#0f4c81', fontWeight: 'bold' } },
    { id: id('f-first'), type: 'field', x: 30, y: 106, width: 252, height: 54,
      fieldLabel: 'First Name', fieldName: 'first_name', required: true },
    { id: id('f-last'), type: 'field', x: 313, y: 106, width: 252, height: 54,
      fieldLabel: 'Last Name', fieldName: 'last_name', required: true },
    { id: id('f-dob'), type: 'field', x: 30, y: 172, width: 252, height: 54,
      fieldLabel: 'Date of Birth', fieldName: 'dob', required: true },
    { id: id('f-gender'), type: 'field', x: 313, y: 172, width: 252, height: 54,
      fieldLabel: 'Gender (optional)', fieldName: 'gender', required: false },
    { id: id('f-email'), type: 'field', x: 30, y: 238, width: 252, height: 54,
      fieldLabel: 'Email Address', fieldName: 'email', required: true },
    { id: id('f-phone'), type: 'field', x: 313, y: 238, width: 252, height: 54,
      fieldLabel: 'Phone Number', fieldName: 'phone', required: true },
    { id: id('f-address'), type: 'field', x: 30, y: 304, width: 535, height: 54,
      fieldLabel: 'Home Address', fieldName: 'address', required: true },
    { id: id('tier-lbl'), type: 'text', x: 30, y: 374, width: 495, height: 14,
      content: 'MEMBERSHIP TIER SELECTION', style: { fontSize: 9, color: '#0f4c81', fontWeight: 'bold' } },
    { id: id('tier-tbl'), type: 'table', x: 30, y: 390, width: 535, height: 86,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#dbeafe', cellPadding: 10 },
      headerRow: true, headerBgColor: '#1e40af', zebraEnabled: true, zebraColor: '#eff6ff',
      columnWidths: [180, 230, 125], columnAlignments: ['left', 'left', 'right'],
      cellData: [
        ['TIER', 'BENEFITS', 'ANNUAL FEE'],
        ['Associate', 'Newsletter, event discounts', '£25'],
        ['Full Member', 'All above + voting rights, directory listing', '£75'],
        ['Corporate', 'All above + 5 staff memberships, sponsor logo', '£350'],
      ] },
    { id: id('f-tier'), type: 'field', x: 30, y: 484, width: 535, height: 54,
      fieldLabel: 'Selected Membership Tier', fieldName: 'membership_tier', required: true },
    { id: id('payment-lbl'), type: 'text', x: 30, y: 550, width: 495, height: 14,
      content: 'PAYMENT DETAILS', style: { fontSize: 9, color: '#0f4c81', fontWeight: 'bold' } },
    { id: id('f-card'), type: 'field', x: 30, y: 570, width: 535, height: 54,
      fieldLabel: 'Preferred Payment Method (Bank Transfer / Card / Cheque)', fieldName: 'payment_method', required: true },
    { id: id('chk-terms'), type: 'checkbox', x: 30, y: 636, width: 535, height: 36,
      fieldLabel: 'I agree to the membership terms, privacy policy, and code of conduct.', fieldName: 'terms_accepted', required: true },
    { id: id('sig'), type: 'signature', x: 30, y: 686, width: 220, height: 66,
      signatureLabel: 'Applicant Signature & Date' },
  ];
}

function buildMedicalHistoryForm(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 66,
      style: { backgroundColor: '#0c4a6e', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 14, width: 535, height: 22,
      content: 'MEDICAL HISTORY & PATIENT INTAKE FORM', style: { fontSize: 13, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('clinic'), type: 'text', x: 30, y: 40, width: 535, height: 14,
      content: '[Clinic / Practice Name] — Strictly Confidential', style: { fontSize: 9, color: '#7dd3fc', textAlign: 'center' } },
    { id: id('personal-lbl'), type: 'text', x: 30, y: 86, width: 495, height: 14,
      content: 'PERSONAL INFORMATION', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('f-name'), type: 'field', x: 30, y: 106, width: 252, height: 54,
      fieldLabel: 'Full Name', fieldName: 'full_name', required: true },
    { id: id('f-dob'), type: 'field', x: 313, y: 106, width: 252, height: 54,
      fieldLabel: 'Date of Birth', fieldName: 'dob', required: true },
    { id: id('f-nhs'), type: 'field', x: 30, y: 172, width: 252, height: 54,
      fieldLabel: 'NHS / Patient Number', fieldName: 'patient_no', required: false },
    { id: id('f-gp'), type: 'field', x: 313, y: 172, width: 252, height: 54,
      fieldLabel: 'GP / Referring Doctor', fieldName: 'gp_name', required: false },
    { id: id('f-phone'), type: 'field', x: 30, y: 238, width: 252, height: 54,
      fieldLabel: 'Emergency Contact Name & Phone', fieldName: 'emergency_contact', required: true },
    { id: id('meds-lbl'), type: 'text', x: 30, y: 308, width: 495, height: 14,
      content: 'CURRENT MEDICATIONS', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('meds-tbl'), type: 'table', x: 30, y: 324, width: 535, height: 86,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#075985',
      columnWidths: [230, 185, 120], columnAlignments: ['left', 'left', 'center'],
      cellData: [
        ['MEDICATION NAME', 'DOSAGE / FREQUENCY', 'PRESCRIBING DOCTOR'],
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
      ] },
    { id: id('allergy-lbl'), type: 'text', x: 30, y: 420, width: 495, height: 14,
      content: 'KNOWN ALLERGIES', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('chk-pollen'), type: 'checkbox', x: 30, y: 440, width: 170, height: 36,
      fieldLabel: 'Pollen / Hayfever', fieldName: 'allergy_pollen', required: false },
    { id: id('chk-nuts'), type: 'checkbox', x: 210, y: 440, width: 170, height: 36,
      fieldLabel: 'Nuts', fieldName: 'allergy_nuts', required: false },
    { id: id('chk-penicillin'), type: 'checkbox', x: 390, y: 440, width: 175, height: 36,
      fieldLabel: 'Penicillin', fieldName: 'allergy_penicillin', required: false },
    { id: id('chk-latex'), type: 'checkbox', x: 30, y: 480, width: 170, height: 36,
      fieldLabel: 'Latex', fieldName: 'allergy_latex', required: false },
    { id: id('chk-aspirin'), type: 'checkbox', x: 210, y: 480, width: 170, height: 36,
      fieldLabel: 'Aspirin / NSAIDs', fieldName: 'allergy_aspirin', required: false },
    { id: id('f-other-allergy'), type: 'field', x: 30, y: 524, width: 535, height: 54,
      fieldLabel: 'Other allergies (specify)', fieldName: 'allergy_other', required: false },
    { id: id('history-lbl'), type: 'text', x: 30, y: 590, width: 495, height: 14,
      content: 'MEDICAL HISTORY', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('chk-diabetes'), type: 'checkbox', x: 30, y: 610, width: 170, height: 36,
      fieldLabel: 'Diabetes', fieldName: 'hx_diabetes', required: false },
    { id: id('chk-heart'), type: 'checkbox', x: 210, y: 610, width: 170, height: 36,
      fieldLabel: 'Heart Disease', fieldName: 'hx_heart', required: false },
    { id: id('chk-bp'), type: 'checkbox', x: 390, y: 610, width: 175, height: 36,
      fieldLabel: 'High Blood Pressure', fieldName: 'hx_bp', required: false },
    { id: id('chk-consent'), type: 'checkbox', x: 30, y: 656, width: 535, height: 36,
      fieldLabel: 'I consent to my medical information being used for treatment purposes and shared with relevant clinical staff.', fieldName: 'consent', required: true },
    { id: id('sig'), type: 'signature', x: 30, y: 704, width: 220, height: 66,
      signatureLabel: 'Patient Signature & Date' },
  ];
}

function buildSupplierRegistrationForm(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 66,
      style: { backgroundColor: '#1c1917', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 14, width: 535, height: 22,
      content: 'SUPPLIER / VENDOR REGISTRATION FORM', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('notice'), type: 'text', x: 30, y: 40, width: 535, height: 14,
      content: 'For internal procurement use only — complete all required fields', style: { fontSize: 9, color: '#a8a29e', textAlign: 'center' } },
    { id: id('company-lbl'), type: 'text', x: 30, y: 86, width: 495, height: 14,
      content: 'COMPANY INFORMATION', style: { fontSize: 9, color: '#1c1917', fontWeight: 'bold' } },
    { id: id('f-co-name'), type: 'field', x: 30, y: 106, width: 535, height: 54,
      fieldLabel: 'Company / Trading Name', fieldName: 'company_name', required: true },
    { id: id('f-reg'), type: 'field', x: 30, y: 172, width: 252, height: 54,
      fieldLabel: 'Company Registration Number', fieldName: 'company_reg', required: true },
    { id: id('f-vat'), type: 'field', x: 313, y: 172, width: 252, height: 54,
      fieldLabel: 'VAT / Tax ID Number', fieldName: 'vat_no', required: false },
    { id: id('f-address'), type: 'field', x: 30, y: 238, width: 535, height: 54,
      fieldLabel: 'Registered / Trading Address', fieldName: 'address', required: true },
    { id: id('f-contact'), type: 'field', x: 30, y: 304, width: 252, height: 54,
      fieldLabel: 'Primary Contact Name', fieldName: 'contact_name', required: true },
    { id: id('f-email'), type: 'field', x: 313, y: 304, width: 252, height: 54,
      fieldLabel: 'Contact Email', fieldName: 'contact_email', required: true },
    { id: id('bank-lbl'), type: 'text', x: 30, y: 374, width: 495, height: 14,
      content: 'BANK DETAILS', style: { fontSize: 9, color: '#1c1917', fontWeight: 'bold' } },
    { id: id('f-bank'), type: 'field', x: 30, y: 394, width: 252, height: 54,
      fieldLabel: 'Bank Name', fieldName: 'bank_name', required: true },
    { id: id('f-account'), type: 'field', x: 313, y: 394, width: 252, height: 54,
      fieldLabel: 'Account Number', fieldName: 'account_no', required: true },
    { id: id('f-sort'), type: 'field', x: 30, y: 460, width: 252, height: 54,
      fieldLabel: 'Sort Code / IBAN', fieldName: 'sort_code', required: true },
    { id: id('f-swift'), type: 'field', x: 313, y: 460, width: 252, height: 54,
      fieldLabel: 'SWIFT / BIC Code', fieldName: 'swift', required: false },
    { id: id('cats-lbl'), type: 'text', x: 30, y: 530, width: 495, height: 14,
      content: 'PRODUCT / SERVICE CATEGORIES', style: { fontSize: 9, color: '#1c1917', fontWeight: 'bold' } },
    { id: id('chk-it'), type: 'checkbox', x: 30, y: 550, width: 165, height: 36,
      fieldLabel: 'IT & Technology', fieldName: 'cat_it', required: false },
    { id: id('chk-maint'), type: 'checkbox', x: 205, y: 550, width: 165, height: 36,
      fieldLabel: 'Facilities & Maintenance', fieldName: 'cat_facilities', required: false },
    { id: id('chk-office'), type: 'checkbox', x: 380, y: 550, width: 185, height: 36,
      fieldLabel: 'Office Supplies', fieldName: 'cat_office', required: false },
    { id: id('chk-compliance'), type: 'checkbox', x: 30, y: 598, width: 535, height: 36,
      fieldLabel: 'I confirm that all information provided is accurate and that our company complies with applicable tax, employment and data protection laws.', fieldName: 'compliance_declaration', required: true },
    { id: id('sig'), type: 'signature', x: 30, y: 646, width: 220, height: 66,
      signatureLabel: 'Authorised Signatory & Date' },
  ];
}

function buildLoanApplicationForm(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 66,
      style: { backgroundColor: '#0f4c81', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 14, width: 535, height: 22,
      content: 'LOAN / CREDIT APPLICATION FORM', style: { fontSize: 15, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('inst'), type: 'text', x: 30, y: 40, width: 535, height: 14,
      content: '[Institution Name] — Personal & Business Finance', style: { fontSize: 9, color: '#93c5fd', textAlign: 'center' } },
    { id: id('personal-lbl'), type: 'text', x: 30, y: 86, width: 495, height: 14,
      content: 'APPLICANT INFORMATION', style: { fontSize: 9, color: '#0f4c81', fontWeight: 'bold' } },
    { id: id('f-name'), type: 'field', x: 30, y: 106, width: 252, height: 54,
      fieldLabel: 'Full Legal Name', fieldName: 'full_name', required: true },
    { id: id('f-dob'), type: 'field', x: 313, y: 106, width: 252, height: 54,
      fieldLabel: 'Date of Birth', fieldName: 'dob', required: true },
    { id: id('f-id'), type: 'field', x: 30, y: 172, width: 252, height: 54,
      fieldLabel: 'ID / Passport Number', fieldName: 'id_no', required: true },
    { id: id('f-address'), type: 'field', x: 313, y: 172, width: 252, height: 54,
      fieldLabel: 'Residential Address', fieldName: 'address', required: true },
    { id: id('employment-lbl'), type: 'text', x: 30, y: 242, width: 495, height: 14,
      content: 'EMPLOYMENT & INCOME', style: { fontSize: 9, color: '#0f4c81', fontWeight: 'bold' } },
    { id: id('f-employer'), type: 'field', x: 30, y: 262, width: 252, height: 54,
      fieldLabel: 'Employer / Business Name', fieldName: 'employer', required: true },
    { id: id('f-emptype'), type: 'field', x: 313, y: 262, width: 252, height: 54,
      fieldLabel: 'Employment Type', fieldName: 'employment_type', required: true },
    { id: id('f-income'), type: 'field', x: 30, y: 328, width: 252, height: 54,
      fieldLabel: 'Annual Gross Income (£)', fieldName: 'gross_income', required: true },
    { id: id('f-other-income'), type: 'field', x: 313, y: 328, width: 252, height: 54,
      fieldLabel: 'Other Income / Benefits (£)', fieldName: 'other_income', required: false },
    { id: id('loan-lbl'), type: 'text', x: 30, y: 398, width: 495, height: 14,
      content: 'LOAN REQUEST', style: { fontSize: 9, color: '#0f4c81', fontWeight: 'bold' } },
    { id: id('f-amount'), type: 'field', x: 30, y: 418, width: 252, height: 54,
      fieldLabel: 'Loan Amount Requested (£)', fieldName: 'loan_amount', required: true },
    { id: id('f-purpose'), type: 'field', x: 313, y: 418, width: 252, height: 54,
      fieldLabel: 'Purpose of Loan', fieldName: 'loan_purpose', required: true },
    { id: id('f-term'), type: 'field', x: 30, y: 484, width: 252, height: 54,
      fieldLabel: 'Preferred Loan Term (months)', fieldName: 'loan_term', required: true },
    { id: id('collateral-lbl'), type: 'text', x: 30, y: 554, width: 495, height: 14,
      content: 'COLLATERAL (if applicable)', style: { fontSize: 9, color: '#0f4c81', fontWeight: 'bold' } },
    { id: id('f-collateral'), type: 'field', x: 30, y: 574, width: 535, height: 54,
      fieldLabel: 'Collateral Description & Estimated Value', fieldName: 'collateral', required: false },
    { id: id('chk-declaration'), type: 'checkbox', x: 30, y: 640, width: 535, height: 36,
      fieldLabel: 'I declare that all information provided is true and accurate. I consent to credit checks and understand that false information may result in rejection or legal action.', fieldName: 'declaration', required: true },
    { id: id('sig'), type: 'signature', x: 30, y: 690, width: 220, height: 66,
      signatureLabel: 'Applicant Signature & Date' },
  ];
}

// ═══════════════════════════════════════════════════════════════
// NEWSLETTER / BROCHURE (Section 12)
// ═══════════════════════════════════════════════════════════════

function buildCompanyNewsletter(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 80,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 14, width: 400, height: 28,
      content: 'THE ACME INSIDER', style: { fontSize: 22, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('issue'), type: 'text', x: 30, y: 46, width: 400, height: 14,
      content: 'MONTHLY COMPANY NEWSLETTER', style: { fontSize: 9, color: '#93c5fd', fontWeight: 'bold' } },
    { id: id('date'), type: 'text', x: 450, y: 46, width: 115, height: 14,
      content: 'May 2026 | Issue 42', style: { fontSize: 8, color: '#93c5fd', textAlign: 'right' } },
    { id: id('hero-lbl'), type: 'rect', x: 0, y: 80, width: 595, height: 4,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('lead-art'), type: 'richtext', x: 30, y: 100, width: 350, height: 120,
      htmlContent: '<p><strong style="font-size:14px">Q1 Results: Record Revenue Quarter</strong></p><p>We are thrilled to announce that Q1 2026 delivered our strongest quarterly performance in company history, with revenue up 18% year-on-year. CEO Jane Smith shares what this means for our ambitious growth plans ahead...</p>' },
    { id: id('callout-bg'), type: 'rect', x: 400, y: 100, width: 165, height: 120,
      style: { backgroundColor: '#eff6ff', borderWidth: 1, borderColor: '#bfdbfe' } },
    { id: id('callout'), type: 'richtext', x: 410, y: 110, width: 145, height: 100,
      htmlContent: '<p><strong>IN THIS ISSUE</strong></p><ul style="font-size:8px"><li>Q1 Results</li><li>New Office Opening</li><li>Employee Spotlight</li><li>Upcoming Events</li><li>Benefits Update</li></ul>' },
    { id: id('div1'), type: 'rect', x: 0, y: 232, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('col1-lbl'), type: 'text', x: 30, y: 244, width: 255, height: 14,
      content: 'NEW OFFICE OPENING — MANCHESTER', style: { fontSize: 8, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('col1'), type: 'richtext', x: 30, y: 260, width: 255, height: 120,
      htmlContent: '<p>We are delighted to announce the opening of our new Manchester office at 42 Spinningfields Square, set to open 1 July 2026. The 8,000 sq ft space will house 80 colleagues from our Northern operations team...</p><p>[Image placeholder: office exterior photo]</p>' },
    { id: id('col2-lbl'), type: 'text', x: 310, y: 244, width: 255, height: 14,
      content: 'EMPLOYEE SPOTLIGHT', style: { fontSize: 8, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('col2'), type: 'richtext', x: 310, y: 260, width: 255, height: 120,
      htmlContent: '<p><strong>Meet Sarah Chen, Lead UX Designer</strong></p><p>[Photo placeholder]</p><p>"Working here feels like being part of a family that genuinely cares about innovation. Every day I get to solve real problems for real people." Sarah joined in 2022 and has shipped 14 product features...</p>' },
    { id: id('div2'), type: 'rect', x: 0, y: 392, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('events-lbl'), type: 'text', x: 30, y: 404, width: 495, height: 14,
      content: 'UPCOMING EVENTS', style: { fontSize: 8, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('events-tbl'), type: 'table', x: 30, y: 420, width: 535, height: 86,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#dbeafe', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e3a5f', zebraEnabled: true, zebraColor: '#eff6ff',
      columnWidths: [120, 280, 135], columnAlignments: ['center', 'left', 'left'],
      cellData: [
        ['DATE', 'EVENT', 'LOCATION'],
        ['5 Jun 2026', 'Town Hall: Q1 Review & Q2 Preview', 'All offices (hybrid)'],
        ['12 Jun 2026', 'Wellbeing Week Kickoff', 'London HQ + virtual'],
        ['20 Jun 2026', 'Summer Social', 'Rooftop, London HQ'],
      ] },
    { id: id('div3'), type: 'rect', x: 0, y: 518, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('benefits-lbl'), type: 'text', x: 30, y: 530, width: 495, height: 14,
      content: 'BENEFITS REMINDER: ENHANCED PARENTAL LEAVE FROM JUNE', style: { fontSize: 8, color: '#dc2626', fontWeight: 'bold' } },
    { id: id('benefits'), type: 'richtext', x: 30, y: 546, width: 535, height: 52,
      htmlContent: '<p>Effective 1 June 2026, we are enhancing our parental leave policy to 26 weeks full pay for primary caregivers (up from 16 weeks). Secondary caregivers receive 4 weeks full pay. HR will send full details by email. Questions? Contact people@acme.com.</p>' },
    { id: id('ft-bg'), type: 'rect', x: 0, y: 812, width: 595, height: 30,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 820, width: 595, height: 12,
      content: 'The Acme Insider is an internal publication. To unsubscribe from email delivery, contact comms@acme.com.',
      style: { fontSize: 7, color: '#94a3b8', textAlign: 'center' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Newsletter — mirrored from buildCompanyNewsletter, the most
// asymmetric template in this set: lead article + sidebar callout swap
// sides, the two-column body (col1/col2) swaps, and the events table's
// columns are reversed.
// ─────────────────────────────────────────────────────────────
function buildNewsletterArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 80,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 165, y: 14, width: 400, height: 28,
      content: 'نشرة أكمي الداخلية', style: { fontSize: 20, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('issue'), type: 'text', x: 165, y: 46, width: 400, height: 14,
      content: 'النشرة الشهرية للشركة', style: { fontSize: 9, color: '#93c5fd', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('date'), type: 'text', x: 30, y: 46, width: 115, height: 14,
      content: 'مايو 2026 | العدد 42', style: { fontSize: 8, color: '#93c5fd', textAlign: 'left' }, ...rtl },
    { id: id('hero-lbl'), type: 'rect', x: 0, y: 80, width: 595, height: 4,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('lead-art'), type: 'richtext', x: 215, y: 100, width: 350, height: 120,
      htmlContent: '<div style="text-align:right; direction:rtl"><p><strong style="font-size:14px">نتائج الربع الأول: ربع بأعلى إيرادات</strong></p><p>يسعدنا الإعلان أن الربع الأول من عام 2026 حقق أقوى أداء ربعي في تاريخ الشركة، بارتفاع الإيرادات بنسبة 18% على أساس سنوي. تشارككم الرئيسة التنفيذية جين سميث ما يعنيه ذلك لخططنا الطموحة للنمو في المرحلة القادمة...</p></div>',
      ...rtl },
    { id: id('callout-bg'), type: 'rect', x: 30, y: 100, width: 165, height: 120,
      style: { backgroundColor: '#eff6ff', borderWidth: 1, borderColor: '#bfdbfe' } },
    { id: id('callout'), type: 'richtext', x: 40, y: 110, width: 145, height: 100,
      htmlContent: '<div style="text-align:right; direction:rtl"><p><strong>في هذا العدد</strong></p><ul style="font-size:8px"><li>نتائج الربع الأول</li><li>افتتاح مكتب جديد</li><li>تسليط الضوء على موظف</li><li>الفعاليات القادمة</li><li>تحديث المزايا</li></ul></div>',
      ...rtl },
    { id: id('div1'), type: 'rect', x: 0, y: 232, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('col1-lbl'), type: 'text', x: 310, y: 244, width: 255, height: 14,
      content: 'افتتاح مكتب جديد — مانشستر', style: { fontSize: 8, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('col1'), type: 'richtext', x: 310, y: 260, width: 255, height: 120,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>يسعدنا الإعلان عن افتتاح مكتبنا الجديد في مانشستر بموقع 42 سبينينج فيلدز سكوير، المقرر افتتاحه في 1 يوليو 2026. ستستوعب المساحة البالغة 8,000 قدم مربع 80 زميلاً من فريق عمليات الشمال...</p><p>[عنصر نائب للصورة: صورة خارجية للمكتب]</p></div>',
      ...rtl },
    { id: id('col2-lbl'), type: 'text', x: 30, y: 244, width: 255, height: 14,
      content: 'تسليط الضوء على موظف', style: { fontSize: 8, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('col2'), type: 'richtext', x: 30, y: 260, width: 255, height: 120,
      htmlContent: '<div style="text-align:right; direction:rtl"><p><strong>تعرّف على سارة الشهري، مصممة تجربة المستخدم الرئيسية</strong></p><p>[عنصر نائب للصورة]</p><p>«العمل هنا يشعرني وكأنني جزء من عائلة تهتم فعليًا بالابتكار. في كل يوم أحل مشكلات حقيقية لأشخاص حقيقيين.» انضمت سارة عام 2022 وأطلقت 14 ميزة منتج...</p></div>',
      ...rtl },
    { id: id('div2'), type: 'rect', x: 0, y: 392, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('events-lbl'), type: 'text', x: 70, y: 404, width: 495, height: 14,
      content: 'الفعاليات القادمة', style: { fontSize: 8, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('events-tbl'), type: 'table', x: 30, y: 420, width: 535, height: 86,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#dbeafe', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e3a5f', zebraEnabled: true, zebraColor: '#eff6ff',
      columnWidths: [135, 280, 120], columnAlignments: ['right', 'right', 'center'],
      cellData: [
        ['الموقع', 'الفعالية', 'التاريخ'],
        ['كل المكاتب (نظام مختلط)', 'اجتماع عام: مراجعة الربع الأول ومعاينة الربع الثاني', '5 يونيو 2026'],
        ['المقر الرئيسي بلندن + افتراضي', 'انطلاق أسبوع الرفاهية', '12 يونيو 2026'],
        ['السطح، المقر الرئيسي بلندن', 'التجمع الصيفي', '20 يونيو 2026'],
      ], ...rtl },
    { id: id('div3'), type: 'rect', x: 0, y: 518, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('benefits-lbl'), type: 'text', x: 70, y: 530, width: 495, height: 14,
      content: 'تذكير بالمزايا: تحسين إجازة الأمومة والأبوة اعتبارًا من يونيو', style: { fontSize: 8, color: '#dc2626', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('benefits'), type: 'richtext', x: 30, y: 546, width: 535, height: 52,
      htmlContent: '<div style="text-align:right; direction:rtl"><p>اعتبارًا من 1 يونيو 2026، نعمل على تحسين سياسة إجازة الأمومة والأبوة إلى 26 أسبوعًا بأجر كامل لمقدم الرعاية الأساسي (ارتفاعًا من 16 أسبوعًا). يحصل مقدم الرعاية الثانوي على 4 أسابيع بأجر كامل. سترسل الموارد البشرية التفاصيل الكاملة عبر البريد الإلكتروني. أسئلة؟ تواصل مع people@acme.com.</p></div>',
      ...rtl },
    { id: id('ft-bg'), type: 'rect', x: 0, y: 812, width: 595, height: 30,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 820, width: 595, height: 12,
      content: 'نشرة أكمي الداخلية هي منشور داخلي. لإلغاء الاشتراك في التسليم عبر البريد الإلكتروني، تواصل مع comms@acme.com.',
      style: { fontSize: 7, color: '#94a3b8', textAlign: 'center' }, ...rtl },
  ];
}

function buildProductLaunchFlyer(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hero-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 280,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('hero-accent'), type: 'rect', x: 0, y: 270, width: 595, height: 8,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('new-badge'), type: 'rect', x: 30, y: 30, width: 68, height: 24,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('new-lbl'), type: 'text', x: 30, y: 36, width: 68, height: 14,
      content: 'NEW', style: { fontSize: 10, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('hero-img'), type: 'rect', x: 340, y: 30, width: 225, height: 220,
      style: { backgroundColor: '#1e293b', borderWidth: 1, borderColor: '#334155' } },
    { id: id('img-lbl'), type: 'text', x: 340, y: 128, width: 225, height: 14,
      content: '[Product Image Placeholder]', style: { fontSize: 8, color: '#475569', textAlign: 'center' } },
    { id: id('product-name'), type: 'text', x: 30, y: 70, width: 295, height: 52,
      content: 'ProMax X1', style: { fontSize: 36, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('tagline'), type: 'text', x: 30, y: 128, width: 295, height: 22,
      content: 'Redefine What\'s Possible', style: { fontSize: 14, color: '#f59e0b' } },
    { id: id('price-badge'), type: 'rect', x: 30, y: 162, width: 160, height: 54,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('price'), type: 'text', x: 30, y: 168, width: 160, height: 32,
      content: '£299', style: { fontSize: 24, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('price-sub'), type: 'text', x: 30, y: 202, width: 160, height: 12,
      content: 'LAUNCH PRICE', style: { fontSize: 7.5, color: '#1e293b', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('features-lbl'), type: 'text', x: 30, y: 302, width: 495, height: 16,
      content: 'KEY FEATURES', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('feat-div'), type: 'rect', x: 30, y: 320, width: 535, height: 2,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('features-tbl'), type: 'table', x: 30, y: 328, width: 535, height: 108,
      style: { rows: 4, columns: 2, borderWidth: 0, borderColor: '#f8fafc', cellPadding: 10 },
      headerRow: false, zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [267, 268], columnAlignments: ['left', 'left'],
      cellData: [
        ['⚡ Ultra-fast 4nm processor', '🔋 72-hour battery life'],
        ['📸 200MP triple camera system', '🛡️ IP68 water & dust resistance'],
        ['🤖 On-device AI assistant', '🔊 360° spatial audio'],
        ['📱 6.8" AMOLED 120Hz display', '💾 1TB internal storage'],
      ] },
    { id: id('avail-lbl'), type: 'text', x: 30, y: 454, width: 495, height: 16,
      content: 'AVAILABLE FROM 1 JUNE 2026', style: { fontSize: 11, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('avail-stores'), type: 'richtext', x: 30, y: 474, width: 535, height: 44,
      htmlContent: '<p>In-store at all 240+ retail partners nationwide · Online at <strong>promax.com</strong> · Free express delivery on launch day orders · 30-day money-back guarantee</p>' },
    { id: id('cta-bg'), type: 'rect', x: 30, y: 530, width: 535, height: 54,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('cta'), type: 'text', x: 30, y: 548, width: 535, height: 22,
      content: 'PRE-ORDER NOW — FREE CASE WORTH £49 WITH EVERY ORDER', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('qr'), type: 'qrcode', x: 240, y: 604, width: 115, height: 115,
      qrValue: 'https://promax.com/pre-order' },
    { id: id('qr-lbl'), type: 'text', x: 200, y: 724, width: 195, height: 14,
      content: 'Scan to pre-order', style: { fontSize: 9, color: '#64748b', textAlign: 'center' } },
  ];
}

function buildTrifoldBrochure(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('cover-bg'), type: 'rect', x: 396, y: 0, width: 199, height: 842,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('cover-accent'), type: 'rect', x: 396, y: 200, width: 199, height: 4,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('cover-title'), type: 'text', x: 416, y: 100, width: 159, height: 80,
      content: 'Your Perfect Partner', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('cover-sub'), type: 'text', x: 416, y: 186, width: 159, height: 16,
      content: 'Award-winning services', style: { fontSize: 9, color: '#93c5fd' } },
    { id: id('cover-co'), type: 'text', x: 416, y: 680, width: 159, height: 16,
      content: '[Company Name]', style: { fontSize: 11, color: '#f59e0b', fontWeight: 'bold' } },
    { id: id('cover-web'), type: 'text', x: 416, y: 700, width: 159, height: 14,
      content: 'www.yourcompany.com', style: { fontSize: 8, color: '#93c5fd' } },
    { id: id('panel2-lbl'), type: 'text', x: 10, y: 20, width: 175, height: 16,
      content: 'CONTACT US', style: { fontSize: 10, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('panel2-div'), type: 'rect', x: 10, y: 38, width: 175, height: 2,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('panel2-contact'), type: 'richtext', x: 10, y: 46, width: 175, height: 140,
      htmlContent: '<p><strong>[Company Name]</strong><br/>[Street Address]<br/>[City, Postcode]<br/><br/>📞 [Phone Number]<br/>📧 [Email Address]<br/>🌐 www.yourcompany.com</p>' },
    { id: id('panel2-hours'), type: 'richtext', x: 10, y: 200, width: 175, height: 80,
      htmlContent: '<p><strong>Office Hours</strong><br/>Mon–Fri: 09:00–18:00<br/>Sat: 10:00–14:00<br/>Sun: Closed</p>' },
    { id: id('panel2-qr'), type: 'qrcode', x: 46, y: 310, width: 105, height: 105,
      qrValue: 'https://yourcompany.com' },
    { id: id('panel2-qrlbl'), type: 'text', x: 10, y: 422, width: 175, height: 14,
      content: 'Scan to visit our website', style: { fontSize: 8, color: '#64748b', textAlign: 'center' } },
    { id: id('inside-l-lbl'), type: 'text', x: 208, y: 20, width: 175, height: 16,
      content: 'OUR SERVICES', style: { fontSize: 10, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('inside-l-div'), type: 'rect', x: 208, y: 38, width: 175, height: 2,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('svc1'), type: 'richtext', x: 208, y: 50, width: 175, height: 100,
      htmlContent: '<p><strong>Service One</strong><br/>Brief description of your primary service offering and the benefit it provides to clients. Two to three sentences maximum.</p>' },
    { id: id('svc2'), type: 'richtext', x: 208, y: 162, width: 175, height: 100,
      htmlContent: '<p><strong>Service Two</strong><br/>Brief description of your second key service. Highlight the unique value proposition and who it is designed for.</p>' },
    { id: id('svc3'), type: 'richtext', x: 208, y: 274, width: 175, height: 100,
      htmlContent: '<p><strong>Service Three</strong><br/>Brief description of your third key service. Include a notable statistic or client outcome if available.</p>' },
    { id: id('testimonial-bg'), type: 'rect', x: 208, y: 390, width: 175, height: 100,
      style: { backgroundColor: '#eff6ff', borderWidth: 1, borderColor: '#bfdbfe' } },
    { id: id('testimonial'), type: 'richtext', x: 218, y: 398, width: 155, height: 82,
      htmlContent: '<p><em>"Working with them transformed our business. Outstanding results and exceptional service from start to finish."</em><br/><br/><strong>— Jane Doe, CEO, Client Co.</strong></p>' },
  ];
}

function buildRestaurantMenu(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 100,
      style: { backgroundColor: '#1a0a00', borderWidth: 0 } },
    { id: id('restaurant'), type: 'text', x: 30, y: 16, width: 535, height: 36,
      content: 'BELLA CUCINA', style: { fontSize: 28, color: '#d4a853', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('cuisine'), type: 'text', x: 30, y: 56, width: 535, height: 16,
      content: 'AUTHENTIC ITALIAN FINE DINING', style: { fontSize: 9, color: '#a0816a', textAlign: 'center' } },
    { id: id('accent1'), type: 'rect', x: 190, y: 74, width: 215, height: 1,
      style: { backgroundColor: '#d4a853', borderWidth: 0 } },
    { id: id('starters-lbl'), type: 'text', x: 30, y: 116, width: 535, height: 18,
      content: 'ANTIPASTI — STARTERS', style: { fontSize: 12, color: '#1a0a00', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('starters-div'), type: 'rect', x: 100, y: 136, width: 395, height: 1,
      style: { backgroundColor: '#d4a853', borderWidth: 0 } },
    { id: id('starters-tbl'), type: 'table', x: 30, y: 144, width: 535, height: 152,
      style: { rows: 6, columns: 2, borderWidth: 0, borderColor: '#f5f5f5', cellPadding: 10 },
      headerRow: false, zebraEnabled: true, zebraColor: '#fdf8f0',
      columnWidths: [455, 80], columnAlignments: ['left', 'right'],
      cellData: [
        ['Burrata con Pomodori — Fresh burrata, heirloom tomatoes, basil oil, sea salt', '£14'],
        ['Carpaccio di Manzo — Wagyu beef carpaccio, truffle mayo, capers, parmesan', '£18'],
        ['Fritto Misto — Mixed seafood tempura, aioli, lemon', '£16'],
        ['Zuppa del Giorno — Chef\'s daily soup, ciabatta', '£9'],
        ['🌿 Bruschetta Tricolore — Tomato, avocado & pesto on toasted sourdough (V)', '£11'],
        ['Chef\'s Special Antipasto Board — Selection for two to share', '£28'],
      ] },
    { id: id('pasta-lbl'), type: 'text', x: 30, y: 312, width: 535, height: 18,
      content: 'PASTA & RISOTTO', style: { fontSize: 12, color: '#1a0a00', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('pasta-div'), type: 'rect', x: 100, y: 332, width: 395, height: 1,
      style: { backgroundColor: '#d4a853', borderWidth: 0 } },
    { id: id('pasta-tbl'), type: 'table', x: 30, y: 340, width: 535, height: 152,
      style: { rows: 6, columns: 2, borderWidth: 0, borderColor: '#f5f5f5', cellPadding: 10 },
      headerRow: false, zebraEnabled: true, zebraColor: '#fdf8f0',
      columnWidths: [455, 80], columnAlignments: ['left', 'right'],
      cellData: [
        ['Spaghetti Carbonara — Free-range egg, guanciale, pecorino, black pepper', '£22'],
        ['Tagliatelle al Ragù — Slow-cooked Bolognese, 48-hour beef & pork', '£24'],
        ['🌿 Pappardelle ai Funghi — Wild mushrooms, truffle oil, parmesan (V)', '£21'],
        ['Risotto ai Frutti di Mare — King prawns, scallops, cherry tomatoes, bisque', '£28'],
        ['Gnocchi al Gorgonzola — Potato gnocchi, dolcelatte, walnuts, rocket (V)', '£20'],
        ['★ Linguine all\'Aragosta — Whole lobster linguine in spicy tomato sauce', '£48'],
      ] },
    { id: id('main-lbl'), type: 'text', x: 30, y: 508, width: 535, height: 18,
      content: 'SECONDI — MAIN COURSES', style: { fontSize: 12, color: '#1a0a00', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('main-div'), type: 'rect', x: 100, y: 528, width: 395, height: 1,
      style: { backgroundColor: '#d4a853', borderWidth: 0 } },
    { id: id('main-tbl'), type: 'table', x: 30, y: 536, width: 535, height: 130,
      style: { rows: 5, columns: 2, borderWidth: 0, borderColor: '#f5f5f5', cellPadding: 10 },
      headerRow: false, zebraEnabled: true, zebraColor: '#fdf8f0',
      columnWidths: [455, 80], columnAlignments: ['left', 'right'],
      cellData: [
        ['Bistecca Fiorentina (500g) — Dry-aged T-bone, rosemary potatoes, salsa verde', '£58'],
        ['Branzino al Forno — Sea bass, lemon caper butter, samphire, potato purée', '£34'],
        ['Vitello Milanese — Breaded veal cutlet, rocket, tomato & capers', '£38'],
        ['🌿 Melanzane alla Parmigiana — Baked aubergine, mozzarella, basil tomato (V)', '£22'],
        ['Pollo alla Cacciatora — Free-range chicken thigh, olives, rosemary, polenta', '£28'],
      ] },
    { id: id('chef-badge-bg'), type: 'rect', x: 30, y: 682, width: 535, height: 36,
      style: { backgroundColor: '#1a0a00', borderWidth: 0 } },
    { id: id('chef-badge'), type: 'text', x: 30, y: 694, width: 535, height: 14,
      content: '★ Chef\'s Signature Dish  ·  🌿 Vegetarian  ·  Please inform your server of any allergies  ·  Prices include VAT',
      style: { fontSize: 8, color: '#d4a853', textAlign: 'center' } },
  ];
}

function buildServiceCatalogue(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 80,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('co'), type: 'text', x: 30, y: 16, width: 400, height: 22,
      content: '[Company Name]', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('tagline'), type: 'text', x: 30, y: 42, width: 400, height: 14,
      content: 'SERVICE CATALOGUE 2026', style: { fontSize: 9, color: '#93c5fd', fontWeight: 'bold' } },
    { id: id('intro'), type: 'richtext', x: 30, y: 96, width: 535, height: 44,
      htmlContent: '<p>We offer a comprehensive suite of professional services tailored to businesses of all sizes. All packages include dedicated account management and monthly performance reviews.</p>' },
    { id: id('svc-tbl'), type: 'table', x: 30, y: 150, width: 535, height: 460,
      style: { rows: 9, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#1e3a5f', zebraEnabled: true, zebraColor: '#eff6ff',
      columnWidths: [50, 180, 185, 120], columnAlignments: ['center', 'left', 'left', 'right'],
      cellData: [
        ['', 'SERVICE', 'DESCRIPTION', 'FROM'],
        ['⚙️', 'IT Support (Basic)', '24/5 helpdesk, remote monitoring, patch management', '£299/mo'],
        ['⚙️', 'IT Support (Pro)', 'All Basic + on-site engineer, SLA 4hr response', '£699/mo'],
        ['☁️', 'Cloud Hosting (Starter)', 'Managed VPS, 50GB storage, SSL, backups', '£49/mo'],
        ['☁️', 'Cloud Hosting (Enterprise)', 'Dedicated server, unlimited storage, 99.9% SLA', '£499/mo'],
        ['🔒', 'Cybersecurity Audit', 'Penetration test, vulnerability report, remediation plan', '£1,200'],
        ['📊', 'Business Analytics', 'Dashboard setup, monthly reporting, KPI tracking', '£450/mo'],
        ['🎨', 'Brand & Design Package', 'Logo, brand guide, stationery, website design', '£3,500'],
        ['📱', 'Digital Marketing', 'SEO, paid ads, social media management (3 platforms)', '£850/mo'],
      ] },
    { id: id('footer-div'), type: 'rect', x: 0, y: 622, width: 595, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft-contact'), type: 'richtext', x: 30, y: 634, width: 295, height: 66,
      htmlContent: '<p><strong>Get in touch</strong><br/>📞 [Phone] | 📧 [Email]<br/>🌐 www.company.com<br/>All prices ex-VAT. Custom pricing available for enterprise.</p>' },
    { id: id('ft-note'), type: 'richtext', x: 340, y: 634, width: 225, height: 66,
      htmlContent: '<p><strong>Why choose us?</strong><br/>✓ 15 years industry experience<br/>✓ ISO 27001 certified<br/>✓ 98% client retention rate<br/>✓ No long-term contracts</p>' },
  ];
}

function buildNonprofitFlyer(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hero-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 200,
      style: { backgroundColor: '#065f46', borderWidth: 0 } },
    { id: id('hero-tagline'), type: 'text', x: 30, y: 30, width: 535, height: 28,
      content: 'Every Child Deserves a Future', style: { fontSize: 22, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('hero-sub'), type: 'text', x: 30, y: 62, width: 535, height: 16,
      content: '[Organisation Name] — Transforming Lives Since 2008', style: { fontSize: 10, color: '#6ee7b7', textAlign: 'center' } },
    { id: id('stats-row'), type: 'table', x: 30, y: 96, width: 535, height: 82,
      style: { rows: 2, columns: 3, borderWidth: 0, borderColor: '#065f46', cellPadding: 12 },
      headerRow: false, zebraEnabled: false,
      columnWidths: [178, 178, 179], columnAlignments: ['center', 'center', 'center'],
      cellData: [
        ['12,400+', '85', '£4.2M'],
        ['Children Supported', 'Communities Reached', 'Impact Delivered'],
      ] },
    { id: id('hero-accent'), type: 'rect', x: 0, y: 200, width: 595, height: 4,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('story-lbl'), type: 'text', x: 30, y: 224, width: 495, height: 16,
      content: 'MEET AMARA — YOUR DONATION IN ACTION', style: { fontSize: 10, color: '#065f46', fontWeight: 'bold' } },
    { id: id('story-div'), type: 'rect', x: 30, y: 242, width: 535, height: 1,
      style: { backgroundColor: '#059669', borderWidth: 0 } },
    { id: id('story'), type: 'richtext', x: 30, y: 250, width: 350, height: 130,
      htmlContent: '<p>"Before the programme, I had no school, no shoes, and no hope. Now I am in Year 8, top of my class in science, and I want to be a doctor. Thank you for believing in me." — <strong>Amara, age 13, Kenya</strong></p><p>[Photo placeholder: child smiling in school uniform]</p>' },
    { id: id('impact-callout'), type: 'rect', x: 396, y: 250, width: 169, height: 130,
      style: { backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#6ee7b7' } },
    { id: id('impact-callout-txt'), type: 'richtext', x: 406, y: 260, width: 149, height: 110,
      htmlContent: '<p><strong>YOUR £20/MONTH:</strong></p><ul style="font-size:9px"><li>School fees for 1 year</li><li>Uniform & school meals</li><li>Books & supplies</li><li>Health check-ups</li></ul>' },
    { id: id('what-lbl'), type: 'text', x: 30, y: 396, width: 495, height: 16,
      content: 'WHERE YOUR MONEY GOES', style: { fontSize: 10, color: '#065f46', fontWeight: 'bold' } },
    { id: id('alloc-tbl'), type: 'table', x: 30, y: 414, width: 535, height: 86,
      style: { rows: 4, columns: 2, borderWidth: 0, borderColor: '#d1fae5', cellPadding: 10 },
      headerRow: false, zebraEnabled: true, zebraColor: '#f0fdf4',
      columnWidths: [380, 155], columnAlignments: ['left', 'right'],
      cellData: [
        ['🎒 Direct programme costs (education, nutrition, health)', '78%'],
        ['🏗️ Community infrastructure & teacher training', '12%'],
        ['📊 Monitoring, evaluation & reporting', '6%'],
        ['🏢 Administration & fundraising', '4%'],
      ] },
    { id: id('donate-bg'), type: 'rect', x: 0, y: 514, width: 595, height: 80,
      style: { backgroundColor: '#065f46', borderWidth: 0 } },
    { id: id('donate-title'), type: 'text', x: 30, y: 526, width: 400, height: 22,
      content: 'DONATE TODAY AND CHANGE A LIFE', style: { fontSize: 15, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('donate-qr'), type: 'qrcode', x: 448, y: 520, width: 122, height: 122,
      qrValue: 'https://donate.organisation.org' },
    { id: id('donate-web'), type: 'text', x: 30, y: 550, width: 400, height: 14,
      content: 'donate.organisation.org | Registered Charity No. 1234567', style: { fontSize: 9, color: '#6ee7b7' } },
    { id: id('ft-bg'), type: 'rect', x: 0, y: 806, width: 595, height: 36,
      style: { backgroundColor: '#022c22', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 818, width: 595, height: 12,
      content: '[Organisation Name] is a registered charity. All donations are tax-deductible. Financial reports available at organisation.org/transparency.',
      style: { fontSize: 7, color: '#6ee7b7', textAlign: 'center' } },
  ];
}

function buildRealEstateFlyer(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hero-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 280,
      style: { backgroundColor: '#1e293b', borderWidth: 0 } },
    { id: id('hero-lbl'), type: 'text', x: 30, y: 128, width: 535, height: 14,
      content: '[Property Photo — Full bleed hero image]', style: { fontSize: 9, color: '#94a3b8', textAlign: 'center' } },
    { id: id('price-badge-bg'), type: 'rect', x: 0, y: 244, width: 595, height: 60,
      style: { backgroundColor: 'rgba(0,0,0,0.7)', borderWidth: 0 } },
    { id: id('price'), type: 'text', x: 30, y: 254, width: 300, height: 32,
      content: '£ 485,000', style: { fontSize: 24, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('status'), type: 'rect', x: 350, y: 258, width: 130, height: 24,
      style: { backgroundColor: '#16a34a', borderWidth: 0 } },
    { id: id('status-lbl'), type: 'text', x: 350, y: 264, width: 130, height: 14,
      content: 'FOR SALE', style: { fontSize: 9, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('address'), type: 'text', x: 30, y: 296, width: 535, height: 22,
      content: '42 Maple Grove, Kensington, London W8 4PR', style: { fontSize: 15, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('property-type'), type: 'text', x: 30, y: 322, width: 535, height: 14,
      content: '4-Bedroom Semi-Detached Family Home | Freehold', style: { fontSize: 9, color: '#64748b' } },
    { id: id('features-row'), type: 'table', x: 30, y: 350, width: 535, height: 56,
      style: { rows: 2, columns: 4, borderWidth: 0, borderColor: '#f1f5f9', cellPadding: 8 },
      headerRow: false, zebraEnabled: false,
      columnWidths: [133, 134, 134, 134], columnAlignments: ['center', 'center', 'center', 'center'],
      cellData: [
        ['🛏️ 4', '🛁 2', '🚗 2', '📐 1,820 sq ft'],
        ['Bedrooms', 'Bathrooms', 'Parking', 'Floorspace'],
      ] },
    { id: id('desc-lbl'), type: 'text', x: 30, y: 420, width: 495, height: 14,
      content: 'PROPERTY DESCRIPTION', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('desc-div'), type: 'rect', x: 30, y: 436, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('desc'), type: 'richtext', x: 30, y: 444, width: 535, height: 90,
      htmlContent: '<p>This beautifully presented family home offers generous living space across three floors. The open-plan kitchen/diner features bi-fold doors opening to a 60ft south-facing garden. Additional highlights include a master bedroom with ensuite, off-street parking for two vehicles, and proximity to outstanding schools and transport links (Kensington High Street station 0.4 miles).</p>' },
    { id: id('agent-bg'), type: 'rect', x: 0, y: 750, width: 595, height: 92,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('agent-lbl'), type: 'text', x: 30, y: 762, width: 200, height: 14,
      content: 'YOUR AGENT', style: { fontSize: 8, color: '#93c5fd', fontWeight: 'bold' } },
    { id: id('agent-name'), type: 'text', x: 30, y: 778, width: 200, height: 18,
      content: 'Sarah Johnson', style: { fontSize: 13, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('agent-title'), type: 'text', x: 30, y: 800, width: 200, height: 14,
      content: 'Senior Property Consultant', style: { fontSize: 8, color: '#93c5fd' } },
    { id: id('agent-phone'), type: 'text', x: 260, y: 778, width: 200, height: 14,
      content: '📞 +44 20 7000 1234', style: { fontSize: 9, color: '#ffffff' } },
    { id: id('agent-email'), type: 'text', x: 260, y: 796, width: 200, height: 14,
      content: '📧 s.johnson@prestige.co.uk', style: { fontSize: 9, color: '#93c5fd' } },
    { id: id('co-logo'), type: 'text', x: 430, y: 768, width: 135, height: 28,
      content: 'PRESTIGE ESTATES', style: { fontSize: 12, color: '#f59e0b', fontWeight: 'bold', textAlign: 'right' } },
  ];
}

function buildEventInvitation(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#fdf8f0', borderWidth: 0 } },
    { id: id('top-accent'), type: 'rect', x: 0, y: 0, width: 595, height: 8,
      style: { backgroundColor: '#d4a853', borderWidth: 0 } },
    { id: id('bot-accent'), type: 'rect', x: 0, y: 834, width: 595, height: 8,
      style: { backgroundColor: '#d4a853', borderWidth: 0 } },
    { id: id('border'), type: 'rect', x: 20, y: 20, width: 555, height: 802,
      style: { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#d4a853' } },
    { id: id('you-are'), type: 'text', x: 30, y: 60, width: 535, height: 18,
      content: '— You Are Invited —', style: { fontSize: 14, color: '#8b5e3c', textAlign: 'center' } },
    { id: id('event-name'), type: 'text', x: 50, y: 94, width: 495, height: 60,
      content: 'The Annual Gala & Charity Dinner', style: { fontSize: 28, color: '#1a0a00', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('hosted'), type: 'text', x: 50, y: 160, width: 495, height: 16,
      content: 'Hosted by [Organisation Name]', style: { fontSize: 11, color: '#8b5e3c', textAlign: 'center' } },
    { id: id('ornament'), type: 'rect', x: 240, y: 184, width: 115, height: 2,
      style: { backgroundColor: '#d4a853', borderWidth: 0 } },
    { id: id('datetime'), type: 'richtext', x: 50, y: 202, width: 495, height: 60,
      htmlContent: '<p style="text-align:center;font-size:14px"><strong>Saturday, 12 September 2026</strong><br/>Champagne Reception: 18:30 | Dinner: 19:30</p>' },
    { id: id('venue'), type: 'richtext', x: 50, y: 270, width: 495, height: 44,
      htmlContent: '<p style="text-align:center"><strong>The Grand Ballroom</strong><br/>The Ritz London, 150 Piccadilly, London W1J 9BR</p>' },
    { id: id('dress'), type: 'text', x: 50, y: 326, width: 495, height: 18,
      content: 'Black Tie', style: { fontSize: 14, color: '#8b5e3c', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('ornament2'), type: 'rect', x: 240, y: 354, width: 115, height: 2,
      style: { backgroundColor: '#d4a853', borderWidth: 0 } },
    { id: id('program-lbl'), type: 'text', x: 50, y: 374, width: 495, height: 16,
      content: 'EVENING PROGRAMME', style: { fontSize: 9, color: '#8b5e3c', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('program'), type: 'richtext', x: 150, y: 396, width: 295, height: 120,
      htmlContent: '<p>18:30 — Champagne reception & networking<br/>19:15 — Welcome address<br/>19:30 — Three-course dinner<br/>21:00 — Keynote speaker: [Speaker Name]<br/>21:45 — Live auction in aid of [Charity]<br/>22:30 — Dancing & entertainment</p>' },
    { id: id('rsvp-bg'), type: 'rect', x: 50, y: 534, width: 495, height: 80,
      style: { backgroundColor: '#1a0a00', borderWidth: 0 } },
    { id: id('rsvp-title'), type: 'text', x: 50, y: 550, width: 495, height: 18,
      content: 'KINDLY RSVP BY 15 AUGUST 2026', style: { fontSize: 12, color: '#d4a853', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('rsvp-contact'), type: 'text', x: 50, y: 572, width: 495, height: 14,
      content: 'events@organisation.org | +44 20 7000 5678', style: { fontSize: 9, color: '#ffffff', textAlign: 'center' } },
    { id: id('qr'), type: 'qrcode', x: 222, y: 634, width: 151, height: 151,
      qrValue: 'https://rsvp.organisation.org/gala2026' },
    { id: id('qr-lbl'), type: 'text', x: 50, y: 792, width: 495, height: 14,
      content: 'Scan to RSVP online', style: { fontSize: 9, color: '#8b5e3c', textAlign: 'center' } },
    { id: id('sponsor-lbl'), type: 'text', x: 50, y: 700, width: 495, height: 12,
      content: 'Proudly supported by: [Sponsor 1] · [Sponsor 2] · [Sponsor 3]', style: { fontSize: 7.5, color: '#8b5e3c', textAlign: 'center' } },
  ];
}

function buildHrNewsletter(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 70,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 12, width: 400, height: 24,
      content: 'PEOPLE & CULTURE UPDATE', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('issue'), type: 'text', x: 30, y: 40, width: 300, height: 14,
      content: 'Your monthly HR newsletter', style: { fontSize: 9, color: '#bae6fd' } },
    { id: id('date'), type: 'text', x: 430, y: 40, width: 135, height: 14,
      content: 'May 2026', style: { fontSize: 9, color: '#bae6fd', textAlign: 'right' } },
    { id: id('spotlight-lbl'), type: 'text', x: 30, y: 88, width: 255, height: 14,
      content: 'EMPLOYEE SPOTLIGHT', style: { fontSize: 9, color: '#0ea5e9', fontWeight: 'bold' } },
    { id: id('spotlight-div'), type: 'rect', x: 30, y: 104, width: 255, height: 1,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0 } },
    { id: id('spotlight-bg'), type: 'rect', x: 30, y: 110, width: 255, height: 130,
      style: { backgroundColor: '#f0f9ff', borderWidth: 1, borderColor: '#bae6fd' } },
    { id: id('spotlight-photo'), type: 'rect', x: 44, y: 122, width: 52, height: 52,
      style: { backgroundColor: '#bae6fd', borderWidth: 0 } },
    { id: id('spotlight-name'), type: 'text', x: 106, y: 122, width: 165, height: 16,
      content: 'James Okafor', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('spotlight-title-txt'), type: 'text', x: 106, y: 142, width: 165, height: 14,
      content: 'Senior Data Engineer', style: { fontSize: 8, color: '#64748b' } },
    { id: id('spotlight-quote'), type: 'richtext', x: 44, y: 184, width: 227, height: 48,
      htmlContent: '<p style="font-size:8px"><em>"What I love most is how the team genuinely supports each other. The L&D budget helped me get my cloud certification last quarter."</em></p>' },
    { id: id('upcoming-lbl'), type: 'text', x: 310, y: 88, width: 255, height: 14,
      content: 'UPCOMING EVENTS', style: { fontSize: 9, color: '#0ea5e9', fontWeight: 'bold' } },
    { id: id('upcoming-div'), type: 'rect', x: 310, y: 104, width: 255, height: 1,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0 } },
    { id: id('upcoming-tbl'), type: 'table', x: 310, y: 110, width: 255, height: 130,
      style: { rows: 5, columns: 2, borderWidth: 1, borderColor: '#e0f2fe', cellPadding: 8 },
      headerRow: true, headerBgColor: '#0369a1', zebraEnabled: true, zebraColor: '#f0f9ff',
      columnWidths: [90, 165], columnAlignments: ['center', 'left'],
      cellData: [
        ['DATE', 'EVENT'],
        ['5 Jun', 'Q1 Town Hall (hybrid)'],
        ['10 Jun', 'Mental Health First Aid course'],
        ['14 Jun', 'Lunch & Learn: AI in HR'],
        ['20 Jun', 'Summer Social, Rooftop HQ'],
      ] },
    { id: id('benefits-lbl'), type: 'text', x: 30, y: 258, width: 535, height: 14,
      content: 'BENEFITS REMINDER', style: { fontSize: 9, color: '#0ea5e9', fontWeight: 'bold' } },
    { id: id('benefits-div'), type: 'rect', x: 30, y: 274, width: 535, height: 1,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0 } },
    { id: id('benefits-bg'), type: 'rect', x: 30, y: 280, width: 535, height: 80,
      style: { backgroundColor: '#fff7ed', borderWidth: 1, borderColor: '#fed7aa' } },
    { id: id('benefits-txt'), type: 'richtext', x: 46, y: 290, width: 503, height: 60,
      htmlContent: '<p><strong>🏖️ Annual Leave:</strong> Reminder — you have until 31 August to carry over up to 5 unused leave days. Any excess will be forfeited. Log leave at hr.company.com/leave</p><p><strong>💊 Health Cash Plan:</strong> New mental health support session allowance added (3 sessions/year, up from 2). Claim via Simplyhealth app.</p>' },
    { id: id('policy-lbl'), type: 'text', x: 30, y: 376, width: 535, height: 14,
      content: 'POLICY UPDATES — EFFECTIVE 1 JUNE 2026', style: { fontSize: 9, color: '#0ea5e9', fontWeight: 'bold' } },
    { id: id('policy-div'), type: 'rect', x: 30, y: 392, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('policy-tbl'), type: 'table', x: 30, y: 398, width: 535, height: 108,
      style: { rows: 4, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#0369a1',
      columnWidths: [200, 335], columnAlignments: ['left', 'left'],
      cellData: [
        ['POLICY', 'KEY CHANGE'],
        ['Parental Leave', 'Enhanced to 26 weeks full pay (primary) / 4 weeks (secondary)'],
        ['Flexible Working', 'All requests now assessed within 14 days (was 28 days)'],
        ['Expenses', 'Meal allowance increased to £35/day (was £25) when travelling'],
      ] },
    { id: id('contact-lbl'), type: 'text', x: 30, y: 522, width: 535, height: 14,
      content: 'QUESTIONS? CONTACT HR', style: { fontSize: 9, color: '#0ea5e9', fontWeight: 'bold' } },
    { id: id('contact'), type: 'richtext', x: 30, y: 538, width: 535, height: 44,
      htmlContent: '<p>📧 people@company.com | 📞 Ext. 1200 | 💬 #ask-hr (Slack) | 🌐 hr.company.com<br/>HR Business Partners: Emma Walsh (London/South), Daniel Park (North/Remote)</p>' },
    { id: id('ft-bg'), type: 'rect', x: 0, y: 806, width: 595, height: 36,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0 } },
    { id: id('ft'), type: 'text', x: 0, y: 818, width: 595, height: 12,
      content: 'People & Culture Update is an internal HR communication. Distribution: All staff. For queries contact people@company.com.',
      style: { fontSize: 7, color: '#e0f2fe', textAlign: 'center' } },
  ];
}


// ═══════════════════════════════════════════════════════════════
// REMAINING ID CARDS (Section 13)
// ═══════════════════════════════════════════════════════════════

function buildAccessCard(id: (k: string) => string): SimpleElement[] {
  const cx = 175, cy = 344, w = 244, h = 154;
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f1f5f9', borderWidth: 0 } },
    { id: id('card-bg'), type: 'rect', x: cx, y: cy, width: w, height: h,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('card-stripe'), type: 'rect', x: cx, y: cy, width: w, height: 18,
      style: { backgroundColor: '#334155', borderWidth: 0 } },
    { id: id('card-type'), type: 'text', x: cx + 8, y: cy + 4, width: w - 16, height: 12,
      content: 'ACCESS CONTROL CARD', style: { fontSize: 7, color: '#94a3b8', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('zones-lbl'), type: 'text', x: cx + 10, y: cy + 26, width: 100, height: 10,
      content: 'ACCESS ZONES', style: { fontSize: 6, color: '#64748b', fontWeight: 'bold' } },
    { id: id('zone1'), type: 'rect', x: cx + 10, y: cy + 38, width: 28, height: 28,
      style: { backgroundColor: '#16a34a', borderWidth: 0 } },
    { id: id('zone1-lbl'), type: 'text', x: cx + 10, y: cy + 48, width: 28, height: 10,
      content: 'A', style: { fontSize: 9, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('zone2'), type: 'rect', x: cx + 44, y: cy + 38, width: 28, height: 28,
      style: { backgroundColor: '#16a34a', borderWidth: 0 } },
    { id: id('zone2-lbl'), type: 'text', x: cx + 44, y: cy + 48, width: 28, height: 10,
      content: 'B', style: { fontSize: 9, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('zone3'), type: 'rect', x: cx + 78, y: cy + 38, width: 28, height: 28,
      style: { backgroundColor: '#dc2626', borderWidth: 0 } },
    { id: id('zone3-lbl'), type: 'text', x: cx + 78, y: cy + 48, width: 28, height: 10,
      content: 'C', style: { fontSize: 9, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('zone4'), type: 'rect', x: cx + 112, y: cy + 38, width: 28, height: 28,
      style: { backgroundColor: '#475569', borderWidth: 0 } },
    { id: id('zone4-lbl'), type: 'text', x: cx + 112, y: cy + 48, width: 28, height: 10,
      content: 'D', style: { fontSize: 9, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('card-no-lbl'), type: 'text', x: cx + 10, y: cy + 74, width: 140, height: 10,
      content: 'CARD NUMBER', style: { fontSize: 6, color: '#64748b', fontWeight: 'bold' } },
    { id: id('card-no'), type: 'text', x: cx + 10, y: cy + 86, width: 140, height: 16,
      content: 'ACC-2026-004721', style: { fontSize: 10, color: '#e2e8f0', fontWeight: 'bold' } },
    { id: id('dept-lbl'), type: 'text', x: cx + 10, y: cy + 106, width: 140, height: 10,
      content: 'DEPARTMENT', style: { fontSize: 6, color: '#64748b', fontWeight: 'bold' } },
    { id: id('dept'), type: 'text', x: cx + 10, y: cy + 118, width: 140, height: 12,
      content: 'Engineering', style: { fontSize: 8, color: '#94a3b8' } },
    { id: id('expiry-lbl'), type: 'text', x: cx + 10, y: cy + 134, width: 100, height: 10,
      content: 'VALID UNTIL', style: { fontSize: 6, color: '#64748b', fontWeight: 'bold' } },
    { id: id('expiry'), type: 'text', x: cx + 10, y: cy + 144, width: 100, height: 10,
      content: '31 DEC 2026', style: { fontSize: 7, color: '#94a3b8' } },
    { id: id('barcode'), type: 'barcode', x: cx + 155, y: cy + 80, width: 82, height: 60,
      barcodeValue: 'ACC-004721' },
    { id: id('legend'), type: 'richtext', x: cx, y: cy + h + 12, width: w, height: 32,
      htmlContent: '<p style="font-size:7px;text-align:center;color:#475569">🟢 A = Main entrance/office  🟢 B = Car park  🔴 C = Server room  ⬜ D = Restricted</p>' },
  ];
}

function buildPressCredential(id: (k: string) => string): SimpleElement[] {
  const cx = 175, cy = 300, w = 244, h = 154;
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f8fafc', borderWidth: 0 } },
    { id: id('card-bg'), type: 'rect', x: cx, y: cy, width: w, height: h,
      style: { backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#ef4444' } },
    { id: id('press-bar'), type: 'rect', x: cx, y: cy, width: w, height: 32,
      style: { backgroundColor: '#ef4444', borderWidth: 0 } },
    { id: id('press-lbl'), type: 'text', x: cx + 6, y: cy + 8, width: w - 12, height: 18,
      content: 'PRESS', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('pub-lbl'), type: 'text', x: cx + 8, y: cy + 40, width: 160, height: 10,
      content: 'PUBLICATION', style: { fontSize: 6, color: '#64748b', fontWeight: 'bold' } },
    { id: id('pub'), type: 'text', x: cx + 8, y: cy + 52, width: 160, height: 14,
      content: 'Global News Network', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('name-lbl'), type: 'text', x: cx + 8, y: cy + 70, width: 160, height: 10,
      content: 'JOURNALIST', style: { fontSize: 6, color: '#64748b', fontWeight: 'bold' } },
    { id: id('name'), type: 'text', x: cx + 8, y: cy + 82, width: 160, height: 16,
      content: 'Alexandra Reyes', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('event-lbl'), type: 'text', x: cx + 8, y: cy + 102, width: 160, height: 10,
      content: 'EVENT', style: { fontSize: 6, color: '#64748b', fontWeight: 'bold' } },
    { id: id('event-name'), type: 'text', x: cx + 8, y: cy + 114, width: 160, height: 14,
      content: 'Tech Summit 2026', style: { fontSize: 9, color: '#0f172a' } },
    { id: id('valid-lbl'), type: 'text', x: cx + 8, y: cy + 132, width: 160, height: 10,
      content: 'VALID: 12–14 SEP 2026', style: { fontSize: 7, color: '#64748b' } },
    { id: id('qr'), type: 'qrcode', x: cx + 172, y: cy + 40, width: 62, height: 62,
      qrValue: 'PRESS-REYES-2026' },
    { id: id('credential-no'), type: 'text', x: cx + 172, y: cy + 108, width: 64, height: 10,
      content: 'CRED-1042', style: { fontSize: 6.5, color: '#64748b', textAlign: 'center' } },
    { id: id('clip-lbl'), type: 'text', x: cx, y: cy - 28, width: w, height: 14,
      content: '✂ Clip here for lanyard', style: { fontSize: 7, color: '#94a3b8', textAlign: 'center' } },
    { id: id('clip-line'), type: 'rect', x: cx + 80, y: cy - 16, width: 84, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('photo-lbl'), type: 'text', x: cx, y: cy + h + 16, width: w, height: 12,
      content: 'Carry this credential at all times within the press area', style: { fontSize: 7, color: '#64748b', textAlign: 'center' } },
  ];
}

function buildHealthcareStaffBadge(id: (k: string) => string): SimpleElement[] {
  const cx = 175, cy = 280, w = 244, h = 154;
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f0f9ff', borderWidth: 0 } },
    { id: id('card-bg'), type: 'rect', x: cx, y: cy, width: w, height: h,
      style: { backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#0ea5e9' } },
    { id: id('hdr'), type: 'rect', x: cx, y: cy, width: w, height: 24,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0 } },
    { id: id('hosp'), type: 'text', x: cx + 6, y: cy + 6, width: w - 12, height: 12,
      content: 'City General Hospital', style: { fontSize: 7.5, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('photo-placeholder'), type: 'rect', x: cx + 10, y: cy + 30, width: 52, height: 62,
      style: { backgroundColor: '#e0f2fe', borderWidth: 1, borderColor: '#bae6fd' } },
    { id: id('photo-lbl'), type: 'text', x: cx + 10, y: cy + 55, width: 52, height: 10,
      content: 'Photo', style: { fontSize: 6, color: '#64748b', textAlign: 'center' } },
    { id: id('name-lbl'), type: 'text', x: cx + 72, y: cy + 30, width: 162, height: 10,
      content: 'NAME', style: { fontSize: 6, color: '#64748b', fontWeight: 'bold' } },
    { id: id('staff-name'), type: 'text', x: cx + 72, y: cy + 42, width: 162, height: 16,
      content: 'Dr. Sarah Ahmed', style: { fontSize: 11, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('cred-lbl'), type: 'text', x: cx + 72, y: cy + 60, width: 162, height: 10,
      content: 'CREDENTIAL', style: { fontSize: 6, color: '#64748b', fontWeight: 'bold' } },
    { id: id('cred'), type: 'text', x: cx + 72, y: cy + 72, width: 162, height: 14,
      content: 'MBBS, MRCP — Cardiologist', style: { fontSize: 8, color: '#0f172a' } },
    { id: id('dept-lbl'), type: 'text', x: cx + 10, y: cy + 100, width: 224, height: 10,
      content: 'DEPARTMENT', style: { fontSize: 6, color: '#64748b', fontWeight: 'bold' } },
    { id: id('dept'), type: 'text', x: cx + 10, y: cy + 112, width: 224, height: 12,
      content: 'Cardiology — Ward 4B', style: { fontSize: 9, color: '#0f172a' } },
    { id: id('oncall-bg'), type: 'rect', x: cx + 10, y: cy + 128, width: 90, height: 16,
      style: { backgroundColor: '#ef4444', borderWidth: 0 } },
    { id: id('oncall-lbl'), type: 'text', x: cx + 10, y: cy + 133, width: 90, height: 10,
      content: '● ON CALL', style: { fontSize: 7, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('id-no'), type: 'text', x: cx + 115, y: cy + 130, width: 119, height: 14,
      content: 'Staff ID: CGH-4821', style: { fontSize: 7.5, color: '#64748b' } },
    { id: id('info'), type: 'richtext', x: cx, y: cy + h + 14, width: w, height: 30,
      htmlContent: '<p style="font-size:7px;text-align:center;color:#0369a1">If found, please return to: Hospital Reception or Security Desk</p>' },
  ];
}

function buildLanyardInsert(id: (k: string) => string): SimpleElement[] {
  const cx = 197, cy = 80, w = 201, h = 300;
  return [
    { id: id('bg'), type: 'rect', x: 0, y: 0, width: 595, height: 842,
      style: { backgroundColor: '#f8fafc', borderWidth: 0 } },
    { id: id('front-lbl'), type: 'text', x: cx, y: cy - 20, width: w, height: 14,
      content: 'FRONT', style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('card-front'), type: 'rect', x: cx, y: cy, width: w, height: h,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('hole'), type: 'circle', x: cx + 88, y: cy + 10, width: 24, height: 24,
      style: { backgroundColor: '#f8fafc', borderWidth: 2, borderColor: '#334155' } },
    { id: id('co'), type: 'text', x: cx + 10, y: cy + 44, width: w - 20, height: 18,
      content: '[Company Name]', style: { fontSize: 12, color: '#f59e0b', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('event-f'), type: 'text', x: cx + 10, y: cy + 64, width: w - 20, height: 12,
      content: 'Annual Conference 2026', style: { fontSize: 8, color: '#93c5fd', textAlign: 'center' } },
    { id: id('photo-f'), type: 'rect', x: cx + 76, y: cy + 86, width: 50, height: 60,
      style: { backgroundColor: '#334155', borderWidth: 1, borderColor: '#475569' } },
    { id: id('photo-lbl-f'), type: 'text', x: cx + 76, y: cy + 108, width: 50, height: 14,
      content: 'Photo', style: { fontSize: 6, color: '#94a3b8', textAlign: 'center' } },
    { id: id('name-f'), type: 'text', x: cx + 10, y: cy + 160, width: w - 20, height: 24,
      content: '[Your Name]', style: { fontSize: 16, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('role-f'), type: 'text', x: cx + 10, y: cy + 188, width: w - 20, height: 14,
      content: '[Job Title]', style: { fontSize: 9, color: '#93c5fd', textAlign: 'center' } },
    { id: id('org-f'), type: 'text', x: cx + 10, y: cy + 204, width: w - 20, height: 14,
      content: '[Organisation]', style: { fontSize: 9, color: '#f59e0b', textAlign: 'center' } },
    { id: id('track-bg'), type: 'rect', x: cx, y: cy + 230, width: w, height: 26,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0 } },
    { id: id('track-lbl'), type: 'text', x: cx, y: cy + 239, width: w, height: 12,
      content: 'SPEAKER  ·  TRACK: TECHNOLOGY', style: { fontSize: 7.5, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('qr-f'), type: 'qrcode', x: cx + 76, y: cy + 264, width: 50, height: 50,
      qrValue: 'https://conference.example.com/attendee/badge' },
    { id: id('back-lbl'), type: 'text', x: cx, y: cy + h + 20, width: w, height: 14,
      content: 'BACK', style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('card-back'), type: 'rect', x: cx, y: cy + h + 34, width: w, height: h,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0' } },
    { id: id('schedule-lbl'), type: 'text', x: cx + 10, y: cy + h + 50, width: w - 20, height: 14,
      content: 'MY SCHEDULE', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('sched-div'), type: 'rect', x: cx + 30, y: cy + h + 66, width: w - 60, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('sched-tbl'), type: 'table', x: cx + 8, y: cy + h + 74, width: w - 16, height: 152,
      style: { rows: 6, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 6 },
      headerRow: true, headerBgColor: '#1e3a5f', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [60, 123], columnAlignments: ['center', 'left'],
      cellData: [
        ['TIME', 'SESSION'],
        ['09:00', 'Keynote Hall A'],
        ['11:00', 'Workshop Room 3'],
        ['14:00', 'Panel: Tech Track'],
        ['16:00', 'Q&A Session B2'],
        ['18:30', 'Networking Drinks'],
      ] },
    { id: id('map-lbl'), type: 'text', x: cx + 10, y: cy + h + 236, width: w - 20, height: 12,
      content: 'FLOOR MAP', style: { fontSize: 8, color: '#1e3a5f', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('map-placeholder'), type: 'rect', x: cx + 20, y: cy + h + 252, width: w - 40, height: 66,
      style: { backgroundColor: '#e2e8f0', borderWidth: 1, borderColor: '#cbd5e1' } },
    { id: id('map-lbl2'), type: 'text', x: cx + 20, y: cy + h + 278, width: w - 40, height: 12,
      content: '[Venue floor map placeholder]', style: { fontSize: 7, color: '#94a3b8', textAlign: 'center' } },
  ];
}

// ═══════════════════════════════════════════════════════════════
// REMAINING DELIVERY NOTES (Section 14)
// ═══════════════════════════════════════════════════════════════

function buildWarehousePickList(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 14, width: 350, height: 18,
      content: 'WAREHOUSE PICK LIST', style: { fontSize: 14, color: '#1a0a00', fontWeight: 'bold' } },
    { id: id('pick-no'), type: 'text', x: 400, y: 14, width: 165, height: 14,
      content: 'PICK-2026-0914', style: { fontSize: 10, color: '#1a0a00', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('date'), type: 'text', x: 400, y: 32, width: 165, height: 12,
      content: '19 May 2026  08:15', style: { fontSize: 8, color: '#713f12', textAlign: 'right' } },
    { id: id('order-info'), type: 'richtext', x: 30, y: 74, width: 535, height: 44,
      htmlContent: '<p><strong>Order No:</strong> ORD-2026-8821 | <strong>Customer:</strong> Hartfield Retail Group | <strong>Priority:</strong> URGENT | <strong>Ship-by:</strong> 19 May 2026 14:00</p>' },
    { id: id('pick-tbl'), type: 'table', x: 30, y: 124, width: 535, height: 380,
      style: { rows: 14, columns: 5, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#92400e', zebraEnabled: true, zebraColor: '#fffbeb',
      columnWidths: [80, 70, 210, 80, 95], columnAlignments: ['center', 'center', 'left', 'center', 'center'],
      cellData: [
        ['BIN LOC.', 'ITEM CODE', 'DESCRIPTION', 'QTY', 'PICKER INIT.'],
        ['A-01-03', 'SKU-10042', 'Widget Pro 500ml — Blue', '12', ''],
        ['A-01-07', 'SKU-10043', 'Widget Pro 500ml — Red', '8', ''],
        ['B-02-12', 'SKU-20156', 'Connector Cable USB-C 2m', '24', ''],
        ['B-03-05', 'SKU-20201', 'Power Adapter 65W Universal', '6', ''],
        ['C-01-09', 'SKU-31044', 'Carry Case — Large Black', '6', ''],
        ['C-04-02', 'SKU-31045', 'Carry Case — Medium Grey', '4', ''],
        ['D-02-11', 'SKU-44001', 'Instruction Manual (EN/DE/FR)', '30', ''],
        ['D-02-12', 'SKU-44002', 'Warranty Card Pack × 10', '3', ''],
        ['E-01-01', 'SKU-50022', 'Packaging Box — Size A', '30', ''],
        ['E-01-03', 'SKU-50030', 'Bubble Wrap Roll 50cm', '2', ''],
        ['F-03-07', 'SKU-60100', 'Branded Tape Roll × 50m', '1', ''],
        ['', '', '', '', ''],
        ['', '', '', '', ''],
      ] },
    { id: id('check-lbl'), type: 'text', x: 30, y: 514, width: 535, height: 14,
      content: 'PICKER VERIFICATION', style: { fontSize: 9, color: '#713f12', fontWeight: 'bold' } },
    { id: id('check-tbl'), type: 'table', x: 30, y: 530, width: 535, height: 86,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#92400e',
      columnWidths: [200, 175, 160], columnAlignments: ['left', 'left', 'left'],
      cellData: [
        ['FIELD', 'DETAIL', 'SIGNATURE'],
        ['Picked by (name)', '', ''],
        ['Checked by (supervisor)', '', ''],
        ['Time completed', '', ''],
      ] },
  ];
}

function buildRmaSlip(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 66,
      style: { backgroundColor: '#dc2626', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 14, width: 350, height: 20,
      content: 'RETURN MERCHANDISE AUTHORISATION', style: { fontSize: 13, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('rma-no'), type: 'text', x: 400, y: 14, width: 165, height: 16,
      content: 'RMA-2026-0441', style: { fontSize: 11, color: '#ffffff', fontWeight: 'bold', textAlign: 'right' } },
    { id: id('date'), type: 'text', x: 400, y: 34, width: 165, height: 12,
      content: 'Issued: 19 May 2026', style: { fontSize: 8, color: '#fca5a5', textAlign: 'right' } },
    { id: id('orig-order'), type: 'richtext', x: 30, y: 82, width: 535, height: 56,
      htmlContent: '<p><strong>Original Order Reference:</strong> ORD-2026-7714<br/><strong>Customer:</strong> Morrison Office Supplies Ltd<br/><strong>Return Address:</strong> [Your company returns address]<br/><strong>Return Deadline:</strong> 02 June 2026</p>' },
    { id: id('items-lbl'), type: 'text', x: 30, y: 150, width: 495, height: 14,
      content: 'ITEMS TO RETURN', style: { fontSize: 9, color: '#dc2626', fontWeight: 'bold' } },
    { id: id('items-div'), type: 'rect', x: 30, y: 166, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('items-tbl'), type: 'table', x: 30, y: 172, width: 535, height: 108,
      style: { rows: 5, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#b91c1c', zebraEnabled: true, zebraColor: '#fef2f2',
      columnWidths: [80, 240, 80, 135], columnAlignments: ['center', 'left', 'center', 'left'],
      cellData: [
        ['SKU', 'DESCRIPTION', 'QTY', 'RETURN REASON CODE'],
        ['SKU-20156', 'Connector Cable USB-C 2m', '3', 'RC-02'],
        ['SKU-10042', 'Widget Pro 500ml — Blue', '1', 'RC-04'],
        ['SKU-31044', 'Carry Case — Large Black', '2', 'RC-01'],
        ['', '', '', ''],
      ] },
    { id: id('reason-lbl'), type: 'text', x: 30, y: 292, width: 495, height: 14,
      content: 'RETURN REASON CODES', style: { fontSize: 9, color: '#dc2626', fontWeight: 'bold' } },
    { id: id('reason-tbl'), type: 'table', x: 30, y: 308, width: 535, height: 108,
      style: { rows: 6, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: false, zebraEnabled: true, zebraColor: '#fef2f2',
      columnWidths: [80, 455], columnAlignments: ['center', 'left'],
      cellData: [
        ['RC-01', 'Damaged in transit — visible external damage upon receipt'],
        ['RC-02', 'Defective / not functioning as described'],
        ['RC-03', 'Wrong item received — mismatch with order'],
        ['RC-04', 'Item not as described — significant difference from listing'],
        ['RC-05', 'Customer changed mind / no longer required (restocking fee may apply)'],
        ['RC-06', 'Missing accessories or components'],
      ] },
    { id: id('condition-lbl'), type: 'text', x: 30, y: 428, width: 495, height: 14,
      content: 'CONDITION ASSESSMENT (to be completed on receipt)', style: { fontSize: 9, color: '#dc2626', fontWeight: 'bold' } },
    { id: id('condition-tbl'), type: 'table', x: 30, y: 444, width: 535, height: 108,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#b91c1c',
      columnWidths: [160, 230, 145], columnAlignments: ['left', 'left', 'center'],
      cellData: [
        ['ITEM', 'CONDITION NOTES', 'ASSESSMENT'],
        ['SKU-20156 ×3', '', 'Refund / Replace / Reject'],
        ['SKU-10042 ×1', '', 'Refund / Replace / Reject'],
        ['SKU-31044 ×2', '', 'Refund / Replace / Reject'],
      ] },
    { id: id('sig-customer'), type: 'signature', x: 30, y: 570, width: 230, height: 66,
      signatureLabel: 'Customer Authorisation' },
    { id: id('sig-receiver'), type: 'signature', x: 335, y: 570, width: 230, height: 66,
      signatureLabel: 'Goods Received By' },
  ];
}

function buildMultipackageShipment(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 66,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 14, width: 350, height: 20,
      content: 'MULTI-PACKAGE SHIPMENT NOTE', style: { fontSize: 13, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('pkg-badge-bg'), type: 'rect', x: 420, y: 12, width: 145, height: 42,
      style: { backgroundColor: '#f59e0b', borderWidth: 0 } },
    { id: id('pkg-badge'), type: 'text', x: 420, y: 18, width: 145, height: 28,
      content: 'Box 1 of 3', style: { fontSize: 18, color: '#1a0a00', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('shipment-info'), type: 'richtext', x: 30, y: 82, width: 400, height: 56,
      htmlContent: '<p><strong>Shipment No:</strong> SHP-2026-6612<br/><strong>Ship Date:</strong> 19 May 2026<br/><strong>Carrier:</strong> DHL Express | Service: Economy Select</p>' },
    { id: id('weight'), type: 'richtext', x: 430, y: 82, width: 135, height: 56,
      htmlContent: '<p><strong>Total Weight:</strong><br/>12.4 kg<br/><strong>Total Packages:</strong><br/>3 boxes</p>' },
    { id: id('from-to-tbl'), type: 'table', x: 30, y: 148, width: 535, height: 86,
      style: { rows: 2, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 12 },
      headerRow: true, headerBgColor: '#1e293b',
      columnWidths: [267, 268], columnAlignments: ['left', 'left'],
      cellData: [
        ['SENDER', 'RECIPIENT'],
        ['Acme Supplies Ltd\n42 Industrial Park\nManchester, M1 2AB\n+44 161 000 1234', 'Morrison Retail Group\n88 Commerce Drive\nLondon, EC2A 4NE\nAttn: Warehouse Manager'],
      ] },
    { id: id('contents-lbl'), type: 'text', x: 30, y: 248, width: 495, height: 14,
      content: 'BOX CONTENTS — PACKAGE 1 OF 3', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('contents-div'), type: 'rect', x: 30, y: 264, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('contents-tbl'), type: 'table', x: 30, y: 270, width: 535, height: 108,
      style: { rows: 5, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#334155', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [80, 270, 80, 105], columnAlignments: ['center', 'left', 'center', 'right'],
      cellData: [
        ['SKU', 'DESCRIPTION', 'QTY', 'WEIGHT'],
        ['SKU-10042', 'Widget Pro 500ml — Blue', '12', '4.2 kg'],
        ['SKU-10043', 'Widget Pro 500ml — Red', '8', '2.8 kg'],
        ['SKU-50022', 'Packaging Box — Size A ×12', '1', '0.6 kg'],
        ['', 'Box 1 Sub-total weight', '', '7.6 kg'],
      ] },
    { id: id('all-boxes-lbl'), type: 'text', x: 30, y: 392, width: 495, height: 14,
      content: 'ALL PACKAGES SUMMARY', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('all-boxes-div'), type: 'rect', x: 30, y: 408, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('all-boxes-tbl'), type: 'table', x: 30, y: 414, width: 535, height: 86,
      style: { rows: 4, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#334155',
      columnWidths: [100, 225, 100, 110], columnAlignments: ['center', 'left', 'right', 'center'],
      cellData: [
        ['PACKAGE', 'CONTENTS SUMMARY', 'WEIGHT', 'TRACKING'],
        ['Box 1 of 3', 'Widget Pro Blue ×12, Red ×8, Boxes', '7.6 kg', ''],
        ['Box 2 of 3', 'Cables ×24, Adapters ×6, Cases ×10', '3.2 kg', ''],
        ['Box 3 of 3', 'Manuals ×30, Warranty Cards ×30', '1.6 kg', ''],
      ] },
    { id: id('qr-lbl'), type: 'text', x: 30, y: 516, width: 250, height: 14,
      content: 'TRACKING QR CODE — PACKAGE 1 OF 3', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('qr'), type: 'qrcode', x: 30, y: 534, width: 130, height: 130,
      qrValue: 'SHP-2026-6612-PKG1' },
    { id: id('fragile-bg'), type: 'rect', x: 200, y: 534, width: 365, height: 66,
      style: { backgroundColor: '#fff7ed', borderWidth: 2, borderColor: '#f59e0b' } },
    { id: id('fragile-txt'), type: 'richtext', x: 214, y: 548, width: 337, height: 40,
      htmlContent: '<p><strong>⚠️ HANDLE WITH CARE  ·  THIS SIDE UP  ·  DO NOT STACK</strong></p><p style="font-size:8px">Temperature range: 0°C–40°C | Keep dry</p>' },
    { id: id('sig'), type: 'signature', x: 30, y: 686, width: 220, height: 66,
      signatureLabel: 'Despatch Authorised By' },
  ];
}

function buildColdChainDelivery(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 66,
      style: { backgroundColor: '#0c4a6e', borderWidth: 0 } },
    { id: id('temp-badge'), type: 'rect', x: 420, y: 8, width: 145, height: 50,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0 } },
    { id: id('temp'), type: 'text', x: 420, y: 12, width: 145, height: 28,
      content: '2°C – 8°C', style: { fontSize: 18, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('temp-lbl'), type: 'text', x: 420, y: 42, width: 145, height: 12,
      content: 'REQUIRED TEMP RANGE', style: { fontSize: 6.5, color: '#bae6fd', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('title'), type: 'text', x: 30, y: 14, width: 380, height: 20,
      content: 'COLD-CHAIN DELIVERY NOTE', style: { fontSize: 13, color: '#ffffff', fontWeight: 'bold' } },
    { id: id('doc-no'), type: 'text', x: 30, y: 38, width: 380, height: 12,
      content: 'CDN-2026-1104 | Pharmaceutical Grade Cold-Chain', style: { fontSize: 8, color: '#7dd3fc' } },
    { id: id('parties'), type: 'richtext', x: 30, y: 82, width: 535, height: 56,
      htmlContent: '<p><strong>Sender:</strong> PharmaCold Distribution Ltd, Warehousing Unit 4, Edinburgh, EH6 7AA<br/><strong>Recipient:</strong> City Pharmacy Group, Dispensary Dept., 22 High Street, Glasgow, G1 4AP<br/><strong>Delivery Date/Time:</strong> 19 May 2026 between 09:00 and 12:00</p>' },
    { id: id('items-lbl'), type: 'text', x: 30, y: 150, width: 495, height: 14,
      content: 'GOODS DESCRIPTION', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('items-div'), type: 'rect', x: 30, y: 166, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('items-tbl'), type: 'table', x: 30, y: 172, width: 535, height: 108,
      style: { rows: 5, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#075985',
      columnWidths: [90, 250, 80, 115], columnAlignments: ['center', 'left', 'center', 'center'],
      cellData: [
        ['ITEM CODE', 'PRODUCT DESCRIPTION', 'QTY', 'EXPIRY DATE'],
        ['MED-0042', 'Insulin Glargine 100 IU/mL Pen ×5', '20 packs', '31 Mar 2027'],
        ['MED-0105', 'Adalimumab 40mg/0.8mL Injection', '8 units', '15 Jan 2027'],
        ['VAC-0901', 'Influenza Vaccine (quadrivalent)', '50 doses', '30 Nov 2026'],
        ['', '', '', ''],
      ] },
    { id: id('custody-lbl'), type: 'text', x: 30, y: 292, width: 495, height: 14,
      content: 'CHAIN-OF-CUSTODY LOG', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('custody-div'), type: 'rect', x: 30, y: 308, width: 535, height: 1,
      style: { backgroundColor: '#0ea5e9', borderWidth: 0 } },
    { id: id('custody-tbl'), type: 'table', x: 30, y: 314, width: 535, height: 152,
      style: { rows: 6, columns: 5, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#075985', zebraEnabled: true, zebraColor: '#f0f9ff',
      columnWidths: [80, 120, 100, 120, 115], columnAlignments: ['center', 'left', 'center', 'center', 'center'],
      cellData: [
        ['TIME', 'LOCATION / EVENT', 'TEMP (°C)', 'CUSTODIAN', 'SIGNATURE'],
        ['06:30', 'Picked from cold store (EH6)', '3.2°C', 'J. Fraser', ''],
        ['07:00', 'Loaded to refrigerated van', '3.8°C', 'J. Fraser', ''],
        ['08:45', 'Motorway checkpoint', '4.1°C', 'Driver: T. Singh', ''],
        ['10:20', 'Arrived recipient — unloading', '3.9°C', 'T. Singh', ''],
        ['10:35', 'Transferred to pharmacy cold store', '3.5°C', 'D. Morris (RX)', ''],
      ] },
    { id: id('breach-lbl'), type: 'text', x: 30, y: 480, width: 495, height: 14,
      content: 'TEMPERATURE BREACH PROTOCOL', style: { fontSize: 9, color: '#dc2626', fontWeight: 'bold' } },
    { id: id('breach'), type: 'richtext', x: 30, y: 496, width: 535, height: 52,
      htmlContent: '<p>⚠️ If at any point the temperature exceeded 8°C or fell below 2°C, DO NOT ACCEPT the goods. Contact the sender immediately at: <strong>+44 131 000 7700</strong>. A deviation report must be completed within 2 hours. Goods affected by temperature breach must be quarantined.</p>' },
    { id: id('sig-driver'), type: 'signature', x: 30, y: 566, width: 230, height: 66,
      signatureLabel: 'Driver Signature & Time' },
    { id: id('sig-recipient'), type: 'signature', x: 335, y: 566, width: 230, height: 66,
      signatureLabel: 'Recipient Signature & Time' },
  ];
}

// ═══════════════════════════════════════════════════════════════
// REMAINING MEETING TEMPLATES (Section 15)
// ═══════════════════════════════════════════════════════════════

function buildBoardMeetingAgenda(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 70,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('co'), type: 'text', x: 30, y: 12, width: 535, height: 16,
      content: 'ACME CORPORATION', style: { fontSize: 11, color: '#94a3b8', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('title'), type: 'text', x: 30, y: 32, width: 535, height: 22,
      content: 'FORMAL BOARD MEETING AGENDA', style: { fontSize: 15, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('meta'), type: 'richtext', x: 30, y: 86, width: 535, height: 56,
      htmlContent: '<p><strong>Date:</strong> Thursday, 12 June 2026 | <strong>Time:</strong> 10:00 – 13:00 | <strong>Venue:</strong> Boardroom 1, HQ London<br/><strong>Quorum:</strong> 5 of 8 directors required | <strong>Quorum Status:</strong> ☐ Achieved / ☐ Not achieved<br/><strong>Chair:</strong> Sir Edward Whitmore | <strong>Company Secretary:</strong> Helen Davies</p>' },
    { id: id('items-lbl'), type: 'text', x: 30, y: 154, width: 495, height: 14,
      content: 'AGENDA ITEMS', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('items-div'), type: 'rect', x: 30, y: 170, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('agenda-tbl'), type: 'table', x: 30, y: 176, width: 535, height: 380,
      style: { rows: 12, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e293b', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [35, 275, 85, 140], columnAlignments: ['center', 'left', 'center', 'left'],
      cellData: [
        ['NO.', 'AGENDA ITEM', 'TIME', 'PRESENTER'],
        ['1', 'Apologies for absence', '10:00', 'Chair'],
        ['2', 'Approval of previous minutes (08 April 2026)', '10:05', 'Company Secretary'],
        ['3', 'Matters arising from previous minutes', '10:15', 'Chair'],
        ['4', 'CEO Report — Q1 Performance Review', '10:25', 'CEO'],
        ['5', 'CFO Report — Financial Statements & Audit Update', '10:45', 'CFO'],
        ['6', 'Resolution 1: Approval of Dividend Payment (£0.18/share)', '11:15', 'Chair'],
        ['7', 'Resolution 2: Re-appointment of External Auditors', '11:25', 'Chair'],
        ['8', 'Resolution 3: Capital Expenditure Authorization (>£500k)', '11:35', 'CFO'],
        ['9', 'Risk Management Report & Committee Updates', '11:55', 'CRO'],
        ['10', 'Any Other Business', '12:30', 'Chair'],
        ['11', 'Date of Next Meeting: 11 Sep 2026 at 10:00', '12:50', 'Chair'],
      ] },
    { id: id('declaration-lbl'), type: 'text', x: 30, y: 568, width: 495, height: 14,
      content: 'DECLARATION OF INTERESTS', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('declaration'), type: 'richtext', x: 30, y: 584, width: 535, height: 44,
      htmlContent: '<p>Directors must declare any conflicts of interest at the start of the meeting. Conflicted directors will be asked to withdraw from the relevant discussion and vote. Declarations will be recorded in the minutes.</p>' },
    { id: id('chair-sig'), type: 'signature', x: 30, y: 648, width: 220, height: 66,
      signatureLabel: 'Chairman Sign-off' },
    { id: id('sec-sig'), type: 'signature', x: 335, y: 648, width: 220, height: 66,
      signatureLabel: 'Company Secretary' },
  ];
}

function buildOneOnOneMeeting(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#4f46e5', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 16, width: 535, height: 24,
      content: 'ONE-ON-ONE MEETING TEMPLATE', style: { fontSize: 15, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('meta-tbl'), type: 'table', x: 30, y: 76, width: 535, height: 66,
      style: { rows: 3, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: false, zebraEnabled: false,
      columnWidths: [80, 185, 80, 190], columnAlignments: ['left', 'left', 'left', 'left'],
      cellData: [
        ['Manager:', '[Manager Name]', 'Date:', '[DD/MM/YYYY]'],
        ['Employee:', '[Employee Name]', 'Time:', '[HH:MM – HH:MM]'],
        ['Period:', '[Reporting Period]', 'Location:', '[Room / Video link]'],
      ] },
    { id: id('col1-lbl'), type: 'text', x: 30, y: 158, width: 257, height: 14,
      content: 'MANAGER NOTES', style: { fontSize: 9, color: '#4f46e5', fontWeight: 'bold' } },
    { id: id('col1-div'), type: 'rect', x: 30, y: 174, width: 257, height: 1,
      style: { backgroundColor: '#4f46e5', borderWidth: 0 } },
    { id: id('col2-lbl'), type: 'text', x: 308, y: 158, width: 257, height: 14,
      content: 'EMPLOYEE NOTES', style: { fontSize: 9, color: '#4f46e5', fontWeight: 'bold' } },
    { id: id('col2-div'), type: 'rect', x: 308, y: 174, width: 257, height: 1,
      style: { backgroundColor: '#4f46e5', borderWidth: 0 } },
    { id: id('v-div'), type: 'rect', x: 296, y: 158, width: 1, height: 420,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('s1-lbl'), type: 'text', x: 30, y: 182, width: 257, height: 12,
      content: 'Updates since last 1:1', style: { fontSize: 8, color: '#64748b', fontWeight: 'bold' } },
    { id: id('s1-box'), type: 'rect', x: 30, y: 196, width: 257, height: 80,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0' } },
    { id: id('s1e-lbl'), type: 'text', x: 308, y: 182, width: 257, height: 12,
      content: 'Progress & wins this period', style: { fontSize: 8, color: '#64748b', fontWeight: 'bold' } },
    { id: id('s1e-box'), type: 'rect', x: 308, y: 196, width: 257, height: 80,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0' } },
    { id: id('s2-lbl'), type: 'text', x: 30, y: 286, width: 257, height: 12,
      content: 'Performance feedback', style: { fontSize: 8, color: '#64748b', fontWeight: 'bold' } },
    { id: id('s2-box'), type: 'rect', x: 30, y: 300, width: 257, height: 80,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0' } },
    { id: id('s2e-lbl'), type: 'text', x: 308, y: 286, width: 257, height: 12,
      content: 'Challenges / blockers', style: { fontSize: 8, color: '#64748b', fontWeight: 'bold' } },
    { id: id('s2e-box'), type: 'rect', x: 308, y: 300, width: 257, height: 80,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0' } },
    { id: id('s3-lbl'), type: 'text', x: 30, y: 390, width: 257, height: 12,
      content: 'Goals for next period', style: { fontSize: 8, color: '#64748b', fontWeight: 'bold' } },
    { id: id('s3-box'), type: 'rect', x: 30, y: 404, width: 257, height: 80,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0' } },
    { id: id('s3e-lbl'), type: 'text', x: 308, y: 390, width: 257, height: 12,
      content: 'Career / development topic', style: { fontSize: 8, color: '#64748b', fontWeight: 'bold' } },
    { id: id('s3e-box'), type: 'rect', x: 308, y: 404, width: 257, height: 80,
      style: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0' } },
    { id: id('mood-lbl'), type: 'text', x: 30, y: 496, width: 535, height: 12,
      content: 'EMPLOYEE WELLBEING CHECK-IN', style: { fontSize: 8, color: '#4f46e5', fontWeight: 'bold' } },
    { id: id('mood-tbl'), type: 'table', x: 30, y: 510, width: 535, height: 44,
      style: { rows: 2, columns: 5, borderWidth: 1, borderColor: '#e8e7fe', cellPadding: 6 },
      headerRow: false, zebraEnabled: false,
      columnWidths: [107, 107, 107, 107, 107], columnAlignments: ['center', 'center', 'center', 'center', 'center'],
      cellData: [
        ['😊 Excellent', '🙂 Good', '😐 OK', '😕 Struggling', '😞 Difficult'],
        ['☐', '☐', '☐', '☐', '☐'],
      ] },
    { id: id('actions-lbl'), type: 'text', x: 30, y: 566, width: 495, height: 14,
      content: 'ACTION ITEMS', style: { fontSize: 9, color: '#4f46e5', fontWeight: 'bold' } },
    { id: id('actions-div'), type: 'rect', x: 30, y: 582, width: 535, height: 1,
      style: { backgroundColor: '#4f46e5', borderWidth: 0 } },
    { id: id('actions-tbl'), type: 'table', x: 30, y: 588, width: 535, height: 108,
      style: { rows: 5, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#4338ca',
      columnWidths: [295, 120, 120], columnAlignments: ['left', 'center', 'center'],
      cellData: [
        ['ACTION', 'OWNER', 'DUE DATE'],
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
      ] },
    { id: id('next-lbl'), type: 'text', x: 30, y: 710, width: 495, height: 12,
      content: 'NEXT 1:1 DATE:', style: { fontSize: 8, color: '#64748b', fontWeight: 'bold' } },
    { id: id('next-val'), type: 'text', x: 160, y: 710, width: 200, height: 12,
      content: '___________________________', style: { fontSize: 8, color: '#0f172a' } },
  ];
}

function buildRetrospectiveMinutes(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#7c3aed', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 16, width: 535, height: 24,
      content: 'WORKSHOP / RETROSPECTIVE MINUTES', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('meta-tbl'), type: 'table', x: 30, y: 76, width: 535, height: 66,
      style: { rows: 3, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: false, zebraEnabled: false,
      columnWidths: [80, 185, 80, 190], columnAlignments: ['left', 'left', 'left', 'left'],
      cellData: [
        ['Session:', '[Sprint / Project Retro]', 'Date:', '[DD/MM/YYYY]'],
        ['Team:', '[Team Name]', 'Facilitator:', '[Name]'],
        ['Participants:', '[Count] attendees', 'Duration:', '[HH:MM – HH:MM]'],
      ] },
    { id: id('board-lbl'), type: 'text', x: 30, y: 158, width: 495, height: 14,
      content: 'RETROSPECTIVE BOARD', style: { fontSize: 9, color: '#7c3aed', fontWeight: 'bold' } },
    { id: id('board-div'), type: 'rect', x: 30, y: 174, width: 535, height: 1,
      style: { backgroundColor: '#7c3aed', borderWidth: 0 } },
    { id: id('well-hdr'), type: 'rect', x: 30, y: 180, width: 175, height: 22,
      style: { backgroundColor: '#16a34a', borderWidth: 0 } },
    { id: id('well-lbl'), type: 'text', x: 30, y: 187, width: 175, height: 10,
      content: '✓ WENT WELL', style: { fontSize: 8, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('improve-hdr'), type: 'rect', x: 212, y: 180, width: 175, height: 22,
      style: { backgroundColor: '#dc2626', borderWidth: 0 } },
    { id: id('improve-lbl'), type: 'text', x: 212, y: 187, width: 175, height: 10,
      content: '⚠ NEEDS IMPROVEMENT', style: { fontSize: 8, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('action-hdr'), type: 'rect', x: 394, y: 180, width: 171, height: 22,
      style: { backgroundColor: '#2563eb', borderWidth: 0 } },
    { id: id('action-lbl'), type: 'text', x: 394, y: 187, width: 171, height: 10,
      content: '→ ACTION ITEMS', style: { fontSize: 8, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('board-tbl'), type: 'table', x: 30, y: 202, width: 535, height: 240,
      style: { rows: 8, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: false, zebraEnabled: false,
      columnWidths: [175, 175, 185], columnAlignments: ['left', 'left', 'left'],
      cellData: [
        ['Team collaboration & communication improved significantly', 'Release planning was rushed — less time for testing', 'Set up dedicated 2-hour planning session at sprint start'],
        ['Automated test coverage increased to 80%', 'CI pipeline too slow (avg 22 min)', 'Platform team to optimise build pipeline — target <10 min'],
        ['Customer feedback loop established with product', 'Too many context switches mid-sprint', 'Enforce no-interrupt Tuesdays + Thursdays'],
        ['Knowledge sharing sessions well-received by team', 'Documentation still incomplete for new modules', 'Each dev to write docs before marking ticket "Done"'],
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
      ] },
    { id: id('votes-lbl'), type: 'text', x: 30, y: 454, width: 535, height: 14,
      content: 'PRIORITY VOTES & NEXT STEPS', style: { fontSize: 9, color: '#7c3aed', fontWeight: 'bold' } },
    { id: id('votes-div'), type: 'rect', x: 30, y: 470, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('votes-tbl'), type: 'table', x: 30, y: 476, width: 535, height: 108,
      style: { rows: 5, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#5b21b6',
      columnWidths: [245, 65, 105, 120], columnAlignments: ['left', 'center', 'left', 'left'],
      cellData: [
        ['ACTION ITEM', 'VOTES', 'OWNER', 'DUE'],
        ['Optimise CI pipeline', '6', 'Platform team', 'Next sprint'],
        ['No-interrupt days policy', '5', 'Scrum Master', 'Immediate'],
        ['Documentation gate in Definition of Done', '4', 'Engineering lead', 'Next sprint'],
        ['Sprint planning session reform', '3', 'Product Owner', '2 weeks'],
      ] },
    { id: id('facilitator-lbl'), type: 'text', x: 30, y: 596, width: 200, height: 12,
      content: 'Facilitator:', style: { fontSize: 8, color: '#64748b', fontWeight: 'bold' } },
    { id: id('facilitator-val'), type: 'text', x: 110, y: 596, width: 200, height: 12,
      content: '[Facilitator Name]', style: { fontSize: 8, color: '#0f172a' } },
    { id: id('next-retro'), type: 'text', x: 310, y: 596, width: 255, height: 12,
      content: 'Next Retrospective: ________________________', style: { fontSize: 8, color: '#64748b' } },
  ];
}

function buildClientStatusMeeting(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#0c4a6e', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 16, width: 535, height: 24,
      content: 'CLIENT STATUS MEETING MINUTES', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('logos-tbl'), type: 'table', x: 30, y: 76, width: 535, height: 44,
      style: { rows: 1, columns: 3, borderWidth: 0, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: false, zebraEnabled: false,
      columnWidths: [200, 135, 200], columnAlignments: ['left', 'center', 'right'],
      cellData: [['[Client Logo]', '×', '[Agency Logo]']] },
    { id: id('meta-tbl'), type: 'table', x: 30, y: 126, width: 535, height: 66,
      style: { rows: 3, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: false, zebraEnabled: false,
      columnWidths: [80, 185, 80, 190], columnAlignments: ['left', 'left', 'left', 'left'],
      cellData: [
        ['Project:', '[Project Name]', 'Date:', '[DD/MM/YYYY]'],
        ['Client rep:', '[Name, Title]', 'Agency rep:', '[Name, Title]'],
        ['Attendees:', '[List of all attendees]', 'Next meeting:', '[Date]'],
      ] },
    { id: id('health-lbl'), type: 'text', x: 30, y: 208, width: 495, height: 14,
      content: 'PROJECT HEALTH STATUS', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('health-tbl'), type: 'table', x: 30, y: 224, width: 535, height: 66,
      style: { rows: 2, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#075985',
      columnWidths: [133, 134, 134, 134], columnAlignments: ['center', 'center', 'center', 'center'],
      cellData: [
        ['SCOPE', 'SCHEDULE', 'BUDGET', 'QUALITY'],
        ['🟢 On Track', '🟡 At Risk', '🟢 On Track', '🟢 On Track'],
      ] },
    { id: id('agenda-lbl'), type: 'text', x: 30, y: 306, width: 495, height: 14,
      content: 'ITEMS DISCUSSED', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('agenda-div'), type: 'rect', x: 30, y: 322, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('agenda-tbl'), type: 'table', x: 30, y: 328, width: 535, height: 130,
      style: { rows: 5, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#075985',
      columnWidths: [200, 335], columnAlignments: ['left', 'left'],
      cellData: [
        ['AGENDA ITEM', 'NOTES / DISCUSSION SUMMARY'],
        ['Progress update: Sprint 12', ''],
        ['UAT feedback review', ''],
        ['Design change request: Dashboard v2', ''],
        ['Go-live date confirmation', ''],
      ] },
    { id: id('decisions-lbl'), type: 'text', x: 30, y: 474, width: 495, height: 14,
      content: 'DECISIONS & RISKS', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('decisions-div'), type: 'rect', x: 30, y: 490, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('dr-tbl'), type: 'table', x: 30, y: 496, width: 535, height: 108,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#075985',
      columnWidths: [80, 275, 180], columnAlignments: ['center', 'left', 'left'],
      cellData: [
        ['TYPE', 'DESCRIPTION', 'OWNER / MITIGATION'],
        ['DECISION', '', ''],
        ['RISK', '', ''],
        ['ISSUE', '', ''],
      ] },
    { id: id('actions-lbl'), type: 'text', x: 30, y: 618, width: 495, height: 14,
      content: 'ACTION ITEMS', style: { fontSize: 9, color: '#0c4a6e', fontWeight: 'bold' } },
    { id: id('actions-div'), type: 'rect', x: 30, y: 634, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('actions-tbl'), type: 'table', x: 30, y: 640, width: 535, height: 86,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#075985',
      columnWidths: [280, 135, 120], columnAlignments: ['left', 'left', 'center'],
      cellData: [
        ['ACTION', 'OWNER', 'DUE DATE'],
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
      ] },
  ];
}

function buildCommitteeMinutes(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 60,
      style: { backgroundColor: '#1e3a5f', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 16, width: 535, height: 24,
      content: 'COMMITTEE MEETING MINUTES', style: { fontSize: 14, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('meta-tbl'), type: 'table', x: 30, y: 76, width: 535, height: 86,
      style: { rows: 4, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: false, zebraEnabled: false,
      columnWidths: [80, 185, 80, 190], columnAlignments: ['left', 'left', 'left', 'left'],
      cellData: [
        ['Committee:', '[Committee Name]', 'Meeting No.:', '[Ref/Year]'],
        ['Date:', '[DD/MM/YYYY]', 'Time:', '[HH:MM – HH:MM]'],
        ['Venue:', '[Location]', 'Chair:', '[Name]'],
        ['Secretary:', '[Name]', 'Quorum:', '[Achieved / Not Achieved]'],
      ] },
    { id: id('att-lbl'), type: 'text', x: 30, y: 176, width: 495, height: 14,
      content: 'ATTENDANCE', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('att-div'), type: 'rect', x: 30, y: 192, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('att-tbl'), type: 'table', x: 30, y: 198, width: 535, height: 86,
      style: { rows: 4, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e3a5f',
      columnWidths: [200, 200, 135], columnAlignments: ['left', 'left', 'center'],
      cellData: [
        ['MEMBER', 'ROLE', 'PRESENT / APOLOGY'],
        ['[Name 1]', 'Chair', '✓ Present'],
        ['[Name 2]', 'Secretary', '✓ Present'],
        ['[Name 3]', 'Member', 'Apology sent'],
      ] },
    { id: id('resolutions-lbl'), type: 'text', x: 30, y: 298, width: 495, height: 14,
      content: 'RESOLUTIONS & MOTIONS', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('res-div'), type: 'rect', x: 30, y: 314, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('res-tbl'), type: 'table', x: 30, y: 320, width: 535, height: 152,
      style: { rows: 5, columns: 6, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 7 },
      headerRow: true, headerBgColor: '#1e3a5f',
      columnWidths: [50, 165, 90, 60, 60, 110], columnAlignments: ['center', 'left', 'left', 'center', 'center', 'center'],
      cellData: [
        ['RES. NO.', 'MOTION / RESOLUTION', 'MOVED BY', 'YES', 'NO', 'RESULT'],
        ['01/2026', '[Motion text]', '[Mover / Seconder]', '', '', '☐ Carried / ☐ Lost'],
        ['02/2026', '[Motion text]', '[Mover / Seconder]', '', '', '☐ Carried / ☐ Lost'],
        ['03/2026', '[Motion text]', '[Mover / Seconder]', '', '', '☐ Carried / ☐ Lost'],
        ['04/2026', '[Motion text]', '[Mover / Seconder]', '', '', '☐ Carried / ☐ Lost'],
      ] },
    { id: id('items-lbl'), type: 'text', x: 30, y: 486, width: 495, height: 14,
      content: 'ITEMS DISCUSSED (SUMMARY)', style: { fontSize: 9, color: '#1e3a5f', fontWeight: 'bold' } },
    { id: id('items-div'), type: 'rect', x: 30, y: 502, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('items-tbl'), type: 'table', x: 30, y: 508, width: 535, height: 108,
      style: { rows: 4, columns: 2, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 10 },
      headerRow: true, headerBgColor: '#1e3a5f',
      columnWidths: [200, 335], columnAlignments: ['left', 'left'],
      cellData: [
        ['ITEM', 'SUMMARY / OUTCOME'],
        ['[Agenda Item 1]', ''],
        ['[Agenda Item 2]', ''],
        ['Any other business', ''],
      ] },
    { id: id('next-lbl'), type: 'text', x: 30, y: 628, width: 535, height: 14,
      content: 'NEXT MEETING: _________________________ at _____________', style: { fontSize: 9, color: '#64748b' } },
    { id: id('sec-sig'), type: 'signature', x: 30, y: 660, width: 220, height: 66,
      signatureLabel: 'Secretary Signature & Date' },
    { id: id('chair-sig'), type: 'signature', x: 335, y: 660, width: 220, height: 66,
      signatureLabel: 'Chairman Signature & Date' },
  ];
}

function buildTownHallNotes(id: (k: string) => string): SimpleElement[] {
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 595, height: 70,
      style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 30, y: 14, width: 535, height: 22,
      content: 'TOWN HALL / ALL-HANDS MEETING NOTES', style: { fontSize: 15, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' } },
    { id: id('meta-tbl'), type: 'table', x: 30, y: 86, width: 535, height: 44,
      style: { rows: 2, columns: 4, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: false, zebraEnabled: false,
      columnWidths: [80, 185, 80, 190], columnAlignments: ['left', 'left', 'left', 'left'],
      cellData: [
        ['Date:', '[DD/MM/YYYY]', 'Time:', '[HH:MM – HH:MM]'],
        ['Format:', 'In-person + Live stream', 'Attendees:', '[Count] total'],
      ] },
    { id: id('speakers-lbl'), type: 'text', x: 30, y: 146, width: 495, height: 14,
      content: 'SPEAKER SUMMARIES', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('speakers-div'), type: 'rect', x: 30, y: 162, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('speakers-tbl'), type: 'table', x: 30, y: 168, width: 535, height: 194,
      style: { rows: 6, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e293b', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [120, 120, 295], columnAlignments: ['left', 'left', 'left'],
      cellData: [
        ['SPEAKER', 'TOPIC', 'SUMMARY'],
        ['CEO: [Name]', 'Company Update', ''],
        ['CFO: [Name]', 'Financial Performance', ''],
        ['CPO: [Name]', 'Product Roadmap', ''],
        ['CHRO: [Name]', 'People Strategy', ''],
        ['[Department Head]', '[Topic]', ''],
      ] },
    { id: id('qa-lbl'), type: 'text', x: 30, y: 376, width: 495, height: 14,
      content: 'Q&A CAPTURED', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('qa-div'), type: 'rect', x: 30, y: 392, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('qa-tbl'), type: 'table', x: 30, y: 398, width: 535, height: 152,
      style: { rows: 5, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e293b', zebraEnabled: true, zebraColor: '#f8fafc',
      columnWidths: [200, 80, 255], columnAlignments: ['left', 'left', 'left'],
      cellData: [
        ['QUESTION (paraphrased)', 'ASKED BY', 'RESPONSE SUMMARY'],
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
      ] },
    { id: id('commitments-lbl'), type: 'text', x: 30, y: 562, width: 495, height: 14,
      content: 'FOLLOW-UP COMMITMENTS', style: { fontSize: 9, color: '#0f172a', fontWeight: 'bold' } },
    { id: id('commitments-div'), type: 'rect', x: 30, y: 578, width: 535, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('commitments-tbl'), type: 'table', x: 30, y: 584, width: 535, height: 108,
      style: { rows: 5, columns: 3, borderWidth: 1, borderColor: '#e2e8f0', cellPadding: 8 },
      headerRow: true, headerBgColor: '#1e293b',
      columnWidths: [270, 135, 130], columnAlignments: ['left', 'left', 'center'],
      cellData: [
        ['COMMITMENT / FOLLOW-UP', 'OWNER', 'DEADLINE'],
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
      ] },
    { id: id('recording-note'), type: 'richtext', x: 30, y: 704, width: 535, height: 30,
      htmlContent: '<p style="font-size:8px;color:#64748b">📹 Session recording available at: [Internal link] | 📄 Slides: [Link] | 📧 Questions? Email comms@company.com</p>' },
  ];
}

// ═══════════════════════════════════════════════════════════════
// BOOKS / CHAPTERS  (A5 — 420 × 595 pt)
// Inner margin 50 pt  ·  Outer margin 36 pt  ·  Top 40  ·  Bottom 48
// Content column: x=50, width=334
// ═══════════════════════════════════════════════════════════════

function buildBookChapterCover(id: (k: string) => string): SimpleElement[] {
  // A5 portrait: 420 × 595
  return [
    // ── Dark header zone ───────────────────────────────────────────────────────
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 420, height: 230,
      style: { backgroundColor: '#1e293b', borderWidth: 0 } },

    // Purple accent bar (left edge of header)
    { id: id('accent-bar'), type: 'rect', x: 0, y: 0, width: 6, height: 230,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },

    // Chapter label
    { id: id('ch-label'), type: 'text', x: 50, y: 44, width: 180, height: 14,
      content: 'CHAPTER',
      style: { fontSize: 9, color: '#a855f7', fontWeight: 'bold', letterSpacing: 4 } },

    // Chapter number — large
    { id: id('ch-num'), type: 'text', x: 50, y: 62, width: 200, height: 72,
      content: '01',
      style: { fontSize: 72, color: '#ffffff', fontWeight: 'bold', lineHeight: 1 } },

    // Decorative rule under number
    { id: id('ch-rule'), type: 'rect', x: 50, y: 144, width: 48, height: 3,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },

    // Chapter title
    { id: id('ch-title'), type: 'text', x: 50, y: 158, width: 320, height: 52,
      content: 'The Architecture of Ideas',
      style: { fontSize: 22, color: '#ffffff', fontWeight: 'bold', lineHeight: 1.25 } },

    // Chapter subtitle
    { id: id('ch-sub'), type: 'text', x: 50, y: 215, width: 320, height: 26,
      content: 'Exploring the foundations of modern thought',
      style: { fontSize: 10.5, color: '#94a3b8', fontStyle: 'italic' } },

    // ── White content zone ─────────────────────────────────────────────────────

    // Author & book meta
    { id: id('author'), type: 'text', x: 50, y: 270, width: 280, height: 16,
      content: 'Elias Hartmann',
      style: { fontSize: 11.5, color: '#1e293b', fontWeight: 'bold' } },
    { id: id('book-title'), type: 'text', x: 50, y: 288, width: 280, height: 14,
      content: 'Perspectives on Design — Part II',
      style: { fontSize: 9, color: '#64748b' } },

    // Short chapter intro paragraph
    { id: id('intro'), type: 'richtext', x: 50, y: 322, width: 334, height: 188,
      htmlContent:
        '<p style="font-size:11px;line-height:1.7;color:#334155">' +
        'Every great work of design begins with a question that cannot yet be answered. ' +
        'It is the designer\'s task — and burden — to hold that question open long enough for the right ' +
        'answer to emerge, unforced, from the material itself.</p>' +
        '<p style="font-size:11px;line-height:1.7;color:#334155;margin-top:10px">' +
        'In this chapter we examine the conceptual scaffolding that supports original thinking: ' +
        'how constraints become generative, how silence shapes a composition, and why the space ' +
        'between elements carries as much meaning as the elements themselves.</p>' },

    // ── Footer ─────────────────────────────────────────────────────────────────
    { id: id('ft-line'), type: 'rect', x: 0, y: 578, width: 420, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft-book'), type: 'text', x: 50, y: 582, width: 200, height: 12,
      content: 'Perspectives on Design',
      style: { fontSize: 7.5, color: '#94a3b8', fontStyle: 'italic' } },
    { id: id('ft-page'), type: 'text', x: 0, y: 582, width: 384, height: 12,
      content: '1',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'right' } },
  ];
}

// ─────────────────────────────────────────────────────────────
// Arabic Book Chapter Cover — mirrored from buildBookChapterCover. This is
// the one template in the set on a custom A5 page (420×595, not the
// default 595×842), so the mirror formula uses 420. The left accent bar
// moves to the right edge, and the footer's page-number box swaps from
// the right side to the left.
// ─────────────────────────────────────────────────────────────
function buildBookArabic(id: (k: string) => string): SimpleElement[] {
  const rtl = { language: 'ar', textDirection: 'rtl' as const };
  return [
    { id: id('hdr-bg'), type: 'rect', x: 0, y: 0, width: 420, height: 230,
      style: { backgroundColor: '#1e293b', borderWidth: 0 } },
    { id: id('accent-bar'), type: 'rect', x: 414, y: 0, width: 6, height: 230,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    { id: id('ch-label'), type: 'text', x: 190, y: 44, width: 180, height: 14,
      content: 'الفصل',
      style: { fontSize: 9, color: '#a855f7', fontWeight: 'bold', letterSpacing: 4, textAlign: 'right' }, ...rtl },
    { id: id('ch-num'), type: 'text', x: 170, y: 62, width: 200, height: 72,
      content: '01',
      style: { fontSize: 72, color: '#ffffff', fontWeight: 'bold', lineHeight: 1, textAlign: 'right' }, ...rtl },
    { id: id('ch-rule'), type: 'rect', x: 322, y: 144, width: 48, height: 3,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    { id: id('ch-title'), type: 'text', x: 50, y: 158, width: 320, height: 52,
      content: 'بنية الأفكار',
      style: { fontSize: 22, color: '#ffffff', fontWeight: 'bold', lineHeight: 1.25, textAlign: 'right' }, ...rtl },
    { id: id('ch-sub'), type: 'text', x: 50, y: 215, width: 320, height: 26,
      content: 'استكشاف أسس الفكر الحديث',
      style: { fontSize: 10.5, color: '#94a3b8', fontStyle: 'italic', textAlign: 'right' }, ...rtl },
    { id: id('author'), type: 'text', x: 90, y: 270, width: 280, height: 16,
      content: 'إلياس هارتمان',
      style: { fontSize: 11.5, color: '#1e293b', fontWeight: 'bold', textAlign: 'right' }, ...rtl },
    { id: id('book-title'), type: 'text', x: 90, y: 288, width: 280, height: 14,
      content: 'منظورات في التصميم — الجزء الثاني',
      style: { fontSize: 9, color: '#64748b', textAlign: 'right' }, ...rtl },
    { id: id('intro'), type: 'richtext', x: 36, y: 322, width: 334, height: 188,
      htmlContent:
        '<div style="text-align:right; direction:rtl">' +
        '<p style="font-size:11px;line-height:1.7;color:#334155">' +
        'يبدأ كل عمل تصميمي عظيم بسؤال لا يمكن الإجابة عنه بعد. ' +
        'وتقع على عاتق المصمم مهمة — وعبء — إبقاء هذا السؤال مفتوحًا وقتًا كافيًا حتى تظهر ' +
        'الإجابة الصحيحة، دون إكراه، من المادة نفسها.</p>' +
        '<p style="font-size:11px;line-height:1.7;color:#334155;margin-top:10px">' +
        'نتناول في هذا الفصل البنية المفاهيمية التي تدعم التفكير الأصيل: ' +
        'كيف تتحول القيود إلى محرك للإبداع، وكيف يشكّل الصمت التكوين، ولماذا تحمل المساحة ' +
        'بين العناصر معنى لا يقل عن العناصر نفسها.</p></div>',
      ...rtl },
    { id: id('ft-line'), type: 'rect', x: 0, y: 578, width: 420, height: 1,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: id('ft-book'), type: 'text', x: 170, y: 582, width: 200, height: 12,
      content: 'منظورات في التصميم',
      style: { fontSize: 7.5, color: '#94a3b8', fontStyle: 'italic', textAlign: 'right' }, ...rtl },
    { id: id('ft-page'), type: 'text', x: 36, y: 582, width: 384, height: 12,
      content: '1',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'left' }, ...rtl },
  ];
}

function buildBookBodyText(id: (k: string) => string): SimpleElement[] {
  // A5 portrait: 420 × 595
  // Odd page (recto) layout — page number on right
  return [
    // ── Running header ─────────────────────────────────────────────────────────
    { id: id('hdr-chapter'), type: 'text', x: 50, y: 22, width: 200, height: 12,
      content: 'Chapter 1 · The Architecture of Ideas',
      style: { fontSize: 7.5, color: '#94a3b8', fontStyle: 'italic' } },
    { id: id('hdr-book'), type: 'text', x: 0, y: 22, width: 384, height: 12,
      content: 'Perspectives on Design',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'right' } },
    { id: id('hdr-line'), type: 'rect', x: 50, y: 36, width: 334, height: 0.75,
      style: { backgroundColor: '#cbd5e1', borderWidth: 0 } },

    // ── Body content ───────────────────────────────────────────────────────────

    // Section heading
    { id: id('sec-head'), type: 'text', x: 50, y: 52, width: 334, height: 18,
      content: '1.2  Constraints as Creative Engine',
      headingLevel: 2,
      style: { fontSize: 13, color: '#1e293b', fontWeight: 'bold' } },

    // Body paragraphs
    { id: id('body1'), type: 'richtext', x: 50, y: 76, width: 334, height: 156,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'A blank canvas is, paradoxically, the most difficult surface to work on. ' +
        'Without limits, the hand has no friction against which to push. ' +
        'Every act of creation is therefore also an act of choosing what to exclude — ' +
        'what palette to deny, which proportions to ignore, which voices to silence.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:8px">' +
        'Experienced designers speak of the gift of constraints not as a consolation but as a ' +
        'productive truth. The typographer who must work within a three-column grid discovers ' +
        'relationships between type and white space that a page of unrestricted freedom would ' +
        'never reveal. The architect who must preserve a load-bearing wall finds a passage ' +
        'that becomes the most memorable feature of the finished building.</p>' },

    // Pull quote
    { id: id('pq-bar'), type: 'rect', x: 50, y: 244, width: 3, height: 58,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    { id: id('pq-text'), type: 'text', x: 62, y: 248, width: 322, height: 50,
      content: '"The constraint is not the enemy of originality — it is its necessary condition."',
      style: { fontSize: 10, color: '#4c1d95', fontStyle: 'italic', lineHeight: 1.55 } },

    // Continuation paragraphs
    { id: id('body2'), type: 'richtext', x: 50, y: 314, width: 334, height: 220,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'This is not merely a romantic observation. Cognitive science confirms what practitioners ' +
        'have long known: the prefrontal cortex, responsible for executive function, performs ' +
        'better when working memory is partially occupied by a stable boundary condition. ' +
        'The jazz musician improvising within a chord changes structure is not less free ' +
        'than the one who plays atonally; the harmonic scaffold releases rather than ' +
        'restricts the melodic imagination.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:8px">' +
        'For the designer, this suggests a method: before any mark is made, enumerate the ' +
        'real constraints (budget, material, deadline, audience), then add chosen constraints ' +
        'that intensify the challenge. The second category may feel artificial, but it is the ' +
        'most reliable known technique for generating forms that could not have been ' +
        'anticipated at the outset.</p>' },

    // ── Footer ─────────────────────────────────────────────────────────────────
    { id: id('ft-line'), type: 'rect', x: 50, y: 578, width: 334, height: 0.75,
      style: { backgroundColor: '#cbd5e1', borderWidth: 0 } },
    { id: id('ft-page'), type: 'text', x: 0, y: 582, width: 384, height: 12,
      content: '24',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'right' } },
  ];
}

function buildBookBibliography(id: (k: string) => string): SimpleElement[] {
  // A5 portrait: 420 × 595
  return [
    // ── Running header ─────────────────────────────────────────────────────────
    { id: id('hdr-chapter'), type: 'text', x: 50, y: 22, width: 200, height: 12,
      content: 'Bibliography',
      style: { fontSize: 7.5, color: '#94a3b8', fontStyle: 'italic' } },
    { id: id('hdr-book'), type: 'text', x: 0, y: 22, width: 384, height: 12,
      content: 'Perspectives on Design',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'right' } },
    { id: id('hdr-line'), type: 'rect', x: 50, y: 36, width: 334, height: 0.75,
      style: { backgroundColor: '#cbd5e1', borderWidth: 0 } },

    // ── Section heading ────────────────────────────────────────────────────────
    { id: id('heading'), type: 'text', x: 50, y: 52, width: 334, height: 22,
      content: 'Bibliography',
      headingLevel: 1,
      style: { fontSize: 18, color: '#1e293b', fontWeight: 'bold' } },

    // Accent rule
    { id: id('rule'), type: 'rect', x: 50, y: 78, width: 334, height: 1.5,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },

    // ── Reference entries (APA style, hanging indent) ──────────────────────────
    { id: id('refs'), type: 'richtext', x: 50, y: 92, width: 334, height: 462,
      htmlContent:
        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Alexander, C., Ishikawa, S., &amp; Silverstein, M. (1977). <em>A Pattern Language: ' +
        'Towns, Buildings, Construction</em>. Oxford University Press.</p>' +

        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Arnheim, R. (1974). <em>Art and Visual Perception: A Psychology of the Creative Eye</em> ' +
        '(rev. ed.). University of California Press.</p>' +

        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Bringhurst, R. (2004). <em>The Elements of Typographic Style</em> (3rd ed.). ' +
        'Hartley &amp; Marks.</p>' +

        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Cross, N. (2011). <em>Design Thinking: Understanding How Designers Think and Work</em>. ' +
        'Berg Publishers.</p>' +

        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Csikszentmihalyi, M. (1996). <em>Creativity: Flow and the Psychology of Discovery and ' +
        'Invention</em>. HarperCollins.</p>' +

        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Dorst, K. (2015). <em>Frame Innovation: Create New Thinking by Design</em>. ' +
        'MIT Press.</p>' +

        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Kahneman, D. (2011). <em>Thinking, Fast and Slow</em>. Farrar, Straus and Giroux.</p>' +

        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Lupton, E. (Ed.). (2011). <em>Graphic Design Thinking: Beyond Brainstorming</em>. ' +
        'Princeton Architectural Press.</p>' +

        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Müller-Brockmann, J. (1981). <em>Grid Systems in Graphic Design</em>. ' +
        'Niggli Verlag.</p>' +

        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Norman, D. A. (2013). <em>The Design of Everyday Things</em> (rev. &amp; expanded ed.). ' +
        'Basic Books.</p>' +

        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Schön, D. A. (1983). <em>The Reflective Practitioner: How Professionals Think in Action</em>. ' +
        'Basic Books.</p>' +

        '<p style="font-size:9.5px;line-height:1.75;color:#334155">' +
        'Tufte, E. R. (2001). <em>The Visual Display of Quantitative Information</em> (2nd ed.). ' +
        'Graphics Press.</p>' },

    // ── Footer ─────────────────────────────────────────────────────────────────
    { id: id('ft-line'), type: 'rect', x: 50, y: 578, width: 334, height: 0.75,
      style: { backgroundColor: '#cbd5e1', borderWidth: 0 } },
    { id: id('ft-page'), type: 'text', x: 0, y: 582, width: 384, height: 12,
      content: '187',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'right' } },
  ];
}

// ═══════════════════════════════════════════════════════════════
// 10-PAGE BOOK  (A5 — 420 × 595 pt)
// Page layout:  inner=50  outer=36  top=50  bottom=48
// Content zone: x=50  width=334  y_start=52  y_footer_line=578
// ═══════════════════════════════════════════════════════════════

function bookId(page: number, key: string): string {
  return `book10-p${page}-${key}-${Date.now()}`;
}

/** Running header shown on pages 3-10 (chapter title left, book title right). */
function runningHeader(page: number, chapterLabel: string): SimpleElement[] {
  return [
    { id: bookId(page, 'hdr-ch'), type: 'text', x: 50, y: 22, width: 200, height: 12,
      content: chapterLabel,
      style: { fontSize: 7.5, color: '#94a3b8', fontStyle: 'italic' } },
    { id: bookId(page, 'hdr-bk'), type: 'text', x: 0, y: 22, width: 384, height: 12,
      content: 'The Architecture of Ideas',
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'right' } },
    { id: bookId(page, 'hdr-ln'), type: 'rect', x: 50, y: 37, width: 334, height: 0.75,
      style: { backgroundColor: '#cbd5e1', borderWidth: 0 } },
  ];
}

/** Footer with page number right-aligned (left side empty for future use). */
function pageFooter(page: number, pageNum: string): SimpleElement[] {
  return [
    { id: bookId(page, 'ft-ln'), type: 'rect', x: 50, y: 578, width: 334, height: 0.75,
      style: { backgroundColor: '#cbd5e1', borderWidth: 0 } },
    { id: bookId(page, 'ft-pg'), type: 'text', x: 0, y: 582, width: 384, height: 12,
      content: pageNum,
      style: { fontSize: 7.5, color: '#94a3b8', textAlign: 'right' } },
  ];
}

function buildBook10Pages(): Page[] {

  // ── TOC entries (pre-computed — kept in sync with heading elements below) ──
  const tocEntries: Array<{ text: string; level: 1 | 2 | 3; page: number }> = [
    { text: 'Introduction: The Question Before the Mark',  level: 1, page: 3 },
    { text: '1.1  Why Design Matters Now',                 level: 2, page: 3 },
    { text: '1.2  The Shape of an Argument',               level: 2, page: 4 },
    { text: 'Constraints as Creative Engine',              level: 1, page: 5 },
    { text: '2.1  The Gift of Limits',                     level: 2, page: 5 },
    { text: '2.2  Chosen vs. Imposed Constraints',         level: 2, page: 6 },
    { text: 'Visual Language and Meaning',                 level: 1, page: 7 },
    { text: '3.1  Reading Without Words',                  level: 2, page: 7 },
    { text: '3.2  Typography as Thought',                  level: 2, page: 8 },
    { text: 'Conclusion: The Mark and Its Maker',          level: 1, page: 9 },
    { text: 'Bibliography',                                level: 1, page: 10 },
  ];

  // ────────────────────────────────────────────────────────────────────────────
  // PAGE 1 — Title Page
  // ────────────────────────────────────────────────────────────────────────────
  const page1: SimpleElement[] = [
    // Full-page top band
    { id: bookId(1, 'top-bg'), type: 'rect', x: 0, y: 0, width: 420, height: 260,
      style: { backgroundColor: '#1e293b', borderWidth: 0 } },
    // Left accent strip
    { id: bookId(1, 'accent'), type: 'rect', x: 0, y: 0, width: 6, height: 260,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    // Book title
    { id: bookId(1, 'title'), type: 'text', x: 50, y: 70, width: 320, height: 80,
      content: 'The Architecture of Ideas',
      style: { fontSize: 30, color: '#ffffff', fontWeight: 'bold', lineHeight: 1.2 } },
    // Decorative rule
    { id: bookId(1, 'rule'), type: 'rect', x: 50, y: 162, width: 60, height: 3,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    // Subtitle
    { id: bookId(1, 'sub'), type: 'text', x: 50, y: 176, width: 320, height: 52,
      content: 'A Study in Design Thinking, Constraints, and Creative Process',
      style: { fontSize: 11, color: '#94a3b8', fontStyle: 'italic', lineHeight: 1.45 } },
    // Author
    { id: bookId(1, 'author'), type: 'text', x: 50, y: 310, width: 280, height: 18,
      content: 'Elias Hartmann',
      style: { fontSize: 14, color: '#1e293b', fontWeight: 'bold' } },
    { id: bookId(1, 'role'), type: 'text', x: 50, y: 330, width: 280, height: 14,
      content: 'Professor of Design Theory, Institute of Visual Arts',
      style: { fontSize: 9, color: '#64748b' } },
    // Publisher block
    { id: bookId(1, 'pub-line'), type: 'rect', x: 50, y: 490, width: 334, height: 0.75,
      style: { backgroundColor: '#e2e8f0', borderWidth: 0 } },
    { id: bookId(1, 'pub'), type: 'text', x: 50, y: 498, width: 334, height: 14,
      content: 'HELIX PRESS',
      style: { fontSize: 8, color: '#94a3b8', fontWeight: 'bold', letterSpacing: 3 } },
    { id: bookId(1, 'year'), type: 'text', x: 50, y: 514, width: 334, height: 12,
      content: 'Berlin · London · New York  ·  2026',
      style: { fontSize: 8, color: '#94a3b8' } },
    // Edition note
    { id: bookId(1, 'ed'), type: 'text', x: 50, y: 556, width: 334, height: 12,
      content: 'Second Edition  ·  ISBN 978-3-00-000000-0',
      style: { fontSize: 7.5, color: '#cbd5e1', textAlign: 'center' } },
  ];

  // ────────────────────────────────────────────────────────────────────────────
  // PAGE 2 — Table of Contents
  // ────────────────────────────────────────────────────────────────────────────
  const page2: SimpleElement[] = [
    // Running header
    ...runningHeader(2, 'Contents'),
    // Heading
    { id: bookId(2, 'toc-head'), type: 'text', x: 50, y: 52, width: 334, height: 26,
      content: 'Contents',
      headingLevel: 1,
      style: { fontSize: 20, color: '#1e293b', fontWeight: 'bold' } },
    { id: bookId(2, 'toc-rule'), type: 'rect', x: 50, y: 82, width: 334, height: 1.5,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    // TOC element — pre-populated with all chapter/section entries
    { id: bookId(2, 'toc-el'), type: 'toc', x: 50, y: 96, width: 334, height: 420,
      tocTitle: '',
      tocShowPageNumbers: true,
      tocShowLeaderDots: true,
      tocMinLevel: 1,
      tocMaxLevel: 2,
      tocEntries,
      style: { fontSize: 11, color: '#1e293b' } },
    ...pageFooter(2, 'ii'),
  ];

  // ────────────────────────────────────────────────────────────────────────────
  // PAGE 3 — Chapter 1 opening
  // ────────────────────────────────────────────────────────────────────────────
  const page3: SimpleElement[] = [
    ...runningHeader(3, 'Chapter 1 · Introduction'),
    // Chapter number label
    { id: bookId(3, 'ch-lbl'), type: 'text', x: 50, y: 52, width: 100, height: 12,
      content: 'CHAPTER ONE',
      style: { fontSize: 7.5, color: '#a855f7', fontWeight: 'bold', letterSpacing: 3 } },
    // H1 heading
    { id: bookId(3, 'h1'), type: 'text', x: 50, y: 68, width: 334, height: 52,
      content: 'Introduction: The Question Before the Mark',
      headingLevel: 1,
      style: { fontSize: 19, color: '#1e293b', fontWeight: 'bold', lineHeight: 1.25 } },
    { id: bookId(3, 'h1-rule'), type: 'rect', x: 50, y: 124, width: 40, height: 2,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    // Opening paragraph
    { id: bookId(3, 'body1'), type: 'richtext', x: 50, y: 136, width: 334, height: 100,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'Every act of making begins before any mark is placed. It begins with a state of heightened ' +
        'attention — a way of holding a problem still enough to see it clearly, while remaining ' +
        'loose enough to be surprised by the answer. This is the condition that distinguishes ' +
        'design from mere production.</p>' },
    // H2 heading
    { id: bookId(3, 'h2a'), type: 'text', x: 50, y: 248, width: 334, height: 18,
      content: '1.1  Why Design Matters Now',
      headingLevel: 2,
      style: { fontSize: 12.5, color: '#1e293b', fontWeight: 'bold' } },
    { id: bookId(3, 'body2'), type: 'richtext', x: 50, y: 272, width: 334, height: 270,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'In an era of accelerating technological change, design has migrated from the edges of ' +
        'industrial production to its very centre. The question of how an object or system is ' +
        'shaped — not merely whether it functions — has become a primary competitive and ' +
        'cultural concern.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:9px">' +
        'Design thinking, a methodology once confined to product studios, is now applied to ' +
        'healthcare delivery, public policy, software architecture, and urban planning. ' +
        'The vocabulary of design — affordance, iteration, prototype, feedback — has entered ' +
        'the general language of problem-solving. But popularity brings its own distortions. ' +
        'When a term is applied to everything, it risks meaning nothing.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:9px">' +
        'This book argues for a return to first principles: that design is fundamentally a ' +
        'practice of making decisions under conditions of irreducible uncertainty, and that ' +
        'the quality of those decisions depends on habits of mind that can be cultivated, ' +
        'examined and improved.</p>' },
    ...pageFooter(3, '1'),
  ];

  // ────────────────────────────────────────────────────────────────────────────
  // PAGE 4 — Chapter 1 continued
  // ────────────────────────────────────────────────────────────────────────────
  const page4: SimpleElement[] = [
    ...runningHeader(4, 'Chapter 1 · Introduction'),
    // H2 heading
    { id: bookId(4, 'h2b'), type: 'text', x: 50, y: 52, width: 334, height: 18,
      content: '1.2  The Shape of an Argument',
      headingLevel: 2,
      style: { fontSize: 12.5, color: '#1e293b', fontWeight: 'bold' } },
    { id: bookId(4, 'body1'), type: 'richtext', x: 50, y: 76, width: 334, height: 168,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'Arguments, like buildings, have load-bearing elements and decorative surfaces. ' +
        'The load-bearing elements must be placed first, and they determine what the finished ' +
        'structure can support. This book is organised around three such load-bearing ideas: ' +
        'that constraints are generative rather than restrictive; that visual language carries ' +
        'meaning independently of verbal content; and that the designer\'s primary instrument ' +
        'is attention, not skill.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:9px">' +
        'Each of the three central chapters takes one of these ideas and examines it from ' +
        'multiple angles: historical, cognitive, practical. The intention is not to arrive at ' +
        'a final answer but to sharpen the question.</p>' },
    // Pull quote
    { id: bookId(4, 'pq-bar'), type: 'rect', x: 50, y: 256, width: 3, height: 60,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    { id: bookId(4, 'pq'), type: 'text', x: 62, y: 260, width: 322, height: 52,
      content: '"The load-bearing elements must be placed first — they determine what the finished structure can support."',
      style: { fontSize: 10, color: '#4c1d95', fontStyle: 'italic', lineHeight: 1.5 } },
    { id: bookId(4, 'body2'), type: 'richtext', x: 50, y: 330, width: 334, height: 210,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'The reader will notice that this book practices what it preaches. The chapter structure ' +
        'is not a container for content — it is itself an argument about how ideas grow when ' +
        'they are placed in productive tension with one another. No chapter can be fully ' +
        'understood in isolation; each loops back to revise the one that preceded it.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:9px">' +
        'A note on method: the examples drawn upon here span graphic design, architecture, ' +
        'music composition, mathematics and cognitive psychology. This promiscuity is deliberate. ' +
        'Design thinking is not a discipline but a disposition, and dispositions are best ' +
        'illuminated by the widest possible range of instances.</p>' },
    ...pageFooter(4, '2'),
  ];

  // ────────────────────────────────────────────────────────────────────────────
  // PAGE 5 — Chapter 2 opening
  // ────────────────────────────────────────────────────────────────────────────
  const page5: SimpleElement[] = [
    ...runningHeader(5, 'Chapter 2 · Constraints'),
    { id: bookId(5, 'ch-lbl'), type: 'text', x: 50, y: 52, width: 100, height: 12,
      content: 'CHAPTER TWO',
      style: { fontSize: 7.5, color: '#a855f7', fontWeight: 'bold', letterSpacing: 3 } },
    { id: bookId(5, 'h1'), type: 'text', x: 50, y: 68, width: 334, height: 36,
      content: 'Constraints as Creative Engine',
      headingLevel: 1,
      style: { fontSize: 19, color: '#1e293b', fontWeight: 'bold', lineHeight: 1.25 } },
    { id: bookId(5, 'h1-rule'), type: 'rect', x: 50, y: 108, width: 40, height: 2,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    { id: bookId(5, 'body1'), type: 'richtext', x: 50, y: 120, width: 334, height: 114,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'A blank canvas is, paradoxically, the most difficult surface to work on. Without limits, ' +
        'the hand has no friction against which to push. Every act of creation is therefore also ' +
        'an act of choosing what to exclude — what palette to deny, which proportions to ignore, ' +
        'which voices to silence. Constraints are not the enemy of originality; they are its ' +
        'necessary condition.</p>' },
    // H2 heading
    { id: bookId(5, 'h2a'), type: 'text', x: 50, y: 246, width: 334, height: 18,
      content: '2.1  The Gift of Limits',
      headingLevel: 2,
      style: { fontSize: 12.5, color: '#1e293b', fontWeight: 'bold' } },
    { id: bookId(5, 'body2'), type: 'richtext', x: 50, y: 270, width: 334, height: 270,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'Experienced designers speak of the gift of constraints not as a consolation but as a ' +
        'productive truth. The typographer working within a three-column grid discovers relationships ' +
        'between type and white space that unrestricted freedom would never reveal. The architect ' +
        'who must preserve a load-bearing wall finds a passage that becomes the building\'s most ' +
        'memorable feature.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:9px">' +
        'This is not merely a romantic observation. Cognitive science confirms what practitioners have ' +
        'long known: the prefrontal cortex performs better when working memory is partially occupied ' +
        'by a stable boundary condition. The jazz musician improvising within a chord structure is not ' +
        'less free than the one who plays atonally — the harmonic scaffold releases rather than ' +
        'restricts the melodic imagination.</p>' },
    ...pageFooter(5, '3'),
  ];

  // ────────────────────────────────────────────────────────────────────────────
  // PAGE 6 — Chapter 2 continued
  // ────────────────────────────────────────────────────────────────────────────
  const page6: SimpleElement[] = [
    ...runningHeader(6, 'Chapter 2 · Constraints'),
    { id: bookId(6, 'h2b'), type: 'text', x: 50, y: 52, width: 334, height: 18,
      content: '2.2  Chosen vs. Imposed Constraints',
      headingLevel: 2,
      style: { fontSize: 12.5, color: '#1e293b', fontWeight: 'bold' } },
    { id: bookId(6, 'body1'), type: 'richtext', x: 50, y: 76, width: 334, height: 156,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'A crucial distinction exists between constraints that are externally imposed — by budget, ' +
        'material properties, client requirements, or regulatory frameworks — and those that are ' +
        'freely chosen by the designer as intensifiers of the problem. Both types are productive, ' +
        'but they operate differently.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:9px">' +
        'Imposed constraints define the solution space; chosen constraints concentrate creative ' +
        'energy within it. The designer who decides, without external compulsion, to use only ' +
        'two typefaces, or to restrict a palette to three colours, is not limiting themselves — ' +
        'they are creating a test of resourcefulness that the unconstrained version of the project ' +
        'could never provide.</p>' },
    // Pull quote
    { id: bookId(6, 'pq-bar'), type: 'rect', x: 50, y: 244, width: 3, height: 60,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    { id: bookId(6, 'pq'), type: 'text', x: 62, y: 248, width: 322, height: 52,
      content: '"Chosen constraints concentrate creative energy. They are a test of resourcefulness."',
      style: { fontSize: 10, color: '#4c1d95', fontStyle: 'italic', lineHeight: 1.5 } },
    { id: bookId(6, 'body2'), type: 'richtext', x: 50, y: 318, width: 334, height: 222,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'The practical implication is a method: before any mark is made, enumerate the real ' +
        'constraints honestly, then add chosen constraints that sharpen the challenge. The second ' +
        'category may feel artificial at first, but it is the most reliable known technique for ' +
        'generating forms that could not have been anticipated at the outset.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:9px">' +
        'History supports this account. Oulipo, the French literary movement, produced some of the ' +
        'twentieth century\'s most inventive writing by applying arbitrary formal constraints — ' +
        'novels written without the letter \'e\', poems whose line lengths follow the Fibonacci sequence. ' +
        'The constraint, in each case, was not the subject of the work but the engine that drove it.</p>' },
    ...pageFooter(6, '4'),
  ];

  // ────────────────────────────────────────────────────────────────────────────
  // PAGE 7 — Chapter 3 opening
  // ────────────────────────────────────────────────────────────────────────────
  const page7: SimpleElement[] = [
    ...runningHeader(7, 'Chapter 3 · Visual Language'),
    { id: bookId(7, 'ch-lbl'), type: 'text', x: 50, y: 52, width: 100, height: 12,
      content: 'CHAPTER THREE',
      style: { fontSize: 7.5, color: '#a855f7', fontWeight: 'bold', letterSpacing: 3 } },
    { id: bookId(7, 'h1'), type: 'text', x: 50, y: 68, width: 334, height: 36,
      content: 'Visual Language and Meaning',
      headingLevel: 1,
      style: { fontSize: 19, color: '#1e293b', fontWeight: 'bold', lineHeight: 1.25 } },
    { id: bookId(7, 'h1-rule'), type: 'rect', x: 50, y: 108, width: 40, height: 2,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    { id: bookId(7, 'body1'), type: 'richtext', x: 50, y: 120, width: 334, height: 114,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'Before there were alphabets there were marks: lines pressed into clay, pigment applied ' +
        'to stone, arrangements of objects that communicated relationship and intention without ' +
        'recourse to sound. Visual language is not a transcription of verbal language — it is an ' +
        'independent system with its own grammar, its own syntax, its own capacity for ambiguity ' +
        'and precision.</p>' },
    { id: bookId(7, 'h2a'), type: 'text', x: 50, y: 246, width: 334, height: 18,
      content: '3.1  Reading Without Words',
      headingLevel: 2,
      style: { fontSize: 12.5, color: '#1e293b', fontWeight: 'bold' } },
    { id: bookId(7, 'body2'), type: 'richtext', x: 50, y: 270, width: 334, height: 270,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'We read images differently from the way we read text. The eye moves across a visual ' +
        'field in saccades — rapid jumps — rather than the left-to-right sweep that alphabetic ' +
        'literacy imposes. Attention is drawn first to areas of high contrast, then to faces, ' +
        'then to motion (or its implication), and only then to regions of sustained complexity ' +
        'that reward slower examination.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:9px">' +
        'The designer who understands this is not manipulating the viewer but collaborating with ' +
        'the biology of vision. Every placement decision — where a headline sits on a page, ' +
        'which colour carries the call to action, how much white space separates one element ' +
        'from another — is a prediction about where the eye will go and what it will make ' +
        'of what it finds there.</p>' },
    ...pageFooter(7, '5'),
  ];

  // ────────────────────────────────────────────────────────────────────────────
  // PAGE 8 — Chapter 3 continued
  // ────────────────────────────────────────────────────────────────────────────
  const page8: SimpleElement[] = [
    ...runningHeader(8, 'Chapter 3 · Visual Language'),
    { id: bookId(8, 'h2b'), type: 'text', x: 50, y: 52, width: 334, height: 18,
      content: '3.2  Typography as Thought',
      headingLevel: 2,
      style: { fontSize: 12.5, color: '#1e293b', fontWeight: 'bold' } },
    { id: bookId(8, 'body1'), type: 'richtext', x: 50, y: 76, width: 334, height: 180,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'Typography is not decoration applied to language — it is language made visible. ' +
        'The choice of typeface, size, weight, tracking, leading and measure each carries ' +
        'semantic content that interacts with, reinforces, or contradicts the meaning of the words ' +
        'it renders. A ransom note set in Garamond becomes sinister precisely because of the ' +
        'mismatch between form and content.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:9px">' +
        'The finest typographers — Tschichold, Bringhurst, Müller-Brockmann — describe their ' +
        'work not as aesthetic arrangement but as a form of thinking made visible. The grid, ' +
        'for Müller-Brockmann, was not a cage but a set of relationships that expressed the ' +
        'underlying logic of the content it organised.</p>' },
    // Summary box
    { id: bookId(8, 'box-bg'), type: 'rect', x: 50, y: 268, width: 334, height: 80,
      style: { backgroundColor: '#faf5ff', borderWidth: 1, borderColor: '#d8b4fe', borderRadius: 4 } },
    { id: bookId(8, 'box-head'), type: 'text', x: 62, y: 278, width: 310, height: 14,
      content: 'Key Principles of Visual Grammar',
      style: { fontSize: 9, color: '#6b21a8', fontWeight: 'bold' } },
    { id: bookId(8, 'box-body'), type: 'richtext', x: 62, y: 294, width: 310, height: 48,
      htmlContent:
        '<p style="font-size:8.5px;line-height:1.6;color:#4c1d95">' +
        '· Contrast directs attention · Proximity implies relationship · Alignment creates order ' +
        '· Repetition builds coherence · White space is active, not empty</p>' },
    { id: bookId(8, 'body2'), type: 'richtext', x: 50, y: 362, width: 334, height: 178,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'This chapter has argued that visual language is not subordinate to verbal language but ' +
        'parallel to it — capable of expressing things that words can only approximate. ' +
        'The designer\'s task is to become fluent in both systems and to know, for each ' +
        'communicative situation, which system should carry the primary load.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:9px">' +
        'Fluency, in this context, means more than technical proficiency. It means having ' +
        'internalised the grammar deeply enough to break its rules productively — to know ' +
        'when a ransom-note typeface, or a deliberately misaligned element, or an unexpected ' +
        'void will create exactly the meaning the situation requires.</p>' },
    ...pageFooter(8, '6'),
  ];

  // ────────────────────────────────────────────────────────────────────────────
  // PAGE 9 — Conclusion
  // ────────────────────────────────────────────────────────────────────────────
  const page9: SimpleElement[] = [
    ...runningHeader(9, 'Conclusion'),
    { id: bookId(9, 'ch-lbl'), type: 'text', x: 50, y: 52, width: 100, height: 12,
      content: 'CONCLUSION',
      style: { fontSize: 7.5, color: '#a855f7', fontWeight: 'bold', letterSpacing: 3 } },
    { id: bookId(9, 'h1'), type: 'text', x: 50, y: 68, width: 334, height: 52,
      content: 'Conclusion: The Mark and Its Maker',
      headingLevel: 1,
      style: { fontSize: 19, color: '#1e293b', fontWeight: 'bold', lineHeight: 1.25 } },
    { id: bookId(9, 'h1-rule'), type: 'rect', x: 50, y: 124, width: 40, height: 2,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    { id: bookId(9, 'body1'), type: 'richtext', x: 50, y: 136, width: 334, height: 400,
      htmlContent:
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify">' +
        'We began with a question that cannot yet be answered, and we end in the same place — ' +
        'though the question has changed shape. What began as "what is design?" has become ' +
        '"what kind of attention does design require?" And this, it turns out, is a question ' +
        'that can be practised rather than merely answered.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:9px">' +
        'The three central arguments of this book — constraints as generative, visual language ' +
        'as autonomous, attention as the primary instrument — converge on a single claim: that ' +
        'design is a discipline of the will, not the hand. The hand executes what the will has ' +
        'prepared. Preparing the will means cultivating the capacity to stay with a problem ' +
        'long enough for it to become interesting, and then interesting in a different way, ' +
        'and then interesting in a way that suggests its own solution.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:9px">' +
        'This is not a comfortable description of creative work. It implies that the designer ' +
        'cannot simply produce on demand — that there are conditions of attention that must be ' +
        'established before production becomes possible. It implies, further, that the education ' +
        'of a designer must include the cultivation of those conditions, not merely the ' +
        'transmission of technical skills.</p>' +
        '<p style="font-size:10.5px;line-height:1.75;color:#334155;text-align:justify;margin-top:9px">' +
        'What those conditions look like in practice will differ from person to person, ' +
        'discipline to discipline, era to era. But their common feature, across all cases, ' +
        'is a quality of sustained, non-grasping interest in the problem at hand — an interest ' +
        'that is willing to be surprised, willing to be wrong, and willing to begin again ' +
        'when the first attempt reveals what the problem actually was.</p>' },
    ...pageFooter(9, '7'),
  ];

  // ────────────────────────────────────────────────────────────────────────────
  // PAGE 10 — Bibliography
  // ────────────────────────────────────────────────────────────────────────────
  const page10: SimpleElement[] = [
    ...runningHeader(10, 'Bibliography'),
    { id: bookId(10, 'h1'), type: 'text', x: 50, y: 52, width: 334, height: 26,
      content: 'Bibliography',
      headingLevel: 1,
      style: { fontSize: 20, color: '#1e293b', fontWeight: 'bold' } },
    { id: bookId(10, 'rule'), type: 'rect', x: 50, y: 82, width: 334, height: 1.5,
      style: { backgroundColor: '#a855f7', borderWidth: 0 } },
    { id: bookId(10, 'refs'), type: 'richtext', x: 50, y: 96, width: 334, height: 458,
      htmlContent:
        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Alexander, C., Ishikawa, S., &amp; Silverstein, M. (1977). <em>A Pattern Language</em>. Oxford University Press.</p>' +
        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Arnheim, R. (1974). <em>Art and Visual Perception</em> (rev. ed.). University of California Press.</p>' +
        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Bringhurst, R. (2004). <em>The Elements of Typographic Style</em> (3rd ed.). Hartley &amp; Marks.</p>' +
        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Cross, N. (2011). <em>Design Thinking: Understanding How Designers Think and Work</em>. Berg Publishers.</p>' +
        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Csikszentmihalyi, M. (1996). <em>Creativity: Flow and the Psychology of Discovery and Invention</em>. HarperCollins.</p>' +
        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Dorst, K. (2015). <em>Frame Innovation: Create New Thinking by Design</em>. MIT Press.</p>' +
        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Kahneman, D. (2011). <em>Thinking, Fast and Slow</em>. Farrar, Straus and Giroux.</p>' +
        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Lupton, E. (Ed.). (2011). <em>Graphic Design Thinking: Beyond Brainstorming</em>. Princeton Architectural Press.</p>' +
        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Müller-Brockmann, J. (1981). <em>Grid Systems in Graphic Design</em>. Niggli Verlag.</p>' +
        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Norman, D. A. (2013). <em>The Design of Everyday Things</em> (rev. ed.). Basic Books.</p>' +
        '<p style="font-size:9.5px;line-height:1.75;color:#334155;margin-bottom:6px">' +
        'Schön, D. A. (1983). <em>The Reflective Practitioner</em>. Basic Books.</p>' +
        '<p style="font-size:9.5px;line-height:1.75;color:#334155">' +
        'Tufte, E. R. (2001). <em>The Visual Display of Quantitative Information</em> (2nd ed.). Graphics Press.</p>' },
    ...pageFooter(10, '8'),
  ];

  return [
    { id: 'book10-p1',  elements: page1  },
    { id: 'book10-p2',  elements: page2  },
    { id: 'book10-p3',  elements: page3  },
    { id: 'book10-p4',  elements: page4  },
    { id: 'book10-p5',  elements: page5  },
    { id: 'book10-p6',  elements: page6  },
    { id: 'book10-p7',  elements: page7  },
    { id: 'book10-p8',  elements: page8  },
    { id: 'book10-p9',  elements: page9  },
    { id: 'book10-p10', elements: page10 },
  ];
}
