/** @jest-environment jsdom */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import NativeProjectLaunchPage from '@/native/NativeProjectLaunchPage';
import { currentDesignerUser, type DesignerUser } from '@/auth/designerAuth';
import { nativeProjectInbox, clearNativeProjects, nativePackageLimit, takeNativeProject } from '@/native/nativeProjectLaunch';
import { designerPermissions } from '@/auth/designerPermissions';
import labels from '@/locales/en/nativeProject.json';

const navigate = jest.fn();
jest.mock('react-router-dom', () => ({ ...jest.requireActual('react-router-dom'), useNavigate: () => navigate }));
jest.mock('@/auth/designerAuth', () => ({ currentDesignerUser: jest.fn() }));
jest.mock('react-i18next', () => {
  const t = (key: keyof typeof labels) => labels[key] ?? key;
  return { useTranslation: () => ({ t }) };
});
const user: DesignerUser = { id: 'synthetic', activeOrganizationId: 'org', username: 'test', email: 'synthetic@example.test',
  displayName: 'Synthetic User', roles: [], permissions: Object.values(designerPermissions),
  organizations: [{ id: 'org', name: 'Synthetic Company', slug: 'synthetic' }], lastLoginAt: null };
const auth = currentDesignerUser as jest.Mock;
let root: Root, container: HTMLDivElement;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  navigate.mockReset(); auth.mockReset(); clearNativeProjects();
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); clearNativeProjects(); });
const render = async () => { await act(async () => { root.render(<MemoryRouter><NativeProjectLaunchPage /></MemoryRouter>); }); };
const button = (text: string) => Array.from(container.querySelectorAll('button')).find(item => item.textContent === text)!;

test('signed-in launch shows one primary action and the organization it opens in', async () => {
  auth.mockResolvedValue(user);
  nativeProjectInbox.enqueue([{ kind: 'file', name: 'offer.pvads', getFile: jest.fn() }]);
  await render();
  const primary = container.querySelectorAll('.pvad-button--primary');
  expect(primary).toHaveLength(1);
  expect(primary[0].textContent).toBe(labels.open);
  expect(container.querySelector('.native-project__type')?.className).toContain('is-spreadsheet');
  expect(container.querySelector('.native-project__target')?.textContent).toBe(labels.openFor);
});

test('anonymous launch keeps file bytes unread and offers a separate sign-in window', async () => {
  auth.mockRejectedValue({ status: 401 });
  const read = jest.fn(); nativeProjectInbox.enqueue([{ kind: 'file', name: 'private.pvadp', getFile: read }]);
  await render();
  // Decision S7: without a session the only primary action is signing in; opening is not offered.
  expect(button(labels.open)).toBeUndefined();
  expect(container.querySelector('.native-project-name')?.textContent).toBe('private.pvadp');
  const link = container.querySelector('a')!;
  expect(link.textContent).toBe(labels.login);
  expect(link.getAttribute('href')).toBe('/'); // start page: no PDF-only right needed for a PVADS project
  expect(link.getAttribute('rel')).toContain('noopener');
  expect(read).not.toHaveBeenCalled(); expect(navigate).not.toHaveBeenCalled();
});

test('authorized explicit opening stages one owner-bound transfer, not an uploaded filename URL', async () => {
  auth.mockResolvedValue(user);
  const file = new File(['synthetic'], 'private.pvadp'), read = jest.fn(async () => file);
  nativeProjectInbox.enqueue([{ kind: 'file', name: file.name, getFile: read }]);
  await render(); expect(read).not.toHaveBeenCalled();
  await act(async () => { button(labels.open).click(); });
  expect(read).toHaveBeenCalledTimes(1);
  const url = new URL(navigate.mock.calls[0][0], 'https://designer.example.test');
  expect(url.pathname).toBe('/pdf/create'); expect(url.href).not.toContain('private');
  expect(takeNativeProject(url.searchParams.get('nativeLaunch')!, user, 'pdf')).toBe(file);
});

test('account change or insufficient import permission prevents file reads and routing', async () => {
  auth.mockResolvedValueOnce(user).mockResolvedValue({ ...user, activeOrganizationId: 'other' });
  const read = jest.fn(); nativeProjectInbox.enqueue([{ kind: 'file', name: 'private.pvads', getFile: read }]);
  await render(); await act(async () => { button(labels.open).click(); });
  expect(container.querySelector('[role="alert"]')?.textContent).toBe(labels.accountChanged);
  expect(read).not.toHaveBeenCalled(); expect(navigate).not.toHaveBeenCalled();
});

// Review P2: "Choose another project" must not lose the waiting PVADP or PVADS project before a valid replacement.
const pick = async (file: File | null) => {
  const field = container.querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(field, 'files', { configurable: true, value: file ? [file] : [] });
  await act(async () => { field.dispatchEvent(new Event('change', { bubbles: true })); });
};

test.each(['private.pvadp', 'private.pvads'])('choosing another project and cancelling keeps %s', async (name) => {
  auth.mockResolvedValue(user);
  nativeProjectInbox.enqueue([{ kind: 'file', name, getFile: jest.fn() }]);
  await render();
  const field = container.querySelector<HTMLInputElement>('input[type="file"]')!;
  const click = jest.spyOn(field, 'click').mockImplementation(() => {});
  await act(async () => { button(labels.chooseAnother).click(); });
  expect(click).toHaveBeenCalledTimes(1);
  // The dialog was cancelled: browsers fire no change event, and the project is still waiting.
  expect(nativeProjectInbox.getSnapshot().name).toBe(name);
  await pick(null);
  expect(nativeProjectInbox.getSnapshot()).toEqual({ name, error: null });
  expect(container.querySelector('.native-project-name')?.textContent).toBe(name);
});

test('a file with the wrong extension does not replace the waiting project', async () => {
  auth.mockResolvedValue(user);
  nativeProjectInbox.enqueue([{ kind: 'file', name: 'private.pvadp', getFile: jest.fn() }]);
  await render();
  await pick(new File(['synthetic'], 'report.pdf'));
  expect(nativeProjectInbox.getSnapshot()).toEqual({ name: 'private.pvadp', error: 'unsupported' });
  expect(container.querySelector('.native-project-name')?.textContent).toBe('private.pvadp');
});

test('a valid replacement swaps the project and still opens only for the same account and organization', async () => {
  auth.mockResolvedValue(user);
  const old = jest.fn();
  nativeProjectInbox.enqueue([{ kind: 'file', name: 'first.pvadp', getFile: old }]);
  await render();
  const replacement = new File(['synthetic'], 'second.pvads');
  await pick(replacement);
  expect(nativeProjectInbox.getSnapshot()).toEqual({ name: 'second.pvads', error: null });
  expect(container.querySelector('.native-project__type')?.className).toContain('is-spreadsheet');
  auth.mockResolvedValue({ ...user, activeOrganizationId: 'other' });
  await act(async () => { button(labels.open).click(); });
  expect(container.querySelector('[role="alert"]')?.textContent).toBe(labels.accountChanged);
  expect(navigate).not.toHaveBeenCalled();
  auth.mockResolvedValue(user);
  await act(async () => { button(labels.open).click(); });
  const url = new URL(navigate.mock.calls[0][0], 'https://designer.example.test');
  expect(url.pathname).toBe('/spreadsheet/create');
  expect(takeNativeProject(url.searchParams.get('nativeLaunch')!, user, 'spreadsheet')).toBe(replacement);
  expect(old).not.toHaveBeenCalled();
});

test('discarding stays its own action', async () => {
  auth.mockResolvedValue(user);
  nativeProjectInbox.enqueue([{ kind: 'file', name: 'private.pvads', getFile: jest.fn() }]);
  await render();
  await act(async () => { button(labels.discard).click(); });
  expect(nativeProjectInbox.getSnapshot()).toEqual({ name: null, error: null });
});

test.each([['offer.pvadp', 'PVADP', labels.kindPdf], ['offer.pvads', 'PVADS', labels.kindSpreadsheet]])(
  'the project card names %s by its product code, not an output format', async (name, code, kindText) => {
    auth.mockResolvedValue(user);
    nativeProjectInbox.enqueue([{ kind: 'file', name, getFile: jest.fn() }]);
    await render();
    expect(container.querySelector('.native-project__type')?.textContent?.trim()).toBe(code);
    expect(container.querySelector('.native-project__file-text')?.textContent).toContain(kindText);
    expect(container.textContent).not.toMatch(/\bXLS\b|desktop app/i);
  });

// Follow-up review P2: an empty or oversized replacement must not displace the waiting project.
const sized = (name: string, size: number) => {
  const file = new File(size > 0 ? ['synthetic'] : [], name);
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

test.each([['empty.pvadp', 0], ['too-large.pvads', nativePackageLimit + 1]])(
  'a %s replacement is refused and exactly the waiting project still opens', async (name, size) => {
    auth.mockResolvedValue(user);
    const waiting = new File(['synthetic'], 'waiting.pvadp'), read = jest.fn(async () => waiting);
    nativeProjectInbox.enqueue([{ kind: 'file', name: waiting.name, getFile: read }]);
    await render();
    await pick(sized(name, size));
    expect(nativeProjectInbox.getSnapshot()).toEqual({ name: 'waiting.pvadp', error: 'tooLarge' });
    expect(container.querySelector('.native-project-name')?.textContent).toBe('waiting.pvadp');
    expect(container.querySelector('[role="alert"]')?.textContent).toBe(labels.tooLarge);
    // The refused replacement does not block opening the waiting project.
    await act(async () => { button(labels.open).click(); });
    expect(read).toHaveBeenCalledTimes(1);
    const url = new URL(navigate.mock.calls[0][0], 'https://designer.example.test');
    expect(url.pathname).toBe('/pdf/create');
    expect(takeNativeProject(url.searchParams.get('nativeLaunch')!, user, 'pdf')).toBe(waiting);
  });

test('a replacement of exactly 25 MiB is accepted and clears the earlier error', async () => {
  auth.mockResolvedValue(user);
  nativeProjectInbox.enqueue([{ kind: 'file', name: 'waiting.pvadp', getFile: jest.fn() }]);
  await render();
  await pick(sized('empty.pvadp', 0));
  expect(nativeProjectInbox.getSnapshot().error).toBe('tooLarge');
  await pick(sized('limit.pvads', nativePackageLimit));
  expect(nativeProjectInbox.getSnapshot()).toEqual({ name: 'limit.pvads', error: null });
  expect(container.querySelector('[role="alert"]')).toBeNull();
});
