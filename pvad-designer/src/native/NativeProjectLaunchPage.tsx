import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiFolder, FiLogIn, FiRefreshCw, FiX } from 'react-icons/fi';
import { currentDesignerUser, type DesignerUser } from '@/auth/designerAuth';
import { canImportNativeProject, nativeProjectInbox, nativeProjectKind, NativeProjectError, stageNativeProject } from './nativeProjectLaunch';
import BrandLogo from '@/components/Brand/BrandLogo';
import './native-project.css';

export default function NativeProjectLaunchPage() {
  const { t } = useTranslation('nativeProject');
  const navigate = useNavigate();
  const inbox = useSyncExternalStore(nativeProjectInbox.subscribe, nativeProjectInbox.getSnapshot);
  const [user, setUser] = useState<DesignerUser | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const alive = useRef(true);
  const checking = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const refresh = useCallback(async () => {
    if (checking.current || busyRef.current) return;
    checking.current = true;
    try {
      const result = await currentDesignerUser();
      if (alive.current) { setUser(result); setMessage(''); }
    } catch (error) {
      if (alive.current) {
        setUser(null);
        setMessage((error as { status?: number }).status === 401 ? '' : t('accessDenied'));
      }
    } finally { checking.current = false; }
  }, [t]);
  useEffect(() => {
    alive.current = true;
    void refresh();
    const onFocus = () => { void refresh(); };
    window.addEventListener('focus', onFocus);
    return () => { alive.current = false; window.removeEventListener('focus', onFocus); };
  }, [refresh]);

  const open = async () => {
    if (!user || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setMessage('');
    try {
      const active = await currentDesignerUser();
      if (active.id !== user.id || active.activeOrganizationId !== user.activeOrganizationId)
        throw new NativeProjectError('accountChanged');
      if (!inbox.name || !canImportNativeProject(active, nativeProjectKind(inbox.name))) {
        setMessage(t('permission')); return;
      }
      const file = await nativeProjectInbox.read();
      const confirmed = await currentDesignerUser();
      if (!alive.current || confirmed.id !== active.id || confirmed.activeOrganizationId !== active.activeOrganizationId)
        throw new NativeProjectError('accountChanged');
      const id = stageNativeProject(file, confirmed);
      nativeProjectInbox.clear();
      navigate(`/${nativeProjectKind(file.name) === 'pdf' ? 'pdf' : 'spreadsheet'}/create?nativeLaunch=${encodeURIComponent(id)}`);
    } catch (error) {
      if (alive.current) setMessage(t(error instanceof NativeProjectError ? error.reason : 'failed'));
    } finally { busyRef.current = false; if (alive.current) setBusy(false); }
  };

  const kind = (() => {
    try { return inbox.name ? nativeProjectKind(inbox.name) : null; } catch { return null; }
  })();
  const organization = user?.organizations.find(org => org.id === user.activeOrganizationId)?.name ?? '';

  // Decision S7: one primary action per state, the file as a card, the target organization visible.
  return <div className="pvad-status-shell designer-status-shell native-project-shell">
    <header className="pdf-nav ah-bar designer-status-bar">
      <span className="pdf-logo"><BrandLogo responsive decorative /><strong>Designer</strong></span>
    </header>
    <main className="native-project">
      <section className="native-project__card" aria-busy={busy} aria-labelledby="native-project-title">
        <div className="native-project__intro">
          <h1 id="native-project-title">{t('title')}</h1>
          <p>{user ? t('leadSignedIn') : t('leadSignedOut')}</p>
        </div>
        {inbox.name ? (
          <div className="native-project__file">
            {/* Product codes, not file types: PDF and XLSX are only output formats. An invalid file gets no badge. */}
            {kind && <span className={`native-project__type is-${kind}`} aria-hidden="true">
              {kind === 'spreadsheet' ? 'PVADS' : 'PVADP'}
            </span>}
            <span className="native-project__file-text">
              <strong className="native-project-name">{inbox.name}</strong>
              {kind && <span>{t(kind === 'pdf' ? 'kindPdf' : 'kindSpreadsheet')}</span>}
            </span>
            <button type="button" className="native-project__discard" disabled={busy} onClick={nativeProjectInbox.clear}>
              <FiX aria-hidden="true" />{t('discard')}
            </button>
          </div>
        ) : (
          <p className="native-project__empty native-project-name">{t('noFile')}</p>
        )}
        {user && <p className="native-project__target">{t('openFor', { user: user.displayName, organization })}</p>}
        {(message || inbox.error) && <p className="native-project__alert" role="alert">{message || t(inbox.error!)}</p>}
        {!user ? (
          <>
            {/* The Designer start page needs no PDF or spreadsheet right, so sign-in works for both project types.
                A separate tab keeps the waiting file here. */}
            <a className="pvad-button pvad-button--primary" href="/" target="_blank" rel="noopener noreferrer">
              <FiLogIn aria-hidden="true" />{t('login')}
            </a>
            <p className="native-project__secondary">
              {t('alreadySignedIn')}{' '}
              <button type="button" className="native-project__link" disabled={busy} onClick={() => { void refresh(); }}>
                <FiRefreshCw aria-hidden="true" />{t('refresh')}
              </button>
            </p>
          </>
        ) : inbox.name ? (
          <>
            <button type="button" className="pvad-button pvad-button--primary" disabled={busy} onClick={() => { void open(); }}>
              <FiFolder aria-hidden="true" />{t('open')}
            </button>
            <p className="native-project__secondary">
              <button type="button" className="native-project__link" disabled={busy} onClick={() => input.current?.click()}>{t('chooseAnother')}</button>
            </p>
          </>
        ) : (
          <button type="button" className="pvad-button pvad-button--primary" disabled={busy} onClick={() => input.current?.click()}>
            <FiFolder aria-hidden="true" />{t('choose')}
          </button>
        )}
        <input ref={input} type="file" hidden accept=".pvadp,.pvads" onChange={event => {
          const file = event.target.files?.[0]; event.target.value = '';
          if (!file) return;
          const handles = [{ kind: 'file' as const, name: file.name, size: file.size, getFile: async () => file }];
          // A waiting project is replaced only by a valid new file; cancelling the dialog fires no change and keeps it.
          if (nativeProjectInbox.getSnapshot().name) nativeProjectInbox.replace(handles);
          else nativeProjectInbox.enqueue(handles);
        }} />
      </section>
    </main>
  </div>;
}
