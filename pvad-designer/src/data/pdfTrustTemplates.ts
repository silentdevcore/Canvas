import type { SimpleElement } from '@/types';

/**
 * Starter templates that open with a PDF Trust export profile preset.
 * All content is synthetic. Every locale uses the same layout, so the catalog facts stay the same.
 */
export const PDF_TRUST_TEMPLATE_IDS = ['report-pdf-a-archive', 'report-pdf-ua-accessible'] as const;
export type PdfTrustTemplateId = typeof PDF_TRUST_TEMPLATE_IDS[number];
export type PdfTrustLocale = 'en' | 'de' | 'fr' | 'es' | 'it' | 'ar';

interface ArchiveStrings {
  title: string;
  subtitle: string;
  date: string;
  summaryHeading: string;
  summary: string;
  keptHeading: string;
  kept: string;
  retentionHeading: string;
  retention: string;
  footer: string;
}

interface AccessibleStrings {
  title: string;
  meta: string;
  changedHeading: string;
  changed: string;
  chartAlt: string;
  chartCaption: string;
  nextHeading: string;
  next: string;
  footer: string;
}

const ARCHIVE: Record<PdfTrustLocale, ArchiveStrings> = {
  en: {
    title: 'Annual archive report',
    subtitle: 'Synthetic Company · Records year 2026',
    date: '16 December 2026',
    summaryHeading: '1  Summary',
    summary: 'This report records the decisions of the records year 2026. It is kept unchanged for ten years.\n\nAll names and figures in this sample are invented.',
    keptHeading: '2  What is kept',
    kept: 'Signed contracts, approved budgets and the minutes of the four board meetings.',
    retentionHeading: '3  Retention',
    retention: 'Review date: 31 December 2036. After the review the records are deleted or kept for a further period.',
    footer: 'Synthetic sample  ·  Archive report  ·  Not a real record',
  },
  de: {
    title: 'Jährlicher Archivbericht',
    subtitle: 'Beispiel GmbH · Aktenjahr 2026',
    date: '16. Dezember 2026',
    summaryHeading: '1  Zusammenfassung',
    summary: 'Dieser Bericht hält die Entscheidungen des Aktenjahrs 2026 fest. Er wird zehn Jahre lang unverändert aufbewahrt.\n\nAlle Namen und Zahlen in diesem Beispiel sind erfunden.',
    keptHeading: '2  Was aufbewahrt wird',
    kept: 'Unterschriebene Verträge, genehmigte Budgets und die Protokolle der vier Vorstandssitzungen.',
    retentionHeading: '3  Aufbewahrung',
    retention: 'Prüftermin: 31. Dezember 2036. Danach werden die Unterlagen gelöscht oder für einen weiteren Zeitraum aufbewahrt.',
    footer: 'Synthetisches Beispiel  ·  Archivbericht  ·  Keine echten Unterlagen',
  },
  fr: {
    title: 'Rapport d’archivage annuel',
    subtitle: 'Société Exemple · Exercice 2026',
    date: '16 décembre 2026',
    summaryHeading: '1  Résumé',
    summary: 'Ce rapport consigne les décisions de l’exercice 2026. Il est conservé sans modification pendant dix ans.\n\nTous les noms et chiffres de cet exemple sont fictifs.',
    keptHeading: '2  Documents conservés',
    kept: 'Contrats signés, budgets approuvés et procès-verbaux des quatre réunions du conseil.',
    retentionHeading: '3  Conservation',
    retention: 'Date de revue : 31 décembre 2036. Après la revue, les documents sont supprimés ou conservés pour une nouvelle période.',
    footer: 'Exemple synthétique  ·  Rapport d’archivage  ·  Aucun document réel',
  },
  es: {
    title: 'Informe anual de archivo',
    subtitle: 'Empresa Ejemplo · Año de registros 2026',
    date: '16 de diciembre de 2026',
    summaryHeading: '1  Resumen',
    summary: 'Este informe recoge las decisiones del año de registros 2026. Se conserva sin cambios durante diez años.\n\nTodos los nombres y cifras de este ejemplo son inventados.',
    keptHeading: '2  Qué se conserva',
    kept: 'Contratos firmados, presupuestos aprobados y las actas de las cuatro reuniones del consejo.',
    retentionHeading: '3  Conservación',
    retention: 'Fecha de revisión: 31 de diciembre de 2036. Tras la revisión, los documentos se eliminan o se conservan durante otro periodo.',
    footer: 'Ejemplo sintético  ·  Informe de archivo  ·  Sin documentos reales',
  },
  it: {
    title: 'Rapporto annuale di archivio',
    subtitle: 'Azienda Esempio · Anno di registrazione 2026',
    date: '16 dicembre 2026',
    summaryHeading: '1  Sintesi',
    summary: 'Questo rapporto registra le decisioni dell’anno 2026. Viene conservato senza modifiche per dieci anni.\n\nTutti i nomi e i numeri di questo esempio sono inventati.',
    keptHeading: '2  Cosa si conserva',
    kept: 'Contratti firmati, budget approvati e i verbali delle quattro riunioni del consiglio.',
    retentionHeading: '3  Conservazione',
    retention: 'Data di revisione: 31 dicembre 2036. Dopo la revisione i documenti vengono eliminati o conservati per un ulteriore periodo.',
    footer: 'Esempio sintetico  ·  Rapporto di archivio  ·  Nessun documento reale',
  },
  ar: {
    title: 'تقرير الأرشفة السنوي',
    subtitle: 'شركة نموذجية، سنة السجلات 2026',
    date: '16 ديسمبر 2026',
    summaryHeading: '1  الملخص',
    summary: 'يوثق هذا التقرير قرارات سنة السجلات 2026. ويُحفظ دون تغيير لمدة عشر سنوات.\n\nجميع الأسماء والأرقام في هذا المثال مختلقة.',
    keptHeading: '2  ما يتم حفظه',
    kept: 'العقود الموقعة والميزانيات المعتمدة ومحاضر اجتماعات المجلس الأربعة.',
    retentionHeading: '3  مدة الحفظ',
    retention: 'تاريخ المراجعة: 31 ديسمبر 2036. بعد المراجعة تُحذف السجلات أو تُحفظ لفترة إضافية.',
    footer: 'مثال اصطناعي ،  تقرير الأرشفة ،  ليست سجلات حقيقية',
  },
};

const ACCESSIBLE: Record<PdfTrustLocale, AccessibleStrings> = {
  en: {
    title: 'Accessible short report',
    meta: 'Synthetic Company · Customer service · December 2026',
    changedHeading: 'What changed',
    changed: 'Support requests fell in every quarter of 2026. Most questions are now answered in the new help centre.\n\nAll names and figures in this sample are invented.',
    chartAlt: 'Bar chart of support requests per quarter in 2026: Q1 120, Q2 105, Q3 90, Q4 70.',
    chartCaption: 'Support requests per quarter: Q1 120 · Q2 105 · Q3 90 · Q4 70',
    nextHeading: 'Next steps',
    next: '1. Translate the help centre into two more languages.\n2. Ask ten customers for feedback in January.\n3. Report the results in the next short report.',
    footer: 'Synthetic sample  ·  Accessible short report',
  },
  de: {
    title: 'Barrierefreier Kurzbericht',
    meta: 'Beispiel GmbH · Kundenservice · Dezember 2026',
    changedHeading: 'Was sich geändert hat',
    changed: 'Die Supportanfragen sind 2026 in jedem Quartal gesunken. Die meisten Fragen beantwortet jetzt das neue Hilfecenter.\n\nAlle Namen und Zahlen in diesem Beispiel sind erfunden.',
    chartAlt: 'Balkendiagramm der Supportanfragen pro Quartal 2026: Q1 120, Q2 105, Q3 90, Q4 70.',
    chartCaption: 'Supportanfragen pro Quartal: Q1 120 · Q2 105 · Q3 90 · Q4 70',
    nextHeading: 'Nächste Schritte',
    next: '1. Das Hilfecenter in zwei weitere Sprachen übersetzen.\n2. Im Januar zehn Kundinnen und Kunden um Rückmeldung bitten.\n3. Die Ergebnisse im nächsten Kurzbericht festhalten.',
    footer: 'Synthetisches Beispiel  ·  Barrierefreier Kurzbericht',
  },
  fr: {
    title: 'Rapport court accessible',
    meta: 'Société Exemple · Service client · Décembre 2026',
    changedHeading: 'Ce qui a changé',
    changed: 'Les demandes d’assistance ont baissé à chaque trimestre de 2026. La plupart des questions trouvent désormais réponse dans le nouveau centre d’aide.\n\nTous les noms et chiffres de cet exemple sont fictifs.',
    chartAlt: 'Diagramme en barres des demandes d’assistance par trimestre en 2026 : T1 120, T2 105, T3 90, T4 70.',
    chartCaption: 'Demandes d’assistance par trimestre : T1 120 · T2 105 · T3 90 · T4 70',
    nextHeading: 'Prochaines étapes',
    next: '1. Traduire le centre d’aide dans deux autres langues.\n2. Demander l’avis de dix clients en janvier.\n3. Présenter les résultats dans le prochain rapport court.',
    footer: 'Exemple synthétique  ·  Rapport court accessible',
  },
  es: {
    title: 'Informe breve accesible',
    meta: 'Empresa Ejemplo · Atención al cliente · Diciembre de 2026',
    changedHeading: 'Qué ha cambiado',
    changed: 'Las solicitudes de soporte bajaron en cada trimestre de 2026. La mayoría de las preguntas se responden ahora en el nuevo centro de ayuda.\n\nTodos los nombres y cifras de este ejemplo son inventados.',
    chartAlt: 'Gráfico de barras de solicitudes de soporte por trimestre en 2026: T1 120, T2 105, T3 90, T4 70.',
    chartCaption: 'Solicitudes de soporte por trimestre: T1 120 · T2 105 · T3 90 · T4 70',
    nextHeading: 'Próximos pasos',
    next: '1. Traducir el centro de ayuda a dos idiomas más.\n2. Pedir opinión a diez clientes en enero.\n3. Presentar los resultados en el próximo informe breve.',
    footer: 'Ejemplo sintético  ·  Informe breve accesible',
  },
  it: {
    title: 'Rapporto breve accessibile',
    meta: 'Azienda Esempio · Assistenza clienti · Dicembre 2026',
    changedHeading: 'Cosa è cambiato',
    changed: 'Le richieste di assistenza sono diminuite in ogni trimestre del 2026. La maggior parte delle domande trova ora risposta nel nuovo centro assistenza.\n\nTutti i nomi e i numeri di questo esempio sono inventati.',
    chartAlt: 'Grafico a barre delle richieste di assistenza per trimestre nel 2026: T1 120, T2 105, T3 90, T4 70.',
    chartCaption: 'Richieste di assistenza per trimestre: T1 120 · T2 105 · T3 90 · T4 70',
    nextHeading: 'Prossimi passi',
    next: '1. Tradurre il centro assistenza in altre due lingue.\n2. Chiedere un parere a dieci clienti a gennaio.\n3. Riportare i risultati nel prossimo rapporto breve.',
    footer: 'Esempio sintetico  ·  Rapporto breve accessibile',
  },
  ar: {
    title: 'تقرير موجز سهل الوصول',
    meta: 'شركة نموذجية، خدمة العملاء، ديسمبر 2026',
    changedHeading: 'ما الذي تغيّر',
    changed: 'انخفضت طلبات الدعم في كل ربع من عام 2026. ويُجاب الآن عن معظم الأسئلة في مركز المساعدة الجديد.\n\nجميع الأسماء والأرقام في هذا المثال مختلقة.',
    chartAlt: 'مخطط أعمدة لطلبات الدعم في كل ربع من عام 2026: الربع الأول 120، الثاني 105، الثالث 90، الرابع 70.',
    chartCaption: 'طلبات الدعم في كل ربع: الأول 120، الثاني 105، الثالث 90، الرابع 70',
    nextHeading: 'الخطوات التالية',
    next: '1. ترجمة مركز المساعدة إلى لغتين إضافيتين.\n2. طلب آراء عشرة عملاء في يناير.\n3. عرض النتائج في التقرير الموجز التالي.',
    footer: 'مثال اصطناعي، تقرير موجز سهل الوصول',
  },
};

/** Synthetic bar chart (RGB PNG, no text inside the image); its values are in the alternative text and caption. */
const CHART_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAeAAAADcCAIAAAAneeWgAAAFaElEQVR42u3Ysa0CMRBF0W2GyqAEuqBLR5ZIHCJEACExsndnhiOdCt73XFZ/ezxfAAS0mQBAoAEQaACBBkCgAQQaAIEGQKABBBoAgQYQaAAEGgCBBhBoAAQaQKABEGgAgQZAoAEQaACBBkCgAQQaAIEGQKABBBoAgQYQaAAEGkCgd3e53j78AQAEGkCgBRpAoAEEWqABBBoAgQYQaIEGEGgAgRZoAIEGEGiBBhBogQYQaACBFmgAgQYQaIEGEGgABBpAoAUaQKABBFqgAQT6F6fzPR0PERBogQYEWqAFGhBogQYEen6gWx/TZQz0ih2ACHxB+4IGfEELtEADAi3QgEALtEADAi3QAg0ItEADAi3QAg0ItEADAi3QAg0ItEALNCDQAg0ItEALNCDQAg0ItEBXDLStQKAFWqAFGgRadGwFAi3QAi3QINCiI9ACjUALtEDbCgRaoAVaoEGgRcdWINACLdACDQItOrYCgRZogbYVCLToCLRAg0CLjq1AoAVaoAUaBFp0bAUCLdACLdAg0KIj0AKNQAu0QNsKBFqgBdpWfswQaIdkK1sh0AItOrayFQLtkGxlK4EWaIEWHVvZCoF2SKJjK4FGoB2SrWyFQAu06NhKoMkc6NbHdBkPacUOtrLVUVvxzRe0Lx1b2coXtC9ogRYdW9kKgXZIomMrgRZogRYdW9kKgRZo0bGVQCPQDslWthI4gRZo0bGVrRBoh2QrWwm0QAu06NjKVgi0QxIdWwk0Au2QbGUrBFqgRcdWAo1AOyRb2UqgBVqgRcdWtkKgHZLo2EqgEWjRsZWtbBX3x0ygHZKtbGUrgRZoh2QrW9lKoD0OW9nKVgIt0A7JVraylUB7HLayla0EWqAdkq1sZSuBFmiHZCtbCbRAexy2spWtBFqgHZKtbGUrgfY4bGUrWwm0QDskW9nKVgLtcTgkW9lKoAXa47CVrWwl0ALtkGxlK1sJtMdhK1vZSqAF2iHZyla2EmiPwyHZylYCLdAOyVa2spVAC7RDspWtbCXQHoetbGUrgRZoh2QrW9lKoD0OW9nKVgIt0A7JVray1X8GuvUxXcbHsWIHW9nKVhG28gXt19tWtrKVL2iBdki2spWtBNrjcEi2spVAC7RDspWtbCXQAu2QbGUrWwm0x2ErW9lKoAXaIdnKVrYSaI/DVraylUALtEOyla1sJdAeh0Oyla0EWqA9DlvZylYCLdAOyVa2spVAexy2spWtBFqgHZKtbGUrgfY4HJKtbCXQAu2QbGUrWwm0QDskW9nKVgLtcdjKVrYSaIF2SLayla0E2uNwSLaylUALtEOyla1sJdAC7ZBsZSuBFmiPw1a2spVAC7RDspWtbCXQHoetbGUrgRZoh2QrW9lKoD0Oh2QrWwm0QHsctrKVrQRaoB2SrWxlK4H2OGxlK1sJtEA7JFvZylYC7XE4JFvZSqAF2iHZyla2EmiBdki2spWtBNrjsJWtbCXQAu2QbGUrWwm0x2ErW9lKoAXaIdnKVrYSaI/DIdnKVgIdK9Ctj+kyPo4VO9jKVraKsJUvaL/etrKVrXxBC7RDspWtbCXQHodDspWtBFqgHZKtbGUrgRZoh2QrW9lKoD0OW9nKVgIt0A7JVraylUB7HLayla0EWqAdkq1sZSuB9jgckq1sJdAC7XHYyla2EmiBdki2spWtBNrjsJWtbCXQAu2QbGUrWwm0x+GQbGUrgRZoh2QrW9lKoAXaIdnKVrYSaI/DVraylUALtEOyla1sVTfQALUJNIBAA1D+XxwACDSAQAMg0AACDYBAAyDQAAINgEADCDQAAg0g0AAINAACDSDQAAg0gEADINAACDSAQAMg0AAVvQHl2ZudctgIngAAAABJRU5ErkJggg==';

function directionProps(locale: PdfTrustLocale) {
  return locale === 'ar' ? { language: 'ar', textDirection: 'rtl' as const } : {};
}

function buildArchiveReport(id: (key: string) => string, locale: PdfTrustLocale): SimpleElement[] {
  const s = ARCHIVE[locale];
  const dir = directionProps(locale);
  const align = locale === 'ar' ? 'right' as const : 'left' as const;
  return [
    { id: id('band'), type: 'rect', x: 0, y: 0, width: 595, height: 8, style: { backgroundColor: '#1e3a8a', borderWidth: 0 } },
    { id: id('title'), type: 'text', x: 56, y: 48, width: 483, height: 30, headingLevel: 1, ...dir,
      content: s.title, style: { fontSize: 22, color: '#0f172a', fontWeight: 'bold', textAlign: align } },
    { id: id('subtitle'), type: 'text', x: 56, y: 84, width: 483, height: 16, ...dir,
      content: s.subtitle, style: { fontSize: 10, color: '#475569', textAlign: align } },
    { id: id('date'), type: 'text', x: 56, y: 102, width: 483, height: 16, ...dir,
      content: s.date, style: { fontSize: 10, color: '#475569', textAlign: align } },
    { id: id('rule'), type: 'rect', x: 56, y: 130, width: 483, height: 2, style: { backgroundColor: '#0f172a', borderWidth: 0 } },
    { id: id('summary-heading'), type: 'text', x: 56, y: 152, width: 483, height: 20, headingLevel: 2, ...dir,
      content: s.summaryHeading, style: { fontSize: 13, color: '#0f172a', fontWeight: 'bold', textAlign: align } },
    { id: id('summary'), type: 'text', x: 56, y: 178, width: 483, height: 84, ...dir,
      content: s.summary, style: { fontSize: 10.5, color: '#1f2937', textAlign: align } },
    { id: id('kept-heading'), type: 'text', x: 56, y: 280, width: 483, height: 20, headingLevel: 2, ...dir,
      content: s.keptHeading, style: { fontSize: 13, color: '#0f172a', fontWeight: 'bold', textAlign: align } },
    { id: id('kept'), type: 'text', x: 56, y: 306, width: 483, height: 60, ...dir,
      content: s.kept, style: { fontSize: 10.5, color: '#1f2937', textAlign: align } },
    { id: id('retention-heading'), type: 'text', x: 56, y: 384, width: 483, height: 20, headingLevel: 2, ...dir,
      content: s.retentionHeading, style: { fontSize: 13, color: '#0f172a', fontWeight: 'bold', textAlign: align } },
    { id: id('retention'), type: 'text', x: 56, y: 410, width: 483, height: 60, ...dir,
      content: s.retention, style: { fontSize: 10.5, color: '#1f2937', textAlign: align } },
    { id: id('footer-rule'), type: 'rect', x: 56, y: 790, width: 483, height: 1, style: { backgroundColor: '#cbd5e1', borderWidth: 0 } },
    { id: id('footer'), type: 'text', x: 56, y: 798, width: 483, height: 14, ...dir,
      content: s.footer, style: { fontSize: 8, color: '#64748b', textAlign: 'center' } },
  ];
}

function buildAccessibleReport(id: (key: string) => string, locale: PdfTrustLocale): SimpleElement[] {
  const s = ACCESSIBLE[locale];
  const dir = directionProps(locale);
  const align = locale === 'ar' ? 'right' as const : 'left' as const;
  let order = 0;
  const tagged = (role: 'H1' | 'H2' | 'P' | 'Figure', alternateText?: string) => ({
    accessibility: { role, readingOrder: order++, ...(alternateText ? { alternateText } : {}) },
  });
  const decorative = { accessibility: { role: 'Span' as const, isArtifact: true } };
  return [
    { id: id('band'), type: 'rect', x: 0, y: 0, width: 595, height: 8, style: { backgroundColor: '#1d4ed8', borderWidth: 0 }, ...decorative },
    { id: id('title'), type: 'text', x: 56, y: 48, width: 483, height: 32, headingLevel: 1, ...dir, ...tagged('H1'),
      content: s.title, style: { fontSize: 24, color: '#0f172a', fontWeight: 'bold', textAlign: align } },
    { id: id('meta'), type: 'text', x: 56, y: 86, width: 483, height: 16, ...dir, ...tagged('P'),
      content: s.meta, style: { fontSize: 10.5, color: '#334155', textAlign: align } },
    { id: id('changed-heading'), type: 'text', x: 56, y: 126, width: 483, height: 22, headingLevel: 2, ...dir, ...tagged('H2'),
      content: s.changedHeading, style: { fontSize: 15, color: '#0f172a', fontWeight: 'bold', textAlign: align } },
    { id: id('changed'), type: 'text', x: 56, y: 154, width: 483, height: 78, ...dir, ...tagged('P'),
      content: s.changed, style: { fontSize: 11, color: '#1f2937', textAlign: align } },
    { id: id('chart'), type: 'image', x: 56, y: 244, width: 480, height: 220, fitMode: 'contain', ...tagged('Figure', s.chartAlt),
      content: CHART_PNG },
    { id: id('chart-caption'), type: 'text', x: 56, y: 470, width: 483, height: 16, ...dir, ...tagged('P'),
      content: s.chartCaption, style: { fontSize: 10, color: '#334155', textAlign: align } },
    { id: id('next-heading'), type: 'text', x: 56, y: 506, width: 483, height: 22, headingLevel: 2, ...dir, ...tagged('H2'),
      content: s.nextHeading, style: { fontSize: 15, color: '#0f172a', fontWeight: 'bold', textAlign: align } },
    { id: id('next'), type: 'text', x: 56, y: 534, width: 483, height: 70, ...dir, ...tagged('P'),
      content: s.next, style: { fontSize: 11, color: '#1f2937', textAlign: align } },
    { id: id('footer'), type: 'text', x: 56, y: 798, width: 483, height: 14, ...dir, ...decorative,
      content: s.footer, style: { fontSize: 8, color: '#64748b', textAlign: 'center' } },
  ];
}

/** Elements of a PDF Trust starter template in the given content language. */
export function pdfTrustTemplateElements(templateId: PdfTrustTemplateId, locale: PdfTrustLocale): SimpleElement[] {
  const now = Date.now();
  const id = (key: string) => `${key}-${now}`;
  return templateId === 'report-pdf-a-archive' ? buildArchiveReport(id, locale) : buildAccessibleReport(id, locale);
}

/** Override entries for one locale, for `templateOverrides/<locale>.ts`. */
export function pdfTrustTemplateOverrides(locale: Exclude<PdfTrustLocale, 'en'>): Record<PdfTrustTemplateId, () => SimpleElement[]> {
  return {
    'report-pdf-a-archive': () => pdfTrustTemplateElements('report-pdf-a-archive', locale),
    'report-pdf-ua-accessible': () => pdfTrustTemplateElements('report-pdf-ua-accessible', locale),
  };
}
