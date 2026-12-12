import { displayDiagnosticCode } from '@/utils/presentation';
/**
 * "Create invoice" - the E-invoice editor.
 *
 * It edits one canonical invoice, projects it onto the Designer canvas through a maintained
 * layout, and hands exactly that object to the backend for the XML and the PDF. Nothing on this
 * page recomputes a total, and nothing turns a clean structural result into a conformance claim.
 *
 * Layout: sections with their progress on the left, the form in the middle, and a summary that
 * stays in view on the right (totals, state, the actions, the preview). Findings are computed on
 * every change as before, but a finding is only shown once its field was edited and left, or
 * once the user pressed "Check" - an empty form does not open with a wall of errors. Blocking
 * uses every finding, shown or not.
 *
 * Persistence is the Designer's existing pipeline: the invoice lives on the template, so
 * `useDesignerTemplateAutosave` gives it the two-second debounce, the revision-conflict handling,
 * the offline state and the unsaved-changes warning without a second code path.
 */

import React, { Suspense, useCallback, useEffect, useId, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FiAlertCircle,
  FiCheck,
  FiCheckCircle,
  FiDownload,
  FiExternalLink,
  FiEye,
  FiFileText,
  FiLayout,
  FiPlay,
} from 'react-icons/fi';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { designerPermissions, hasDesignerPermission } from '@/auth/designerPermissions';
import { useProductExperience } from '@/product/ProductExperienceProvider';
import { useDesignerTemplateAutosave } from '@/hooks/useDesignerTemplateAutosave';
import { useEditorStore } from '@/store';
import {
  fieldFromInputId,
  firstBlocking,
  sectionStatuses,
  visibleFindings,
  type InvoiceSectionId,
} from './createSections';
import { EInvoiceViewHeader, EINVOICE_STANDARDS } from './einvoiceShared';
import InvoiceDiagnosticsPanel, { fieldInputId, findingMessage } from './InvoiceDiagnosticsPanel';
import InvoiceLinesTable from './InvoiceLinesTable';
import InvoiceTotalsPanel from './InvoiceTotalsPanel';
import InvoiceValidationStates from './InvoiceValidationStates';
import { toFixed } from './exactDecimal';
import { EINVOICE_PROFILES, EINVOICE_VERSIONS } from './invoiceModel';
import type { InvoiceFinding } from './invoiceValidation';
import { templatesForStandard } from './invoiceTemplates';
import { useEInvoiceActions } from './useEInvoiceActions';
import { useEInvoiceDocument } from './useEInvoiceDocument';

const PdfFirstPage = React.lazy(() => import('@/features/convert/PdfFirstPage'));

/** A labelled text input. Every field has a real label; none relies on a placeholder. */
interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'date' | 'number';
  required?: boolean;
  /** The shown finding for this field, if any. */
  finding?: InvoiceFinding;
  min?: number;
  max?: number;
}

const Field: React.FC<FieldProps> = ({
  id, label, value, onChange, type = 'text', required, finding, min, max,
}) => {
  const { t } = useTranslation('eInvoice');
  const invalid = finding?.severity === 'error';
  return (
    <div className={`einv-field${invalid ? ' is-invalid' : ''}`}>
      <label htmlFor={id}>
        {label}
        {required && <span className="einv-required" aria-hidden="true">*</span>}
      </label>
      <input
        id={id}
        className="einv-input"
        type={type}
        value={value}
        min={min}
        max={max}
        aria-required={required || undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={finding ? `${id}-message` : undefined}
        onChange={event => onChange(event.target.value)}
      />
      {finding && (
        <span id={`${id}-message`} className={`einv-field-message is-${finding.severity}`}>
          {findingMessage(t, finding)}
        </span>
      )}
    </div>
  );
};

const EInvoicePage: React.FC = () => {
  const { t } = useTranslation('eInvoice');
  const navigate = useNavigate();
  const { user } = useDesignerAuth();
  const { features } = useProductExperience();
  const currentTemplate = useEditorStore(state => state.currentTemplate);
  const setCurrentTemplate = useEditorStore(state => state.setCurrentTemplate);
  const [pendingFocus, setPendingFocus] = useState<string | null>(null);
  const [touched, setTouched] = useState<ReadonlySet<string>>(() => new Set());
  const [revealAll, setRevealAll] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const liveRegionId = useId();

  const feature = features.find(candidate => candidate.id === 'designer.e-invoice');
  const featureEnabled = feature?.enabled !== false;
  const actions = useEInvoiceActions(navigate);
  const controller = useEInvoiceDocument(actions.report?.conformanceStatus);
  const autosave = useDesignerTemplateAutosave(Boolean(currentTemplate) && featureEnabled);

  const canGenerate = hasDesignerPermission(user, designerPermissions.pdfEInvoicesGenerate);
  const canCreate = hasDesignerPermission(user, designerPermissions.pdfEInvoicesCreate);
  const canValidate = hasDesignerPermission(user, designerPermissions.pdfEInvoicesValidate);

  const { document: invoiceDocument, totals, findings } = controller;
  const invoiceRevision = useMemo(
    () => (invoiceDocument ? JSON.stringify(invoiceDocument) : ''),
    [invoiceDocument],
  );
  const blocking = useMemo(
    () => findings.some(finding => finding.severity === 'error'),
    [findings],
  );
  const shown = useMemo(
    () => visibleFindings(findings, touched, revealAll),
    [findings, touched, revealAll],
  );
  const sections = useMemo(
    () => sectionStatuses(findings, controller.hasTemplate),
    [findings, controller.hasTemplate],
  );
  const openCount = findings.filter(finding => finding.severity === 'error').length;
  const hiddenOpen = openCount - shown.filter(finding => finding.severity === 'error').length;

  const findingFor = useCallback(
    (field: string) => shown.find(f => f.field === field && f.severity === 'error')
      ?? shown.find(f => f.field === field),
    [shown],
  );

  // Focusing happens after the render that shows the field, so a finding for a line that was
  // just re-ordered still lands on the right input.
  useEffect(() => {
    if (!pendingFocus) return;
    const element = window.document.getElementById(fieldInputId(pendingFocus));
    element?.focus();
    if (element && 'scrollIntoView' in element) {
      element.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    setPendingFocus(null);
  }, [pendingFocus]);

  // Unlike /pdf/create, this route has no separate page component that opens a blank document.
  // Create one on direct navigation so the workspace cannot remain in a permanent loading state.
  useEffect(() => {
    if (!featureEnabled || currentTemplate) return;
    setCurrentTemplate({
      id: `e-invoice-${Date.now()}`,
      name: t('page.defaultName'),
      category: 'invoice',
      description: '',
      pages: [{ id: 'page-1', elements: [] }],
      sharedElements: [],
      data: {},
    });
  }, [currentTemplate, featureEnabled, setCurrentTemplate, t]);

  // Generated files and validation evidence describe one exact canonical revision. As soon as
  // the user changes that revision, remove them and invalidate any request still in flight.
  useEffect(() => {
    actions.reset();
  }, [actions.reset, invoiceRevision]);

  const markTouched = useCallback((event: React.FocusEvent<HTMLElement>) => {
    const field = fieldFromInputId((event.target as HTMLElement).id ?? '');
    if (!field) return;
    setTouched(current => (current.has(field) ? current : new Set(current).add(field)));
  }, []);

  const showMissing = useCallback(() => {
    setRevealAll(true);
    const first = firstBlocking(findings);
    if (first) setPendingFocus(first.field);
  }, [findings]);

  const goToSection = useCallback((id: InvoiceSectionId) => {
    const element = window.document.getElementById(`einv-section-${id}`);
    if (element && 'scrollIntoView' in element) element.scrollIntoView({ block: 'start', behavior: 'smooth' });
    element?.focus({ preventScroll: true });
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

  if (!currentTemplate) {
    return (
      <div className="einv-page" data-testid="einvoice-loading">
        <div className="einv-state-card">
          <p role="status">{t('loading')}</p>
        </div>
      </div>
    );
  }

  if (!invoiceDocument) {
    return (
      <div className="einv-page" data-testid="einvoice-empty">
        <EInvoiceViewHeader title={t('create.title')} />
        <div className="einv-state-card">
          <h1>{t('empty.title')}</h1>
          <p>{t('empty.description')}</p>
          <button
            type="button"
            className="einv-btn einv-btn-primary"
            onClick={controller.start}
          >
            <FiFileText aria-hidden="true" />
            {t('empty.action')}
          </button>
          <p className="einv-hint">{t('boundaries.description')}</p>
        </div>
      </div>
    );
  }

  const { invoice, settings } = invoiceDocument;
  const profiles = EINVOICE_PROFILES[settings.standard];
  const layouts = templatesForStandard(settings.standard);
  const completeCount = sections.filter(section => section.id !== 'layout' && section.complete).length;
  const requiredSections = sections.length - 1;

  const validate = () => {
    setRevealAll(true);
    if (blocking) {
      showMissing();
      return;
    }
    void actions.validate(invoice, settings);
  };

  const preview = () => {
    setShowPreview(true);
    if (!actions.artifacts.pdf) {
      setRevealAll(true);
      if (!blocking) void actions.createPdf(invoice, settings);
    }
  };

  const party = (role: 'seller' | 'buyer') => {
    const value = invoice[role];
    const update = (change: Partial<typeof emptyAddress>) => controller.updateInvoice(current => ({
      ...current,
      [role]: { ...current[role], address: { ...emptyAddress, ...current[role].address, ...change } },
    }));
    return (
      <section
        className="einv-panel"
        key={role}
        id={`einv-section-${role}`}
        tabIndex={-1}
        aria-labelledby={`einv-${role}-heading`}
      >
        <h2 id={`einv-${role}-heading`}>{t(`sections.${role}`)}</h2>
        <div className="einv-grid">
          <Field
            id={`einv-${role}-name`}
            label={t('fields.name')}
            required
            value={value.name}
            finding={findingFor(`${role}.name`)}
            onChange={name => controller.updateInvoice(current => ({ ...current, [role]: { ...current[role], name } }))}
          />
          <Field
            id={`einv-${role}-taxIdentifier`}
            label={t('fields.taxIdentifier')}
            value={value.taxIdentifier ?? ''}
            onChange={taxIdentifier => controller.updateInvoice(current => ({
              ...current,
              [role]: { ...current[role], taxIdentifier },
            }))}
          />
          <Field
            id={`einv-${role}-address-street`}
            label={t('fields.street')}
            required
            value={value.address?.street ?? ''}
            finding={findingFor(`${role}.address.street`)}
            onChange={street => update({ street })}
          />
          <Field
            id={`einv-${role}-address-postalCode`}
            label={t('fields.postalCode')}
            required
            value={value.address?.postalCode ?? ''}
            finding={findingFor(`${role}.address.postalCode`)}
            onChange={postalCode => update({ postalCode })}
          />
          <Field
            id={`einv-${role}-address-city`}
            label={t('fields.city')}
            required
            value={value.address?.city ?? ''}
            finding={findingFor(`${role}.address.city`)}
            onChange={city => update({ city })}
          />
          <Field
            id={`einv-${role}-address-countryCode`}
            label={t('fields.countryCode')}
            required
            value={value.address?.countryCode ?? ''}
            finding={findingFor(`${role}.address.countryCode`)}
            onChange={countryCode => update({ countryCode: countryCode.toUpperCase() })}
          />
        </div>
      </section>
    );
  };

  return (
    <div className="einv-page einv-create" data-testid="einvoice-page">
      <EInvoiceViewHeader title={t('create.title')} lead={t('page.subtitle')}>
        <div className="einv-save" data-testid="einvoice-save-state" data-state={autosave.state}>
          <span className="einv-save-label">{t('save.label')}</span>
          <span className={`einv-save-value is-${autosave.state}`} role="status">
            {t(`save.${autosave.state}`)}
          </span>
          {autosave.state === 'conflict' && (
            <span className="einv-save-actions">
              <button type="button" className="einv-link-btn" onClick={() => void autosave.reloadServer()}>
                {t('save.reload')}
              </button>
              <button type="button" className="einv-link-btn" onClick={() => void autosave.saveAsNew()}>
                {t('save.saveAsNew')}
              </button>
            </span>
          )}
          {(autosave.state === 'offline' || autosave.state === 'failed') && (
            <button type="button" className="einv-link-btn" onClick={autosave.downloadLocal}>
              {t('save.downloadLocal')}
            </button>
          )}
        </div>
      </EInvoiceViewHeader>

      {/* One live region for every asynchronous result, so a validation or generation outcome is
          announced rather than only appearing. */}
      <p id={liveRegionId} className="einv-visually-hidden" role="status" aria-live="polite">
        {actions.announcement ? t(actions.announcement.key) : ''}
      </p>

      <div className="einv-create-grid">
        <nav className="einv-steps" aria-label={t('create.sectionsNav')} data-testid="einvoice-sections">
          <p className="einv-steps-progress">{t('create.progress', { done: completeCount, total: requiredSections })}</p>
          <ol>
            {sections.map((section, index) => (
              <li key={section.id}>
                <button
                  type="button"
                  className={`einv-step${section.complete ? ' is-done' : ''}`}
                  data-section={section.id}
                  data-complete={section.complete}
                  onClick={() => goToSection(section.id)}
                >
                  <span className="einv-step-mark" aria-hidden="true">
                    {section.complete ? <FiCheck /> : index + 1}
                  </span>
                  <span className="einv-step-label">{t(`create.sections.${section.id}`)}</span>
                  {section.open > 0 && (
                    <span className={`einv-step-open${revealAll ? ' is-shown' : ''}`}>
                      {t('create.open', { count: section.open })}
                    </span>
                  )}
                  {section.id === 'layout' && !section.complete && (
                    <span className="einv-step-open">{t('create.optional')}</span>
                  )}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div
          className="einv-column"
          onBlurCapture={markTouched}
        >
          <section
            className="einv-panel"
            id="einv-section-standard"
            tabIndex={-1}
            aria-labelledby="einv-standards-heading"
          >
            <h2 id="einv-standards-heading">{t('sections.standards')}</h2>
            <div className="einv-standard-cards" role="radiogroup" aria-labelledby="einv-standards-heading">
              {EINVOICE_STANDARDS.map(standard => (
                <label
                  key={standard}
                  htmlFor={`einv-standard-${standard}`}
                  className={`einv-standard-card${settings.standard === standard ? ' is-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="einv-standard"
                    id={`einv-standard-${standard}`}
                    value={standard}
                    checked={settings.standard === standard}
                    onChange={() => controller.selectStandard(standard)}
                  />
                  <span className="einv-standard-where">{t(`standards.${standard}.where`)}</span>
                  <b>{`${t(`standards.${standard}.name`)} ${EINVOICE_VERSIONS[standard]}`}</b>
                  <span className="einv-standard-text">{t(`standards.${standard}.text`)}</span>
                </label>
              ))}
            </div>
            <div className="einv-grid">
              <div className="einv-field">
                <label htmlFor="einv-profile">{t('profile')}</label>
                <select
                  id="einv-profile"
                  className="einv-select"
                  value={settings.profile}
                  onChange={event => controller.selectProfile(event.target.value)}
                >
                  {profiles.map(profile => (
                    <option key={profile} value={profile}>{profile}</option>
                  ))}
                </select>
                <span className="einv-field-note">{t('create.profileHint')}</span>
              </div>
              <div className="einv-field">
                <label htmlFor="einv-version">{t('version')}</label>
                {/* The maintained version is not a choice: PVADE supports exactly one per standard. */}
                <output id="einv-version" className="einv-derived" data-testid="einvoice-version">
                  {EINVOICE_VERSIONS[settings.standard]}
                </output>
              </div>
            </div>
          </section>

          <section
            className="einv-panel"
            id="einv-section-document"
            tabIndex={-1}
            aria-labelledby="einv-document-heading"
          >
            <h2 id="einv-document-heading">{t('sections.document')}</h2>
            <div className="einv-grid">
              <Field
                id="einv-invoiceNumber"
                label={t('fields.invoiceNumber')}
                required
                value={invoice.invoiceNumber}
                finding={findingFor('invoiceNumber')}
                onChange={value => controller.updateInvoice(current => ({ ...current, invoiceNumber: value }))}
              />
              <Field
                id="einv-issueDate"
                type="date"
                label={t('fields.issueDate')}
                required
                value={invoice.issueDate}
                finding={findingFor('issueDate')}
                onChange={value => controller.updateInvoice(current => ({ ...current, issueDate: value }))}
              />
              <Field
                id="einv-dueDate"
                type="date"
                label={t('fields.dueDate')}
                value={invoice.dueDate ?? ''}
                finding={findingFor('dueDate')}
                onChange={value => controller.updateInvoice(current => ({ ...current, dueDate: value || undefined }))}
              />
              <Field
                id="einv-currency"
                label={t('fields.currency')}
                required
                value={invoice.currency}
                finding={findingFor('currency')}
                onChange={value => controller.updateInvoice(current => ({ ...current, currency: value.toUpperCase() }))}
              />
              <Field
                id="einv-currencyDecimalPlaces"
                type="number"
                min={0}
                max={4}
                label={t('fields.currencyDecimalPlaces')}
                value={String(invoice.currencyDecimalPlaces)}
                finding={findingFor('currencyDecimalPlaces')}
                onChange={value => controller.updateInvoice(current => ({
                  ...current,
                  currencyDecimalPlaces: Number(value),
                }))}
              />
              <Field
                id="einv-buyerReference"
                label={t('fields.buyerReference')}
                required={settings.standard === 'XRechnung'}
                value={invoice.buyerReference ?? ''}
                finding={findingFor('buyerReference')}
                onChange={value => controller.updateInvoice(current => ({ ...current, buyerReference: value }))}
              />
              <Field
                id="einv-paymentReference"
                label={t('fields.paymentReference')}
                value={invoice.paymentReference ?? ''}
                onChange={value => controller.updateInvoice(current => ({ ...current, paymentReference: value }))}
              />
            </div>
          </section>

          {party('seller')}
          {party('buyer')}

          <section
            className="einv-panel"
            id="einv-section-lines"
            tabIndex={-1}
            aria-labelledby="einv-lines-heading"
          >
            <h2 id="einv-lines-heading">{t('sections.lines')}</h2>
            {totals && (
              <InvoiceLinesTable
                lines={invoice.lines}
                totals={totals}
                findings={shown}
                onAdd={controller.addLine}
                onRemove={controller.removeLine}
                onMove={controller.moveLine}
                onChange={controller.updateLine}
              />
            )}
          </section>

          <section
            className="einv-panel"
            id="einv-section-layout"
            tabIndex={-1}
            aria-labelledby="einv-layout-heading"
          >
            <h2 id="einv-layout-heading">{t('sections.templates')}</h2>
            <p className="einv-hint">{t('templates.description')}</p>
            <ul className="einv-template-list">
              {layouts.map(layout => (
                <li key={layout.id}>
                  <div>
                    <span className="einv-template-name">{t(layout.nameKey)}</span>
                    <span className="einv-template-blurb">{t(layout.descriptionKey)}</span>
                  </div>
                  <button
                    type="button"
                    className="einv-btn einv-btn-secondary"
                    data-testid={`einvoice-insert-${layout.id}`}
                    onClick={() => controller.insertTemplate(layout.id)}
                  >
                    <FiLayout aria-hidden="true" />
                    {invoiceDocument.templateId === layout.id
                      ? t('templates.active')
                      : t('templates.insert')}
                  </button>
                </li>
              ))}
            </ul>
            {!controller.hasTemplate && <p className="einv-hint">{t('templates.none')}</p>}
          </section>

          <p className="einv-boundary-note">{t('boundaries.description')}</p>
        </div>

        <aside className="einv-summary" aria-label={t('create.summary')}>
          <section className="einv-panel" aria-labelledby="einv-totals-heading">
            <h2 id="einv-totals-heading">{t('sections.totals')}</h2>
            {totals && <InvoiceTotalsPanel totals={totals} currency={invoice.currency} />}
          </section>

          <section className="einv-panel" aria-labelledby="einv-validation-heading">
            <h2 id="einv-validation-heading">{t('sections.diagnostics')}</h2>
            {openCount > 0 && hiddenOpen > 0 && (
              <div className="einv-open-note" data-testid="einvoice-open">
                <FiAlertCircle aria-hidden="true" />
                <span>{t('create.openRequired', { count: openCount })}</span>
                <button type="button" className="einv-link-btn" onClick={showMissing}>
                  {t('create.showMissing')}
                </button>
              </div>
            )}
            <InvoiceValidationStates
              findings={findings}
              conformance={controller.conformance}
              report={actions.report}
            />
            {(shown.length > 0 || findings.length === 0 || actions.report) && (
              <InvoiceDiagnosticsPanel
                findings={shown}
                report={actions.report}
                onFocusField={setPendingFocus}
              />
            )}
          </section>

          <section className="einv-panel" aria-labelledby="einv-actions-heading">
            <h2 id="einv-actions-heading">{t('sections.actions')}</h2>
            <div className="einv-actions">
              <button
                type="button"
                className="einv-btn einv-btn-secondary"
                data-testid="einvoice-validate"
                disabled={!canValidate || actions.busy !== null}
                onClick={validate}
              >
                <FiCheckCircle aria-hidden="true" />
                {t('actions.validate')}
              </button>
              <button
                type="button"
                className="einv-btn einv-btn-secondary"
                data-testid="einvoice-generate-xml"
                disabled={!canGenerate || blocking || actions.busy !== null}
                onClick={() => void actions.generateXml(invoice, settings)}
              >
                <FiPlay aria-hidden="true" />
                {t('actions.generateXml')}
              </button>
              <button
                type="button"
                className="einv-btn einv-btn-primary"
                data-testid="einvoice-create-pdf"
                disabled={!canCreate || blocking || actions.busy !== null}
                onClick={() => void actions.createPdf(invoice, settings)}
              >
                <FiFileText aria-hidden="true" />
                {t('actions.createPdf')}
              </button>
            </div>
            {blocking && <p className="einv-hint">{t('create.blockedHint')}</p>}

            {actions.error && (
              <p className="einv-error" role="alert" data-testid="einvoice-error">
                {t(actions.error.key)}
                {actions.error.code && (
                  <code className="einv-diagnostic-code">
                    {`${t('errors.serverCode')}: ${displayDiagnosticCode(actions.error.code)}`}
                  </code>
                )}
              </p>
            )}

            <div className="einv-results" data-testid="einvoice-results">
              {!actions.artifacts.xml && !actions.artifacts.pdf && (
                <p className="einv-hint">{t('result.none')}</p>
              )}
              {actions.artifacts.xml && (
                <div className="einv-result-row">
                  <span>{t('result.xmlReady')}</span>
                  <button
                    type="button"
                    className="einv-link-btn"
                    data-testid="einvoice-download-xml"
                    onClick={actions.downloadXml}
                  >
                    <FiDownload aria-hidden="true" />
                    {t('actions.downloadXml')}
                  </button>
                </div>
              )}
              {actions.artifacts.pdf && (
                <div className="einv-result-row">
                  <span>{t('result.pdfReady')}</span>
                  <button
                    type="button"
                    className="einv-link-btn"
                    data-testid="einvoice-download-pdf"
                    onClick={actions.downloadPdf}
                  >
                    <FiDownload aria-hidden="true" />
                    {t('actions.downloadPdf')}
                  </button>
                  <button
                    type="button"
                    className="einv-link-btn"
                    data-testid="einvoice-open-viewer"
                    onClick={actions.openInViewer}
                  >
                    <FiExternalLink aria-hidden="true" />
                    {t('actions.openInViewer')}
                  </button>
                </div>
              )}
              {actions.inspection && (
                <div
                  className="einv-consistency"
                  data-testid="einvoice-consistency"
                  data-status={actions.inspection.pdfConsistency.status}
                >
                  <span className="einv-state-label">{t('consistency.label')}</span>
                  <span>{t(`consistency.${actions.inspection.pdfConsistency.status}`)}</span>
                </div>
              )}
            </div>
          </section>

          <section className="einv-panel" aria-labelledby="einv-preview-heading" data-testid="einvoice-preview">
            <h2 id="einv-preview-heading">{t('create.preview.title')}</h2>
            {showPreview && actions.artifacts.pdf ? (
              <div className="einv-preview-page">
                <Suspense fallback={<p className="einv-hint">{t('create.preview.loading')}</p>}>
                  <PdfFirstPage blob={actions.artifacts.pdf.blob} width={260} />
                </Suspense>
              </div>
            ) : (
              <>
                <p className="einv-hint">
                  {controller.hasTemplate ? t('create.preview.hint') : t('create.preview.noLayout')}
                </p>
                <button
                  type="button"
                  className="einv-btn einv-btn-secondary"
                  data-testid="einvoice-preview-show"
                  disabled={!canCreate || actions.busy !== null || (!actions.artifacts.pdf && blocking)}
                  onClick={preview}
                >
                  <FiEye aria-hidden="true" />
                  {actions.artifacts.pdf ? t('create.preview.show') : t('create.preview.create')}
                </button>
              </>
            )}
          </section>
        </aside>
      </div>

      <div className="einv-mobilebar" aria-hidden="true">
        <span>
          <small>{t('totals.grandTotal')}</small>
          <b>{totals ? `${toFixed(totals.grandTotal, totals.decimalPlaces)} ${invoice.currency}` : '-'}</b>
        </span>
        <span className={openCount > 0 ? 'is-open' : 'is-done'}>
          {openCount > 0 ? t('create.open', { count: openCount }) : t('create.ready')}
        </span>
      </div>
    </div>
  );
};

const emptyAddress = { street: '', city: '', postalCode: '', countryCode: '' };

export default EInvoicePage;
