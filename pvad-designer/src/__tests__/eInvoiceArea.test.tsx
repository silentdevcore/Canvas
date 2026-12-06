/**
 * @jest-environment jsdom
 */
/**
 * The E-invoice area around the editor: overview, locked state, Check and Attach, and the
 * presentation rules of the Create view (sections, when a finding shows).
 */

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import i18n from '@/i18n';
import { designerPermissions } from '@/auth/designerPermissions';
import RequireDesignerPermission from '@/auth/RequireDesignerPermission';
import EInvoiceHubPage from '@/features/e-invoice/EInvoiceHubPage';
import EInvoiceLocked from '@/features/e-invoice/EInvoiceLocked';
import EInvoiceCheckPage from '@/features/e-invoice/EInvoiceCheckPage';
import EInvoiceAttachPage, { requiredApprovals } from '@/features/e-invoice/EInvoiceAttachPage';
import { fieldInputId } from '@/features/e-invoice/InvoiceDiagnosticsPanel';
import {
  fieldFromInputId,
  firstBlocking,
  sectionOf,
  sectionStatuses,
  sniffInvoiceStandard,
  visibleFindings,
} from '@/features/e-invoice/createSections';
import type { AttachmentPreflight } from '@/features/e-invoice/eInvoiceDesignerApi';
import type { InvoiceFinding } from '@/features/e-invoice/invoiceValidation';
import { useEditorStore } from '@/store';

const globalWithAct = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
globalWithAct.IS_REACT_ACT_ENVIRONMENT = true;

let currentPermissions: string[] = Object.values(designerPermissions);
let accountCapabilities: string[] | undefined;

jest.mock('@/auth/DesignerAuthGate', () => ({
  useDesignerAuth: () => ({
    user: {
      id: 'user-1',
      username: 'designer@example.test',
      email: 'designer@example.test',
      displayName: 'Designer User',
      roles: ['Editor'],
      permissions: currentPermissions,
      accountCapabilities,
      organizations: [],
      activeOrganizationId: null,
      lastLoginAt: null,
    },
  }),
}));

jest.mock('@/product/ProductExperienceProvider', () => ({
  useProductExperience: () => ({ features: [{ id: 'designer.e-invoice', enabled: true }] }),
}));

let container: HTMLDivElement;
let root: Root | null;
const fetchMock = jest.fn();

beforeEach(async () => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = null;
  currentPermissions = Object.values(designerPermissions);
  accountCapabilities = undefined;
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  useEditorStore.setState({ currentTemplate: null });
  await i18n.changeLanguage('en');
});

afterEach(() => {
  if (root) act(() => root!.unmount());
  container.remove();
});

async function render(element: React.ReactElement): Promise<void> {
  root = createRoot(container);
  await act(async () => {
    root!.render(<MemoryRouter>{element}</MemoryRouter>);
  });
}

const flush = () => act(async () => {
  await new Promise(resolve => window.setTimeout(resolve, 0));
});

function json(body: unknown, status = 200): Response {
  return {
    ok: status < 400,
    status,
    json: async () => body,
    blob: async () => new Blob([JSON.stringify(body)]),
    headers: new Headers(),
  } as unknown as Response;
}

function testId(id: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (!element) throw new Error(`No element with data-testid="${id}"`);
  return element;
}

async function click(element: Element | null): Promise<void> {
  if (!element) throw new Error('Cannot click a missing element');
  await act(async () => { element.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
}

async function chooseFile(slot: string, file: File): Promise<void> {
  const input = testId(slot).querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); });
  await flush();
}

function xmlFile(content: string, name = 'invoice.xml'): File {
  const file = new File([content], name, { type: 'application/xml' });
  // jsdom's File has no text() in every version; the pages read the XML through it.
  Object.defineProperty(file, 'text', { value: async () => content });
  return file;
}

/** An XML whose content arrives only when `release()` is called, to order detections. */
function slowXmlFile(content: string, name: string): { file: File; release: () => Promise<void> } {
  let resolve: (value: string) => void = () => {};
  const pending = new Promise<string>(done => { resolve = done; });
  const file = new File([content], name, { type: 'application/xml' });
  Object.defineProperty(file, 'text', { value: () => pending });
  return { file, release: async () => { await act(async () => { resolve(content); await pending; }); await flush(); } };
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}

async function selectValue(id: string, value: string): Promise<void> {
  const element = container.querySelector<HTMLSelectElement>(`#${id}`)!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(element, value);
    element.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

const CII_XRECHNUNG = '<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100"><ram:GuidelineSpecifiedDocumentContextParameter><ram:ID>urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0</ram:ID>';
const CII_ZUGFERD = '<rsm:CrossIndustryInvoice><ram:ID>urn:cen.eu:en16931:2017#conformant#urn:zugferd.de:2p0:extended</ram:ID>';
const UBL = '<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">';

// ---------------------------------------------------------------- create view rules

describe('create view presentation rules', () => {
  const finding = (field: string, severity: 'error' | 'warning' = 'error'): InvoiceFinding => ({
    code: 'X', severity, field, messageKey: 'k',
  });

  it('maps every finding onto its section', () => {
    expect(sectionOf('invoiceNumber')).toBe('document');
    expect(sectionOf('seller.address.city')).toBe('seller');
    expect(sectionOf('buyer.name')).toBe('buyer');
    expect(sectionOf('buyerReference')).toBe('document');
    expect(sectionOf('lines[2].description')).toBe('lines');
    expect(sectionOf('lines')).toBe('lines');
    expect(sectionOf('profile')).toBe('standard');
  });

  it('reads an input id back to the invoice path it shows', () => {
    for (const field of ['invoiceNumber', 'seller.name', 'buyer.address.postalCode', 'lines[3].description', 'lines[0].taxCategoryCode']) {
      expect(fieldFromInputId(fieldInputId(field))).toBe(field);
    }
    expect(fieldFromInputId('unrelated')).toBeNull();
  });

  it('shows a finding only when touched or after a check, and counts every one for progress', () => {
    const findings = [finding('invoiceNumber'), finding('buyer.name'), finding('buyerReference', 'warning')];
    expect(visibleFindings(findings, new Set(), false)).toEqual([]);
    expect(visibleFindings(findings, new Set(['buyer.name']), false).map(item => item.field)).toEqual(['buyer.name']);
    expect(visibleFindings(findings, new Set(), true)).toHaveLength(3);

    const statuses = sectionStatuses(findings, false);
    expect(statuses.find(item => item.id === 'document')).toMatchObject({ open: 1, warnings: 1, complete: false });
    expect(statuses.find(item => item.id === 'seller')).toMatchObject({ open: 0, complete: true });
    expect(statuses.find(item => item.id === 'layout')).toMatchObject({ complete: false });
    expect(firstBlocking([finding('lines[0].description'), finding('buyer.name')])?.field).toBe('buyer.name');
  });

  it('recognises the standard of an invoice XML', () => {
    expect(sniffInvoiceStandard(CII_XRECHNUNG)).toBe('XRechnung');
    expect(sniffInvoiceStandard(CII_ZUGFERD)).toBe('ZUGFeRD');
    expect(sniffInvoiceStandard('<rsm:CrossIndustryInvoice>')).toBe('FacturX');
    expect(sniffInvoiceStandard(UBL)).toBe('XRechnung');
    expect(sniffInvoiceStandard('<html/>')).toBeNull();
  });
});

// ---------------------------------------------------------------- overview

describe('overview', () => {
  it('offers the three tasks and lists the retained validation history', async () => {
    fetchMock.mockResolvedValueOnce(json([{
      id: 'r1', operation: 'validate', documentSha256: 'abcdef0123456789', standard: 'XRechnung',
      standardVersion: '3.0.2', profile: 'XRECHNUNG', isStructurallyValid: true, isConformanceValidated: false,
      conformanceStatus: 'notEvaluated', createdAt: '2026-12-01T09:12:00Z', retainUntil: '2036-12-01T00:00:00Z',
    }]));
    await render(<EInvoiceHubPage />);
    await flush();

    expect(fetchMock.mock.calls[0][0]).toBe('/api/pvad/v1/pdf/e-invoices/validations?limit=8');
    for (const task of ['create', 'check', 'attach']) {
      expect(testId(`einvoice-task-${task}`).querySelector('a')).toBeTruthy();
    }
    const history = testId('einvoice-history');
    expect(history.textContent).toContain('Checked');
    expect(history.textContent).toContain('XRechnung 3.0.2 · XRECHNUNG');
    // A recognised document is never presented as conformant.
    expect(history.textContent).toContain('Recognised – conformance not evaluated');
    expect(history.textContent).not.toMatch(/\bConformant\b/);
  });

  it('locks a task the role does not include, and says why', async () => {
    currentPermissions = [designerPermissions.pdfEInvoicesRead, designerPermissions.pdfEInvoicesCreate];
    fetchMock.mockResolvedValueOnce(json([]));
    await render(<EInvoiceHubPage />);
    await flush();

    const attach = testId('einvoice-task-attach');
    expect(attach.className).toContain('is-locked');
    expect(attach.querySelector('a')).toBeNull();
    expect(attach.textContent).toContain('Not included in your role');
    expect(testId('einvoice-history-empty')).toBeTruthy();
  });

  it('says so when the server keeps no history', async () => {
    fetchMock.mockResolvedValueOnce(json({ code: 'PVADEINVAPI040' }, 503));
    await render(<EInvoiceHubPage />);
    await flush();
    expect(container.textContent).toContain('The validation history is not available on this server.');
  });

  it('offers to continue an open invoice draft', async () => {
    fetchMock.mockResolvedValueOnce(json([]));
    useEditorStore.setState({
      currentTemplate: {
        id: 't', name: 'Invoice', category: 'invoice', description: '', pages: [], sharedElements: [], data: {},
        eInvoice: {
          invoice: {
            invoiceNumber: 'RE-1', issueDate: '2026-12-01', currency: 'EUR', currencyDecimalPlaces: 2,
            seller: { name: 'Seller' }, buyer: { name: 'Muster GmbH' }, lines: [],
          },
          settings: { standard: 'ZUGFeRD', version: '2.5.2', profile: 'EN 16931' },
          lineIds: [],
        },
      } as never,
    });
    await render(<EInvoiceHubPage />);
    await flush();
    expect(testId('einvoice-continue').textContent).toContain('RE-1 · Muster GmbH · ZUGFeRD');
  });
});

// ---------------------------------------------------------------- locked

describe('locked state', () => {
  const guarded = (
    <RequireDesignerPermission
      permission={designerPermissions.pdfEInvoicesRead}
      renderLocked={(denial, permissions) => <EInvoiceLocked denial={denial} permissions={permissions} />}
    >
      <p>inside</p>
    </RequireDesignerPermission>
  );

  it('explains an account restriction and links to the account rights', async () => {
    accountCapabilities = [];
    await render(guarded);
    const locked = testId('einvoice-locked');
    expect(locked.getAttribute('data-denial')).toBe('account');
    expect(locked.querySelector('h1')!.textContent).toBe('E-invoices are not included in this account');
    expect(locked.querySelector('a[href*="subscription"]')).toBeTruthy();
    expect(locked.querySelector('a[href="/pdf/viewer"]')).toBeTruthy();
    // The permission name is still there for support, but folded away.
    expect(locked.querySelector('details code')!.textContent).toBe('designer.pdf.e-invoices.read');
    expect(container.textContent).not.toContain('inside');
  });

  it('explains a role restriction without an account link', async () => {
    currentPermissions = [];
    await render(guarded);
    const locked = testId('einvoice-locked');
    expect(locked.getAttribute('data-denial')).toBe('role');
    expect(locked.querySelector('a[href*="subscription"]')).toBeNull();
  });
});

// ---------------------------------------------------------------- check

describe('check', () => {
  const summary = {
    fileName: 'xrechnung.xml', relationship: 'Alternative', sizeBytes: 100, sizeMatches: true,
    checksumMatches: true, isXml: true, standard: 'XRechnung', profile: 'XRECHNUNG', syntax: 'CII',
    isStructurallyValid: true, conformanceStatus: 'notEvaluated',
    diagnostics: [{ code: 'BR-DE-15', severity: 'warning', message: 'Buyer reference missing' }],
    semanticData: null,
    pdfConsistency: { status: 'reviewRequired', findings: [] },
  };

  it('keeps found, findings, comparison and conformance apart for a PDF', async () => {
    fetchMock.mockResolvedValueOnce(json([summary]));
    await render(<EInvoiceCheckPage />);
    await chooseFile('einvoice-check-file', new File(['%PDF'], 'supplier.pdf', { type: 'application/pdf' }));

    expect(fetchMock.mock.calls[0][0]).toBe('/api/pvad/v1/pdf/e-invoices/inspect');
    const levels = Array.from(testId('einvoice-check-result').querySelectorAll('.einv-level'));
    expect(levels.map(level => level.getAttribute('data-tone'))).toEqual(['ok', 'warn', 'warn', 'neutral']);
    expect(levels[1].textContent).toContain('Buyer reference missing');
    expect(levels[3].textContent).toContain('No statement without an official artifact set.');
  });

  it('says plainly when a PDF holds no invoice', async () => {
    fetchMock.mockResolvedValueOnce(json([]));
    await render(<EInvoiceCheckPage />);
    await chooseFile('einvoice-check-file', new File(['%PDF'], 'plain.pdf', { type: 'application/pdf' }));
    expect(testId('einvoice-check-none').textContent).toContain('No embedded e-invoice found');
  });

  it('recognises the standard of an XML and validates it on request', async () => {
    fetchMock.mockResolvedValueOnce(json({
      isStructurallyValid: true, isConformanceValidated: false, syntax: 'CII', diagnostics: [],
      conformanceStatus: 'notEvaluated',
    }));
    await render(<EInvoiceCheckPage />);
    await chooseFile('einvoice-check-file', xmlFile(CII_XRECHNUNG));

    expect(container.querySelector<HTMLSelectElement>('#einv-check-standard')!.value).toBe('XRechnung');
    expect(container.textContent).toContain('Recognised in the file: XRechnung');
    expect(fetchMock).not.toHaveBeenCalled();

    await click(testId('einvoice-check-validate'));
    await flush();
    const form = fetchMock.mock.calls[0][1].body as FormData;
    expect(form.get('standard')).toBe('XRechnung');
    expect(form.get('profile')).toBe('XRECHNUNG');
    expect(testId('einvoice-check-result').textContent).toContain('Recognised as CII');
  });

  it('does not offer bare XML validation without the right', async () => {
    currentPermissions = [designerPermissions.pdfEInvoicesRead];
    await render(<EInvoiceCheckPage />);
    await chooseFile('einvoice-check-file', xmlFile(UBL));
    expect((testId('einvoice-check-validate') as HTMLButtonElement).disabled).toBe(true);
    expect(container.textContent).toContain('Checking a bare XML is not part of your role.');
  });
});

// ---------------------------------------------------------------- attach

function preflight(overrides: Partial<AttachmentPreflight['attachment']> = {}, consistency = 'consistent'): AttachmentPreflight {
  return {
    attachment: {
      targetProfile: 'PDF/A-3b', capability: 'supported', strategy: 'IncrementalUpdate', pageCount: 2,
      signatureCount: 0, requiresArchiveConversion: false, requiresApproval: false, invalidatesSignatures: false,
      originalPreserved: true, conflictingAttachmentNames: [], estimatedOutputSizeBytes: 86_000, findings: [],
      ...overrides,
    },
    invoice: {
      isStructurallyValid: true, isConformanceValidated: false, syntax: 'CII', diagnostics: [],
      conformanceStatus: 'notEvaluated',
    },
    consistency: { status: consistency, findings: [] },
    mode: 'attach',
    attachmentFileName: 'factur-x.xml',
    isEditable: true,
  };
}

describe('attach', () => {
  it('asks for exactly the consents the preflight requires', () => {
    expect(requiredApprovals(preflight())).toEqual([]);
    expect(requiredApprovals(preflight({
      requiresArchiveConversion: true, invalidatesSignatures: true, conflictingAttachmentNames: ['factur-x.xml'],
    }, 'reviewRequired'))).toEqual([
      'allowArchiveConversion', 'allowSignatureInvalidation', 'replaceExistingInvoice', 'allowInconsistentPdf',
    ]);
  });

  it('shows the consequences and attaches only after every consent', async () => {
    fetchMock
      .mockResolvedValueOnce(json(preflight({ signatureCount: 1, invalidatesSignatures: true })))
      .mockResolvedValueOnce({
        ok: true, status: 200, blob: async () => new Blob(['%PDF']), headers: new Headers({ 'X-PVAD-Pages-Unchanged': 'true' }),
      } as unknown as Response);
    await render(<EInvoiceAttachPage />);
    await chooseFile('einvoice-attach-pdf', new File(['%PDF'], 'offer.pdf', { type: 'application/pdf' }));
    await chooseFile('einvoice-attach-xml', xmlFile(CII_ZUGFERD, 'zugferd.xml'));
    expect(container.querySelector<HTMLSelectElement>('#einv-attach-standard')!.value).toBe('ZUGFeRD');

    await click(testId('einvoice-attach-preflight'));
    await flush();
    const consequences = testId('einvoice-attach-consequences');
    expect(consequences.textContent).toContain('The original pages stay unchanged');
    expect(consequences.textContent).toContain('1 signature will no longer be valid');
    const run = testId('einvoice-attach-run') as HTMLButtonElement;
    expect(run.disabled).toBe(true);

    await click(consequences.querySelector('input[type="checkbox"]'));
    expect(run.disabled).toBe(false);
    await click(run);
    await flush();

    const form = fetchMock.mock.calls[1][1].body as FormData;
    expect(form.get('allowSignatureInvalidation')).toBe('true');
    expect(form.get('allowArchiveConversion')).toBe('false');
    expect(testId('einvoice-attach-result').textContent).toContain('Invoice attached');
  });

  it('discards the preflight when an input changes', async () => {
    fetchMock.mockResolvedValueOnce(json(preflight()));
    await render(<EInvoiceAttachPage />);
    await chooseFile('einvoice-attach-pdf', new File(['%PDF'], 'a.pdf', { type: 'application/pdf' }));
    await chooseFile('einvoice-attach-xml', xmlFile(CII_ZUGFERD));
    await click(testId('einvoice-attach-preflight'));
    await flush();
    expect(container.querySelector('[data-testid="einvoice-attach-consequences"]')).toBeTruthy();

    await chooseFile('einvoice-attach-pdf', new File(['%PDF'], 'b.pdf', { type: 'application/pdf' }));
    expect(container.querySelector('[data-testid="einvoice-attach-consequences"]')).toBeNull();
  });
});

// ---------------------------------------------------------------- input snapshots (handoff N-F-01, N-F-02)

describe('results belong to the exact input snapshot', () => {
  const report = {
    isStructurallyValid: true, isConformanceValidated: false, syntax: 'CII', diagnostics: [],
    conformanceStatus: 'notEvaluated',
  };

  it.each([
    ['standard', 'einv-check-standard', 'XRechnung'],
    ['profile', 'einv-check-profile', 'BASIC'],
  ])('check: changing the %s removes the earlier XML result', async (_name, id, value) => {
    fetchMock.mockResolvedValueOnce(json(report));
    await render(<EInvoiceCheckPage />);
    await chooseFile('einvoice-check-file', xmlFile(CII_ZUGFERD));
    await click(testId('einvoice-check-validate'));
    await flush();
    expect(container.querySelector('[data-testid="einvoice-check-result"]')).toBeTruthy();

    await selectValue(id, value);
    expect(container.querySelector('[data-testid="einvoice-check-result"]')).toBeNull();
  });

  it('check: a validation answer for older settings is not shown, and a new check works', async () => {
    const slow = deferred<Response>();
    fetchMock.mockReturnValueOnce(slow.promise).mockResolvedValueOnce(json({ ...report, syntax: 'UBL' }));
    await render(<EInvoiceCheckPage />);
    await chooseFile('einvoice-check-file', xmlFile(CII_ZUGFERD));
    await click(testId('einvoice-check-validate'));
    await selectValue('einv-check-standard', 'XRechnung');
    await act(async () => { slow.resolve(json(report)); });
    await flush();
    expect(container.querySelector('[data-testid="einvoice-check-result"]')).toBeNull();

    await click(testId('einvoice-check-validate'));
    await flush();
    expect((fetchMock.mock.calls[1][1].body as FormData).get('standard')).toBe('XRechnung');
    expect(testId('einvoice-check-result').textContent).toContain('Recognised as UBL');
  });

  it('check: an unchanged snapshot keeps showing its result', async () => {
    fetchMock.mockResolvedValueOnce(json(report));
    await render(<EInvoiceCheckPage />);
    await chooseFile('einvoice-check-file', xmlFile(CII_ZUGFERD));
    await click(testId('einvoice-check-validate'));
    await flush();
    await flush();
    expect(testId('einvoice-check-result').textContent).toContain('Recognised as CII');
  });

  it('check: a late detection for an older file does not overwrite the newer one', async () => {
    await render(<EInvoiceCheckPage />);
    const older = slowXmlFile(CII_ZUGFERD, 'older.xml');
    await chooseFile('einvoice-check-file', older.file);
    expect((testId('einvoice-check-validate') as HTMLButtonElement).disabled).toBe(true);
    await chooseFile('einvoice-check-file', xmlFile(UBL, 'newer.xml'));
    expect(container.querySelector<HTMLSelectElement>('#einv-check-standard')!.value).toBe('XRechnung');
    await older.release();
    expect(container.querySelector<HTMLSelectElement>('#einv-check-standard')!.value).toBe('XRechnung');
    expect(testId('einvoice-check-file').textContent).toContain('newer.xml');
  });

  it('check: a manual choice made during detection is not overwritten', async () => {
    await render(<EInvoiceCheckPage />);
    const pending = slowXmlFile(CII_ZUGFERD, 'invoice.xml');
    await chooseFile('einvoice-check-file', pending.file);
    await selectValue('einv-check-standard', 'FacturX');
    await pending.release();
    expect(container.querySelector<HTMLSelectElement>('#einv-check-standard')!.value).toBe('FacturX');
  });

  it('attach: a late detection for an older XML does not overwrite the newer one', async () => {
    await render(<EInvoiceAttachPage />);
    await chooseFile('einvoice-attach-pdf', new File(['%PDF'], 'a.pdf', { type: 'application/pdf' }));
    const older = slowXmlFile(CII_ZUGFERD, 'older.xml');
    await chooseFile('einvoice-attach-xml', older.file);
    // No preflight while the standard is still being detected.
    expect((testId('einvoice-attach-preflight') as HTMLButtonElement).disabled).toBe(true);
    await chooseFile('einvoice-attach-xml', xmlFile(UBL, 'newer.xml'));
    expect(container.querySelector<HTMLSelectElement>('#einv-attach-standard')!.value).toBe('XRechnung');
    await older.release();
    expect(container.querySelector<HTMLSelectElement>('#einv-attach-standard')!.value).toBe('XRechnung');
    expect(testId('einvoice-attach-xml').textContent).toContain('newer.xml');
  });

  it('attach: removing the XML is not undone by its late detection', async () => {
    await render(<EInvoiceAttachPage />);
    const pending = slowXmlFile(CII_ZUGFERD, 'invoice.xml');
    await chooseFile('einvoice-attach-xml', pending.file);
    await click(testId('einvoice-attach-xml').querySelector('button[aria-label^="Remove"]'));
    await pending.release();
    expect(container.querySelector('#einv-attach-standard')).toBeNull();
    expect(testId('einvoice-attach-xml').textContent).not.toContain('invoice.xml');
  });

  it('attach: the preflight and consents describe exactly the inputs that are attached', async () => {
    fetchMock
      .mockResolvedValueOnce(json(preflight({ signatureCount: 1, invalidatesSignatures: true })))
      .mockResolvedValueOnce(json(preflight()))
      .mockResolvedValueOnce({ ok: true, status: 200, blob: async () => new Blob(['%PDF']), headers: new Headers() } as unknown as Response);
    await render(<EInvoiceAttachPage />);
    await chooseFile('einvoice-attach-pdf', new File(['%PDF'], 'a.pdf', { type: 'application/pdf' }));
    await chooseFile('einvoice-attach-xml', xmlFile(CII_ZUGFERD));
    await click(testId('einvoice-attach-preflight'));
    await flush();
    await click(testId('einvoice-attach-consequences').querySelector('input[type="checkbox"]'));

    // A manual settings change discards the preflight and its consents.
    await selectValue('einv-attach-profile', 'BASIC');
    expect(container.querySelector('[data-testid="einvoice-attach-consequences"]')).toBeNull();
    await click(testId('einvoice-attach-preflight'));
    await flush();
    expect((fetchMock.mock.calls[1][1].body as FormData).get('profile')).toBe('BASIC');
    await click(testId('einvoice-attach-run'));
    await flush();
    const attached = fetchMock.mock.calls[2][1].body as FormData;
    expect(attached.get('profile')).toBe('BASIC');
    expect(attached.get('allowSignatureInvalidation')).toBe('false');
  });
});
