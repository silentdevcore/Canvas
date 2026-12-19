#if SDK_PDF && SDK_WORD && SDK_SPREADSHEET
using System.Diagnostics;
using System.IO.Compression;
using System.Text.Json;
using PVAD.Core.Contracts;
using PVAD.Licensing;
using PdfFacade = PVAD.Generator.Pdf;
using WordFacade = PVAD.Generator.Word;
using SpreadsheetFacade = PVAD.Generator.Spreadsheet;

internal static class SdkLoadProbe
{
    public static void Run(string fixtures)
    {
        PvadLicense.LoadFromFile(Path.Combine(fixtures, "sdk-create-edit.json"));
        var reports = new List<object>();
        using var process = Process.GetCurrentProcess();
        long sampledWorkingSetBytes = 0;
        void SampleMemory()
        {
            process.Refresh();
            sampledWorkingSetBytes = Math.Max(sampledWorkingSetBytes, process.WorkingSet64);
        }
        SampleMemory();
        var workloads = new (string Name, Func<int, byte[]> Generate, string ZipEntry, int[] Sizes)[]
        {
            ("pdf", CreatePdf, "", [1, 10, 50]),
            ("word", CreateWord, "word/document.xml", [1, 10, 50]),
            ("spreadsheet", CreateSpreadsheet, "xl/worksheets/sheet1.xml", [10, 100, 1000])
        };

        foreach (var workload in workloads)
        {
            Validate(workload.Generate(workload.Sizes[0]), workload.ZipEntry);
            foreach (var size in workload.Sizes)
            {
                const int repetitions = 5;
                var timings = new double[repetitions];
                long outputBytes = 0;
                var allocatedBefore = GC.GetTotalAllocatedBytes(precise: true);
                for (var index = 0; index < repetitions; index++)
                {
                    var timer = Stopwatch.StartNew();
                    var bytes = workload.Generate(size);
                    timer.Stop();
                    timings[index] = timer.Elapsed.TotalMilliseconds;
                    Validate(bytes, workload.ZipEntry);
                    outputBytes += bytes.Length;
                    SampleMemory();
                }
                Array.Sort(timings);
                reports.Add(new
                {
                    product = workload.Name, size, repetitions, medianMs = timings[repetitions / 2],
                    maxMs = timings[^1], outputBytes,
                    allocatedBytes = GC.GetTotalAllocatedBytes(precise: true) - allocatedBefore
                });
            }
        }

        const int parallelism = 4;
        const int documentsPerWorker = 3;
        var parallelTimer = Stopwatch.StartNew();
        Parallel.For(0, parallelism, new ParallelOptions { MaxDegreeOfParallelism = parallelism }, _ =>
        {
            for (var index = 0; index < documentsPerWorker; index++)
                foreach (var workload in workloads)
                    Validate(workload.Generate(workload.Sizes[1]), workload.ZipEntry);
        });
        parallelTimer.Stop();
        SampleMemory();
        Console.WriteLine(JsonSerializer.Serialize(new
        {
            runtime = Environment.Version.ToString(),
            logicalProcessors = Environment.ProcessorCount,
            workloads = reports,
            parallelism, parallelDocuments = parallelism * documentsPerWorker * workloads.Length,
            parallelElapsedMs = parallelTimer.Elapsed.TotalMilliseconds,
            peakWorkingSetBytes = process.PeakWorkingSet64 > 0 ? (long?)process.PeakWorkingSet64 : null,
            sampledWorkingSetBytes, managedHeapBytes = GC.GetTotalMemory(false)
        }));
    }

    private static byte[] CreatePdf(int pages)
    {
        var document = PdfFacade.CreateDocument();
        for (var page = 0; page < pages; page++)
            document.AddPage(300, 180).DrawText($"SDK load page {page + 1}", 20, 100, 12);
        return document.ToBytes();
    }

    private static byte[] CreateWord(int pages)
    {
        var design = new DesignExportDto
        {
            Id = "sdk-load", Name = "SDK load",
            PageSettings = new PageSettingsDto { Width = 595, Height = 842 },
            Pages = Enumerable.Range(0, pages).Select(index => new PageDto
            {
                Id = $"page-{index}",
                Elements = [new ElementDto
                {
                    Id = $"text-{index}", Type = "text", Content = $"SDK load page {index + 1}",
                    X = 30, Y = 40, Width = 300, Height = 30
                }]
            }).ToList()
        };
        return WordFacade.Export(design);
    }

    private static byte[] CreateSpreadsheet(int rows)
    {
        var workbook = SpreadsheetFacade.CreateWorkbook();
        var sheet = workbook.AddSheet("Data");
        for (var row = 1; row <= rows; row++)
        {
            sheet.Cell(row, 1).Value(row);
            sheet.Cell(row, 2).Formula($"=A{row}*2");
        }
        return workbook.ToXlsx();
    }

    private static void Validate(byte[] bytes, string entry)
    {
        if (entry.Length == 0)
        {
            if (!bytes.AsSpan().StartsWith("%PDF-"u8)) throw new InvalidDataException("Invalid PDF.");
            return;
        }
        using var archive = new ZipArchive(new MemoryStream(bytes));
        if (archive.GetEntry(entry) is null) throw new InvalidDataException("Missing OpenXML document part.");
    }
}
#endif
