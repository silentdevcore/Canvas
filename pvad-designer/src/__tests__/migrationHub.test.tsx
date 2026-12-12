/** @jest-environment jsdom */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import MigrationHubPage from '@/pages/MigrationHubPage';
import RequireDesignerPermission from '@/auth/RequireDesignerPermission';
import { DesignerAuthContextProvider } from '@/auth/DesignerAuthGate';
import type { DesignerUser } from '@/auth/designerAuth';
import {
  approvedMigrationFrameworks, designerPermissions, migrationFrameworkAllowed, migrationKindPermission,
} from '@/auth/designerPermissions';
import { MIGRATION_AREAS, migrationAreaState } from '@/components/Migrations/migrationAreas';
import type { MigrationApproval } from '@/services/migrationApprovalsApi';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      if (!options) return key;
      const values = Object.entries(options).filter(([name]) => name !== 'date').map(([, value]) => String(value));
      return values.length ? `${key}:${values.join('|')}` : key;
    },
    i18n: { language: 'en' },
  }),
}));

const allMigrationPermissions = MIGRATION_AREAS.flatMap(area => [...area.permissions]);
const user = (capabilities: string[]) =>
  ({ permissions: allMigrationPermissions, accountCapabilities: capabilities }) as unknown as DesignerUser;
const approval = (capability: string, provider: string, status: MigrationApproval['status'], extra: Partial<MigrationApproval> = {}): MigrationApproval => ({
  id: `id-${provider}`, capability, provider, providerName: provider.toUpperCase(), status, message: null,
  requestedAt: '2026-12-01T10:00:00Z', decidedAt: null, decisionNote: null, requestedByMe: true, ...extra,
});

const pdfNames = ['iText 7', 'Aspose.PDF', 'Apryse', 'DsPdf', 'Foxit', 'GemBox.Pdf', 'IronPDF'];
const catalog = { providers: [
  ...pdfNames.map((displayName, index) => ({ providerKey: index === 0 ? 'itext7' : `pdf-${index}`, displayName, domain: 'pdf', kind: 'code' })),
  { providerKey: 'auto', displayName: 'Automatic', domain: 'pdf', kind: 'code' },
  { providerKey: 'rdl', displayName: 'RDL / SSRS', domain: 'report', kind: 'designer' },
  { providerKey: 'stimulsoft', displayName: 'Stimulsoft', domain: 'report', kind: 'designer' },
  { providerKey: 'nutrient-viewer', displayName: 'Nutrient Viewer', domain: 'pdf', kind: 'designer' },
  { providerKey: 'nutrient-viewer', displayName: 'Nutrient Web SDK / PSPDFKit Viewer', domain: 'pdf', kind: 'viewer' },
] };

function mockFetch(approvals: MigrationApproval[]) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  global.fetch = jest.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const posted = init?.body ? JSON.parse(String(init.body)) : null;
    const body = url.endsWith('/catalog') ? catalog
      : init?.method === 'POST' && url.endsWith('/cancel') ? approval('migration.report.designer', 'rdl', 'cancelled')
        : init?.method === 'POST' ? approval(posted.capability, posted.provider, 'pending', { message: posted.message, providerName: 'Picked' })
          : approvals;
    return { ok: true, status: 200, json: async () => body } as Response;
  }) as unknown as typeof fetch;
  return calls;
}

const card = (title: string) => screen.getByRole('heading', { name: title }).closest('article') as HTMLElement;

describe('Migration approval per framework', () => {
  it('admits only the approved frameworks of an area', () => {
    const scoped = user(['migration.pdf.code', 'migration.pdf.code.provider.itext7']);
    expect(migrationFrameworkAllowed(scoped, 'migration.pdf.code', 'itext7')).toBe(true);
    expect(migrationFrameworkAllowed(scoped, 'migration.pdf.code', 'aspose-pdf')).toBe(false);
    expect(approvedMigrationFrameworks(scoped, 'migration.pdf.code')).toEqual(['itext7']);
    expect(approvedMigrationFrameworks(user(['migration.pdf.code']), 'migration.pdf.code')).toBe('all');
    expect(migrationFrameworkAllowed(user([]), 'migration.pdf.code', 'itext7')).toBe(false);
  });

  it('derives the area state from role, account rights and the framework requests', () => {
    const [pdfCode] = MIGRATION_AREAS;
    const cap = pdfCode.capability;
    expect(migrationAreaState(user([cap]), pdfCode)).toBe('available');
    expect(migrationAreaState(user([]), pdfCode)).toBe('locked');
    expect(migrationAreaState(user([]), pdfCode, [approval(cap, 'itext7', 'pending')])).toBe('pending');
    expect(migrationAreaState(user([]), pdfCode, [approval(cap, 'itext7', 'declined')])).toBe('declined');
    expect(migrationAreaState(user([]), pdfCode, [approval(cap, 'itext7', 'approved')])).toBe('approvedReload');
    expect(migrationAreaState(user([]), pdfCode, [approval(cap, 'itext7', 'cancelled')])).toBe('locked');
    expect(migrationAreaState({ permissions: [], accountCapabilities: [] } as unknown as DesignerUser, pdfCode)).toBe('noRole');
  });

  it('requests a chosen framework and lists approved, pending and declined frameworks', async () => {
    const calls = mockFetch([
      approval('migration.report.designer', 'rdl', 'pending', { providerName: 'RDL / SSRS' }),
      approval('migration.pdf.designer', 'nutrient-viewer', 'declined', { providerName: 'Nutrient Viewer', decisionNote: 'Not in contract' }),
    ]);
    render(<DesignerAuthContextProvider user={user(['migration.pdf.code', 'migration.pdf.code.provider.itext7'])}>
      <MemoryRouter><MigrationHubPage scope="pdf" /></MemoryRouter>
    </DesignerAuthContextProvider>);
    expect(screen.queryByRole('heading', { name: 'areas.spreadsheetCode.title' })).toBeNull();

    const pdf = card('areas.pdfCode.title');
    expect(await within(pdf).findByText('approval.state.partial:1|7')).toBeInTheDocument();
    expect(within(pdf).getByText('approval.approvedFrameworks:iText 7')).toBeInTheDocument();
    expect(within(pdf).getByRole('button', { name: 'hub.open' })).toBeInTheDocument();
    expect(within(pdf).queryByText('Automatic')).toBeNull();

    fireEvent.click(within(pdf).getByRole('button', { name: 'approval.requestMore' }));
    const select = within(pdf).getByLabelText('approval.framework') as HTMLSelectElement;
    expect(Array.from(select.options).map(option => option.text)).toEqual(pdfNames.slice(1));
    fireEvent.change(select, { target: { value: 'pdf-1' } });
    fireEvent.change(within(pdf).getByLabelText('approval.messageLabel'), { target: { value: ' 40 generators ' } });
    fireEvent.click(within(pdf).getByRole('button', { name: 'approval.send' }));
    expect(await within(pdf).findByText('Picked')).toBeInTheDocument();
    const post = calls.find(call => call.init?.method === 'POST')!;
    expect(JSON.parse(String(post.init!.body))).toEqual({ capability: 'migration.pdf.code', provider: 'pdf-1', message: '40 generators' });

    const report = card('areas.reportDesigner.title');
    expect(within(report).getByText('approval.state.pending')).toBeInTheDocument();
    expect(within(within(report).getByRole('list', { name: 'approval.requests' })).getByText('RDL / SSRS')).toBeInTheDocument();
    fireEvent.click(within(report).getByRole('button', { name: 'approval.request' }));
    expect(Array.from((within(report).getByLabelText('approval.framework') as HTMLSelectElement).options).map(option => option.value))
      .toEqual(['stimulsoft']);
    fireEvent.click(within(report).getByRole('button', { name: 'approval.withdraw' }));
    await waitFor(() => expect(within(report).getByText('approval.state.locked')).toBeInTheDocument());

    const viewer = card('areas.pdfViewer.title');
    expect(within(viewer).getByText('approval.state.declined')).toBeInTheDocument();
    expect(within(viewer).getByText('approval.note:Not in contract')).toBeInTheDocument();
  });

  it('offers the API-only viewer integration with a guide and a request for its own capability', async () => {
    const calls = mockFetch([]);
    render(<DesignerAuthContextProvider user={user(['migration.pdf.code'])}>
      <MemoryRouter><MigrationHubPage scope="pdf" /></MemoryRouter>
    </DesignerAuthContextProvider>);

    const viewerApi = card('areas.viewerApi.title');
    expect(await within(viewerApi).findByText('hub.apiOnly')).toBeInTheDocument();
    expect(within(viewerApi).getByRole('link', { name: 'hub.docs' }).getAttribute('href')).toMatch(/#nutrient-viewer-migration$/);
    expect(within(viewerApi).queryByRole('button', { name: 'hub.open' })).toBeNull();
    fireEvent.click(await within(viewerApi).findByRole('button', { name: 'approval.request' }));
    expect(Array.from((within(viewerApi).getByLabelText('approval.framework') as HTMLSelectElement).options).map(option => option.text))
      .toEqual(['Nutrient Web SDK / PSPDFKit Viewer']);
    fireEvent.click(within(viewerApi).getByRole('button', { name: 'approval.send' }));
    await waitFor(() => expect(calls.some(call => call.init?.method === 'POST')).toBe(true));
    expect(JSON.parse(String(calls.find(call => call.init?.method === 'POST')!.init!.body)))
      .toEqual({ capability: 'migration.pdf.viewer', provider: 'nutrient-viewer', message: null });
  });

  it('replaces the locked Migration route with the framework request panel', async () => {
    mockFetch([]);
    render(<DesignerAuthContextProvider user={user([])}>
      <MemoryRouter initialEntries={['/pdf/migrations/designer?provider=nutrient-viewer']}>
        <Routes><Route path="*" element={(
          <RequireDesignerPermission permission={[designerPermissions.migrationReportExecute, migrationKindPermission('report', 'designer', 'execute'), migrationKindPermission('pdf', 'designer', 'execute')]}>
            <p>Workspace</p>
          </RequireDesignerPermission>
        )} /></Routes>
      </MemoryRouter>
    </DesignerAuthContextProvider>);

    expect(screen.getByRole('heading')).toHaveTextContent('approval.lockedTitle');
    fireEvent.click(await screen.findByRole('button', { name: 'approval.request' }));
    expect((screen.getByLabelText('approval.framework') as HTMLSelectElement).value).toBe('nutrient-viewer');
    expect(screen.getByRole('link', { name: 'approval.backToOverview' })).toHaveAttribute('href', '/pdf/migrations');
    expect(screen.queryByText('Workspace')).toBeNull();
  });
});
