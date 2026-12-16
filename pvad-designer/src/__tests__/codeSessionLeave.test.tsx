/** @jest-environment jsdom */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { KeptCodeSessionGuard } from '@/components/CodeEditor/KeptCodeSessionGuard';
import { leftCodeDrafts } from '@/components/CodeEditor/leftCodeDrafts';
import {
  confirmSessionLeave, markSessionLeaving, registerSessionLeaveGuard, resetSessionLeaveForTests,
} from '@/components/Editor/sessionLeave';

// jsdom has no showModal, so the open dialog counts as hidden for role queries (as in leaveGuard.test.tsx).
// The English texts of the code editor and the leave dialog, resolved synchronously.
jest.mock('react-i18next', () => {
  const namespaces: Record<string, unknown> = {
    editor: jest.requireActual('../locales/en/editor.json'),
    codeEditor: jest.requireActual('../locales/en/codeEditor.json'),
  };
  return { initReactI18next: { type: '3rdParty', init: () => undefined }, useTranslation: (namespace = 'editor') => {
    const lookup = (key: string) => key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], namespaces[namespace]);
    return { t: (key: string) => (typeof lookup(key) === 'string' ? lookup(key) : key), i18n: { language: 'en', changeLanguage: jest.fn() } };
  } };
});

const key = 'user:organization|template-1';

/** A kept entry whose background save is still running; resolve it with the returned function. */
function keepSaving(succeeds: boolean) {
  const entry = leftCodeDrafts.keep(key, { json: '{ "changed": true }' }, 1);
  let finish!: () => void;
  entry.saving = true;
  entry.settled = new Promise<void>(resolve => {
    finish = () => {
      if (succeeds) leftCodeDrafts.release(key, entry);
      else entry.conflict = true;
      entry.saving = false;
      resolve();
    };
  });
  return { entry, finish };
}

beforeEach(() => {
  resetSessionLeaveForTests();
  leftCodeDrafts.endSession();
});

describe('session leave', () => {
  it('asks open editors before code kept from left workspaces, whatever registered first', async () => {
    const asked: string[] = [];
    registerSessionLeaveGuard(async () => { asked.push('kept'); return 'clean'; }, 'kept');
    registerSessionLeaveGuard(async () => { asked.push('design'); return 'clean'; });
    registerSessionLeaveGuard(async () => { asked.push('code'); return 'saved'; });
    await expect(confirmSessionLeave()).resolves.toBe(true);
    expect(asked).toEqual(['design', 'code', 'kept']);
  });

  it('stops at the first editor where the person stays; later ones are not asked', async () => {
    const later = jest.fn(async () => 'clean');
    registerSessionLeaveGuard(async () => null);
    registerSessionLeaveGuard(later, 'kept');
    await expect(confirmSessionLeave()).resolves.toBe(false);
    expect(later).not.toHaveBeenCalled();
  });
});

describe('code kept from left workspaces', () => {
  it('lets the session change without asking when nothing is kept', async () => {
    render(<KeptCodeSessionGuard />);
    await expect(confirmSessionLeave()).resolves.toBe(true);
    expect(screen.queryByRole('alertdialog', { hidden: true })).not.toBeInTheDocument();
  });

  it('waits for a running background save; once it stored the code, nothing is asked', async () => {
    render(<KeptCodeSessionGuard />);
    const saving = keepSaving(true);
    let decided: boolean | undefined;
    void confirmSessionLeave().then(value => { decided = value; });
    await act(async () => { await Promise.resolve(); });
    expect(decided).toBeUndefined();
    await act(async () => { saving.finish(); });
    await waitFor(() => expect(decided).toBe(true));
    expect(screen.queryByRole('alertdialog', { hidden: true })).not.toBeInTheDocument();
  });

  it('asks when the background save failed: Stay keeps code and session, Discard goes on without dropping anything yet', async () => {
    render(<KeptCodeSessionGuard />);
    const saving = keepSaving(false);
    const first = confirmSessionLeave();
    await act(async () => { saving.finish(); });
    const dialog = await screen.findByRole('alertdialog', { hidden: true });
    expect(dialog).toHaveTextContent('Leave without saving?');
    expect(dialog).toHaveTextContent('is not saved yet');
    // Nothing can be saved from here (the workspace is gone): only Discard and Stay.
    expect(screen.queryByRole('button', { name: 'Save and leave', hidden: true })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Stay', hidden: true }));
    await expect(first).resolves.toBe(false);
    expect(leftCodeDrafts.isKept(key, saving.entry)).toBe(true);

    const second = confirmSessionLeave();
    fireEvent.click(await screen.findByRole('button', { name: 'Discard code and continue', hidden: true }));
    await expect(second).resolves.toBe(true);
    // Still kept: if the sign-out or switch fails, the code is not lost. A confirmed sign-out ends the session.
    expect(leftCodeDrafts.isKept(key, saving.entry)).toBe(true);
    expect(leftCodeDrafts.hasUnsaved()).toBe(true);
  });

  it('stays quiet on unload once the session change was confirmed, and warns before', () => {
    leftCodeDrafts.keep(key, { json: 'unsaved' }, 1);
    const before = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(before);
    expect(before.defaultPrevented).toBe(true);

    markSessionLeaving();
    const after = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);
  });
});
