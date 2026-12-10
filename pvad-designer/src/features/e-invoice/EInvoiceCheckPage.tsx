/**
 * Check an incoming e-invoice: a PDF with an embedded invoice, or a bare invoice XML.
 *
 * The result keeps three levels apart, exactly as the server reports them:
 *   1. found and structurally recognised,
 *   2. findings (business rules and integrity),
 *   3. official conformance - only ever claimed from a pinned artifact set.
 * Nothing here upgrades one level into another.
 */

import React, { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiDownload,
  FiEye,
  FiHelpCircle,
  FiShield,
  FiXCircle,
} from 'react-icons/fi';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { designerPermissions, hasDesignerPermission } from '@/auth/designerPermissions';
import { blobToDataUrl, writePdfViewerHandoff } from '@/features/pdf-viewer/handoff';
import {
  extractEInvoice,
  inspectEInvoices,
  type EInvoiceAttachmentSummary,
} from '@/features/pdf-viewer/eInvoiceApi';
import { displayDiagnosticCode, displaySystemMessage } from '@/utils/presentation';
import { sniffInvoiceStandard } from './createSections';
import { validateInvoiceXml, type EInvoiceValidationReport } from './eInvoiceDesignerApi';
import { EInvoiceViewHeader, FileSlot, StandardChoice, downloadBlob } from './einvoiceShared';
import { defaultSettings, type EInvoiceSettings, type EInvoiceStandard } from './invoiceModel';

type Tone = 'ok' | 'warn' | 'error' | 'neutral';

const ToneIcon: React.FC<{ tone: Tone }> = ({ tone }) => {
  if (tone === 'ok') return <FiCheckCircle aria-hidden="true" />;
  if (tone === 'error') return <FiXCircle aria-hidden="true" />;
  if (tone === 'warn') return <FiAlertTriangle aria-hidden="true" />;
  return <FiHelpCircle aria-hidden="true" />;
};

interface Level {
  id?: string;
  tone: Tone;
  title: string;
  detail?: string;
  children?: React.ReactNode;
}

const LevelRow: React.FC<Level> = ({ tone, title, detail, children }) => (
  <li className={`einv-level is-${tone}`} data-tone={tone}>
    <span className="einv-level-icon"><ToneIcon tone={tone} /></span>
    <div className="einv-level-body">
      <b>{title}</b>
      {detail && <span>{detail}</span>}
      {children}
    </div>
  </li>
);

type Diagnostic = { code: string; severity: string; message: string };

const DiagnosticList: React.FC<{ diagnostics: readonly Diagnostic[] }> = ({ diagnostics }) => {
  const shown = diagnostics.filter(item => item.severity === 'error' || item.severity === 'warning');
  if (shown.length === 0) return null;
  return (
    <ul className="einv-diagnostic-list">
      {shown.map((item, index) => (
        <li key={`${item.code}-${index}`} className={`einv-diagnostic is-${item.severity}`} data-code={item.code}>
          <span className="einv-diagnostic-body">
            <span className="einv-diagnostic-message">{displaySystemMessage(item.message)}</span>
            <code className="einv-diagnostic-code">{displayDiagnosticCode(item.code)}</code>
          </span>
        </li>
      ))}
    </ul>
  );
};

function findingTone(diagnostics: readonly Diagnostic[]): Tone {
  if (diagnostics.some(item => item.severity === 'error')) return 'error';
  if (diagnostics.some(item => item.severity === 'warning')) return 'warn';
  return 'ok';
}

function conformanceTone(status: string): Tone {
  if (status === 'valid') return 'ok';
  if (status === 'invalid') return 'error';
  if (status === 'unavailable') return 'warn';
  return 'neutral';
}

type CheckState =
  | { status: 'idle' }
  | { status: 'busy' }
  | { status: 'failed'; message: string }
  | { status: 'pdf'; summaries: EInvoiceAttachmentSummary[] }
  | { status: 'xml'; report: EInvoiceValidationReport };

const EInvoiceCheckPage: React.FC = () => {
  const { t } = useTranslation('eInvoice');
  const navigate = useNavigate();
  const { user } = useDesignerAuth();
  const canValidate = hasDesignerPermission(user, designerPermissions.pdfEInvoicesValidate);
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<'pdf' | 'xml' | null>(null);
  const [detected, setDetected] = useState<EInvoiceStandard | null>(null);
  const [settings, setSettings] = useState<EInvoiceSettings>(defaultSettings('ZUGFeRD'));
  const [state, setState] = useState<CheckState>({ status: 'idle' });
  const [detecting, setDetecting] = useState(false);
  // A result belongs to one exact snapshot of file and settings: every change of either
  // invalidates the request in flight (`request`) and any pending standard detection (`selection`).
  const request = useRef(0);
  const selection = useRef(0);

  const inspectPdf = useCallback(async (pdf: File) => {
    const id = ++request.current;
    setState({ status: 'busy' });
    try {
      const summaries = await inspectEInvoices(pdf);
      if (id === request.current) setState({ status: 'pdf', summaries });
    } catch (caught) {
      if (id === request.current) {
        setState({ status: 'failed', message: caught instanceof Error ? caught.message : t('check.failed') });
      }
    }
  }, [t]);

  const chooseFile = useCallback(async (next: File | null) => {
    const chosen = ++selection.current;
    request.current += 1;
    setFile(next);
    setState({ status: 'idle' });
    setDetected(null);
    setDetecting(false);
    if (!next) { setKind(null); return; }
    const isXml = /\.xml$/i.test(next.name) || /xml/.test(next.type);
    if (isXml) {
      setKind('xml');
      setDetecting(true);
      const standard = sniffInvoiceStandard(await next.text().catch(() => ''));
      // A newer file, a removal or a manual choice made meanwhile wins over this late answer.
      if (chosen !== selection.current) return;
      setDetecting(false);
      setDetected(standard);
      if (standard) setSettings(defaultSettings(standard));
      return;
    }
    setKind('pdf');
    void inspectPdf(next);
  }, [inspectPdf]);

  const changeSettings = useCallback((next: EInvoiceSettings) => {
    selection.current += 1;
    request.current += 1;
    setDetecting(false);
    setSettings(next);
    setState({ status: 'idle' });
  }, []);

  const validateXml = useCallback(async () => {
    if (!file) return;
    const id = ++request.current;
    setState({ status: 'busy' });
    try {
      const report = await validateInvoiceXml(file, settings);
      if (id === request.current) setState({ status: 'xml', report });
    } catch (caught) {
      if (id === request.current) {
        setState({ status: 'failed', message: caught instanceof Error ? caught.message : t('check.failed') });
      }
    }
  }, [file, settings, t]);

  const download = useCallback(async (summary: EInvoiceAttachmentSummary) => {
    if (!file) return;
    try {
      downloadBlob(await extractEInvoice(file, summary.fileName), summary.fileName);
    } catch (caught) {
      setState({ status: 'failed', message: caught instanceof Error ? caught.message : t('check.failed') });
    }
  }, [file, t]);

  const openInViewer = useCallback(async () => {
    if (!file) return;
    writePdfViewerHandoff({ dataUrl: await blobToDataUrl(file), name: file.name });
    navigate('/pdf/viewer?handoff=session');
  }, [file, navigate]);

  const levelsForReport = (report: EInvoiceValidationReport): Level[] => [
    {
      id: 'structure',
      tone: report.isStructurallyValid ? 'ok' : 'error',
      title: report.isStructurallyValid
        ? t('structural.valid', { syntax: report.syntax ?? '-' })
        : t('structural.invalid'),
      detail: report.guidelineIdentifier ?? undefined,
    },
    {
      id: 'rules',
      tone: findingTone(report.diagnostics),
      title: t(`check.rules.${findingTone(report.diagnostics)}`),
      children: <DiagnosticList diagnostics={report.diagnostics} />,
    },
    {
      id: 'conformance',
      tone: conformanceTone(report.conformanceStatus),
      title: t(`hub.history.conformance.${report.conformanceStatus}`),
      detail: report.validatorArtifactSetId
        ? `${t('conformance.artifactSet')}: ${report.validatorArtifactSetId}`
        : t('check.noConformanceClaim'),
    },
  ];

  return (
    <div className="einv-page einv-task-page" data-testid="einvoice-check">
      <EInvoiceViewHeader title={t('check.title')} lead={t('check.lead')} />

      <section className="einv-panel">
        <FileSlot
          label={t('check.drop')}
          hint={t('check.dropHint')}
          accept=".pdf,.xml,application/pdf,application/xml,text/xml"
          file={file}
          testId="einvoice-check-file"
          onFile={next => void chooseFile(next)}
        />

        {kind === 'xml' && (
          <div className="einv-xml-settings">
            <StandardChoice settings={settings} detected={detected} idPrefix="einv-check" onChange={changeSettings} />
            <button
              type="button"
              className="einv-btn einv-btn-primary"
              data-testid="einvoice-check-validate"
              disabled={!canValidate || detecting || state.status === 'busy'}
              onClick={() => void validateXml()}
            >
              <FiShield aria-hidden="true" />
              {t('check.validate')}
            </button>
            {!canValidate && <p className="einv-hint">{t('check.validateLocked')}</p>}
          </div>
        )}
      </section>

      <div aria-live="polite">
        {state.status === 'busy' && <p className="einv-hint" role="status">{t('check.busy')}</p>}
        {state.status === 'failed' && (
          <p className="einv-error" role="alert" data-testid="einvoice-check-error">{state.message}</p>
        )}

        {state.status === 'pdf' && state.summaries.length === 0 && (
          <section className="einv-panel" data-testid="einvoice-check-none">
            <ul className="einv-levels">
              <LevelRow key="none" tone="warn" title={t('check.none.title')} detail={t('check.none.text')} />
            </ul>
          </section>
        )}

        {state.status === 'pdf' && state.summaries.map(summary => (
          <section className="einv-panel" key={summary.fileName} data-testid="einvoice-check-result">
            <h2>{summary.fileName}</h2>
            <ul className="einv-levels">
              <LevelRow
                key="found"
                tone={summary.isXml && summary.isStructurallyValid && summary.checksumMatches ? 'ok' : 'error'}
                title={summary.isStructurallyValid ? t('check.found') : t('structural.invalid')}
                detail={[summary.standard, summary.profile, summary.syntax, summary.semanticData?.invoiceNumber]
                  .filter(Boolean).join(' · ') || undefined}
              >
                {!summary.checksumMatches && <span className="einv-level-warn">{t('check.checksumMismatch')}</span>}
              </LevelRow>
              <LevelRow
                key="rules"
                tone={findingTone(summary.diagnostics)}
                title={t(`check.rules.${findingTone(summary.diagnostics)}`)}
              >
                <DiagnosticList diagnostics={summary.diagnostics} />
              </LevelRow>
              <LevelRow
                key="consistency"
                tone={summary.pdfConsistency.status === 'consistent' ? 'ok' : summary.pdfConsistency.status === 'reviewRequired' ? 'warn' : 'neutral'}
                title={t('consistency.label')}
                detail={t(`consistency.${summary.pdfConsistency.status}`)}
              />
              <LevelRow
                key="conformance"
                tone={conformanceTone(summary.conformanceStatus)}
                title={t(`hub.history.conformance.${summary.conformanceStatus}`)}
                detail={summary.validatorArtifactSetId
                  ? `${t('conformance.artifactSet')}: ${summary.validatorArtifactSetId}`
                  : t('check.noConformanceClaim')}
              />
            </ul>
            <div className="einv-actions is-row">
              <button type="button" className="einv-btn einv-btn-secondary" onClick={() => void download(summary)}>
                <FiDownload aria-hidden="true" />
                {t('actions.downloadXml')}
              </button>
              <button type="button" className="einv-btn einv-btn-secondary" onClick={() => void openInViewer()}>
                <FiEye aria-hidden="true" />
                {t('actions.openInViewer')}
              </button>
            </div>
          </section>
        ))}

        {state.status === 'xml' && (
          <section className="einv-panel" data-testid="einvoice-check-result">
            <h2>{file?.name}</h2>
            <ul className="einv-levels">
              {levelsForReport(state.report).map(level => <LevelRow {...level} key={level.id} />)}
            </ul>
          </section>
        )}
      </div>

      <p className="einv-boundary-note">{t('conformance.explanation')}</p>
    </div>
  );
};

export default EInvoiceCheckPage;
