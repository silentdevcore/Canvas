import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FiCode, FiEye, FiFileText, FiGitMerge, FiGrid, FiImage, FiLock, FiRefreshCw, FiUpload, FiX,
} from 'react-icons/fi';
import { useDialogFocus } from '@/components/Templates/useDialogFocus';
import { accountPageUrl } from '@/auth/designerAuth';
import { blobToDataUrl, writePdfViewerHandoff } from '@/features/pdf-viewer/handoff';
import { handOverFiles } from './incomingFiles';
import type { DroppedGroup, FileRoute, RouteKey } from './fileRoutes';

const ROUTE_ICONS: Record<RouteKey, React.ComponentType> = {
  viewer: FiEye, import: FiUpload, convert: FiRefreshCw, images: FiImage, spreadsheet: FiGrid, migration: FiGitMerge,
};
const KIND_ICONS = { pdf: FiFileText, document: FiFileText, image: FiImage, spreadsheet: FiGrid, report: FiCode, json: FiCode, unknown: FiFileText };

const formatSize = (bytes: number) => bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

interface Props {
  groups: DroppedGroup[];
  onClose: () => void;
}

/** Asks what should happen with dropped files and passes them to the chosen page. */
const FileRouteDialog: React.FC<Props> = ({ groups, onClose }) => {
  const { t } = useTranslation('home');
  const { t: common } = useTranslation('common');
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useDialogFocus(ref, onClose);

  const open = async (group: DroppedGroup, routeInfo: FileRoute) => {
    if (routeInfo.denial || busy) return;
    const files = routeInfo.multiple ? group.files : group.files.slice(0, 1);
    setError(null);
    try {
      switch (routeInfo.key) {
        case 'viewer':
          setBusy(true);
          writePdfViewerHandoff({ dataUrl: await blobToDataUrl(files[0]), name: files[0].name });
          navigate('/pdf/viewer?handoff=session');
          return;
        case 'import':
          handOverFiles('import', files);
          navigate('/pdf/import');
          return;
        case 'convert':
        case 'images':
          handOverFiles('convert', files);
          navigate('/pdf/convert');
          return;
        case 'spreadsheet':
          handOverFiles('spreadsheet', files);
          navigate('/spreadsheet/import');
          return;
        case 'migration':
          handOverFiles('migration', files);
          navigate('/pdf/migrations');
          return;
      }
    } catch {
      setBusy(false);
      setError(t('routes.failed'));
    }
  };

  const denialText = (denial: FileRoute['denial']) =>
    common(denial === 'account' ? 'sidebar.explain.account' : denial === 'approval' ? 'sidebar.explain.approval' : 'sidebar.explain.role');

  const total = groups.reduce((sum, group) => sum + group.files.length, 0);

  return (
    <div className="hs-dialog-root">
      <div className="hs-dialog-backdrop" onClick={onClose} aria-hidden="true" />
      <div ref={ref} className="hs-dialog" role="dialog" aria-modal="true" aria-labelledby="hs-routes-title" tabIndex={-1}>
        <header>
          <div>
            <h2 id="hs-routes-title">{t('routes.title')}</h2>
            <p>{t('routes.files', { count: total })}</p>
          </div>
          <button type="button" className="hs-icon-btn" onClick={onClose} aria-label={t('routes.cancel')} data-autofocus><FiX aria-hidden="true" /></button>
        </header>
        {groups.map(group => {
          const KindIcon = KIND_ICONS[group.kind];
          const first = group.files[0];
          const allowed = group.routes.filter(item => !item.denial);
          return (
            <section key={group.kind} className="hs-route-group" aria-label={t(`routes.kinds.${group.kind}`)}>
              <div className="hs-route-file">
                <span className={`hs-kind is-${group.kind}`} aria-hidden="true"><KindIcon /></span>
                <span>
                  <strong>{group.files.length === 1 ? first.name : t('routes.kindCount', { kind: t(`routes.kinds.${group.kind}`), files: group.files.length })}</strong>
                  <small>{group.files.length === 1 ? formatSize(first.size) : group.files.map(file => file.name).join(', ')}</small>
                </span>
              </div>
              {group.routes.map(item => {
                const Icon = ROUTE_ICONS[item.key];
                const recommended = item === allowed[0];
                return (
                  <div key={item.key} className={`hs-route${recommended ? ' is-recommended' : ''}${item.denial ? ' is-locked' : ''}`}>
                    <span className="hs-route-icon" aria-hidden="true"><Icon /></span>
                    <span className="hs-route-text">
                      <strong>{t(`routes.${item.key}.label`)}</strong>
                      <small>{item.denial ? denialText(item.denial) : t(`routes.${item.key}.hint`)}</small>
                      {!item.denial && !item.multiple && group.files.length > 1 && <small className="hs-route-note">{t('routes.firstOnly')}</small>}
                    </span>
                    {item.denial ? (
                      item.denial === 'account'
                        ? <a className="hs-btn is-small" href={accountPageUrl('subscription')}><FiLock aria-hidden="true" />{common('sidebar.explain.accountAction')}</a>
                        : <span className="hs-route-lock"><FiLock aria-hidden="true" />{t('routes.locked')}</span>
                    ) : (
                      <button
                        type="button"
                        className={`hs-btn is-small${recommended ? ' is-primary' : ''}`}
                        disabled={busy}
                        onClick={() => void open(group, item)}
                        aria-label={`${t(`routes.${item.key}.label`)}: ${group.files.length === 1 ? first.name : t(`routes.kinds.${group.kind}`)}`}
                      >
                        {t('routes.open')}
                      </button>
                    )}
                  </div>
                );
              })}
            </section>
          );
        })}
        {error && <p className="hs-error" role="alert">{error}</p>}
      </div>
    </div>
  );
};

export default FileRouteDialog;
