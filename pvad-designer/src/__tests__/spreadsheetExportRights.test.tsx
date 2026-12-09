/** @jest-environment jsdom */
import { fireEvent, render, screen } from '@testing-library/react';
import { exportAllowed, runAllowedExport } from '@/spreadsheet/workspace/exportRights';
import { designerPermissions } from '@/auth/designerPermissions';
import type { DesignerUser } from '@/auth/designerAuth';
import ExportMenu from '@/spreadsheet/workspace/ExportMenu';

const mockAuth: { user: DesignerUser | undefined } = { user: undefined };
jest.mock('@/auth/DesignerAuthGate', () => ({ useOptionalDesignerAuth: () => ({ user: mockAuth.user }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const user = (permissions: string[], accountCapabilities: string[]): DesignerUser => ({
  id: 'u', username: 'u', email: 'u@example.test', displayName: 'U', roles: [], permissions,
  accountCapabilities, organizations: [], activeOrganizationId: null, lastLoginAt: null,
});
const exporter = [designerPermissions.spreadsheetExport, designerPermissions.pdfCreate];
// Private accounts: export.csv is denied and export.json undecided, so neither is in the capability list.
const privateUser = user(exporter, ['export.xlsx', 'export.pdf']);

describe('F-02: spreadsheet export rights', () => {
  test('private accounts cannot export CSV, and undecided JSON is not allowed', () => {
    expect(exportAllowed(privateUser, 'csv')).toBe(false);
    expect(exportAllowed(privateUser, 'json')).toBe(false);
    expect(exportAllowed(privateUser, 'xlsx')).toBe(true);
    expect(exportAllowed(privateUser, 'pdf')).toBe(true);
  });

  test('a missing role blocks an export even with the account capability', () => {
    const noRole = user([], ['export.xlsx', 'export.csv', 'export.json']);
    expect(exportAllowed(noRole, 'xlsx')).toBe(false);
    expect(exportAllowed(noRole, 'csv')).toBe(false);
    expect(exportAllowed(noRole, 'toPdf')).toBe(false);
  });

  test('granted exports still work', () => {
    const company = user(exporter, ['export.xlsx', 'export.csv', 'export.json', 'export.tsv']);
    expect(['xlsx', 'csv', 'json', 'tsv', 'toPdf'].every(target => exportAllowed(company, target as never))).toBe(true);
  });

  test('the handler does not run a denied export', async () => {
    const perform = jest.fn();
    expect(await runAllowedExport(privateUser, 'csv', perform)).toBe(false);
    expect(perform).not.toHaveBeenCalled();
    expect(await runAllowedExport(privateUser, 'xlsx', perform)).toBe(true);
    expect(perform).toHaveBeenCalledTimes(1);
  });

  test('the menu shows the same decision as the handler', () => {
    mockAuth.user = privateUser;
    const onExport = jest.fn();
    render(<ExportMenu onExport={onExport} busy={false} />);
    fireEvent.click(screen.getByRole('button', { name: /workspace.exportMenu.title/ }));
    const item = (label: string) => screen.getAllByRole('menuitem').find(el => el.textContent?.includes(`workspace.exportMenu.${label}workspace`))!;
    for (const target of ['xlsx', 'xls', 'csv', 'tsv', 'json', 'pdf', 'html', 'png', 'toPdf'] as const) {
      expect((item(target) as HTMLButtonElement).disabled).toBe(!exportAllowed(privateUser, target));
    }
    fireEvent.click(item('csv'));
    expect(onExport).not.toHaveBeenCalled();
  });
});
