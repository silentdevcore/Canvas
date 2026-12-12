/** @jest-environment jsdom */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { DesignerAuthContextProvider } from '@/auth/DesignerAuthGate';
import type { DesignerUser } from '@/auth/designerAuth';
import { canonicalMigrationProviderPermission, migrationKindPermission } from '@/auth/designerPermissions';
import { documentHandoffKeys, readDocumentHandoff, setDocumentHandoffOwner } from '@/auth/documentHandoff';
import { clearDesignerTenantState } from '@/auth/designerTenantState';
import { detectMigrationSource } from '@/features/migrations/detectSource';
import {
  MIGRATION_HISTORY_LIMIT, readMigrationHistory, recordMigrationHistory,
} from '@/features/migrations/migrationHistory';
import type { MigrationSourceHandoff } from '@/features/migrations/sourceHandoff';
import MigrationDropZone from '@/components/Migrations/MigrationDropZone';
import MigrationHistoryList from '@/components/Migrations/MigrationHistoryList';
import type { MigrationApprovalsState } from '@/hooks/useMigrationApprovals';
import type { MigrationCatalogProvider } from '@/hooks/useMigrationCatalog';

jest.mock('react-i18next', () => {
  const translation = {
    t: (key: string, options?: Record<string, unknown>) => {
      if (!options) return key;
      const values = Object.entries(options).filter(([name]) => name !== 'date').map(([, value]) => String(value));
      return values.length ? `${key}:${values.join('|')}` : key;
    },
    i18n: { language: 'en' },
  };
  return { useTranslation: () => translation };
});
jest.mock('@/native/nativeProjectLaunch', () => ({ clearNativeProjects: jest.fn() }));

if (!Blob.prototype.arrayBuffer) {
  Blob.prototype.arrayBuffer = function arrayBuffer(this: Blob) {
    return new Promise<ArrayBuffer>(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.readAsArrayBuffer(this);
    });
  };
}

const csharp = { id: 'csharp', fileExtensions: ['.cs'] };
const providers: MigrationCatalogProvider[] = [
  { providerKey: 'itext7', providerFamily: 'itext7', displayName: 'iText 7', domain: 'pdf', kind: 'code', inputs: [csharp],
    requiredPermission: canonicalMigrationProviderPermission('pdf', 'code', 'itext7') },
  { providerKey: 'aspose-pdf', providerFamily: 'aspose', displayName: 'Aspose.PDF', domain: 'pdf', kind: 'code', inputs: [csharp],
    requiredPermission: canonicalMigrationProviderPermission('pdf', 'code', 'aspose') },
  { providerKey: 'pdftools', providerFamily: 'pdftools', displayName: 'Pdftools SDK', domain: 'pdf', kind: 'code', inputs: [csharp] },
  { providerKey: 'pdftools-toolbox', providerFamily: 'pdftools-toolbox', displayName: 'Pdftools Toolbox', domain: 'pdf', kind: 'code', inputs: [csharp] },
  { providerKey: 'closedxml', providerFamily: 'closedxml', displayName: 'ClosedXML', domain: 'spreadsheet', kind: 'code', inputs: [csharp] },
  { providerKey: 'rdl', providerFamily: 'rdl', displayName: 'RDL / SSRS', domain: 'report', kind: 'designer',
    inputs: [{ id: 'report', fileExtensions: ['.rdl', '.rdlc'] }] },
  { providerKey: 'activereports-js', providerFamily: 'activereports-js', displayName: 'ActiveReports JS', domain: 'report', kind: 'designer',
    inputs: [{ id: 'report', fileExtensions: ['.json'] }] },
  { providerKey: 'nutrient-viewer', providerFamily: 'nutrient', displayName: 'Nutrient Viewer', domain: 'pdf', kind: 'designer',
    inputs: [{ id: 'instantJson', fileExtensions: ['.json'] }, { id: 'pdf', fileExtensions: ['.pdf'] }] },
];

const user: DesignerUser = {
  id: 'user-1', username: 'u', email: 'u@example.test', displayName: 'U', roles: [],
  permissions: [migrationKindPermission('pdf', 'code', 'execute'),
    canonicalMigrationProviderPermission('pdf', 'code', 'itext7'), canonicalMigrationProviderPermission('pdf', 'code', 'aspose')],
  accountCapabilities: ['migration.pdf.code', 'migration.pdf.code.provider.itext7'],
  organizations: [], activeOrganizationId: 'org-1', lastLoginAt: null,
};

const approvalsState = (overrides: Partial<MigrationApprovalsState> = {}): MigrationApprovalsState => ({
  approvals: [], loading: false, error: null, busyKey: null, forArea: () => [],
  request: jest.fn(async () => true), cancel: jest.fn(async () => true), ...overrides,
});

const Location = () => { const location = useLocation(); return <output data-testid="location">{location.pathname + location.search}</output>; };

const renderWithRouter = (element: React.ReactElement) => render(
  <DesignerAuthContextProvider user={user}>
    <MemoryRouter initialEntries={['/pdf/migrations']}>
      <Routes><Route path="*" element={<>{element}<Location /></>} /></Routes>
    </MemoryRouter>
  </DesignerAuthContextProvider>,
);

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  setDocumentHandoffOwner('user-1', 'org-1');
});

describe('source detection', () => {
  it.each([
    ['Invoice.cs', 'using iText.Kernel.Pdf;\nusing iText.Layout;', ['itext7'], 'namespace'],
    ['Report.cs', 'using PdfTools.Toolbox.Pdf;', ['pdftools-toolbox'], 'namespace'],
    ['Report.cs', 'using PdfTools;\nusing PdfTools.Signature;', ['pdftools'], 'namespace'],
    ['Sheet.cs', 'using ClosedXML.Excel;', ['closedxml'], 'namespace'],
    ['Sales.rdl', '<Report xmlns="http://schemas.microsoft.com/sqlserver/reporting"/>', ['rdl'], 'extension'],
    ['viewer.json', '{ "format": "https://pspdfkit.com/instant-json/v1", "annotations": [] }', ['nutrient-viewer'], 'content'],
    ['report.json', '{ "Name": "Invoice", "ReportSections": [] }', ['activereports-js'], 'content'],
    ['Unknown.cs', 'class Program {}', ['itext7', 'aspose-pdf', 'pdftools', 'pdftools-toolbox', 'closedxml'], 'extension'],
    [null, 'Hello world', [], 'none'],
  ])('%s is recognized', (fileName, text, expected, reason) => {
    const result = detectMigrationSource(fileName, text, providers);
    expect(result.candidates.map(item => item.providerKey)).toEqual(expected);
    expect(result.reason).toBe(reason);
  });
});

describe('migration history', () => {
  const entry = (n: number) => ({ capability: 'migration.pdf.code', provider: 'itext7', providerName: 'iText 7', fileName: `f${n}.cs`,
    lines: 3, converted: n, review: 0, missing: 0, source: `// ${n}` });

  it('keeps the newest entries per user and organization, replaces repeats and drops large sources', () => {
    for (let n = 0; n < MIGRATION_HISTORY_LIMIT + 2; n++) recordMigrationHistory('user-1', 'org-1', entry(n));
    expect(readMigrationHistory('user-1', 'org-1').map(item => item.fileName)[0]).toBe(`f${MIGRATION_HISTORY_LIMIT + 1}.cs`);
    expect(readMigrationHistory('user-1', 'org-1')).toHaveLength(MIGRATION_HISTORY_LIMIT);
    expect(readMigrationHistory('user-1', 'org-2')).toEqual([]);
    recordMigrationHistory('user-1', 'org-1', entry(MIGRATION_HISTORY_LIMIT + 1));
    expect(readMigrationHistory('user-1', 'org-1').filter(item => item.fileName === `f${MIGRATION_HISTORY_LIMIT + 1}.cs`)).toHaveLength(1);
    const [large] = recordMigrationHistory('user-1', 'org-1', { ...entry(99), source: 'x'.repeat(200_001) });
    expect(large.source).toBeNull();
  });

  it('is removed with the rest of the tenant state on sign-out', () => {
    recordMigrationHistory('user-1', 'org-1', entry(1));
    recordMigrationHistory('user-2', 'org-1', entry(2));
    localStorage.setItem('unrelated', 'kept');
    clearDesignerTenantState();
    expect(readMigrationHistory('user-1', 'org-1')).toEqual([]);
    expect(readMigrationHistory('user-2', 'org-1')).toEqual([]);
    expect(localStorage.getItem('unrelated')).toBe('kept');
  });
});

describe('Migration drop zone', () => {
  const drop = async (file: File) => {
    await act(async () => {
      fireEvent.drop(screen.getByRole('group', { name: 'drop.label' }), { dataTransfer: { files: [file], types: ['Files'] } });
    });
  };

  it('recognizes an approved framework and hands the file to its workspace', async () => {
    renderWithRouter(<MigrationDropZone providers={providers} approvals={approvalsState()} />);
    await drop(new File(['using iText.Kernel.Pdf;\nvar a = 1;'], 'Invoice.cs'));

    expect(await screen.findByText(/drop.detected:iText 7/)).toBeInTheDocument();
    expect(screen.getByText('workbench.lines:2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /drop.open/ }));

    expect(screen.getByTestId('location')).toHaveTextContent('/pdf/migrations/code?provider=itext7');
    expect(readDocumentHandoff<MigrationSourceHandoff>(documentHandoffKeys.migrationSource))
      .toEqual({ provider: 'itext7', fileName: 'Invoice.cs', text: 'using iText.Kernel.Pdf;\nvar a = 1;' });
  });

  it('asks for approval of a recognized but unapproved framework', async () => {
    const approvals = approvalsState();
    renderWithRouter(<MigrationDropZone providers={providers} approvals={approvals} />);
    await drop(new File(['using Aspose.Pdf;'], 'Old.cs'));

    expect(await screen.findByText('drop.needsApproval:Aspose.PDF')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /drop.open/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /drop.request/ }));
    expect(approvals.request).toHaveBeenCalledWith('migration.pdf.code', 'aspose-pdf', '');
  });

  it('lets the user choose when pasted code is not recognized', async () => {
    renderWithRouter(<MigrationDropZone providers={providers} approvals={approvalsState()} />);
    fireEvent.paste(screen.getByRole('group', { name: 'drop.label' }), { clipboardData: { getData: () => 'var x = 1;' } });

    expect(await screen.findByText('drop.pasted')).toBeInTheDocument();
    expect(screen.getByText('drop.unknown')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('drop.source'), { target: { value: 'itext7' } });
    expect(screen.getByText(/drop.chosen:iText 7/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /drop.open/ }));
    expect(readDocumentHandoff<MigrationSourceHandoff>(documentHandoffKeys.migrationSource))
      .toEqual({ provider: 'itext7', fileName: null, text: 'var x = 1;' });
  });
});

describe('Migration history list', () => {
  it('reopens, removes and clears only the entries of its overview', async () => {
    recordMigrationHistory('user-1', 'org-1', { capability: 'migration.spreadsheet.code', provider: 'closedxml', providerName: 'ClosedXML',
      fileName: 'Sheet.cs', lines: 2, converted: 3, review: 0, missing: 0, source: 'using ClosedXML.Excel;' });
    recordMigrationHistory('user-1', 'org-1', { capability: 'migration.pdf.code', provider: 'aspose-pdf', providerName: 'Aspose.PDF',
      fileName: 'Old.cs', lines: 1, converted: 1, review: 0, missing: 0, source: 'using Aspose.Pdf;' });
    recordMigrationHistory('user-1', 'org-1', { capability: 'migration.pdf.code', provider: 'itext7', providerName: 'iText 7',
      fileName: 'Invoice.cs', lines: 2, converted: 42, review: 1, missing: 1, source: 'using iText.Kernel.Pdf;' });
    renderWithRouter(<MigrationHistoryList scope="pdf" providers={providers} />);

    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByText('Sheet.cs')).toBeNull();
    expect(screen.getByText('history.result:42|1|1')).toBeInTheDocument();
    const [invoice, old] = within(list).getAllByRole('listitem');
    expect(within(old).getByRole('button', { name: 'history.open' })).toBeDisabled();

    fireEvent.click(within(invoice).getByRole('button', { name: 'history.open' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/pdf/migrations/code?provider=itext7');
    expect(readDocumentHandoff<MigrationSourceHandoff>(documentHandoffKeys.migrationSource))
      .toEqual({ provider: 'itext7', fileName: 'Invoice.cs', text: 'using iText.Kernel.Pdf;' });

    fireEvent.click(within(old).getByRole('button', { name: 'history.remove:Old.cs' }));
    await waitFor(() => expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: 'history.clear' }));
    expect(screen.getByText('history.empty')).toBeInTheDocument();
    expect(readMigrationHistory('user-1', 'org-1').map(item => item.fileName)).toEqual(['Sheet.cs']);
  });
});
