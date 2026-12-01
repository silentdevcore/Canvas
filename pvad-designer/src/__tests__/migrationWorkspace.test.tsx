/** @jest-environment jsdom */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import MigrationsPage from '@/pages/MigrationsPage';
import { DesignerAuthContextProvider } from '@/auth/DesignerAuthGate';
import { canonicalMigrationProviderPermission, designerPermissions, migrationKindPermission } from '@/auth/designerPermissions';
import type { DesignerUser } from '@/auth/designerAuth';
import { documentHandoffKeys, readDocumentHandoff, setDocumentHandoffOwner } from '@/auth/documentHandoff';
import { handOverMigrationSource } from '@/features/migrations/sourceHandoff';
import { readMigrationHistory } from '@/features/migrations/migrationHistory';

jest.mock('react-i18next', () => {
  // Stable like the real hook: the page reloads its catalog when `t` changes.
  const translation = {
    t: (key: string, options?: Record<string, unknown>) => options && 'count' in options ? `${key}:${options.count}` : key,
    i18n: { language: 'en' },
  };
  return { useTranslation: () => translation };
});
// A recording stand-in for the Monaco source editor: jumps and line markers are asserted on it.
const editorCalls: Array<[string, unknown[]]> = [];
const fakeEditor = {
  addCommand: () => undefined,
  createDecorationsCollection: () => ({
    set: (items: unknown[]) => { editorCalls.push(['decorations', items]); },
    clear: () => { editorCalls.push(['clear', []]); },
  }),
  revealLinesInCenter: (...args: unknown[]) => { editorCalls.push(['reveal', args]); },
  setSelection: (...args: unknown[]) => { editorCalls.push(['select', args]); },
  focus: () => undefined,
  getModel: () => ({ getLineMaxColumn: () => 40 }),
};
const fakeMonaco = {
  KeyMod: { CtrlCmd: 1 }, KeyCode: { Enter: 2 },
  Range: class { constructor(public startLineNumber: number, public startColumn: number, public endLineNumber: number, public endColumn: number) {} },
};
jest.mock('@monaco-editor/react', () => {
  const React = jest.requireActual('react');
  return {
  __esModule: true,
  default: ({ value, onChange, onMount }: { value?: string; onChange?: (value: string) => void; onMount?: (editor: unknown, monaco: unknown) => void }) => {
    React.useEffect(() => { onMount?.(fakeEditor, fakeMonaco); }, []);
    return <textarea data-testid="source-or-output" value={value ?? ''} onChange={event => onChange?.(event.target.value)} />;
  },
  DiffEditor: ({ original, modified }: { original?: string; modified?: string }) =>
    <pre data-testid="compare">{`${original}=>${modified}`}</pre>,
  };
});
jest.mock('@/features/pdf-viewer/handoff', () => ({
  blobToDataUrl: async () => 'data:application/pdf;base64,JVBERi0=',
  writePdfViewerHandoff: jest.fn(),
}));

// jsdom lacks Blob.arrayBuffer; browsers provide it.
if (!Blob.prototype.arrayBuffer) {
  Blob.prototype.arrayBuffer = function arrayBuffer(this: Blob) {
    return new Promise<ArrayBuffer>(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.readAsArrayBuffer(this);
    });
  };
}

const user = (permissions: string[], accountCapabilities?: string[]) => ({
  id: 'u', username: 'u', email: 'u@example.test', displayName: 'U', roles: [], permissions,
  accountCapabilities, organizations: [], activeOrganizationId: 'org', lastLoginAt: null,
}) as DesignerUser;

const pdfUser = user([designerPermissions.access, migrationKindPermission('pdf', 'code', 'execute'),
  canonicalMigrationProviderPermission('pdf', 'code', 'itext7'), canonicalMigrationProviderPermission('pdf', 'code', 'aspose')],
['migration.pdf.code', 'migration.pdf.code.provider.itext7']);

const reportUser = user([designerPermissions.access, migrationKindPermission('report', 'designer', 'execute'),
  canonicalMigrationProviderPermission('report', 'designer', 'rdl')]);

const catalog = { providers: [
  { providerKey: 'itext7', providerFamily: 'itext7', displayName: 'iText 7', status: 'full', description: '', domain: 'pdf', kind: 'code',
    requiredPermission: canonicalMigrationProviderPermission('pdf', 'code', 'itext7'), hasExamples: true, inputs: [{ id: 'csharp', mediaType: 'text/x-csharp', fileExtensions: ['.cs'], supportsText: true, supportsBinary: false }] },
  { providerKey: 'aspose-pdf', providerFamily: 'aspose', displayName: 'Aspose.PDF', status: 'full', description: '', domain: 'pdf', kind: 'code',
    requiredPermission: canonicalMigrationProviderPermission('pdf', 'code', 'aspose'), inputs: [] },
  { providerKey: 'rdl', providerFamily: 'rdl', displayName: 'RDL / SSRS', status: 'full', description: '', domain: 'report', kind: 'designer',
    requiredPermission: canonicalMigrationProviderPermission('report', 'designer', 'rdl'), inputs: [{ id: 'report', mediaType: 'application/xml', fileExtensions: ['.rdl'], supportsText: true, supportsBinary: false }] },
] };

function mockServer() {
  const calls: Array<{ url: string; body?: any }> = [];
  global.URL.createObjectURL = jest.fn(() => 'blob:preview');
  global.URL.revokeObjectURL = jest.fn();
  global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    calls.push({ url, body });
    if (url.includes('/catalog')) {
      const domain = /domain=(\w+)/.exec(url)?.[1];
      return { ok: true, json: async () => ({ providers: catalog.providers.filter(item => item.domain === domain) }) } as Response;
    }
    if (url.endsWith('/preview') || url.endsWith('/render-design')) {
      return { ok: true, blob: async () => new Blob(['%PDF-'], { type: 'application/pdf' }) } as unknown as Response;
    }
    if (url.includes('/report/designer/')) {
      const logoProvided = typeof body?.resources?.logo === 'string';
      return { ok: true, json: async () => ({ artifacts: [{ id: 'design', content: { name: 'Report', pages: [] } }],
        metadata: { images: [
          { key: 'header', elementId: 'e1', status: 'embedded' },
          { key: 'logo', elementId: 'e2', status: logoProvided ? 'provided' : 'missing', providedBy: logoProvided ? 'logo' : null },
          { key: 'footer', elementId: 'e3', status: 'external', reference: 'C:\\Reports\\footer.png' },
        ] },
        diagnostics: [{ code: 'RDL001', severity: 'Warning', message: 'Chart replaced by image' }],
        summary: { convertedCount: 5, warningCount: 1, errorCount: 0, totalDiagnostics: 1 } }) } as Response;
    }
    return { ok: true, json: async () => ({ artifacts: [{ id: 'pvad-csharp', mediaType: 'text/x-csharp', fileExtension: '.cs', content: '// PVAD\nusing PVAD.Pdf;' }],
      diagnostics: [{ code: 'IT001', severity: 'Warning', message: 'Font fallback', line: 3, endLine: 4 },
        { code: 'IT002', severity: 'Error', message: 'Unsupported call', line: 2, endLine: 2 },
        { code: 'IT000', severity: 'Info', message: 'Review the package version' }],
      summary: { convertedCount: 42, warningCount: 1, errorCount: 1, totalDiagnostics: 2 } }) } as Response;
  }) as unknown as typeof fetch;
  return calls;
}

const renderPage = (who: DesignerUser, mode: 'code' | 'designer', entry = '/') => render(
  <MemoryRouter initialEntries={[entry]}>
    <DesignerAuthContextProvider user={who}>
      <MigrationsPage mode={mode} codeKind={mode === 'code' ? 'pdf' : undefined} />
    </DesignerAuthContextProvider>
  </MemoryRouter>,
);

describe('Migration workspace', () => {
  it('offers only approved frameworks and converts with preview in one step', async () => {
    const calls = mockServer();
    renderPage(pdfUser, 'code');

    const select = await screen.findByRole('combobox', { name: 'workbench.source' }) as HTMLSelectElement;
    await waitFor(() => expect(Array.from(select.options).map(option => option.value)).toEqual(['itext7']));
    expect(screen.getByText('workbench.emptyTitle')).toBeInTheDocument();
    expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('workbench.steps.source');

    fireEvent.change(screen.getAllByTestId('source-or-output')[0], { target: { value: 'using iText.Kernel.Pdf;' } });
    expect(screen.queryByText('workbench.emptyTitle')).toBeNull();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /^convert/ })); });

    await waitFor(() => expect(calls.some(call => call.url.endsWith('/pdf/code/itext7/preview'))).toBe(true));
    expect(calls.some(call => call.url.endsWith('/pdf/code/itext7/convert'))).toBe(true);
    expect(await screen.findByTitle('preview.pdfHeader')).toHaveAttribute('src', 'blob:preview');
    expect(screen.getByRole('status')).toHaveTextContent('workbench.statusCurrent');
    const summary = screen.getByLabelText('summary.label');
    expect(within(summary).getByText('42')).toBeInTheDocument();
    expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('workbench.steps.review');
    expect(screen.getByRole('tab', { name: /workbench.diagnostics/ })).toHaveTextContent('3');

    // Findings carry source lines: they are marked in the editor and a click jumps to them.
    const markers = editorCalls.filter(([kind]) => kind === 'decorations').at(-1)![1] as Array<{ range: { startLineNumber: number; endLineNumber: number }; options: { linesDecorationsClassName: string } }>;
    expect(markers.map(item => [item.range.startLineNumber, item.range.endLineNumber, item.options.linesDecorationsClassName]))
      .toEqual([[3, 4, 'mgr-finding-bar mgr-finding-bar-warning'], [2, 2, 'mgr-finding-bar mgr-finding-bar-error']]);
    fireEvent.click(screen.getByRole('tab', { name: /workbench.diagnostics/ }));
    const findings = screen.getAllByRole('listitem').filter(item => item.classList.contains('mgr-diag-item'));
    expect(findings.map(item => item.querySelector('.mgr-diag-code')?.textContent)).toEqual(['IT000', 'IT002', 'IT001']);
    expect(within(findings[0]).queryByRole('button')).toBeNull();
    fireEvent.click(within(findings[2]).getByRole('button', { name: /findings.showLine/ }));
    expect(editorCalls.filter(([kind]) => kind === 'reveal').at(-1)![1]).toEqual([3, 4]);
    expect(findings[2]).toHaveClass('is-focused');

    fireEvent.click(screen.getByRole('tab', { name: 'workbench.compare' }));
    expect(screen.getByTestId('compare')).toHaveTextContent('=>// PVAD');

    fireEvent.change(screen.getAllByTestId('source-or-output')[0], { target: { value: 'using iText; // edited' } });
    expect(screen.getByRole('status')).toHaveTextContent('workbench.statusStale');
    fireEvent.click(screen.getByRole('tab', { name: /workbench.diagnostics/ }));
    expect(screen.getByText('findings.stale')).toBeInTheDocument();
    for (const button of screen.getAllByRole('button', { name: /findings.showLine/ })) expect(button).toBeDisabled();
    expect(editorCalls.at(-1)?.[0]).toBe('clear');
    expect(screen.getByRole('button', { name: /workbench.convertAgain/ })).toBeEnabled();
  });

  it('loads a source handed over from the overview and records the migration in the history', async () => {
    mockServer();
    localStorage.clear();
    setDocumentHandoffOwner(pdfUser.id, pdfUser.activeOrganizationId);
    handOverMigrationSource({ provider: 'itext7', fileName: 'Invoice.cs', text: 'using iText.Kernel.Pdf;\nvar x = 1;' });
    renderPage(pdfUser, 'code', '/pdf/migrations/code?provider=itext7');

    expect(await screen.findByText(/Invoice.cs/)).toBeInTheDocument();
    expect(screen.getAllByTestId('source-or-output')[0]).toHaveValue('using iText.Kernel.Pdf;\nvar x = 1;');
    expect(readDocumentHandoff(documentHandoffKeys.migrationSource)).toBeNull();

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /^convert/ })); });
    await waitFor(() => expect(readMigrationHistory(pdfUser.id, pdfUser.activeOrganizationId)).toHaveLength(1));
    expect(readMigrationHistory(pdfUser.id, pdfUser.activeOrganizationId)[0]).toMatchObject({
      capability: 'migration.pdf.code', provider: 'itext7', providerName: 'iText 7', fileName: 'Invoice.cs',
      lines: 2, converted: 42, review: 1, missing: 1, source: 'using iText.Kernel.Pdf;\nvar x = 1;',
    });
  });

  it('lists the report images after converting and embeds an uploaded image by converting again', async () => {
    const calls = mockServer();
    renderPage(reportUser, 'designer');
    const select = await screen.findByRole('combobox', { name: 'workbench.source' }) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe('rdl'));
    fireEvent.change(screen.getAllByTestId('source-or-output')[0], { target: { value: '<Report/>' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /^convert/ })); });

    const list = await screen.findByRole('list', { name: 'images.label' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows.map(row => row.className)).toEqual(['is-embedded', 'is-missing', 'is-external']);
    expect(screen.getByText('images.missingCount:2')).toBeInTheDocument();
    expect(within(screen.getByLabelText('summary.label')).getByText('images.summaryMissing:2')).toBeInTheDocument();
    expect(within(rows[0]).queryByLabelText(/images.uploadFor/)).toBeNull();

    const file = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'logo.png', { type: 'image/png' });
    await act(async () => { fireEvent.change(within(rows[1]).getByLabelText('images.uploadFor'), { target: { files: [file] } }); });

    await waitFor(() => expect(calls.filter(call => call.url.includes('/report/designer/rdl/convert'))).toHaveLength(2));
    const second = calls.filter(call => call.url.includes('/report/designer/rdl/convert'))[1];
    expect(second.body.resources).toEqual({ logo: 'iVBORw==' });
    await waitFor(() => expect(within(screen.getByRole('list', { name: 'images.label' })).getAllByRole('listitem')[1]).toHaveClass('is-provided'));
    expect(screen.getByText('images.provided')).toBeInTheDocument();
    expect(screen.getByText('images.missingCount:1')).toBeInTheDocument();
  });

  it('sends report resources from the list instead of a JSON field', async () => {
    const calls = mockServer();
    renderPage(reportUser, 'designer');
    const select = await screen.findByRole('combobox', { name: 'workbench.source' }) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe('rdl'));
    expect(screen.queryByPlaceholderText(/ImageSource": "/)).toBeNull();

    fireEvent.change(screen.getAllByTestId('source-or-output')[0], { target: { value: '<Report/>' } });
    fireEvent.click(screen.getByRole('button', { name: /resources.addResource/ }));
    fireEvent.change(screen.getByLabelText('resources.key'), { target: { value: 'logo.ImageSource' } });
    const file = new File([new Uint8Array([1, 2, 3])], 'logo.png', { type: 'image/png' });
    await act(async () => { fireEvent.change(screen.getByLabelText('resources.chooseFileFor'), { target: { files: [file] } }); });
    expect(await screen.findByText('logo.png')).toBeInTheDocument();

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /^convert/ })); });
    await waitFor(() => expect(calls.some(call => call.url.endsWith('/render-design'))).toBe(true));
    const convert = calls.find(call => call.url.includes('/report/designer/rdl/convert'))!;
    expect(convert.body.resources).toEqual({ 'logo.ImageSource': 'AQID' });
    expect(screen.getByRole('button', { name: /openInDesigner/ })).toBeEnabled();
  });
});
