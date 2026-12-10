/**
 * Small pieces the E-invoice hub, Check and Attach views share: the view header with the way
 * back, a file slot that accepts a click or a drop, and the standard/profile choice for files
 * PVADE did not create itself.
 */

import React, { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiArrowLeft, FiFile, FiUploadCloud, FiX } from 'react-icons/fi';
import { EINVOICE_PROFILES, EINVOICE_VERSIONS, type EInvoiceSettings, type EInvoiceStandard } from './invoiceModel';

export const EINVOICE_STANDARDS: readonly EInvoiceStandard[] = ['ZUGFeRD', 'FacturX', 'XRechnung'];

export function downloadBlob(blob: Blob, fileName: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 0);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const EInvoiceViewHeader: React.FC<{ title: string; lead?: string; children?: React.ReactNode }> = ({
  title, lead, children,
}) => {
  const { t } = useTranslation('eInvoice');
  return (
    <header className="einv-view-head">
      <Link to="/pdf/e-invoice" className="einv-back">
        <FiArrowLeft aria-hidden="true" />
        {t('hub.back')}
      </Link>
      <div className="einv-view-title">
        <div>
          <h1>{title}</h1>
          {lead && <p className="einv-subtitle">{lead}</p>}
        </div>
        {children}
      </div>
    </header>
  );
};

interface FileSlotProps {
  label: string;
  hint: string;
  accept: string;
  file: File | null;
  detail?: string;
  testId: string;
  onFile: (file: File | null) => void;
}

/** One file, chosen with the button or dropped on the slot. */
export const FileSlot: React.FC<FileSlotProps> = ({ label, hint, accept, file, detail, testId, onFile }) => {
  const { t } = useTranslation('eInvoice');
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const id = useId();
  return (
    <div
      className={`einv-slot${over ? ' is-over' : ''}${file ? ' has-file' : ''}`}
      data-testid={testId}
      onDragOver={event => { event.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={event => {
        event.preventDefault();
        setOver(false);
        const dropped = event.dataTransfer.files?.[0];
        if (dropped) onFile(dropped);
      }}
    >
      <input
        ref={input}
        id={id}
        type="file"
        accept={accept}
        className="einv-visually-hidden"
        aria-label={label}
        onChange={event => {
          onFile(event.target.files?.[0] ?? null);
          event.target.value = '';
        }}
      />
      {file ? (
        <>
          <FiFile aria-hidden="true" className="einv-slot-icon" />
          <span className="einv-slot-text">
            <b>{file.name}</b>
            <small>{detail ?? formatBytes(file.size)}</small>
          </span>
          <button type="button" className="einv-link-btn" onClick={() => input.current?.click()}>
            {t('files.replace')}
          </button>
          <button type="button" className="einv-icon-btn" aria-label={t('files.remove', { name: file.name })} onClick={() => onFile(null)}>
            <FiX aria-hidden="true" />
          </button>
        </>
      ) : (
        <>
          <FiUploadCloud aria-hidden="true" className="einv-slot-icon" />
          <span className="einv-slot-text">
            <b>{label}</b>
            <small>{hint}</small>
          </span>
          <button type="button" className="einv-btn einv-btn-secondary" onClick={() => input.current?.click()}>
            {t('files.choose')}
          </button>
        </>
      )}
    </div>
  );
};

/** Standard and profile for an XML PVADE did not generate. The version is the maintained one. */
export const StandardChoice: React.FC<{
  settings: EInvoiceSettings;
  detected: EInvoiceStandard | null;
  idPrefix: string;
  onChange: (settings: EInvoiceSettings) => void;
}> = ({ settings, detected, idPrefix, onChange }) => {
  const { t } = useTranslation('eInvoice');
  const profiles = EINVOICE_PROFILES[settings.standard];
  return (
    <div className="einv-grid">
      <div className="einv-field">
        <label htmlFor={`${idPrefix}-standard`}>{t('standard')}</label>
        <select
          id={`${idPrefix}-standard`}
          className="einv-select"
          value={settings.standard}
          onChange={event => {
            const standard = event.target.value as EInvoiceStandard;
            const options = EINVOICE_PROFILES[standard];
            onChange({
              standard,
              version: EINVOICE_VERSIONS[standard],
              profile: options.includes(settings.profile) ? settings.profile : options[options.length - 1],
            });
          }}
        >
          {EINVOICE_STANDARDS.map(standard => (
            <option key={standard} value={standard}>{t(`standards.${standard}.name`)}</option>
          ))}
        </select>
        {detected && <span className="einv-field-note">{t('files.detected', { standard: t(`standards.${detected}.name`) })}</span>}
      </div>
      <div className="einv-field">
        <label htmlFor={`${idPrefix}-profile`}>{t('profile')}</label>
        <select
          id={`${idPrefix}-profile`}
          className="einv-select"
          value={settings.profile}
          onChange={event => onChange({ ...settings, profile: event.target.value })}
        >
          {profiles.map(profile => <option key={profile} value={profile}>{profile}</option>)}
        </select>
      </div>
    </div>
  );
};
