import { useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { UNSAFE_DataRouterContext, useBlocker, useLocation, type Location } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import '../../styles/leave-guard.css';
import { registerSessionLeaveGuard } from './sessionLeave';

/** How a document was left: nothing to lose, stored, or changes thrown away on purpose. */
export type LeaveOutcome = 'clean' | 'saved' | 'discarded';

export interface LeaveGuardOptions {
  hasUnsavedChanges: () => boolean;
  saveBeforeLeaving: () => Promise<boolean>;
  /** Try a silent save first (automatic saving is on); the dialog opens only when it fails. */
  saveSilently: boolean;
  /** What the editor reports about the last save problem, shown in the dialog. */
  problem?: string;
  /** Whether a route change leaves the current document (other views of the same document do not). */
  leavesDocument: (current: Location, next: Location) => boolean;
  /** Called after the person chose Discard for a route change, before the route changes. */
  onDiscard: () => void;
}

interface PendingLeave { resolve: (outcome: LeaveOutcome | null) => void }

/**
 * One protection for every way out of a document: the editor's own buttons call {@link confirmLeave}; links, the
 * header and the browser's Back button are held by a router blocker. Unsaved changes ask Save / Discard / Cancel;
 * Save leaves only after the server confirmed it, so a failed, offline or conflicting save keeps the editor open.
 */
export function useLeaveGuard(options: LeaveGuardOptions) {
  const { t } = useTranslation('editor');
  const latest = useRef(options);
  latest.current = options;
  const [pending, setPending] = useState<PendingLeave | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const allowed = useRef(false);
  const location = useLocation();
  useEffect(() => { allowed.current = false; }, [location.key]);

  /** Resolves with how the document may be left, or null when the person stays. */
  const confirmLeave = useCallback(async (): Promise<LeaveOutcome | null> => {
    const current = latest.current;
    if (!current.hasUnsavedChanges()) return 'clean';
    if (current.saveSilently && await current.saveBeforeLeaving()) return 'saved';
    setError(current.saveSilently ? t('leave.notSaved') : '');
    return new Promise(resolve => setPending({ resolve }));
  }, [t]);

  // Signing out and switching the organization ask the same question before the session changes.
  useEffect(() => registerSessionLeaveGuard(confirmLeave), [confirmLeave]);

  /** Lets the next navigation pass without asking (the editor already confirmed it). */
  const allowNextNavigation = useCallback(() => { allowed.current = true; }, []);

  const finish = (outcome: LeaveOutcome | null) => {
    pending?.resolve(outcome);
    setPending(null);
    setError('');
  };
  const save = async () => {
    setBusy(true);
    setError('');
    try {
      if (await latest.current.saveBeforeLeaving()) finish('saved');
      else setError(t('leave.notSaved'));
    } finally {
      setBusy(false);
    }
  };

  const shouldBlock = useCallback((current: Location, next: Location) =>
    !allowed.current && latest.current.leavesDocument(current, next) && latest.current.hasUnsavedChanges(), []);
  // Discarded documents are cleared only after the route changed: clearing first would unmount the blocker.
  const onLeft = useCallback((outcome: LeaveOutcome) => {
    if (outcome === 'discarded') latest.current.onDiscard();
  }, []);

  const dialog: ReactNode = <>
    <RouteLeaveBlocker shouldBlock={shouldBlock} onBlocked={confirmLeave} onLeft={onLeft} />
    {pending && <LeaveDialog busy={busy} error={error} problem={options.problem}
      onSave={() => void save()} onDiscard={() => finish('discarded')} onCancel={() => finish(null)} />}
  </>;
  return { confirmLeave, allowNextNavigation, dialog };
}

/** Holds route changes while there are unsaved changes; only data routers can block, other routers skip it. */
interface BlockerProps {
  shouldBlock: (current: Location, next: Location) => boolean;
  onBlocked: () => Promise<LeaveOutcome | null>;
  onLeft: (outcome: LeaveOutcome) => void;
}

function RouteLeaveBlocker(props: BlockerProps) {
  return useContext(UNSAFE_DataRouterContext) ? <DataRouterLeaveBlocker {...props} /> : null;
}

function DataRouterLeaveBlocker({ shouldBlock, onBlocked, onLeft }: BlockerProps) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => shouldBlock(currentLocation, nextLocation));
  const handling = useRef<Promise<LeaveOutcome | null> | null>(null);
  const latestBlocker = useRef(blocker);
  latestBlocker.current = blocker;
  useEffect(() => {
    if (blocker.state !== 'blocked') return undefined;
    let active = true;
    // Strict Mode runs effects twice: both runs wait for the same answer.
    handling.current ??= onBlocked();
    void handling.current.then(outcome => {
      if (!active) return;
      handling.current = null;
      const current = latestBlocker.current;
      if (current.state !== 'blocked') return;
      if (outcome === null) {
        current.reset();
        return;
      }
      current.proceed();
      onLeft(outcome);
    });
    return () => { active = false; };
  }, [blocker.state, onBlocked, onLeft]);
  return null;
}

export interface LeaveDialogProps {
  busy: boolean;
  error: string;
  problem?: string;
  /** What is unsaved; the document text by default. */
  body?: string;
  discardLabel?: string;
  /** Without it there is nothing to save from here: only Discard and Stay are offered. */
  onSave?: () => void;
  onDiscard: () => void;
  onCancel: () => void;
}

/** Save / Discard / Stay. Stay is focused, Escape stays. */
export function LeaveDialog({ busy, error, problem, body, discardLabel, onSave, onDiscard, onCancel }: LeaveDialogProps) {
  const { t } = useTranslation('editor');
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal?.();
    return () => { if (element?.open) element.close?.(); };
  }, []);
  return <dialog ref={dialog} className="leave-guard" role="alertdialog" aria-modal="true" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); if (!busy) onCancel(); }}>
    <h2 id={titleId}>{t('leave.title')}</h2>
    <p>{body ?? t('leave.body')}</p>
    {(error || problem) && <p className="leave-guard-error" role="alert">{[error, problem].filter(Boolean).join(' ')}</p>}
    <div className="leave-guard-actions">
      <button type="button" onClick={onCancel} disabled={busy} autoFocus>{t('leave.cancel')}</button>
      <button type="button" className="is-danger" onClick={onDiscard} disabled={busy}>{discardLabel ?? t('leave.discard')}</button>
      {onSave && <button type="button" className="is-primary" onClick={onSave} disabled={busy}>{busy ? t('leave.saving') : t('leave.save')}</button>}
    </div>
  </dialog>;
}
