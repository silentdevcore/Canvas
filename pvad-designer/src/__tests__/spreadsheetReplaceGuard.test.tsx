/** @jest-environment jsdom */
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { notify } from '@/notifications/toast';
import { useReplaceGuard } from '@/spreadsheet/useReplaceGuard';
import { useSpreadsheetStore } from '@/spreadsheet/store';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@/notifications/toast', () => ({ notify: { success: jest.fn(), error: jest.fn() } }));
jest.mock('@/services/SpreadsheetService', () => ({ SpreadsheetService: { buildPortableWorkbook: jest.fn(async (w: unknown) => w) } }));
let resolveSave: (() => void) | null = null;
let rejectSave: ((error: Error) => void) | null = null;
jest.mock('@/services/designerProjectApi', () => ({
  saveSpreadsheetProject: jest.fn(() => new Promise<void>((resolve, reject) => { resolveSave = resolve; rejectSave = reject; })),
}));

const Harness: React.FC<{ onReplace: () => void; label?: string }> = ({ onReplace, label = 'replace' }) => {
  const guard = useReplaceGuard();
  return <>
    <button type="button" onClick={() => guard.guard(onReplace)}>{label}</button>
    {guard.element}
  </>;
};

/** One hook instance that can request two different replacements. */
const TwoRequests: React.FC<{ first: () => void; second: () => void }> = ({ first, second }) => {
  const guard = useReplaceGuard();
  return <>
    <button type="button" onClick={() => guard.guard(first)}>request first</button>
    <button type="button" onClick={() => guard.guard(second)}>request second</button>
    {guard.element}
  </>;
};

const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

afterEach(async () => {
  // Settle a save that a test left open, so it cannot reach the next test.
  await act(async () => { resolveSave?.(); });
  cleanup();
});

beforeEach(() => {
  jest.clearAllMocks();
  resolveSave = null;
  rejectSave = null;
  useSpreadsheetStore.getState().newWorkbook('Current');
  useSpreadsheetStore.getState().setCellInput(0, 0, 'content');
});

describe('F-03: replace guard', () => {
  test('save, then cancel, then the save succeeds: nothing is replaced', async () => {
    const onReplace = jest.fn();
    render(<Harness onReplace={onReplace} />);
    fireEvent.click(screen.getByText('replace'));
    fireEvent.click(screen.getByText('workspace.replaceGuard.save'));
    await flush();
    fireEvent.click(screen.getByText('workspace.replaceGuard.cancel'));
    await act(async () => { resolveSave?.(); });
    await flush();
    expect(onReplace).not.toHaveBeenCalled();
  });

  test.each(['escape', 'backdrop'])('%s during the save also cancels the replacement', async how => {
    const onReplace = jest.fn();
    const { container } = render(<Harness onReplace={onReplace} />);
    fireEvent.click(screen.getByText('replace'));
    fireEvent.click(screen.getByText('workspace.replaceGuard.save'));
    await flush();
    if (how === 'escape') fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });
    else fireEvent.click(container.ownerDocument.querySelector('.sx-dialog-backdrop')!);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    await act(async () => { resolveSave?.(); });
    await flush();
    expect(onReplace).not.toHaveBeenCalled();
  });

  test('a failed save does not replace and allows another try', async () => {
    const onReplace = jest.fn();
    render(<Harness onReplace={onReplace} />);
    fireEvent.click(screen.getByText('replace'));
    fireEvent.click(screen.getByText('workspace.replaceGuard.save'));
    await flush();
    await act(async () => { rejectSave?.(new Error('disk full')); });
    await flush();
    expect(onReplace).not.toHaveBeenCalled();
    const save = screen.getByText('workspace.replaceGuard.save') as HTMLButtonElement;
    expect(save.disabled).toBe(false);
    fireEvent.click(save);
    await flush();
    await act(async () => { resolveSave?.(); });
    await flush();
    expect(onReplace).toHaveBeenCalledTimes(1);
  });

  test('a newer request of the same hook instance is not affected by the old save', async () => {
    const first = jest.fn();
    const second = jest.fn();
    render(<TwoRequests first={first} second={second} />);
    fireEvent.click(screen.getByText('request first'));
    fireEvent.click(screen.getByText('workspace.replaceGuard.save'));
    await flush();
    const oldSave = resolveSave;
    // The second request comes from the same instance while the first save is still running.
    fireEvent.click(screen.getByText('request second'));
    await act(async () => { oldSave?.(); });
    await flush();
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
    // The old result neither closed nor unlocked the new dialog in a wrong way: it is still open and usable.
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(notify.success).not.toHaveBeenCalled();
    const replace = screen.getByText('workspace.replaceGuard.replace') as HTMLButtonElement;
    expect(replace.disabled).toBe(false);
    fireEvent.click(replace);
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  test('the newer request can also be cancelled on its own', async () => {
    const first = jest.fn();
    const second = jest.fn();
    render(<TwoRequests first={first} second={second} />);
    fireEvent.click(screen.getByText('request first'));
    fireEvent.click(screen.getByText('workspace.replaceGuard.save'));
    await flush();
    const oldSave = resolveSave;
    fireEvent.click(screen.getByText('request second'));
    fireEvent.click(screen.getByText('workspace.replaceGuard.cancel'));
    await act(async () => { oldSave?.(); });
    await flush();
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  test.each(['success', 'failure'])('unmounting during the save makes the replacement ineffective (%s)', async outcome => {
    const onReplace = jest.fn();
    const view = render(<Harness onReplace={onReplace} />);
    fireEvent.click(screen.getByText('replace'));
    fireEvent.click(screen.getByText('workspace.replaceGuard.save'));
    await flush();
    const settle = outcome === 'success' ? resolveSave : () => rejectSave?.(new Error('disk full'));
    view.unmount();
    await act(async () => { settle?.(); });
    await flush();
    expect(onReplace).not.toHaveBeenCalled();
    expect(notify.success).not.toHaveBeenCalled();
    expect(notify.error).not.toHaveBeenCalled();
  });

  test('a regular save and replace runs exactly once', async () => {
    const onReplace = jest.fn();
    render(<Harness onReplace={onReplace} />);
    fireEvent.click(screen.getByText('replace'));
    fireEvent.click(screen.getByText('workspace.replaceGuard.save'));
    await flush();
    await act(async () => { resolveSave?.(); });
    await flush();
    expect(onReplace).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('workspace.replaceGuard.save')).toBeNull();
  });
});
