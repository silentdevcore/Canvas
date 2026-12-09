/**
 * E-invoice overview: three tasks (create, check, attach), the draft in progress, and the
 * validation history the server retains for this organization.
 *
 * Each task is gated by the permission its server endpoint needs, so a card never leads to a
 * button that is then refused. The history is the server's own record; nothing here derives a
 * verdict.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FiAlertTriangle,
  FiArrowRight,
  FiCheckCircle,
  FiDownload,
  FiFileText,
  FiHelpCircle,
  FiLock,
  FiPaperclip,
  FiShield,
  FiXCircle,
} from 'react-icons/fi';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { designerPermissions, hasDesignerPermission } from '@/auth/designerPermissions';
import { useProductExperience } from '@/product/ProductExperienceProvider';
import { useEditorStore } from '@/store';
import { readEInvoiceDocument } from './designerDocument';
import {
  EInvoiceApiError,
  exportValidationEvidence,
  listValidationEvidence,
  type EInvoiceValidationEvidence,
} from './eInvoiceDesignerApi';
import { downloadBlob } from './einvoiceShared';

type HistoryState =
  | { status: 'loading' }
  | { status: 'unavailable' }
  | { status: 'failed' }
  | { status: 'ready'; records: EInvoiceValidationEvidence[] };

function verdictTone(record: EInvoiceValidationEvidence): 'ok' | 'warn' | 'error' | 'neutral' {
  if (!record.isStructurallyValid || record.conformanceStatus === 'invalid') return 'error';
  if (record.conformanceStatus === 'valid') return 'ok';
  if (record.conformanceStatus === 'unavailable') return 'warn';
  return 'neutral';
}

const VerdictIcon: React.FC<{ tone: ReturnType<typeof verdictTone> }> = ({ tone }) => {
  if (tone === 'ok') return <FiCheckCircle aria-hidden="true" />;
  if (tone === 'error') return <FiXCircle aria-hidden="true" />;
  if (tone === 'warn') return <FiAlertTriangle aria-hidden="true" />;
  return <FiHelpCircle aria-hidden="true" />;
};

const EInvoiceHubPage: React.FC = () => {
  const { t, i18n } = useTranslation('eInvoice');
  const { user } = useDesignerAuth();
  const { features } = useProductExperience();
  const currentTemplate = useEditorStore(state => state.currentTemplate);
  const [history, setHistory] = useState<HistoryState>({ status: 'loading' });
  const [exporting, setExporting] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);

  const featureEnabled = features.find(candidate => candidate.id === 'designer.e-invoice')?.enabled !== false;
  const canCreate = hasDesignerPermission(user, designerPermissions.pdfEInvoicesGenerate)
    || hasDesignerPermission(user, designerPermissions.pdfEInvoicesCreate);
  const canCheck = hasDesignerPermission(user, designerPermissions.pdfEInvoicesRead);
  const canAttach = hasDesignerPermission(user, designerPermissions.pdfEInvoicesAttach);
  const draft = readEInvoiceDocument(currentTemplate?.eInvoice);

  useEffect(() => {
    if (!featureEnabled) return undefined;
    const controller = new AbortController();
    listValidationEvidence(undefined, 8, controller.signal)
      .then(records => setHistory({ status: 'ready', records }))
      .catch(caught => {
        if (controller.signal.aborted) return;
        setHistory({ status: caught instanceof EInvoiceApiError && caught.status === 503 ? 'unavailable' : 'failed' });
      });
    return () => controller.abort();
  }, [featureEnabled]);

  const exportHistory = useCallback(async () => {
    setExporting(true);
    setExportFailed(false);
    try {
      downloadBlob(await exportValidationEvidence(), 'pvad-e-invoice-validation-evidence.json');
    } catch {
      setExportFailed(true);
    } finally {
      setExporting(false);
    }
  }, []);

  if (!featureEnabled) {
    return (
      <div className="einv-page" data-testid="einvoice-unavailable">
        <div className="einv-state-card">
          <h1>{t('unavailable.title')}</h1>
          <p>{t('unavailable.description')}</p>
        </div>
      </div>
    );
  }

  const tasks = [
    { key: 'create', to: '/pdf/e-invoice/create', icon: FiFileText, allowed: canCreate },
    { key: 'check', to: '/pdf/e-invoice/check', icon: FiShield, allowed: canCheck },
    { key: 'attach', to: '/pdf/e-invoice/attach', icon: FiPaperclip, allowed: canAttach },
  ] as const;

  const date = (value: string) => new Date(value).toLocaleString(i18n.language, {
    dateStyle: 'medium', timeStyle: 'short',
  });

  return (
    <div className="einv-page einv-hub" data-testid="einvoice-hub">
      <header className="einv-hub-head">
        <h1>{t('hub.title')}</h1>
        <p className="einv-subtitle">{t('hub.lead')}</p>
      </header>

      {draft && (
        <Link to="/pdf/e-invoice/create" className="einv-continue" data-testid="einvoice-continue">
          <FiFileText aria-hidden="true" />
          <span>
            <b>{t('hub.continue')}</b>
            <small>
              {[draft.invoice.invoiceNumber || t('hub.noNumber'), draft.invoice.buyer?.name, t(`standards.${draft.settings.standard}.name`)]
                .filter(Boolean).join(' · ')}
            </small>
          </span>
          <FiArrowRight aria-hidden="true" />
        </Link>
      )}

      <ul className="einv-tasks">
        {tasks.map(task => {
          const Icon = task.icon;
          return (
            <li key={task.key} className={`einv-task${task.allowed ? '' : ' is-locked'}`} data-testid={`einvoice-task-${task.key}`}>
              <span className="einv-task-icon"><Icon aria-hidden="true" /></span>
              <h2>{t(`hub.tasks.${task.key}.title`)}</h2>
              <p>{t(`hub.tasks.${task.key}.text`)}</p>
              {task.allowed ? (
                <Link to={task.to} className="einv-btn einv-btn-primary">
                  {t(`hub.tasks.${task.key}.action`)}
                  <FiArrowRight aria-hidden="true" />
                </Link>
              ) : (
                <p className="einv-task-lock">
                  <FiLock aria-hidden="true" />
                  {t('hub.roleLocked')}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      <section className="einv-panel einv-history" aria-labelledby="einv-history-heading">
        <div className="einv-history-head">
          <h2 id="einv-history-heading">{t('hub.history.title')}</h2>
          {history.status === 'ready' && history.records.length > 0 && (
            <button type="button" className="einv-link-btn" disabled={exporting} onClick={() => void exportHistory()}>
              <FiDownload aria-hidden="true" />
              {t('hub.history.export')}
            </button>
          )}
        </div>
        {exportFailed && <p className="einv-error" role="alert">{t('hub.history.exportFailed')}</p>}
        {history.status === 'loading' && <p className="einv-hint" role="status">{t('hub.history.loading')}</p>}
        {history.status === 'unavailable' && <p className="einv-hint">{t('hub.history.unavailable')}</p>}
        {history.status === 'failed' && <p className="einv-hint">{t('hub.history.failed')}</p>}
        {history.status === 'ready' && history.records.length === 0 && (
          <p className="einv-hint" data-testid="einvoice-history-empty">{t('evidence.empty')}</p>
        )}
        {history.status === 'ready' && history.records.length > 0 && (
          <table className="einv-history-table" data-testid="einvoice-history">
            <caption className="einv-visually-hidden">{t('hub.history.title')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('evidence.operation')}</th>
                <th scope="col">{t('standard')}</th>
                <th scope="col">{t('hub.history.result')}</th>
                <th scope="col">{t('evidence.recordedAt')}</th>
              </tr>
            </thead>
            <tbody>
              {history.records.map(record => {
                const tone = verdictTone(record);
                return (
                  <tr key={record.id}>
                    <td>
                      <b>{t(`hub.history.operations.${record.operation}`, { defaultValue: record.operation })}</b>
                      <small className="einv-sha" title={record.documentSha256}>{record.documentSha256.slice(0, 12)}</small>
                    </td>
                    <td>{`${record.standard} ${record.standardVersion} · ${record.profile}`}</td>
                    <td>
                      <span className={`einv-verdict is-${tone}`}>
                        <VerdictIcon tone={tone} />
                        {!record.isStructurallyValid
                          ? t('structural.invalid')
                          : t(`hub.history.conformance.${record.conformanceStatus}`, { defaultValue: record.conformanceStatus })}
                      </span>
                    </td>
                    <td>{date(record.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <p className="einv-boundary-note">{t('boundaries.description')}</p>
    </div>
  );
};

export default EInvoiceHubPage;
