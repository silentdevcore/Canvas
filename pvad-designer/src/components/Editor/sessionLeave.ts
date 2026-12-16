/**
 * Signing out and switching the organization replace the whole session and then reload the page. Open editors are
 * asked first, before anything on the server changes, so "Stay" really leaves everything as it was.
 */

/** Resolves when the editor may be left (saved, discarded on purpose or nothing to lose), null when the person stays. */
export type SessionLeaveGuard = () => Promise<unknown | null>;

/** Open editors ask first; code kept from workspaces left earlier is checked after them. */
export type SessionLeaveOrder = 'editor' | 'kept';

const guards = new Map<SessionLeaveGuard, SessionLeaveOrder>();
let leaving = false;

/** An editor takes part while it is open; call the returned function when it closes. */
export function registerSessionLeaveGuard(guard: SessionLeaveGuard, order: SessionLeaveOrder = 'editor'): () => void {
  guards.set(guard, order);
  return () => { guards.delete(guard); };
}

/** Asks every open editor in turn. False as soon as one of them should stay; then nothing may change. */
export async function confirmSessionLeave(): Promise<boolean> {
  const ordered = [...guards].sort(([, a], [, b]) => (a === b ? 0 : a === 'editor' ? -1 : 1));
  for (const [guard] of ordered) {
    if (await guard() === null) return false;
  }
  return true;
}

/**
 * The session changed on the server and the page is about to reload. Documents were already saved or discarded on
 * purpose, so their unload warning stays quiet instead of asking a second time.
 */
export function markSessionLeaving(): void {
  leaving = true;
}

export const isSessionLeaving = (): boolean => leaving;

/** Tests only. */
export function resetSessionLeaveForTests(): void {
  guards.clear();
  leaving = false;
}
