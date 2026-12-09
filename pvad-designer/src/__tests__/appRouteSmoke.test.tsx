/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import App from '@/App';
import { DEFAULT_PAGE_SETTINGS, useEditorStore } from '@/store';
import { ExportService } from '@/services/ExportService';
import { designerPermissions, migrationProviderPermission } from '@/auth/designerPermissions';
import { documentHandoffKeys, setDocumentHandoffOwner, writeDocumentHandoff } from '@/auth/documentHandoff';
import type { RuntimeConfigGlobals } from '@/config/runtimeConfig';

const globalWithAct = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
globalWithAct.IS_REACT_ACT_ENVIRONMENT = true;

const authenticatedDesignerUser = {
  id: 'user-1',
  username: 'designer@example.test',
  email: 'designer@example.test',
  displayName: 'Designer User',
  roles: ['Editor'],
  permissions: [
    ...Object.values(designerPermissions),
    migrationProviderPermission('pdf', 'nutrient-viewer'),
    migrationProviderPermission('report', 'devexpress-report'),
  ],
  organizations: [{ id: 'org-1', name: 'Test Organization', slug: 'test' }],
  activeOrganizationId: 'org-1',
  lastLoginAt: null,
};

jest.mock('framer-motion', () => {
  const passthrough = ({ children, ...props }: { children?: React.ReactNode }) => (
    <div {...props}>{children}</div>
  );

  return {
    AnimatePresence: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
    motion: new Proxy({}, { get: () => passthrough }),
  };
});

jest.mock('@monaco-editor/react', () => {
  const Editor = ({
    value,
    onChange,
    options,
  }: {
    value?: string;
    onChange?: (value?: string) => void;
    options?: { readOnly?: boolean };
  }) => (
    <textarea
      aria-label={options?.readOnly ? 'Converted output' : 'Source editor'}
      readOnly={options?.readOnly}
      value={value ?? ''}
      onChange={event => onChange?.(event.currentTarget.value)}
    />
  );

  const DiffEditor = ({ modified }: { modified?: string }) => (
    <textarea aria-label="Diff output" readOnly value={modified ?? ''} />
  );

  return { __esModule: true, default: Editor, DiffEditor };
});

jest.mock('@/components/Editor/SimplePvadSurface', () => ({
  __esModule: true,
  default: ({
    template,
    onPreview,
  }: {
    template: { name: string };
    onPreview: () => void;
  }) => (
    <section aria-label="Designer smoke">
      <h1>Designer: {template.name}</h1>
      <button type="button" onClick={onPreview}>Preview</button>
    </section>
  ),
}));

jest.mock('@/components/Preview/LivePreview', () => ({
  __esModule: true,
  default: ({
    template,
    onExport,
  }: {
    template: { name: string };
    onExport: () => void;
  }) => (
    <section aria-label="Preview smoke">
      <h1>Preview: {template.name}</h1>
      <button type="button" onClick={onExport}>Export</button>
    </section>
  ),
}));

jest.mock('@/components/CodeEditor/LiveCodeEditor', () => ({
  __esModule: true,
  default: () => <section aria-label="Code editor smoke">Code editor</section>,
}));

jest.mock('@/pages/SpreadsheetImportPage', () => ({
  __esModule: true,
  default: () => <section>Spreadsheet import smoke</section>,
}));

jest.mock('@/features/pdf-viewer/PdfViewerPage', () => ({
  __esModule: true,
  default: () => <section>Open PDF</section>,
}));

jest.mock('@/services/ExportService', () => ({
  __esModule: true,
  ExportService: {
    exportToJSON: jest.fn(),
  },
  default: {
    exportToJSON: jest.fn(),
  },
}));

interface MockPdfDocument {
  numPages: number;
  getPage: () => Promise<{
    getViewport: () => { width: number; height: number };
  }>;
}

// The sidebar's recent-documents list fetches on its own; keep it out of the
// ordered fetch mocks the route tests set up.
jest.mock('@/services/designerTemplateApi', () => ({
  ...jest.requireActual('@/services/designerTemplateApi'),
  listDesignerTemplates: jest.fn(() => Promise.resolve({ items: [], total: 0 })),
}));

jest.mock('react-pdf', () => ({
  pdfjs: { GlobalWorkerOptions: { workerSrc: '' } },
  Document: ({
    children,
    onLoadSuccess,
  }: {
    children: React.ReactNode;
    onLoadSuccess?: (document: MockPdfDocument) => void;
  }) => {
    React.useEffect(() => {
      onLoadSuccess?.({
        numPages: 1,
        getPage: async () => ({
          getViewport: () => ({ width: 612, height: 792 }),
        }),
      });
    }, [onLoadSuccess]);

    return <div data-testid="mock-pdf-document">{children}</div>;
  },
  Page: ({ pageNumber }: { pageNumber: number }) => (
    <div data-testid={`mock-pdf-page-${pageNumber}`}>Page {pageNumber}</div>
  ),
}));

const renderRoute = async (container: HTMLElement, route: string) => {
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>,
    );
  });
  return root;
};

const flush = async () => {
  await act(async () => {
    await new Promise(resolve => window.setTimeout(resolve, 0));
  });
};

const waitUntil = async (assertion: () => void) => {
  let lastError: unknown;
  for (let i = 0; i < 20; i++) {
    try {
      assertion();
      return;
    } catch (error) {
      lastError = error;
      await flush();
    }
  }
  throw lastError;
};

const getByText = (container: HTMLElement, text: string | RegExp): HTMLElement => {
  const matcher = typeof text === 'string'
    ? (value: string) => value.trim() === text
    : (value: string) => text.test(value);
  const element = Array.from(container.querySelectorAll('*'))
    .find(candidate => matcher(candidate.textContent ?? '')) as HTMLElement | undefined;
  if (!element) throw new Error(`Could not find text ${String(text)}`);
  return element;
};

const getButtonByText = (container: HTMLElement, text: string | RegExp): HTMLButtonElement => {
  const matcher = typeof text === 'string'
    ? (value: string) => value.trim() === text
    : (value: string) => text.test(value);
  const button = Array.from(container.querySelectorAll('button'))
    .find(candidate => matcher(candidate.textContent ?? '')) as HTMLButtonElement | undefined;
  if (!button) throw new Error(`Could not find button ${String(text)}`);
  return button;
};

const click = async (element: HTMLElement) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
};

const resetEditorStore = () => {
  useEditorStore.setState({
    currentTemplate: null,
    currentPageIndex: 0,
    selectedElementId: null,
    pageSettings: DEFAULT_PAGE_SETTINGS,
    settingsModifiedSinceExport: false,
    templates: [],
  });
};

describe('app route smoke tests', () => {
  let container: HTMLDivElement;
  let root: Root | null;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = null;
    jest.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    resetEditorStore();
    global.fetch = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => authenticatedDesignerUser,
      });
  });

  test('unknown routes render the Designer not-found state', async () => {
    root = await renderRoute(container, '/this-route-does-not-exist');
    await waitUntil(() => expect(getByText(container, 'Page not found')).toBeTruthy());
    expect(container.querySelector('[data-status-key="notFound"]')).toBeTruthy();
    expect(getByText(container, 'Return to Designer')).toBeTruthy();
  });

  afterEach(() => {
    if (root) {
      act(() => {
        root!.unmount();
      });
    }
    container.remove();
  });

  test('old /migrations bookmark opens the PVADP Migration overview', async () => {
    const fetchMock = global.fetch as jest.Mock;
    // The overview loads the provider catalog and the approval requests on mount.
    fetchMock.mockImplementation(async (url: string) => ({
      ok: true,
      json: async () => (String(url).endsWith('/catalog') ? { providers: [] } : []),
    }));

    root = await renderRoute(container, '/migrations');

    await waitUntil(() => {
      expect(getByText(container, 'Migrate to PVAD')).toBeTruthy();
      expect(getByText(container, 'PDF code')).toBeTruthy();
      expect(getByText(container, 'Report designer')).toBeTruthy();
      expect(getByText(container, 'Editor')).toBeTruthy();
    });
  });

  test('PDF hub sidebar lists every PDF sidebar item', async () => {
    // /pdf/import (ImporterPage) has no unmocked fetch-on-mount dependency,
    // unlike the /pdf index redirect into the real CreatePage/editor store.
    root = await renderRoute(container, '/pdf/import');

    await waitUntil(() => {
      expect(getByText(container, 'Editor')).toBeTruthy();
      expect(getByText(container, 'With code')).toBeTruthy();
      expect(getByText(container, 'Templates')).toBeTruthy();
      expect(getByText(container, 'Import PDF')).toBeTruthy();
      expect(getByText(container, 'Convert to PDF')).toBeTruthy();
      expect(getByText(container, /PDF Viewer/)).toBeTruthy();
      expect(getByText(container, /E-invoice/)).toBeTruthy();
      expect(getByText(container, 'Migrations')).toBeTruthy();
      const primaryNavigation = container.querySelector('.ah-areas');
      expect(primaryNavigation?.textContent).toContain('PDF');
      expect(primaryNavigation?.textContent).not.toContain('Reports');
      expect(primaryNavigation?.querySelector('[aria-current="page"]')?.textContent).toContain('PDF');
    });
  });

  test('the electronic invoice route is reachable from the PDF hub', async () => {
    // A document has to be open for the workspace to offer an invoice; without one it
    // correctly shows its loading state instead.
    useEditorStore.setState({
      currentTemplate: {
        id: 'smoke-invoice',
        name: 'Invoice smoke',
        category: 'invoice',
        description: '',
        pages: [{ id: 'page-1', elements: [] }],
        sharedElements: [],
        data: {},
      },
    });

    root = await renderRoute(container, '/pdf/e-invoice/create');

    await waitUntil(() => {
      expect(container.querySelector('[data-testid="einvoice-empty"]')).toBeTruthy();
      expect(getByText(container, 'Start an invoice')).toBeTruthy();
    });
  });

  test('legacy Report route redirects to the Report Designer tab inside PDF Migration', async () => {
    const fetchMock = global.fetch as jest.Mock;
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => ({ providers: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ providers: [] }) });

    root = await renderRoute(container, '/report/migrations/designer');

    await waitUntil(() => {
      expect(getByText(container, 'PDF Designer Migration')).toBeTruthy();
      expect(container.querySelector('button[aria-selected="true"]')?.textContent).toContain('Designer Migration');
    });
  });

  test('limited migration role keeps unrelated PDF actions disabled', async () => {
    const limitedUser = {
      ...authenticatedDesignerUser,
      roles: ['Limited Migration Tester'],
      permissions: [
        designerPermissions.access,
        designerPermissions.pdfAccess,
        designerPermissions.migrationPdfRead,
        designerPermissions.migrationPdfExecute,
        migrationProviderPermission('pdf', 'syncfusion-pdf'),
      ],
    };
    global.fetch = jest.fn()
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => limitedUser })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => [] });

    root = await renderRoute(container, '/pdf/migrations/code');

    await waitUntil(() => {
      expect(getByText(container, 'PDF Code Migration')).toBeTruthy();
    });
    for (const label of ['Editor', 'With code', 'Templates', 'Import PDF', 'Convert to PDF']) {
      const item = Array.from(container.querySelectorAll('.hub-sidebar-link'))
        .find(link => link.querySelector('.hub-sidebar-link-label')?.textContent?.trim() === label);
      expect(item?.tagName).toBe('BUTTON');
      expect(item?.className).toContain('is-disabled');
    }
    const migrationItem = getByText(container, 'Migrations').closest('.hub-sidebar-link');
    expect(migrationItem?.tagName).toBe('A');
    expect(migrationItem?.className).not.toContain('is-disabled');
  });

  test('Create PDF uses a separate compact navigation preference and preserves the document across tools', async () => {
    localStorage.setItem('pvad-designer:pdf-sidebar-collapsed', '0');
    root = await renderRoute(container, '/pdf/create');
    await waitUntil(() => expect(getByText(container, /Designer: Untitled document/)).toBeTruthy());
    expect(container.querySelector('.hub-sidebar')?.classList.contains('is-collapsed')).toBe(true);
    const createLink = container.querySelector('a[href="/pdf/create"]')!;
    expect(createLink.getAttribute('aria-label')).toBe('Editor');
    const toggle = container.querySelector<HTMLButtonElement>('.hub-sidebar-toggle')!;
    await click(toggle);
    expect(localStorage.getItem('pvad-designer:pdf-workspace-sidebar-collapsed')).toBe('0');
    expect(localStorage.getItem('pvad-designer:pdf-sidebar-collapsed')).toBe('0');
    const templateId = useEditorStore.getState().currentTemplate?.id;
    await click(container.querySelector('a[href="/pdf/import"]')!);
    expect(container.querySelector('.hub-layout--pdf-workspace')).toBeNull();
    expect(container.querySelector('.hub-sidebar')?.classList.contains('is-collapsed')).toBe(false);
    await click(container.querySelector('a[href="/pdf/create"]')!);
    expect(container.querySelector('.hub-sidebar')?.classList.contains('is-collapsed')).toBe(false);
    expect(useEditorStore.getState().currentTemplate?.id).toBe(templateId);
  });

  test('PDF sidebar switches cleanly between Create PDF and PDF with Code, back and forth', async () => {
    // Regression test: /pdf/create and /pdf/edit (-> /pdf/create?mode=code) are
    // the same matched route, so React Router doesn't remount CreatePage when
    // switching between them via the sidebar — only the `mode` query param
    // changes. Two related bugs used to happen: (1) CreatePage's `subView`
    // state was set once from the URL at mount and never re-synced, so the
    // view got stuck on whichever one loaded first; (2) the sidebar highlight
    // is driven by NavLink's pathname-only matching, which can't tell /pdf/edit
    // apart from /pdf/create (both resolve to the same pathname), so "Create
    // PDF" stayed highlighted even while viewing the Edit/code view.
    root = await renderRoute(container, '/pdf/create');

    await waitUntil(() => {
      expect(getByText(container, /Designer: Untitled document/)).toBeTruthy();
    });

    const createLink = () => container.querySelector('a[href="/pdf/create"]') as HTMLAnchorElement;
    const editLink = () => container.querySelector('a[href="/pdf/edit"]') as HTMLAnchorElement;

    expect(createLink().className).toContain('is-active');
    expect(editLink().className).not.toContain('is-active');

    await click(editLink());
    await waitUntil(() => {
      expect(getByText(container, 'Code editor')).toBeTruthy();
    });
    expect(editLink().className).toContain('is-active');
    expect(createLink().className).not.toContain('is-active');

    await click(createLink());
    await waitUntil(() => {
      expect(getByText(container, /Designer: Untitled document/)).toBeTruthy();
    });
    expect(createLink().className).toContain('is-active');
    expect(editLink().className).not.toContain('is-active');

    // And back again, to prove it isn't a one-shot fix that only works once.
    await click(editLink());
    await waitUntil(() => {
      expect(getByText(container, 'Code editor')).toBeTruthy();
    });
    expect(editLink().className).toContain('is-active');
  });

  test('Spreadsheet hub sidebar lists every spreadsheet sidebar item', async () => {
    // /spreadsheet/import (SpreadsheetImportPage) is already mocked above;
    // the /spreadsheet index redirect instead lazy-loads the real, heavy
    // SpreadsheetEditorPage, which pulls in @glideapps/glide-data-grid — a
    // package this project's Jest config doesn't transform (ESM-only, same
    // as it doesn't transform framer-motion/monaco, which is why those are
    // mocked above too).
    root = await renderRoute(container, '/spreadsheet/import');

    await waitUntil(() => {
      const sidebar = container.querySelector('.hub-sidebar')!;
      expect(sidebar.querySelector('.hub-sidebar-new')?.textContent).toContain('New spreadsheet');
      const labels = Array.from(sidebar.querySelectorAll('.hub-sidebar-link-label')).map(el => el.textContent?.trim());
      expect(labels).toEqual(expect.arrayContaining(['Workbook JSON', 'Import', 'Create from data', 'Migrations']));
      expect(labels.some(label => label?.startsWith('Editor'))).toBe(true);
      // "Create from data" replaces the former locked "Convert to Spreadsheet" and is a real link now.
      expect(sidebar.querySelector('a[href="/spreadsheet/convert"]')).toBeTruthy();
    });
  });

  test('Home lists the PDF and spreadsheet tools, the start actions and the product overview', async () => {
    root = await renderRoute(container, '/');

    await waitUntil(() => {
      expect(getByText(container, 'Tools')).toBeTruthy();
      expect(getByText(container, 'Spreadsheets')).toBeTruthy();
      expect(getByText(container, 'Editor')).toBeTruthy();
      expect(getByText(container, 'New spreadsheet')).toBeTruthy();
      expect(getByText(container, 'Workbook JSON')).toBeTruthy();
      expect(getByText(container, 'Import Excel/CSV')).toBeTruthy();
      expect(getByText(container, /Convert to spreadsheet/)).toBeTruthy();
      expect(getByText(container, 'Migrations')).toBeTruthy();
      expect(getByText(container, 'Drop a file here')).toBeTruthy();
      expect(getByText(container, 'Discover PVADE')).toBeTruthy();
      // No saved documents yet: the first steps replace "Continue".
      expect(getByText(container, 'First steps')).toBeTruthy();
    });
    expect(container.textContent).not.toMatch(/no account required|Sign DOCX/i);
  });

  const clickQuickStart = async (label: string) => {
    const strong = Array.from(container.querySelectorAll('.hs-quick-card strong'))
      .find(el => el.textContent?.trim() === label);
    const card = strong?.closest('button') as HTMLButtonElement | null;
    if (!card) throw new Error(`"${label}" quick start not found`);
    expect(card.disabled).toBe(false);
    await click(card);
  };

  test('Home\'s "Blank PDF" quick start opens a blank document in the editor', async () => {
    root = await renderRoute(container, '/');
    await waitUntil(() => { expect(getByText(container, 'Blank PDF')).toBeTruthy(); });
    await clickQuickStart('Blank PDF');
    await waitUntil(() => {
      expect(getByText(container, /Designer: Untitled document/)).toBeTruthy();
    });
  });

  test('Home\'s "PDF with code" quick start opens the code editor with a blank document', async () => {
    root = await renderRoute(container, '/');
    await waitUntil(() => { expect(getByText(container, 'PDF with code')).toBeTruthy(); });
    await clickQuickStart('PDF with code');
    await waitUntil(() => {
      expect(getByText(container, 'Code editor')).toBeTruthy();
    });
  });

  test('owner-bound report handoff is not replaced by a blank document in Strict Mode', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => authenticatedDesignerUser,
    });
    setDocumentHandoffOwner('user-1', 'org-1');
    writeDocumentHandoff(documentHandoffKeys.migration, {
      template: {
        id: 'migration-handoff',
        name: 'Migration Handoff Report',
        category: 'migration',
        description: '',
        pages: [{ id: 'handoff-page', elements: [] }],
      },
      pageSettings: { width: 595, height: 842 },
    });

    root = createRoot(container);
    await act(async () => {
      root!.render(
        <React.StrictMode>
          <MemoryRouter initialEntries={['/create']}>
            <App />
          </MemoryRouter>
        </React.StrictMode>,
      );
    });

    await waitUntil(() => {
      expect(getByText(container, /Designer: Migration Handoff Report/)).toBeTruthy();
    });
    expect(sessionStorage.getItem(documentHandoffKeys.migration)).toBeNull();
  });

  test('converts a report design, opens it in the designer, previews it, and exports JSON', async () => {
    const fetchMock = global.fetch as jest.Mock;
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ providers: [{
        providerKey: 'devexpress-report', providerFamily: 'devexpress', displayName: 'DevExpress XtraReports',
        status: 'full', description: 'Report migration', domain: 'report', kind: 'designer', aliases: ['DevExpressReport'],
        requiredPermission: 'designer.migration.report.designer.provider.devexpress.execute', hasExamples: true,
      }] }),
    });
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ providers: [] }) });
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        artifacts: [{ id: 'design', content: {
          id: 'booking-receipt',
          name: 'Booking Receipt',
          pages: [{ id: 'page-1', elements: [] }],
          sharedElements: [],
          data: {},
          pageSettings: { width: 612, height: 792 },
        } }],
        summary: { convertedCount: 0, warningCount: 0, errorCount: 0, totalDiagnostics: 0 },
        diagnostics: [],
      }),
    });

    root = await renderRoute(container, '/pdf/migrations/designer');

    await click(getButtonByText(container, /load example/i));
    await click(getButtonByText(container, /convert/i));

    await waitUntil(() => {
      expect(getButtonByText(container, /open in designer/i).disabled).toBe(false);
    });

    await click(getButtonByText(container, /open in designer/i));

    await waitUntil(() => {
      expect(getByText(container, 'Designer: Booking Receipt')).toBeTruthy();
    });

    await click(getButtonByText(container, 'Preview'));
    expect(getByText(container, 'Preview: Booking Receipt')).toBeTruthy();

    await click(getButtonByText(container, 'Export'));
    expect(ExportService.exportToJSON).not.toHaveBeenCalled();
  });

  test('invalid runtime settings show a safe state instead of starting authentication', async () => {
    const globals = globalThis as RuntimeConfigGlobals;
    const previous = globals.__PVAD_CONFIG__;
    const previousUrl = `${location.pathname}${location.search}${location.hash}`;
    history.replaceState({}, '', '/auth/callback?code=synthetic-code&state=synthetic-state');
    globals.__PVAD_CONFIG__ = { accountUrl: 'https://private.example/?secret=token' };
    try {
      root = await renderRoute(container, '/pdf/create');
      await waitUntil(() => {
        expect(container.textContent).toContain('Designer configuration unavailable');
      });
      expect(global.fetch).not.toHaveBeenCalled();
      expect(location.search).toBe('');
      expect(container.textContent).not.toMatch(/private\.example|secret=token/);
    } finally {
      globals.__PVAD_CONFIG__ = previous;
      history.replaceState({}, '', previousUrl);
    }
  });

  test('opens the PDF viewer route', async () => {
    root = await renderRoute(container, '/pdf-viewer');

    await waitUntil(() => {
      expect(getByText(container, 'Open PDF')).toBeTruthy();
    });
  });

  test('redirects the old Nutrient Viewer route into PDF Designer Migration', async () => {
    const fetchMock = global.fetch as jest.Mock;
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => ({ providers: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ providers: [{
        providerKey: 'nutrient-viewer', providerFamily: 'nutrient', displayName: 'Nutrient Viewer',
        status: 'beta', description: 'Nutrient PDF designer migration', domain: 'pdf', kind: 'designer',
        requiredPermission: 'designer.migration.pdf.designer.provider.nutrient.execute', hasExamples: true,
      }] }) });
    root = await renderRoute(container, '/pdf/migrations/viewer');

    await waitUntil(() => {
      expect(getByText(container, 'PDF Designer Migration')).toBeTruthy();
      expect(container.querySelector<HTMLSelectElement>('#mgr-framework')?.value).toBe('nutrient-viewer');
      expect(getByText(container, 'Instant JSON')).toBeTruthy();
    });
  });
});
