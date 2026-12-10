import { groupDroppedFiles, kindOf } from '@/features/home/fileRoutes';
import { handOverFiles, takeIncomingFiles } from '@/features/home/incomingFiles';
import { designerPermissions } from '@/auth/designerPermissions';
import type { DesignerUser } from '@/auth/designerAuth';

const file = (name: string, type = '') => new File(['x'], name, { type });

const user = (permissions: string[], accountCapabilities?: string[]): DesignerUser => ({
  id: 'u', username: 'u', email: 'u@example.test', displayName: 'U', roles: [], permissions,
  accountCapabilities, organizations: [], activeOrganizationId: null, lastLoginAt: null,
});

describe('start page file routes', () => {
  test('recognizes the kind of a file', () => {
    expect(kindOf(file('a.PDF'))).toBe('pdf');
    expect(kindOf(file('a.docx'))).toBe('document');
    expect(kindOf(file('scan.tif'))).toBe('image');
    expect(kindOf(file('photo', 'image/heic'))).toBe('image');
    expect(kindOf(file('budget.xlsx'))).toBe('spreadsheet');
    expect(kindOf(file('sales.repx'))).toBe('report');
    expect(kindOf(file('book.json'))).toBe('json');
    expect(kindOf(file('notes.xyz'))).toBe('unknown');
  });

  test('groups files by kind and marks routes the account does not include', () => {
    const everything = Object.values(designerPermissions);
    const groups = groupDroppedFiles(user(everything, ['import.docx']), [
      file('contract.pdf'), file('offer.docx'), file('one.png'), file('two.jpg'),
    ]);
    expect(groups.map(group => group.kind)).toEqual(['pdf', 'document', 'image']);
    const pdf = groups[0];
    expect(pdf.routes.map(route => route.key)).toEqual(['viewer', 'import']);
    expect(pdf.routes.find(route => route.key === 'import')?.denial).toBe('account');
    expect(pdf.routes.find(route => route.key === 'viewer')?.denial).toBeNull();
    expect(groups[2].files).toHaveLength(2);
    expect(groups[2].routes[0]).toMatchObject({ key: 'images', multiple: true });
  });

  test('a missing role locks the route', () => {
    const groups = groupDroppedFiles(user([designerPermissions.pdfViewerRead]), [file('budget.csv')]);
    expect(groups[0].routes[0]).toMatchObject({ key: 'spreadsheet', denial: 'role' });
  });

  test('handed-over files are taken once, and only by their target', () => {
    const files = [file('a.docx')];
    handOverFiles('convert', files);
    expect(takeIncomingFiles('import')).toBeNull();
    expect(takeIncomingFiles('convert')).toBe(files);
    expect(takeIncomingFiles('convert')).toBeNull();
  });
});
