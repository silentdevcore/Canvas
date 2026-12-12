import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiArrowRight, FiCheckCircle, FiClock, FiFileText, FiHelpCircle, FiSend, FiUploadCloud, FiX } from 'react-icons/fi';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import type { MigrationApprovalsState } from '@/hooks/useMigrationApprovals';
import type { MigrationCatalogProvider } from '@/hooks/useMigrationCatalog';
import { detectMigrationSource } from '@/features/migrations/detectSource';
import { bytesToBase64, startsWithZipSignature } from '@/features/migrations/sourceFiles';
import { handOverMigrationSource, migrationWorkspaceUrl } from '@/features/migrations/sourceHandoff';
import { areaForCapability, frameworkAccess } from './migrationAreas';
import { takeIncomingFiles } from '@/features/home/incomingFiles';

const MAX_BYTES = 10 * 1024 * 1024;

interface Dropped {
  fileName: string | null;
  text: string | null;
  base64: string | null;
}

interface Props {
  providers: MigrationCatalogProvider[] | null;
  approvals: MigrationApprovalsState;
}

const capabilityOf = (provider: MigrationCatalogProvider) => `migration.${provider.domain}.${provider.kind}`;

/** Drop a file or paste code: the source is recognized and leads to the workspace or to an approval request. */
const MigrationDropZone: React.FC<Props> = ({ providers, approvals }) => {
  const { t } = useTranslation('migrations');
  const navigate = useNavigate();
  const { user } = useDesignerAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const selectId = useId();
  const [dropped, setDropped] = useState<Dropped | null>(null);
  const [override, setOverride] = useState('');
  const [choosing, setChoosing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Only frameworks that belong to a Migration area can be opened from here.
  const known = useMemo(() => (providers ?? []).filter(provider => areaForCapability(capabilityOf(provider))?.route), [providers]);
  const detection = useMemo(
    () => dropped ? detectMigrationSource(dropped.fileName, dropped.text, known) : null,
    [dropped, known],
  );
  const selectedKey = override || (detection?.candidates.length === 1 ? detection.candidates[0].providerKey : '');
  const selected = known.find(provider => provider.providerKey === selectedKey);
  const area = selected ? areaForCapability(capabilityOf(selected)) : undefined;
  const access = selected && area
    ? frameworkAccess(user, selected, area.capability, approvals.forArea(area.capability)) : null;
  const choices = detection && detection.candidates.length > 1 && !choosing ? detection.candidates : known;
  const showChoice = !!detection && (detection.candidates.length !== 1 || choosing);

  const accept = (next: Dropped) => {
    setDropped(next);
    setOverride('');
    setChoosing(false);
    setError(null);
  };

  const readFile = async (file: File) => {
    if (file.size > MAX_BYTES) {
      setError(t('drop.tooLarge', { fileName: file.name, size: MAX_BYTES / (1024 * 1024) }));
      return;
    }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (startsWithZipSignature(bytes)) {
        accept({ fileName: file.name, text: null, base64: bytesToBase64(bytes) });
        return;
      }
      let text: string | null = null;
      try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { text = null; }
      accept({ fileName: file.name, text, base64: text === null ? bytesToBase64(bytes) : null });
    } catch {
      setError(t('errors.couldNotReadFile', { fileName: file.name }));
    }
  };

  // Files dropped on the start page.
  useEffect(() => {
    const incoming = takeIncomingFiles('migration');
    if (incoming?.[0]) void readFile(incoming[0]);
    // Runs once on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openWorkspace = () => {
    if (!selected || !area?.route || !dropped) return;
    try {
      handOverMigrationSource({
        provider: selected.providerKey,
        fileName: dropped.fileName,
        ...(dropped.base64 ? { base64: dropped.base64 } : { text: dropped.text ?? '' }),
      });
    } catch {
      // Without a handoff the workspace still opens with the framework preselected.
    }
    navigate(migrationWorkspaceUrl(area.route, selected.providerKey));
  };

  const lines = dropped?.text ? dropped.text.split('\n').length : 0;

  return (
    <section className="mig-drop" aria-labelledby="mig-drop-title">
      {!dropped ? (
        <div
          className={`mig-drop-zone${dragOver ? ' is-over' : ''}`}
          tabIndex={0}
          role="group"
          aria-label={t('drop.label')}
          onDragOver={event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setDragOver(true); } }}
          onDragLeave={() => setDragOver(false)}
          onDrop={event => {
            event.preventDefault();
            setDragOver(false);
            const file = event.dataTransfer.files?.[0];
            if (file) void readFile(file);
          }}
          onPaste={event => {
            const text = event.clipboardData.getData('text');
            if (text.trim()) { event.preventDefault(); accept({ fileName: null, text, base64: null }); }
          }}
        >
          <FiUploadCloud className="mig-drop-icon" aria-hidden="true" />
          <div className="mig-drop-copy">
            <h2 id="mig-drop-title">{t('drop.title')}</h2>
            <p>{t('drop.text')}</p>
          </div>
          <button type="button" className="mig-btn" onClick={() => inputRef.current?.click()}>{t('drop.choose')}</button>
          <input
            ref={inputRef}
            type="file"
            className="mig-hidden-input"
            aria-label={t('drop.choose')}
            onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void readFile(file); }}
          />
        </div>
      ) : (
        <div className="mig-drop-result" aria-live="polite">
          <div className="mig-drop-result-head">
            <FiFileText className="mig-drop-file-icon" aria-hidden="true" />
            <div>
              <h2 id="mig-drop-title">{dropped.fileName ?? t('drop.pasted')}</h2>
              <p>{dropped.text !== null ? t('workbench.lines', { count: lines }) : t('drop.binary')}</p>
            </div>
            <button type="button" className="mig-icon-btn" aria-label={t('drop.discard')} onClick={() => setDropped(null)}>
              <FiX aria-hidden="true" />
            </button>
          </div>

          {selected && !choosing ? (
            <p className="mig-drop-detected">
              <FiCheckCircle aria-hidden="true" />
              <span>
                {override ? t('drop.chosen', { name: selected.displayName }) : t('drop.detected', { name: selected.displayName })}
                {area && <> · {t(`areas.${area.id}.title`)}</>}
              </span>
              <button type="button" className="mig-link-btn" onClick={() => setChoosing(true)}>{t('drop.other')}</button>
            </p>
          ) : (
            <p className="mig-drop-detected is-unsure">
              <FiHelpCircle aria-hidden="true" />
              <span>{detection && detection.candidates.length > 1 ? t('drop.ambiguous') : t('drop.unknown')}</span>
            </p>
          )}

          {showChoice && (
            <div className="mig-drop-choice">
              <label htmlFor={selectId}>{t('drop.source')}</label>
              <select
                id={selectId}
                value={selectedKey}
                onChange={event => { setOverride(event.target.value); setChoosing(false); }}
              >
                <option value="">{t('drop.selectSource')}</option>
                {choices.map(provider => {
                  const providerArea = areaForCapability(capabilityOf(provider));
                  return (
                    <option key={`${provider.domain}-${provider.kind}-${provider.providerKey}`} value={provider.providerKey}>
                      {provider.displayName}{providerArea ? ` · ${t(`areas.${providerArea.id}.title`)}` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {selected && area && !choosing && (
            <div className="mig-drop-actions">
              {access === 'allowed' && (
                <button type="button" className="mig-btn mig-btn--primary" onClick={openWorkspace}>
                  {t('drop.open')}<FiArrowRight aria-hidden="true" />
                </button>
              )}
              {access === 'request' && (
                <>
                  <p className="mig-approval-hint">{t('drop.needsApproval', { name: selected.displayName })}</p>
                  <button
                    type="button"
                    className="mig-btn mig-btn--primary"
                    disabled={approvals.busyKey !== null}
                    onClick={() => { void approvals.request(area.capability, selected.providerKey, ''); }}
                  >
                    <FiSend aria-hidden="true" />{t('drop.request', { name: selected.displayName })}
                  </button>
                </>
              )}
              {access === 'pending' && (
                <p className="mig-approval-hint"><FiClock aria-hidden="true" /> {t('drop.requested', { name: selected.displayName })}</p>
              )}
              {access === 'noRole' && <p className="mig-approval-hint">{t('approval.noRoleHint')}</p>}
            </div>
          )}
        </div>
      )}
      {error && <div className="mig-alert" role="alert">{error}</div>}
    </section>
  );
};

export default MigrationDropZone;
