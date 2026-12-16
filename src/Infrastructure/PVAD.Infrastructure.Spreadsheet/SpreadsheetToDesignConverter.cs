using System.Text.Json;
using PVAD.Core.Contracts;
using PVAD.Licensing;

namespace PVAD.Infrastructure.Spreadsheet;

/// <summary>
/// Bridges the Spreadsheet SDK into the document model: maps a worksheet to a PVAD <c>table</c>
/// <see cref="ElementDto"/> inside a <see cref="DesignExportDto"/>, so a sheet can be embedded in a
/// PDF/Word/HTML document via the existing exporters. A sheet longer than an A4 page continues on further pages with the
/// title rows repeated (one table per page). Uses each cell's (computed) value as the cell text, formatted
/// with the cell's number format independent of the machine's culture (<see cref="SpreadsheetCellText"/>).
/// </summary>
public sealed class SpreadsheetToDesignConverter
{
    private const int RowHeight = 22;
    // A4 portrait (842 pt) less 24 pt above and below the table.
    private const int RowsPerPage = (842 - 2 * 24) / RowHeight;

    public DesignExportDto Convert(SpreadsheetDto workbook, int sheetIndex = 0, bool gridlines = false)
    {
        PvadLicense.Require(PvadLicenseProducts.Spreadsheet);
        var sheet = workbook.Sheets.Count > sheetIndex && sheetIndex >= 0
            ? workbook.Sheets[sheetIndex]
            : workbook.Sheets.FirstOrDefault() ?? new SheetDto();

        int maxRow = -1, maxCol = -1;
        foreach (var c in sheet.Cells)
        {
            if (c.Row > maxRow) maxRow = c.Row;
            if (c.Col > maxCol) maxCol = c.Col;
        }
        var rows = maxRow + 1;
        var cols = maxCol + 1;

        var cellData = new string[Math.Max(rows, 0)][];
        for (var r = 0; r < rows; r++)
        {
            cellData[r] = new string[cols];
            Array.Fill(cellData[r], "");
        }

        var cellStyles = new List<CellStyleDto>();
        foreach (var c in sheet.Cells)
        {
            if (c.Row < rows && c.Col < cols) cellData[c.Row][c.Col] = SpreadsheetCellText.Format(c.Value, c.NumberFormat);
            if (c.Style is not null)
            {
                c.Style.Row = c.Row;
                c.Style.Col = c.Col;
                cellStyles.Add(c.Style);
            }
        }

        double[]? columnWidths = null;
        if (cols > 0)
        {
            columnWidths = new double[cols];
            Array.Fill(columnWidths, 64d);
            foreach (var col in sheet.Columns)
                if (col.Index >= 0 && col.Index < cols && col.Width is { } w)
                    columnWidths[col.Index] = w * 7d; // Excel char-units → points (approx)
        }

        // W19: a sheet longer than a page continues on further pages instead of being cut off. Title rows (the frozen
        // rows, or the header row of a gridlined sheet) repeat at the top of every page; manual row page breaks start
        // a new page after the given row.
        var titleRows = Math.Min(sheet.FrozenRows > 0 ? sheet.FrozenRows : gridlines ? 1 : 0, Math.Max(rows - 1, 0));
        titleRows = Math.Min(titleRows, RowsPerPage / 2);
        var breaks = new HashSet<int>(sheet.PageSetup?.RowPageBreaks ?? []);
        var chunks = new List<(int Start, int End)>();
        for (var start = titleRows > 0 && rows > titleRows ? titleRows : 0; start < rows || chunks.Count == 0;)
        {
            var room = RowsPerPage - (start > 0 ? titleRows : 0);
            var end = Math.Min(rows, start + Math.Max(room, 1));
            for (var row = start; row < end - 1; row++)
                if (breaks.Contains(row)) { end = row + 1; break; }
            chunks.Add((start, end));
            if (end <= start) break;
            start = end;
        }

        var pages = new List<PageDto>();
        for (var index = 0; index < chunks.Count; index++)
        {
            var (start, end) = chunks[index];
            // The first page starts with the sheet's own first rows; later pages repeat the title rows.
            var sourceRows = (index == 0 ? Enumerable.Range(0, end) : Enumerable.Range(0, titleRows).Concat(Enumerable.Range(start, end - start))).ToArray();
            var pageCells = sourceRows.Select(row => cellData[row]).ToArray();
            var pageStyles = chunks.Count == 1 ? cellStyles : StylesFor(cellStyles, sourceRows);
            var element = new ElementDto
            {
                Id = index == 0 ? "sheet-table" : $"sheet-table-{index + 1}",
                Type = "table",
                Name = sheet.Name,
                X = 24,
                Y = 24,
                Width = columnWidths?.Sum() ?? Math.Max(cols * 80, 200),
                Height = Math.Max(pageCells.Length * RowHeight, 60),
                CellData = pageCells.Length > 0 ? pageCells : null,
                ColumnWidths = columnWidths,
                CellStyles = pageStyles.Count > 0 ? pageStyles.ToArray() : null,
            };

            if (gridlines) // render like a worksheet: a light grid + a styled header row
            {
                element.HeaderRow = pageCells.Length > 0;
                element.Style = new Dictionary<string, object> { ["borderColor"] = "#cccccc", ["borderWidth"] = 0.5 };
            }
            pages.Add(new PageDto { Id = $"p{index + 1}", Elements = [element] });
        }

        return new DesignExportDto
        {
            Id = string.IsNullOrEmpty(workbook.Id) ? "workbook" : workbook.Id,
            Name = string.IsNullOrWhiteSpace(sheet.Name) ? workbook.Name : sheet.Name,
            Pages = pages,
            PageSettings = new PageSettingsDto { Width = 595, Height = 842, Orientation = "portrait" },
        };
    }

    // Per-cell styles of the rows on one page, re-addressed to the page's row numbers.
    private static List<CellStyleDto> StylesFor(List<CellStyleDto> styles, int[] sourceRows)
    {
        var position = new Dictionary<int, List<int>>();
        for (var index = 0; index < sourceRows.Length; index++)
        {
            if (!position.TryGetValue(sourceRows[index], out var list)) position[sourceRows[index]] = list = [];
            list.Add(index);
        }
        var result = new List<CellStyleDto>();
        foreach (var style in styles)
            if (position.TryGetValue(style.Row, out var targets))
                foreach (var target in targets)
                {
                    var copy = JsonSerializer.Deserialize<CellStyleDto>(JsonSerializer.Serialize(style))!;
                    copy.Row = target;
                    result.Add(copy);
                }
        return result;
    }
}
