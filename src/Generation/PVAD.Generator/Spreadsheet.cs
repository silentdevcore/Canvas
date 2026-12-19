using PVAD.Infrastructure.Spreadsheet;

namespace PVAD.Generator;

/// <summary>
/// Additive PVADE facade for spreadsheet generation.
/// </summary>
public static class Spreadsheet
{
    /// <summary>
    /// Creates a licensed workbook for authoring worksheets and cells.
/// Use <see cref="PvadWorkbook.ToXlsx"/> or save to a supported file extension.
    /// </summary>
    public static PvadWorkbook CreateWorkbook(string name = "Workbook") =>
        new(name);
}
