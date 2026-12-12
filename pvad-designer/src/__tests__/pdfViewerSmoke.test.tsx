/**
 * @jest-environment jsdom
 */
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import PdfViewer from '../features/pdf-viewer/PdfViewer';
import i18n from '../i18n';

const globalWithAct = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
globalWithAct.IS_REACT_ACT_ENVIRONMENT = true;

interface MockPdfDocument {
  numPages: number;
  getPage: (pageNumber: number) => Promise<{
    getViewport: () => { width: number; height: number };
  }>;
}

jest.mock('react-pdf', () => ({
  pdfjs: { GlobalWorkerOptions: { workerSrc: '' } },
  Document: ({ children, onLoadSuccess }: { children: React.ReactNode; onLoadSuccess?: (document: MockPdfDocument) => void }) => {
    const loadedRef = React.useRef(false);

    React.useEffect(() => {
      if (!loadedRef.current) {
        loadedRef.current = true;
        onLoadSuccess?.({
          numPages: 2,
          getPage: async () => ({
            getViewport: () => ({ width: 612, height: 792 }),
          }),
        });
      }
    }, [onLoadSuccess]);

    return <div data-testid="mock-pdf-document">{children}</div>;
  },
  Page: ({ pageNumber }: { pageNumber: number }) => (
    <div data-testid={`mock-pdf-page-${pageNumber}`}>Page {pageNumber}</div>
  ),
}));

const railButton = (container: HTMLElement, label: string) =>
  container.querySelector<HTMLButtonElement>(`.pdfv-rail button[aria-label="${label}"]`);

describe('pdf viewer smoke test', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    jest.restoreAllMocks();
    delete (global as unknown as { fetch?: typeof fetch }).fetch;
  });

  test('renders the header, follows the app language, opens the annotation tools, and focuses search with keyboard', async () => {
    await i18n.changeLanguage('en');
    await act(async () => {
      root.render(
        <PdfViewer
          canInspectTrust={false}
          initialSource={{
            file: '/sample.pdf',
            kind: 'url',
            name: 'sample.pdf',
            url: '/sample.pdf',
          }}
        />,
      );
    });

    expect(container.querySelector('.pdfv-file-name')?.textContent).toContain('sample.pdf');
    await act(async () => {
      await new Promise(resolve => window.setTimeout(resolve, 0));
    });
    expect(container.textContent).toContain('/ 2');
    // The viewer no longer has its own language picker; it follows the application language.
    expect(Array.from(container.querySelectorAll('label')).some(label => label.textContent?.includes('Language'))).toBe(false);

    await act(async () => {
      await i18n.changeLanguage('de');
      await new Promise(resolve => window.setTimeout(resolve, 0));
    });
    expect(container.querySelector('.pdfv-menu > summary')?.textContent).toContain('Öffnen');

    const reviewButton = container.querySelector<HTMLButtonElement>('.pdfv-rail button[aria-label="Überprüfen"]');
    expect(reviewButton).toBeTruthy();
    act(() => {
      reviewButton!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(reviewButton!.getAttribute('aria-pressed')).toBe('true');
    const toolbar = container.querySelector('[role="toolbar"]');
    expect(toolbar?.querySelector('button[aria-label="Notiz"]')).not.toBeNull();
    expect(toolbar?.textContent).toContain('Schwärzen');

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
    });
    await act(async () => {
      await new Promise(resolve => window.setTimeout(resolve, 0));
    });
    expect(document.activeElement).toBe(container.querySelector('input[placeholder="Dokumenttext suchen"]'));
    expect(container.querySelector('.pdfv-side-panel')?.getAttribute('aria-label')).toBe('Suchen');
    await act(async () => { await i18n.changeLanguage('en'); });
  });

  test('renders annotations supplied by a migrated Viewer package', async () => {
    await i18n.changeLanguage('en');
    await act(async () => {
      root.render(
        <PdfViewer
          canInspectTrust={false}
          initialSource={{ file: '/migration-preview.pdf', kind: 'url', name: 'migration-preview.pdf', url: '/migration-preview.pdf' }}
          initialAnnotations={[{
            id: 'migrated-note',
            type: 'note',
            pageNumber: 1,
            xPct: 10,
            yPct: 15,
            widthPct: 8,
            heightPct: 8,
            text: 'Migrated review note',
            author: 'Nutrient migration',
            createdAt: '2026-09-22T00:00:00Z',
            color: '#2563eb',
          }]}
        />,
      );
      await new Promise(resolve => window.setTimeout(resolve, 0));
    });

    expect(container.querySelector('.pdfv-annotation-note')).not.toBeNull();
    expect(container.textContent).toContain('Migrated review note');
  });

  test('shows accessible trust states, signature details, signing controls, and mutation protection', async () => {
    await i18n.changeLanguage('en');
    global.fetch = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 202,
        json: async () => ({
          jobId: 'synthetic-inspect',
          status: 'accepted',
          statusUrl: '/api/synthetic-inspect',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          id: 'synthetic-inspect',
          status: 'completed',
          downloadUrl: '/api/synthetic-inspect-result',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          status: 0,
          structureStatus: 0,
          sha256: 'a'.repeat(64),
          fileSizeBytes: 256,
          pdfVersion: '1.7',
          revisionCount: 2,
          objectCount: 12,
          encryption: { isEncrypted: false, status: 4 },
          signatures: [{
            objectNumber: 8,
            generation: 0,
            status: 0,
            byteRange: [0, 100, 200, 100],
            integrityStatus: 0,
            coverageStatus: 2,
            certificateStatus: 0,
            revocationStatus: 2,
            padesProfile: 'B-T',
            digestAlgorithm: 'SHA-256',
            signerSubject: 'CN=Synthetic Signer',
            signerThumbprint: 'ABC123',
            signingTime: '2026-09-11T10:00:00Z',
            timestampStatus: 0,
            timestampRevocationStatus: 2,
            historicalRevocationStatus: 2,
            timestampHistoricalRevocationStatus: 2,
            coversWholeDocument: false,
            signedRevisionEndOffset: 300,
            isDocumentTimestamp: false,
            archiveTimestampStatus: 4,
          }],
          pdfA: { standard: 'PDF/A', isClaimed: false, status: 4, evidence: 'none' },
          pdfUa: { standard: 'PDF/UA', isClaimed: false, status: 4, evidence: 'none' },
          revisions: [
            { sequenceNumber: 1, kind: 'Original', crossReferenceOffset: 10, endOffset: 300, sha256: 'b'.repeat(64), entryCount: 8 },
            { sequenceNumber: 2, kind: 'Incremental', crossReferenceOffset: 320, endOffset: 400, sha256: 'c'.repeat(64), entryCount: 4 },
          ],
          diagnostics: [{
            code: 'PVADPDFTRUST001',
            severity: 1,
            message: 'Reviewed diagnostic.',
          }, {
            code: 'PVADTEST999',
            severity: 1,
            message: 'Synthetic technical detail.',
            objectNumber: 9,
            generation: 0,
            pageNumber: 2,
            localizationKey: 'diagnostics.PVADTEST999',
            localizationParameters: { code: 'PVADTEST999', pageNumber: '2', objectNumber: '9' },
          }],
        }),
      } as Response);

    const sourceFile = new File(['%PDF-1.7'], 'signed.pdf');
    Object.defineProperty(sourceFile, 'arrayBuffer', {
      value: async () => new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]).buffer,
    });
    await act(async () => {
      root.render(<PdfViewer initialSource={{ file: sourceFile, kind: 'file', name: 'signed.pdf' }} canSign />);
      // The document check starts on its own when the PDF opens.
      await new Promise(resolve => window.setTimeout(resolve, 20));
    });
    for (let attempt = 0; attempt < 20 && (global.fetch as jest.Mock).mock.calls.length < 3; attempt += 1) {
      await act(async () => { await new Promise(resolve => window.setTimeout(resolve, 20)); });
    }
    expect(global.fetch).toHaveBeenCalledTimes(3);
    act(() => railButton(container, 'PDF Trust')?.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(container.querySelector('.pdfv-verdict')?.getAttribute('data-state')).toBe('warn');
    expect(container.querySelector('.pdfv-check-rows')?.textContent).toContain('1 signature');

    act(() => railButton(container, 'Sign PDF')?.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(container.querySelector('[role="dialog"]')?.textContent).toContain('PKCS#12 certificate');
    act(() => (container.querySelector('[role="dialog"] button[aria-label="Close"]') as HTMLButtonElement).click());
    expect(container.querySelector('[role="dialog"]')).toBeNull();

    expect(container.textContent).toContain('CN=Synthetic Signer');
    expect(container.querySelector('[aria-label^="Valid."]')).not.toBeNull();
    expect(container.textContent).toContain('ABC123');
    expect(container.textContent).toContain('Later revisions exist');
    expect(container.textContent).toContain('Check PVADTEST999 requires review.');
    expect(container.querySelector('code[title="PVADPDFTRUST001"]')?.textContent)
      .toBe('PVADPDFTRUST001');
    expect(container.querySelector('code[title="PVADTEST999"]')?.textContent)
      .toBe('PVADTEST999');
    expect(container.textContent).not.toContain('PXA');

    const objectNavigation = jest.fn();
    window.addEventListener('pdf-viewer:navigate-object', objectNavigation, { once: true });
    const objectTarget = Array.from(container.querySelectorAll('button'))
      .find(button => button.textContent?.startsWith('Object #9'));
    expect(objectTarget).toBeTruthy();
    act(() => objectTarget!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(container.querySelector('[data-testid="mock-pdf-page-2"]')).not.toBeNull();
    expect(objectNavigation).toHaveBeenCalledTimes(1);

    act(() => railButton(container, 'Review')?.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(container.textContent).toContain('This document has trust properties');

  });

  test('projects signing errors without rewriting response data or customer filenames', async () => {
    await i18n.changeLanguage('en');
    const problem = { detail: 'PVADPDFTRUSTAPI003: Signing is unavailable.' };
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 400, json: async () => problem });
    const file = new File(['%PDF-1.7'], 'PVAD-customer.pdf');
    Object.defineProperty(file, 'arrayBuffer', {
      value: async () => new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]).buffer,
    });
    await act(async () => root.render(<PdfViewer initialSource={{ file, kind: 'file', name: file.name }} canSign canInspectTrust={false} />));
    act(() => railButton(container, 'Sign PDF')?.click());
    const certificate = container.querySelector('.pdfv-signing-panel input[type="file"]') as HTMLInputElement;
    Object.defineProperty(certificate, 'files', { configurable: true, value: [new File(['synthetic'], 'test.p12')] });
    act(() => certificate.dispatchEvent(new Event('change', { bubbles: true })));
    const submit = async () => act(async () => {
      container.querySelector('.pdfv-signing-panel')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await Promise.resolve();
    });
    await submit();
    expect(container.querySelector('.pdfv-steps [aria-current="step"]')?.textContent).toContain('Placement');
    await submit();
    expect(container.querySelector('.pdfv-steps [aria-current="step"]')?.textContent).toContain('Confirm');
    expect(global.fetch).not.toHaveBeenCalled();
    await submit();
    expect(container.querySelector('.pdfv-signing-panel [role="status"]')?.textContent)
      .toContain('PVADPDFTRUSTAPI003: Signing is unavailable.');
    expect(container.querySelector('.pdfv-signing-panel [role="status"]')?.textContent).not.toContain('PXA');
    expect(container.textContent).toContain('PVAD-customer.pdf');
    expect(file.name).toBe('PVAD-customer.pdf');
    expect(problem.detail).toBe('PVADPDFTRUSTAPI003: Signing is unavailable.');
    expect(global.fetch).toHaveBeenCalledWith('/api/pvad/v1/pdf/signatures/sign', expect.objectContaining({ method: 'POST' }));
  });

  test('uses the same diagnostic presentation in the Trust failure and mutation-blocking banner', async () => {
    await i18n.changeLanguage('en');
    const problem = { detail: 'PVADPDFTRUSTAPI001: Inspection is unavailable.' };
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 400, json: async () => problem });
    const file = new File(['%PDF-1.7'], 'review.pdf');
    Object.defineProperty(file, 'arrayBuffer', {
      value: async () => new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]).buffer,
    });
    await act(async () => {
      root.render(<PdfViewer initialSource={{ file, kind: 'file', name: file.name }} />);
      await new Promise(resolve => window.setTimeout(resolve, 0));
    });
    act(() => railButton(container, 'PDF Trust')?.click());
    expect(container.querySelector('.pdfv-rail-dot')?.getAttribute('data-state')).toBe('bad');
    const failure = container.querySelector('.pdfv-trust-error');
    expect(failure?.textContent).toContain('The check service answered unexpectedly');
    // The technical message is kept, but only inside the disclosure.
    expect(failure?.querySelector('details')?.textContent).toContain('PVADPDFTRUSTAPI001: Inspection is unavailable.');
    act(() => railButton(container, 'Review')?.click());
    expect(container.querySelector('.pdfv-side-panel .pdfv-trust-mutation-warning')?.textContent)
      .toContain('PVADPDFTRUSTAPI001: Inspection is unavailable.');
    expect(container.querySelector('.pdfv-side-panel .pdfv-trust-mutation-warning')?.textContent).not.toContain('PXA');
    expect(problem.detail).toBe('PVADPDFTRUSTAPI001: Inspection is unavailable.');
  });
});
