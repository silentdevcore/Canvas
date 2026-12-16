import type { CodeLanguage } from '@/services/codeWorkspaceApi';
import { isSessionLeaving } from '@/components/Editor/sessionLeave';

/**
 * Code that was still unsaved when its workspace was left inside the app (sidebar, browser Back, links).
 *
 * The entry outlives the workspace component, so a failed background save stays recoverable and a
 * workspace opened again can wait for a save that is still running. It lives in this tab's memory
 * only: nothing is written to browser storage. While anything here is unsaved, closing or reloading
 * the tab asks first, whichever page is open (the editor's own warning ends with the editor).
 * Entries are separated by user, organization and template through their key; a confirmed sign-out
 * ends the session and drops them all.
 */
export interface LeftCodeDraft {
  /** Sources whose text is not stored on the server yet. */
  texts: Partial<Record<CodeLanguage, string>>;
  /** Server revision the texts were written against; null when no server workspace was loaded. */
  baseRevision: number | null;
  /** The server holds another version (409, or a conflict already shown): a person has to decide. */
  conflict: boolean;
  /** A background save is running; `settled` resolves when it has finished, successfully or not. */
  saving: boolean;
  settled: Promise<void>;
  /** Why the last background save failed. */
  error?: string;
}

const drafts = new Map<string, LeftCodeDraft>();
// Counts signed-in sessions in this tab. A workspace from an ended session must not put code back.
let session = 0;

const unsaved = () => [...drafts.values()].some(entry => entry.saving || Object.keys(entry.texts).length > 0);
const warn = (event: BeforeUnloadEvent) => {
  // Sign-out or organization switch already asked about this code before the session changed.
  if (isSessionLeaving() || !unsaved()) return;
  event.preventDefault();
  event.returnValue = '';
};
let guarded = false;
/** The tab-close warning is registered exactly while entries exist; it checks their state when asked. */
function guard() {
  if (typeof window === 'undefined') return;
  if (drafts.size > 0 && !guarded) { window.addEventListener('beforeunload', warn); guarded = true; }
  if (drafts.size === 0 && guarded) { window.removeEventListener('beforeunload', warn); guarded = false; }
}

/** `scope` names the signed-in user and organization; a missing template id means "not saved yet". */
export const leftCodeDraftKey = (scope: string, templateId?: string) => `${scope}|${templateId ?? 'unsaved'}`;

export const leftCodeDrafts = {
  get: (key: string) => drafts.get(key),
  /** The current session; a workspace remembers it when it opens. */
  session: () => session,
  /**
   * Adds the texts to the entry for this key (creating it), newer texts replacing older ones.
   * From an ended session nothing is kept: the returned entry is detached and stored nowhere.
   */
  keep(key: string, texts: Partial<Record<CodeLanguage, string>>, baseRevision: number | null, fromSession = session): LeftCodeDraft {
    const detached = fromSession !== session;
    const entry = (detached ? undefined : drafts.get(key)) ?? { texts: {}, baseRevision, conflict: false, saving: false, settled: Promise.resolve() };
    Object.assign(entry.texts, texts);
    if (entry.baseRevision === null) entry.baseRevision = baseRevision;
    if (!detached) { drafts.set(key, entry); guard(); }
    return entry;
  },
  /** Whether this entry is still the kept one (not replaced, restored elsewhere or dropped at sign-out). */
  isKept: (key: string, entry: LeftCodeDraft) => drafts.get(key) === entry,
  /** Removes the entry, but only if it is still this one (a newer one may have replaced it). */
  release(key: string, entry: LeftCodeDraft) {
    if (drafts.get(key) === entry) drafts.delete(key);
    guard();
  },
  /** Something kept here is not stored yet (used by the tab-close warning, the session guard and tests). */
  hasUnsaved: unsaved,
  /** Resolves when every background save running now has finished, successfully or not. */
  async settle() {
    for (let running = [...drafts.values()].filter(entry => entry.saving); running.length > 0;
      running = [...drafts.values()].filter(entry => entry.saving)) {
      await Promise.all(running.map(entry => entry.settled));
    }
  },
  /** Only after the session has really ended (confirmed sign-out). */
  endSession() {
    drafts.clear();
    session += 1;
    guard();
  },
};
