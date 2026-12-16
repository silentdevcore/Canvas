/** @jest-environment jsdom */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { createMemoryRouter, Link, RouterProvider, useNavigate } from 'react-router-dom';
import { useLeaveGuard } from '@/components/Editor/LeaveGuard';
import { useDesignerTemplateAutosave } from '@/hooks/useDesignerTemplateAutosave';
import {
  DesignerTemplateApiError,
  type DesignerTemplateDocument,
  updateDesignerTemplateDraft,
} from '@/services/designerTemplateApi';
import { DEFAULT_PAGE_SETTINGS, useEditorStore, type Template } from '@/store';
import DesignerUserMenu from '@/components/Layout/DesignerUserMenu';
import { isSessionLeaving, resetSessionLeaveForTests } from '@/components/Editor/sessionLeave';
import { signOutDesigner, switchDesignerOrganization } from '@/auth/designerAuth';
import { notify } from '@/notifications/toast';

// jsdom has no fetch Request; the data router only needs its URL, method and abort signal for navigations.
if (typeof globalThis.Request === 'undefined') {
  (globalThis as unknown as { Request: unknown }).Request = class {
    url: string; method: string; signal: AbortSignal;
    constructor(input: string | URL, init: { method?: string; signal?: AbortSignal } = {}) {
      this.url = String(input);
      this.method = (init.method ?? 'GET').toUpperCase();
      this.signal = init.signal ?? new AbortController().signal;
    }
  };
}

// The English texts of the editor, resolved synchronously.
jest.mock('react-i18next', () => {
  const english = jest.requireActual('../locales/en/editor.json');
  const lookup = (key: string) => key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], english);
  return { initReactI18next: { type: '3rdParty', init: () => undefined }, useTranslation: () => ({
    t: (key: string) => (typeof lookup(key) === 'string' ? lookup(key) : key),
    i18n: { language: 'en', changeLanguage: jest.fn() },
  }) };
});

// The account menu's session calls, with two organizations so switching is possible.
jest.mock('@/auth/designerAuth', () => ({
  ...jest.requireActual('@/auth/designerAuth'),
  signOutDesigner: jest.fn(),
  switchDesignerOrganization: jest.fn(),
}));
jest.mock('@/auth/designerTenantState', () => ({ clearDesignerTenantState: jest.fn() }));
jest.mock('@/auth/DesignerAuthGate', () => ({
  useDesignerAuth: () => ({ user: {
    id: 'user-1', displayName: 'Synthetic Person', email: 'synthetic@example.test', permissions: [],
    organizations: [{ id: 'org-a', name: 'Synthetic A' }, { id: 'org-b', name: 'Synthetic B' }], activeOrganizationId: 'org-a',
  } }),
}));
jest.mock('@/product/ProductExperienceProvider', () => ({ useProductExperience: () => ({ openPanel: jest.fn() }) }));
jest.mock('@/notifications/toast', () => ({ notify: { error: jest.fn(), warning: jest.fn(), success: jest.fn(), info: jest.fn() } }));

jest.mock('@/services/designerTemplateApi', () => {
  const actual = jest.requireActual('@/services/designerTemplateApi');
  return { ...actual, createDesignerTemplate: jest.fn(), getDesignerTemplate: jest.fn(), updateDesignerTemplateDraft: jest.fn() };
});
const updateMock = updateDesignerTemplateDraft as jest.MockedFunction<typeof updateDesignerTemplateDraft>;

const saved: Template = {
  id: 'letter', name: 'Synthetic letter', category: 'test', description: '',
  pages: [{ id: 'page-1', elements: [] }], sharedElements: [], data: {},
  persistence: { id: 'server-letter', revision: 1, status: 'Draft' },
};

function serverResult(revision: number): DesignerTemplateDocument {
  return {
    id: 'server-letter', name: saved.name, description: null, tags: [], status: 'Draft', revision,
    designDocument: { template: saved as unknown as Record<string, unknown>, pageSettings: DEFAULT_PAGE_SETTINGS, jsonData: {}, documentMode: 'pdf', currentPageIndex: 0 },
    checksum: 'c', schemaVersion: '1.0', designerVersion: '1.0.0', publishedVersionId: null, updatedAt: new Date().toISOString(),
  };
}

/** The editor's wiring in miniature: the real autosave hook, the real guard, a Back button and an app link. */
function Editor({ automatic }: { automatic: boolean }) {
  const autosave = useDesignerTemplateAutosave(true, automatic);
  const navigate = useNavigate();
  const problem = ['conflict', 'failed', 'offline'].includes(autosave.state);
  const guard = useLeaveGuard({
    hasUnsavedChanges: autosave.hasUnsavedChanges,
    saveBeforeLeaving: autosave.saveBeforeLeaving,
    saveSilently: automatic && !problem,
    problem: problem ? autosave.message : undefined,
    leavesDocument: (current, next) => current.pathname !== next.pathname,
    onDiscard: () => useEditorStore.getState().setCurrentTemplate(null),
  });
  const back = async () => {
    if (!await guard.confirmLeave()) return;
    guard.allowNextNavigation();
    useEditorStore.getState().setCurrentTemplate(null);
    navigate('/gallery');
  };
  return <>
    {guard.dialog}
    <button type="button" onClick={() => void back()}>Back to gallery</button>
    <Link to="/viewer">Open viewer</Link>
    <span data-testid="state">{autosave.state}</span>
  </>;
}

function renderEditor(automatic: boolean, withAccountMenu = false) {
  const router = createMemoryRouter([
    { path: '/create', element: <><Editor automatic={automatic} />{withAccountMenu && <DesignerUserMenu />}</> },
    { path: '/gallery', element: <p>Gallery</p> },
    { path: '/viewer', element: <p>Viewer</p> },
  ], { initialEntries: ['/gallery', '/create'], initialIndex: 1 });
  render(<RouterProvider router={router} />);
  return router;
}

function edit(content: string) {
  act(() => {
    const current = useEditorStore.getState().currentTemplate!;
    useEditorStore.setState({ currentTemplate: { ...current, pages: [{ id: 'page-1', elements: [
      { id: 'title', type: 'text', x: 0, y: 0, width: 100, height: 20, content },
    ] }] } });
  });
}

const pageContent = () => useEditorStore.getState().currentTemplate?.pages[0].elements[0]?.content;

describe('leaving a document with unsaved changes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useEditorStore.setState({
      currentTemplate: saved, currentPageIndex: 0, pageSettings: DEFAULT_PAGE_SETTINGS, jsonData: {}, documentMode: 'pdf',
      undoStack: [], redoStack: [],
    });
  });

  test('automatic saving off: Stay keeps the document, Discard leaves only on purpose', async () => {
    const router = renderEditor(false);
    edit('Changed while saving is off');

    fireEvent.click(screen.getByRole('button', { name: 'Back to gallery' }));
    expect(await screen.findByRole('alertdialog', { hidden: true })).toHaveTextContent('Leave without saving?');
    fireEvent.click(screen.getByRole('button', { name: 'Stay', hidden: true }));
    await waitFor(() => expect(screen.queryByRole('alertdialog', { hidden: true })).toBeNull());
    expect(router.state.location.pathname).toBe('/create');
    expect(pageContent()).toBe('Changed while saving is off');
    expect(updateMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Back to gallery' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Discard changes', hidden: true }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/gallery'));
    expect(useEditorStore.getState().currentTemplate).toBeNull();
    expect(updateMock).not.toHaveBeenCalled();
  });

  test('Save leaves only after the server stored the changes; a failed save keeps the editor and the changes', async () => {
    updateMock
      .mockRejectedValueOnce(Object.assign(new DesignerTemplateApiError('Draft rejected'), { status: 422 }))
      .mockResolvedValueOnce(serverResult(2));
    const router = renderEditor(false);
    edit('Keep me');

    fireEvent.click(screen.getByRole('button', { name: 'Back to gallery' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Save and leave', hidden: true }));
    expect(await screen.findByText(/The changes could not be saved/)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/create');
    expect(pageContent()).toBe('Keep me');

    fireEvent.click(screen.getByRole('button', { name: 'Save and leave', hidden: true }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/gallery'));
    expect(updateMock).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(updateMock.mock.calls[1][2])).toContain('Keep me');
  });

  test('links inside the app are held too; Stay cancels the navigation', async () => {
    const router = renderEditor(false);
    edit('Unsaved before a link');

    fireEvent.click(screen.getByRole('link', { name: 'Open viewer' }));
    expect(await screen.findByRole('alertdialog', { hidden: true })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/create');
    fireEvent.click(screen.getByRole('button', { name: 'Stay', hidden: true }));
    await waitFor(() => expect(screen.queryByRole('alertdialog', { hidden: true })).toBeNull());
    expect(router.state.location.pathname).toBe('/create');

    // Browser Back is a route change as well.
    await act(async () => { await router.navigate(-1); });
    fireEvent.click(await screen.findByRole('button', { name: 'Discard changes', hidden: true }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/gallery'));
    expect(useEditorStore.getState().currentTemplate).toBeNull();
  });

  test('automatic saving on: pending edits are saved before leaving, without asking', async () => {
    updateMock.mockResolvedValueOnce(serverResult(2));
    const router = renderEditor(true);
    edit('Typed just before leaving');

    fireEvent.click(screen.getByRole('link', { name: 'Open viewer' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/viewer'));
    expect(screen.queryByRole('alertdialog', { hidden: true })).toBeNull();
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(updateMock.mock.calls[0][2])).toContain('Typed just before leaving');
  });

  test('automatic saving on but the server is unreachable: ask instead of leaving, and keep the changes', async () => {
    updateMock.mockRejectedValue(Object.assign(new DesignerTemplateApiError('Offline'), { offline: true }));
    jest.useFakeTimers();
    try {
      const router = renderEditor(true);
      edit('Written offline');
      fireEvent.click(screen.getByRole('button', { name: 'Back to gallery' }));
      // Bounded retries before the save counts as failed.
      for (let step = 0; step < 4; step++) await act(async () => { await jest.advanceTimersByTimeAsync(2500); });
      expect(await screen.findByRole('alertdialog', { hidden: true })).toHaveTextContent('The changes could not be saved');
      expect(router.state.location.pathname).toBe('/create');
      expect(pageContent()).toBe('Written offline');
    } finally {
      jest.useRealTimers();
    }
  });

  test('a saved document and an untouched new document are left without asking', async () => {
    const router = renderEditor(false);
    fireEvent.click(screen.getByRole('button', { name: 'Back to gallery' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/gallery'));

    act(() => useEditorStore.setState({ currentTemplate: { ...saved, id: 'blank-1', persistence: undefined } }));
    await act(async () => { await router.navigate('/create'); });
    fireEvent.click(screen.getByRole('link', { name: 'Open viewer' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/viewer'));
    expect(updateMock).not.toHaveBeenCalled();
  });
});

describe('signing out and switching the organization with unsaved changes', () => {
  const signOutMock = signOutDesigner as jest.MockedFunction<typeof signOutDesigner>;
  const switchMock = switchDesignerOrganization as jest.MockedFunction<typeof switchDesignerOrganization>;
  // jsdom cannot navigate; reload/replace after a successful session change only log that.
  let consoleError: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    resetSessionLeaveForTests();
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    useEditorStore.setState({
      currentTemplate: saved, currentPageIndex: 0, pageSettings: DEFAULT_PAGE_SETTINGS, jsonData: {}, documentMode: 'pdf',
      undoStack: [], redoStack: [],
    });
  });
  afterEach(() => consoleError.mockRestore());

  const openMenu = () => fireEvent.click(screen.getByRole('button', { name: 'nav.user.open' }));

  test('Stay changes nothing: no sign-out request, the document and its changes remain', async () => {
    renderEditor(false, true);
    edit('Unsaved before signing out');

    openMenu();
    fireEvent.click(screen.getByRole('button', { name: 'nav.user.signOut' }));
    expect(await screen.findByRole('alertdialog', { hidden: true })).toHaveTextContent('Leave without saving?');
    expect(signOutMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Stay', hidden: true }));
    await waitFor(() => expect(screen.queryByRole('alertdialog', { hidden: true })).toBeNull());

    expect(signOutMock).not.toHaveBeenCalled();
    expect(pageContent()).toBe('Unsaved before signing out');
    expect(isSessionLeaving()).toBe(false);
  });

  test('a failed save keeps the session; switching happens only after the server stored the changes', async () => {
    updateMock
      .mockRejectedValueOnce(Object.assign(new DesignerTemplateApiError('Draft rejected'), { status: 422 }))
      .mockResolvedValueOnce(serverResult(2));
    switchMock.mockResolvedValueOnce({} as Awaited<ReturnType<typeof switchDesignerOrganization>>);
    renderEditor(false, true);
    edit('Saved before switching');

    openMenu();
    fireEvent.click(screen.getByRole('button', { name: 'nav.user.workspace: Synthetic A' }));
    fireEvent.click(screen.getByRole('button', { name: /Synthetic B/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Save and leave', hidden: true }));
    expect(await screen.findByText(/The changes could not be saved/)).toBeInTheDocument();
    expect(switchMock).not.toHaveBeenCalled();
    expect(pageContent()).toBe('Saved before switching');

    fireEvent.click(screen.getByRole('button', { name: 'Save and leave', hidden: true }));
    await waitFor(() => expect(switchMock).toHaveBeenCalledWith('org-b'));
    expect(updateMock.mock.invocationCallOrder[1]).toBeLessThan(switchMock.mock.invocationCallOrder[0]);
    expect(isSessionLeaving()).toBe(true);
  });

  test('Discard signs out on purpose; if sign-out then fails, the document stays and the error is shown', async () => {
    signOutMock.mockRejectedValueOnce(new Error('Sign-out failed: offline'));
    renderEditor(false, true);
    edit('Kept when sign-out fails');

    openMenu();
    fireEvent.click(screen.getByRole('button', { name: 'nav.user.signOut' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Discard changes', hidden: true }));
    await waitFor(() => expect(signOutMock).toHaveBeenCalledTimes(1));

    expect(await screen.findByText('Sign-out failed: offline')).toBeInTheDocument();
    expect(updateMock).not.toHaveBeenCalled();
    expect(pageContent()).toBe('Kept when sign-out fails');
    expect(isSessionLeaving()).toBe(false);
    expect(notify.error).not.toHaveBeenCalled();
  });

  test('a saved document signs out without asking', async () => {
    signOutMock.mockResolvedValueOnce(undefined);
    renderEditor(false, true);

    openMenu();
    fireEvent.click(screen.getByRole('button', { name: 'nav.user.signOut' }));
    await waitFor(() => expect(signOutMock).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('alertdialog', { hidden: true })).toBeNull();
    expect(isSessionLeaving()).toBe(true);
  });
});
