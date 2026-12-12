import { parseRows } from '@/pages/SpreadsheetFromDataPage';
import { useSpreadsheetStore } from '@/spreadsheet/store';

describe('spreadsheet workspace helpers', () => {
  test('parseRows accepts arrays of objects and collects the columns in order', () => {
    expect(parseRows('')).toBeNull();
    expect(parseRows('{')).toBe('invalid');
    expect(parseRows('[1, 2]')).toBe('invalid');
    expect(parseRows('[]')).toBe('invalid');
    const parsed = parseRows('[{ "region": "North", "q1": 1 }, { "region": "South", "q2": 2 }]');
    expect(parsed).toEqual({
      rows: [{ region: 'North', q1: 1 }, { region: 'South', q2: 2 }],
      columns: ['region', 'q1', 'q2'],
    });
  });

  test('renameWorkbook, newWorkbook and hasContent', () => {
    const store = useSpreadsheetStore.getState();
    store.newWorkbook('Budget');
    expect(useSpreadsheetStore.getState().name).toBe('Budget');
    expect(useSpreadsheetStore.getState().hasContent()).toBe(false);
    useSpreadsheetStore.getState().setCellInput(0, 0, 'Region');
    expect(useSpreadsheetStore.getState().hasContent()).toBe(true);
    useSpreadsheetStore.getState().renameWorkbook('  ');
    expect(useSpreadsheetStore.getState().name).toBe('Budget');
    useSpreadsheetStore.getState().renameWorkbook('Budget 2027');
    expect(useSpreadsheetStore.getState().name).toBe('Budget 2027');
  });

  test('applyServerWorkbook keeps the sheet and adds one undo step', () => {
    const store = useSpreadsheetStore.getState();
    store.newWorkbook('Sort');
    useSpreadsheetStore.getState().setCellInput(0, 0, 'b');
    const wire = useSpreadsheetStore.getState().toWire();
    const changed = structuredClone(wire);
    const cell = changed.sheets[0].cells[0] as { value: unknown };
    cell.value = 'a';
    const before = useSpreadsheetStore.getState().past.length;
    useSpreadsheetStore.getState().applyServerWorkbook(changed, useSpreadsheetStore.getState().workbookBasis());
    expect(useSpreadsheetStore.getState().computed(0, 0)).toBe('a');
    expect(useSpreadsheetStore.getState().past.length).toBe(before + 1);
    useSpreadsheetStore.getState().undo();
    expect(useSpreadsheetStore.getState().computed(0, 0)).toBe('b');
  });
});

describe('F-01: server results only apply to the workbook state they were computed from', () => {
  const start = (value: string) => {
    useSpreadsheetStore.getState().newWorkbook('A');
    useSpreadsheetStore.getState().setCellInput(0, 0, value);
  };
  const withA1 = (wire: ReturnType<ReturnType<typeof useSpreadsheetStore.getState>['toWire']>, value: string) => {
    const copy = structuredClone(wire);
    const cell = copy.sheets[0].cells.find(item => item.row === 0 && item.col === 0)!;
    cell.value = value;
    return copy;
  };

  test('an unchanged workbook accepts the result with one undo step', () => {
    start('old A');
    const basis = useSpreadsheetStore.getState().workbookBasis();
    const response = withA1(useSpreadsheetStore.getState().toWire(), 'sorted');
    expect(useSpreadsheetStore.getState().applyServerWorkbook(response, basis)).toBe(true);
    expect(useSpreadsheetStore.getState().computed(0, 0)).toBe('sorted');
    useSpreadsheetStore.getState().undo();
    expect(useSpreadsheetStore.getState().computed(0, 0)).toBe('old A');
  });

  test('an edit made during the request is not overwritten', () => {
    start('old A');
    const basis = useSpreadsheetStore.getState().workbookBasis();
    const response = withA1(useSpreadsheetStore.getState().toWire(), 'old A');
    useSpreadsheetStore.getState().setCellInput(0, 0, 'new edit during request');
    expect(useSpreadsheetStore.getState().applyServerWorkbook(response, basis)).toBe(false);
    expect(useSpreadsheetStore.getState().computed(0, 0)).toBe('new edit during request');
  });

  test('switching to another workbook keeps its identity and content', () => {
    start('A content');
    const basis = useSpreadsheetStore.getState().workbookBasis();
    const response = useSpreadsheetStore.getState().toWire();
    useSpreadsheetStore.getState().newWorkbook('B');
    useSpreadsheetStore.getState().setCellInput(0, 0, 'B content');
    const projectB = useSpreadsheetStore.getState().projectId;
    expect(useSpreadsheetStore.getState().applyServerWorkbook(response, basis)).toBe(false);
    expect(useSpreadsheetStore.getState().projectId).toBe(projectB);
    expect(useSpreadsheetStore.getState().name).toBe('B');
    expect(useSpreadsheetStore.getState().computed(0, 0)).toBe('B content');
  });

  test('undo or a new import during the request also make the result stale', () => {
    start('first');
    useSpreadsheetStore.getState().setCellInput(0, 0, 'second');
    const basis = useSpreadsheetStore.getState().workbookBasis();
    const response = withA1(useSpreadsheetStore.getState().toWire(), 'from server');
    useSpreadsheetStore.getState().undo();
    expect(useSpreadsheetStore.getState().applyServerWorkbook(response, basis)).toBe(false);
    expect(useSpreadsheetStore.getState().computed(0, 0)).toBe('first');

    const basis2 = useSpreadsheetStore.getState().workbookBasis();
    useSpreadsheetStore.getState().loadWorkbook(useSpreadsheetStore.getState().toWire());
    expect(useSpreadsheetStore.getState().applyServerWorkbook(response, basis2)).toBe(false);
  });
});

describe('U-02: one import format definition for the import page and the editor', () => {
  const { spreadsheetImportFormats, importRefusal, acceptAttribute } = jest.requireActual('@/spreadsheet/importFormats');
  const user = (accountCapabilities?: string[]) => ({
    id: 'u', username: 'u', email: 'u@example.test', displayName: 'U', roles: [], permissions: [],
    accountCapabilities, organizations: [], activeOrganizationId: null, lastLoginAt: null,
  });

  test('TSV is offered wherever the account allows it', () => {
    const formats = spreadsheetImportFormats(user(['import.xlsx', 'import.csv', 'import.tsv']));
    expect(formats).toEqual(['xlsx', 'csv', 'tsv', 'json']);
    expect(acceptAttribute(formats)).toBe('.xlsx,.csv,.tsv,.json');
    expect(importRefusal({ name: 'data.tsv' }, formats)).toBeNull();
  });

  test('missing capabilities, XLS and the Workbook JSON variant', () => {
    const formats = spreadsheetImportFormats(user(['import.xlsx']));
    expect(formats).toEqual(['xlsx', 'json']);
    expect(importRefusal({ name: 'data.csv' }, formats)).toBe('permissions.formatDenied');
    expect(importRefusal({ name: 'old.xls' }, formats)).toBe('permissions.xlsDeferred');
    expect(spreadsheetImportFormats(user(['import.xlsx']), 'edit')).toEqual(['json']);
  });
});
