/**
 * Attach an invoice XML to an existing PDF.
 *
 * The server's preflight says what will happen to the PDF before anything is written: whether
 * the original pages stay untouched, whether the file must be converted to PDF/A-3, whether a
 * signature stops being valid, whether an existing invoice would be replaced. Every consequence
 * that needs consent gets its own checkbox, and the attach button stays off until each is ticked.
 * Changing a file or the standard discards the preflight, because it described other input.
 */

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiDownload,
  FiEye,
  FiInfo,
  FiPaperclip,
  FiSearch,
} from 'react-icons/fi';
import { blobToDataUrl, writePdfViewerHandoff } from '@/features/pdf-viewer/handoff';
import { displayDiagnosticCode, displaySystemMessage } from '@/utils/presentation';
import { sniffInvoiceStandard } from './createSections';
import {
  attachInvoiceToPdf,
  preflightInvoiceAttachment,
  type AttachApprovals,
  type AttachmentPreflight,
  type AttachmentResult,
} from './eInvoiceDesignerApi';
import { EInvoiceViewHeader, FileSlot, StandardChoice, downloadBlob, formatBytes } from './einvoiceShared';
import { defaultSettings, type EInvoiceSettings, type EInvoiceStandard } from './invoiceModel';

type ApprovalKey = keyof AttachApprovals;

/** Which consents a preflight asks for. */
export function requiredApprovals(preflight: AttachmentPreflight): ApprovalKey[] {
  const needed: ApprovalKey[] = [];
  if (preflight.attachment.requiresArchiveConversion) needed.push('allowArchiveConversion');
  if (preflight.attachment.invalidatesSignatures) needed.push('allowSignatureInvalidation');
  if (preflight.attachment.conflictingAttachmentNames.length > 0) needed.push('replaceExistingInvoice');
  if (preflight.consistency.status === 'reviewRequired') needed.push('allowInconsistentPdf');
  return needed;
}

const APPROVAL_LABEL: Record<ApprovalKey, string> = {
  allowArchiveConversion: 'attach.approveConversion',
  allowSignatureInvalidation: 'attach.approveSignatureInvalidation',
  replaceExistingInvoice: 'attach.approveReplacement',
  allowInconsistentPdf: 'attach.approveInconsistent',
};

const EInvoiceAttachPage: React.FC = () => {
  const { t } = useTranslation('eInvoice');
  const navigate = useNavigate();
  const [pdf, setPdf] = useState<File | null>(null);
  const [xml, setXml] = useState<File | null>(null);
  const [detected, setDetected] = useState<EInvoiceStandard | null>(null);
  const [settings, setSettingsState] = useState<EInvoiceSettings>(defaultSettings('ZUGFeRD'));
  const [preflight, setPreflight] = useState<AttachmentPreflight | null>(null);
  const [approvals, setApprovals] = useState<AttachApprovals>({});
  const [busy, setBusy] = useState<'preflight' | 'attach' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AttachmentResult | null>(null);
  const [detecting, setDetecting] = useState(false);
  const request = useRef(0);
  // Invalidates a pending standard detection when the XML or the settings change.
  const selection = useRef(0);

  const invalidate = useCallback(() => {
    request.current += 1;
    setPreflight(null);
    setApprovals({});
    setResult(null);
    setError(null);
    setBusy(null);
  }, []);

  const choosePdf = (file: File | null) => { invalidate(); setPdf(file); };
  const chooseXml = async (file: File | null) => {
    const chosen = ++selection.current;
    invalidate();
    setXml(file);
    setDetected(null);
    setDetecting(false);
    if (!file) return;
    setDetecting(true);
    const standard = sniffInvoiceStandard(await file.text().catch(() => ''));
    // A newer file, a removal or a manual choice made meanwhile wins over this late answer.
    if (chosen !== selection.current) return;
    setDetecting(false);
    setDetected(standard);
    if (standard) {
      // The detected settings are new input: anything checked before no longer applies.
      invalidate();
      setSettingsState(defaultSettings(standard));
    }
  };
  const setSettings = (next: EInvoiceSettings) => {
    selection.current += 1;
    setDetecting(false);
    invalidate();
    setSettingsState(next);
  };

  const runPreflight = useCallback(async () => {
    if (!pdf || !xml) return;
    const id = ++request.current;
    setBusy('preflight');
    setError(null);
    try {
      const next = await preflightInvoiceAttachment(pdf, xml, settings);
      if (id !== request.current) return;
      setPreflight(next);
      setApprovals({});
    } catch (caught) {
      if (id === request.current) setError(caught instanceof Error ? caught.message : t('attach.failed'));
    } finally {
      if (id === request.current) setBusy(null);
    }
  }, [pdf, settings, t, xml]);

  const needed = useMemo(() => (preflight ? requiredApprovals(preflight) : []), [preflight]);
  const allApproved = needed.every(key => approvals[key]);
  const invoiceUsable = preflight ? preflight.invoice.isStructurallyValid : false;

  const attach = useCallback(async () => {
    if (!pdf || !xml || !preflight) return;
    const id = ++request.current;
    setBusy('attach');
    setError(null);
    try {
      const next = await attachInvoiceToPdf(pdf, xml, settings, approvals);
      if (id === request.current) setResult(next);
    } catch (caught) {
      if (id === request.current) setError(caught instanceof Error ? caught.message : t('attach.blocked'));
    } finally {
      if (id === request.current) setBusy(null);
    }
  }, [approvals, pdf, preflight, settings, t, xml]);

  const outputName = pdf ? pdf.name.replace(/\.pdf$/i, '') + '-e-invoice.pdf' : 'e-invoice.pdf';

  const openInViewer = useCallback(async () => {
    if (!result) return;
    writePdfViewerHandoff({ dataUrl: await blobToDataUrl(result.pdf), name: outputName });
    navigate('/pdf/viewer?handoff=session');
  }, [navigate, outputName, result]);

  const conversion = preflight ? /archive/i.test(preflight.attachment.strategy) || preflight.attachment.requiresArchiveConversion : false;
  const findings = preflight
    ? [...preflight.attachment.findings, ...preflight.invoice.diagnostics]
      .filter(item => item.severity === 'error' || item.severity === 'warning')
    : [];

  return (
    <div className="einv-page einv-task-page" data-testid="einvoice-attach">
      <EInvoiceViewHeader title={t('hub.tasks.attach.title')} lead={t('attach.lead')} />

      <section className="einv-panel">
        <div className="einv-slots">
          <FileSlot
            label={t('attach.pdf')}
            hint={t('attach.pdfHint')}
            accept=".pdf,application/pdf"
            file={pdf}
            testId="einvoice-attach-pdf"
            onFile={choosePdf}
          />
          <FileSlot
            label={t('attach.xml')}
            hint={t('attach.xmlHint')}
            accept=".xml,application/xml,text/xml"
            file={xml}
            testId="einvoice-attach-xml"
            onFile={file => void chooseXml(file)}
          />
        </div>
        {xml && <StandardChoice settings={settings} detected={detected} idPrefix="einv-attach" onChange={setSettings} />}
        <div className="einv-actions is-row">
          <button
            type="button"
            className="einv-btn einv-btn-secondary"
            data-testid="einvoice-attach-preflight"
            disabled={!pdf || !xml || detecting || busy !== null}
            onClick={() => void runPreflight()}
          >
            <FiSearch aria-hidden="true" />
            {t('attach.preflight')}
          </button>
        </div>
      </section>

      <div aria-live="polite">
        {busy && <p className="einv-hint" role="status">{t(busy === 'attach' ? 'attach.attaching' : 'attach.checking')}</p>}
        {error && <p className="einv-error" role="alert" data-testid="einvoice-attach-error">{error}</p>}

        {preflight && !result && (
          <section className="einv-panel" data-testid="einvoice-attach-consequences" aria-labelledby="einv-attach-consequences">
            <h2 id="einv-attach-consequences">{t('attach.consequences')}</h2>
            <ul className="einv-levels">
              <li className={`einv-level is-${conversion ? 'warn' : 'ok'}`}>
                <span className="einv-level-icon">{conversion ? <FiAlertTriangle aria-hidden="true" /> : <FiCheckCircle aria-hidden="true" />}</span>
                <div className="einv-level-body">
                  <b>{t(conversion ? 'attach.conversionTitle' : 'attach.incrementalTitle')}</b>
                  <span>{t(conversion ? 'attach.strategyConversion' : 'attach.strategyIncremental')}</span>
                </div>
              </li>
              {preflight.attachment.invalidatesSignatures && (
                <li className="einv-level is-warn">
                  <span className="einv-level-icon"><FiAlertTriangle aria-hidden="true" /></span>
                  <div className="einv-level-body">
                    <b>{t('attach.signatureTitle', { count: preflight.attachment.signatureCount })}</b>
                    <span>{t('attach.signatureText')}</span>
                  </div>
                </li>
              )}
              {preflight.attachment.conflictingAttachmentNames.length > 0 && (
                <li className="einv-level is-warn">
                  <span className="einv-level-icon"><FiAlertTriangle aria-hidden="true" /></span>
                  <div className="einv-level-body">
                    <b>{t('attach.replaceTitle')}</b>
                    <span>{preflight.attachment.conflictingAttachmentNames.join(', ')}</span>
                  </div>
                </li>
              )}
              <li className={`einv-level is-${preflight.consistency.status === 'consistent' ? 'ok' : preflight.consistency.status === 'reviewRequired' ? 'warn' : 'neutral'}`}>
                <span className="einv-level-icon"><FiInfo aria-hidden="true" /></span>
                <div className="einv-level-body">
                  <b>{t('consistency.label')}</b>
                  <span>{t(`consistency.${preflight.consistency.status}`, { defaultValue: preflight.consistency.status })}</span>
                </div>
              </li>
              <li className={`einv-level is-${invoiceUsable ? 'ok' : 'error'}`}>
                <span className="einv-level-icon">{invoiceUsable ? <FiCheckCircle aria-hidden="true" /> : <FiAlertTriangle aria-hidden="true" />}</span>
                <div className="einv-level-body">
                  <b>{invoiceUsable ? t('structural.valid', { syntax: preflight.invoice.syntax ?? '-' }) : t('structural.invalid')}</b>
                  <span>{t('attach.facts', {
                    pages: preflight.attachment.pageCount,
                    size: formatBytes(preflight.attachment.estimatedOutputSizeBytes),
                    name: preflight.attachmentFileName,
                  })}</span>
                </div>
              </li>
            </ul>

            {findings.length > 0 && (
              <ul className="einv-diagnostic-list">
                {findings.map((item, index) => (
                  <li key={`${item.code}-${index}`} className={`einv-diagnostic is-${item.severity}`} data-code={item.code}>
                    <span className="einv-diagnostic-body">
                      <span className="einv-diagnostic-message">{displaySystemMessage(item.message)}</span>
                      <code className="einv-diagnostic-code">{displayDiagnosticCode(item.code)}</code>
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {needed.length > 0 && (
              <fieldset className="einv-approvals">
                <legend>{t('attach.confirm')}</legend>
                {needed.map(key => (
                  <label key={key} className="einv-approval">
                    <input
                      type="checkbox"
                      checked={Boolean(approvals[key])}
                      onChange={event => setApprovals(current => ({ ...current, [key]: event.target.checked }))}
                    />
                    <span>{t(APPROVAL_LABEL[key])}</span>
                  </label>
                ))}
              </fieldset>
            )}

            <div className="einv-actions is-row">
              <button
                type="button"
                className="einv-btn einv-btn-primary"
                data-testid="einvoice-attach-run"
                disabled={!allApproved || !invoiceUsable || busy !== null}
                onClick={() => void attach()}
              >
                <FiPaperclip aria-hidden="true" />
                {t('attach.run')}
              </button>
              {!allApproved && <span className="einv-hint">{t('attach.confirmFirst')}</span>}
            </div>
          </section>
        )}

        {result && (
          <section className="einv-panel" data-testid="einvoice-attach-result">
            <ul className="einv-levels">
              <li className="einv-level is-ok">
                <span className="einv-level-icon"><FiCheckCircle aria-hidden="true" /></span>
                <div className="einv-level-body">
                  <b>{t('attach.done')}</b>
                  <span>
                    {[
                      result.pagesUnchanged ? t('attach.pagesUnchanged') : t('attach.pagesRewritten'),
                      result.complianceProfile,
                      result.conformance && t(`hub.history.conformance.${result.conformance}`, { defaultValue: result.conformance }),
                    ].filter(Boolean).join(' · ')}
                  </span>
                </div>
              </li>
            </ul>
            <div className="einv-actions is-row">
              <button type="button" className="einv-btn einv-btn-primary" data-testid="einvoice-attach-download" onClick={() => downloadBlob(result.pdf, outputName)}>
                <FiDownload aria-hidden="true" />
                {t('actions.downloadPdf')}
              </button>
              <button type="button" className="einv-btn einv-btn-secondary" onClick={() => void openInViewer()}>
                <FiEye aria-hidden="true" />
                {t('actions.openInViewer')}
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default EInvoiceAttachPage;
