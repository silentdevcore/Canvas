import { displayDiagnosticCode } from '@/utils/presentation';
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FiX, FiDownload, FiLoader, FiCheck, FiAlertCircle,
  FiCode, FiFileText, FiImage, FiGrid, FiHash, FiShield, FiGlobe,
} from 'react-icons/fi';
import ExportService, { type ExportFormat } from '@/services/ExportService';
import type { Template, Page, SimpleElement, PageSettings } from '@/types';
import SignDocxModal from './SignDocxModal';
import { validateDesignerAccessibility } from '@/accessibility/designerAccessibility';
import { useOptionalDesignerAuth } from '@/auth/DesignerAuthGate';
import { useEditorStore } from '@/store';
import { documentOutputLanguage } from '@/utils/documentLanguage';
import { formatCapability, hasAccountCapability } from '@/auth/designerPermissions';

interface Props {
  template: Template;
  pages: Page[];
  sharedElements: SimpleElement[];
  pageSettings?: PageSettings;
  onClose: () => void;
}

interface FormatCard {
  format: ExportFormat;
  ext: string;
  group: string;
  icon: React.ReactNode;
  serverSide: boolean;
}

const FORMAT_CARDS: FormatCard[] = [
  // Documents
  { format: 'pdf',   ext: '.pdf',  group: 'Documents', icon: <FiFileText />, serverSide: false },
  { format: 'word',  ext: '.docx', group: 'Documents', icon: <FiFileText />, serverSide: true },
  { format: 'odt',   ext: '.odt',  group: 'Documents', icon: <FiFileText />, serverSide: true },
  { format: 'html',  ext: '.html', group: 'Documents', icon: <FiCode />,     serverSide: true },
  // Data
  { format: 'json',  ext: '.json', group: 'Data',      icon: <FiCode />,     serverSide: false },
  { format: 'xml',   ext: '.xml',  group: 'Data',      icon: <FiCode />,     serverSide: true },
  { format: 'excel', ext: '.xlsx', group: 'Data',      icon: <FiGrid />,     serverSide: true },
  { format: 'csv',   ext: '.csv',  group: 'Data',      icon: <FiHash />,     serverSide: true },
  // Images
  { format: 'png',   ext: '.png',  group: 'Images',    icon: <FiImage />,    serverSide: true },
  { format: 'jpeg',  ext: '.jpg',  group: 'Images',    icon: <FiImage />,    serverSide: true },
  { format: 'tiff',  ext: '.tiff', group: 'Images',    icon: <FiImage />,    serverSide: true },
  { format: 'svg',   ext: '.svg',  group: 'Images',    icon: <FiImage />,    serverSide: true },
  // Text
  { format: 'md',    ext: '.md',   group: 'Text',      icon: <FiFileText />, serverSide: true },
];

const GROUPS = ['Documents', 'Data', 'Images', 'Text'];

type ExportState = 'idle' | 'loading' | 'done' | 'error';

const LAST_FORMAT_KEY = 'pvad_export_format';

const ExportModal: React.FC<Props> = ({ template, pages, sharedElements, pageSettings, onClose }) => {
  const { t } = useTranslation('editor');
  const auth = useOptionalDesignerAuth();
  const [states, setStates] = useState<Record<string, ExportState>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<Record<string, string>>({});
  const [lastUsed, setLastUsed] = useState<string>(
    () => { try { return localStorage.getItem(LAST_FORMAT_KEY) ?? ''; } catch { return ''; } }
  );
  const [signOpen, setSignOpen] = useState(false);
  const [formatsLoaded, setFormatsLoaded] = useState(false);
  const [supportedFormats, setSupportedFormats] = useState<Set<string>>(new Set());
  const runningFormats = useRef(new Set<string>());
  // Escape closes the dialog (the nested signing dialog handles its own Escape).
  useEffect(() => {
    if (signOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [signOpen, onClose]);

  useEffect(() => {
    let active = true;
    setFormatsLoaded(false);
    void ExportService.listSupportedFormats().then(formats => {
      if (!active) return;
      setSupportedFormats(new Set(formats.map(format => format.key)));
      setFormatsLoaded(true);
    });
    return () => { active = false; };
  }, [auth?.user.activeOrganizationId, auth?.user.accountCapabilities]);

  // Single-format exports use the same language as the main export button and the preview.
  const currentPreviewLanguage = useEditorStore(state => state.currentPreviewLanguage);
  const outputSettings = React.useMemo(() => pageSettings
    ? { ...pageSettings, targetLanguage: documentOutputLanguage(pageSettings, currentPreviewLanguage) }
    : pageSettings, [pageSettings, currentPreviewLanguage]);
  const activeLangs = pageSettings?.activeLanguages ?? [];
  const hasMultiLang = activeLangs.length > 1;
  const [multiLangState, setMultiLangState] = useState<ExportState>('idle');
  const [multiLangError, setMultiLangError] = useState('');
  const accessibilityIssues = validateDesignerAccessibility(template, pages, sharedElements, pageSettings);
  const accessibilityBlocked = accessibilityIssues.some(issue => issue.severity === 'error');

  const handleExport = useCallback(async (card: FormatCard) => {
    if (!hasAccountCapability(auth?.user, formatCapability('export', card.format))) return;
    if (card.serverSide && !supportedFormats.has(card.format)) return;
    if (runningFormats.current.has(card.format)) return;
    runningFormats.current.add(card.format);
    setStates(s => ({ ...s, [card.format]: 'loading' }));
    setErrors(e => ({ ...e, [card.format]: '' }));
    setProgress(p => ({ ...p, [card.format]: '' }));

    try {
      if (card.format === 'json') {
        ExportService.exportToJSON(template, pages, sharedElements, pageSettings);
      } else if (card.format === 'pdf') {
        await ExportService.exportToPDF(template, pages, sharedElements, outputSettings,
          msg => setProgress(p => ({ ...p, pdf: msg })));
      } else {
        await ExportService.exportViaBackend(
          card.format, template, pages, sharedElements, outputSettings,
          msg => setProgress(p => ({ ...p, [card.format]: msg })));
      }
      setStates(s => ({ ...s, [card.format]: 'done' }));
      try { localStorage.setItem(LAST_FORMAT_KEY, card.format); } catch {}
      setLastUsed(card.format);
      setTimeout(() => setStates(s => ({ ...s, [card.format]: 'idle' })), 2500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('export.exportFailed');
      setStates(s => ({ ...s, [card.format]: 'error' }));
      setErrors(e => ({ ...e, [card.format]: msg }));
    } finally {
      runningFormats.current.delete(card.format);
    }
  }, [template, pages, sharedElements, pageSettings, outputSettings, supportedFormats, t, auth?.user]);

  const handleExportAllLanguages = useCallback(async () => {
    if (accessibilityBlocked) {
      setMultiLangError(t('accessibility.exportBlocked'));
      setMultiLangState('error');
      return;
    }
    if (runningFormats.current.has('multilanguage')) return;
    runningFormats.current.add('multilanguage');
    setMultiLangState('loading');
    setMultiLangError('');
    try {
      await ExportService.exportMultiLanguage(template, pages, sharedElements, pageSettings);
      setMultiLangState('done');
      setTimeout(() => setMultiLangState('idle'), 2500);
    } catch (err) {
      setMultiLangError(err instanceof Error ? err.message : t('export.exportFailed'));
      setMultiLangState('error');
    } finally {
      runningFormats.current.delete('multilanguage');
    }
  }, [template, pages, sharedElements, pageSettings, t, accessibilityBlocked]);

  return (
    <div className="export-modal-backdrop" onClick={onClose}>
      <div className="export-modal" onClick={e => e.stopPropagation()} role="dialog" aria-label={t('export.ariaLabel')}>
        <div className="export-modal-header">
          <h2 className="export-modal-title">{t('export.title')}</h2>
          <button className="export-modal-close" onClick={onClose} aria-label={t('export.close')}><FiX size={18} /></button>
        </div>

        <div className="export-modal-body">
          {signOpen && <SignDocxModal onClose={() => setSignOpen(false)} />}

          {pageSettings?.accessibilityProfile === 'PdfUa1' && (
            <div className={`export-accessibility-preflight${accessibilityIssues.length ? ' has-errors' : ''}`} role="status">
              <strong>{accessibilityIssues.length
                ? t('accessibility.preflightErrors', { count: accessibilityIssues.length })
                : t('accessibility.preflightReady')}</strong>
              {accessibilityIssues.length > 0 && (
                <ul>
                  {accessibilityIssues.slice(0, 8).map((issue, index) => (
                    <li key={`${issue.code}-${issue.elementId ?? 'document'}-${index}`}>
                      <code>{displayDiagnosticCode(issue.code)}</code> {t(`accessibility.diagnostics.${issue.code}`)}
                      {issue.elementName ? ` · ${issue.elementName}` : ''}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Multi-language export section */}
          {hasMultiLang && (
            <div className="export-group">
              <h3 className="export-group-label">{t('export.multiLanguage.sectionLabel')}</h3>
              <div className="export-cards">
                <div className={`export-card ${multiLangState === 'error' ? 'export-card--error' : ''}`}>
                  <div className="export-card-icon"><FiGlobe /></div>
                  <div className="export-card-info">
                    <span className="export-card-label">{t('export.multiLanguage.cardLabel')}</span>
                    <span className="export-card-desc">
                      {multiLangState === 'error' && multiLangError
                        ? multiLangError
                        : t('export.multiLanguage.cardDescription', { languages: activeLangs.join(', ') })}
                    </span>
                  </div>
                  <button
                    className={`export-card-btn export-card-btn--${multiLangState}`}
                    onClick={handleExportAllLanguages}
                    disabled={multiLangState === 'loading' || accessibilityBlocked}
                    aria-label={t('export.multiLanguage.exportZipAriaLabel')}
                  >
                    {multiLangState === 'loading' ? <FiLoader className="spin" size={15} />
                     : multiLangState === 'done'  ? <FiCheck size={15} />
                     : multiLangState === 'error' ? <FiAlertCircle size={15} />
                     : <FiDownload size={15} />}
                    <span>{multiLangState === 'done' ? t('export.done') : multiLangState === 'error' ? t('export.retry') : t('export.multiLanguage.exportZip')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {GROUPS.map(group => {
            const cards = FORMAT_CARDS.filter(c => c.group === group &&
              hasAccountCapability(auth?.user, formatCapability('export', c.format)));
            if (cards.length === 0) return null;
            return (
              <div key={group} className="export-group">
                <h3 className="export-group-label">{t(`export.groups.${group}`)}</h3>
                <div className="export-cards">
                  {cards.map(card => {
                    const state = states[card.format] ?? 'idle';
                    const err   = errors[card.format] ?? '';
                    const prog  = progress[card.format] ?? '';
                    const label = t(`export.formats.${card.format}.label`);
                    const pdfAccessibilityBlocked = card.format === 'pdf' && accessibilityBlocked;
                    const available = (!card.serverSide || (formatsLoaded && supportedFormats.has(card.format))) && !pdfAccessibilityBlocked;
                    const availabilityMessage = pdfAccessibilityBlocked
                      ? t('accessibility.exportBlocked')
                      : formatsLoaded ? t('export.unavailable') : t('export.checkingAvailability');
                    return (
                      <div key={card.format} className={`export-card ${state === 'error' ? 'export-card--error' : ''}${available ? '' : ' export-card--disabled'}`}>
                        <div className="export-card-icon">{card.icon}</div>
                        <div className="export-card-info">
                          <span className="export-card-label">
                            {label}
                            {lastUsed === card.format && <span className="export-card-last-badge">{t('export.lastUsed')}</span>}
                          </span>
                          <span className="export-card-desc">
                            {state === 'loading' && prog ? prog : err || (!available ? availabilityMessage : t(`export.formats.${card.format}.description`))}
                          </span>
                        </div>
                        <button
                          className={`export-card-btn export-card-btn--${state}`}
                          onClick={() => handleExport(card)}
                          disabled={state === 'loading' || !available}
                          aria-label={t('export.exportAriaLabel', { label })}
                        >
                          {state === 'loading' ? <FiLoader className="spin" size={15} />
                           : state === 'done'    ? <FiCheck size={15} />
                           : state === 'error'   ? <FiAlertCircle size={15} />
                           : <FiDownload size={15} />}
                          <span>{state === 'done' ? t('export.done') : state === 'error' ? t('export.retry') : t('export.exportAction')}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="export-modal-footer">
          <button
            className="export-sign-btn"
            onClick={() => setSignOpen(true)}
            title={t('export.signDocx.tooltip')}
          >
            <FiShield size={14} />
            {t('export.signDocx.button')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;
