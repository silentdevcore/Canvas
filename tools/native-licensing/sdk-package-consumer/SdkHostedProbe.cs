#if SDK_HOSTED
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Hosting.Server.Features;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using PVAD.Licensing;

internal static class SdkHostedProbe
{
    internal static async Task RunAsync(string fixtures)
    {
        PvadLicense.LoadFromFile(Path.Combine(fixtures, "sdk-create-edit.json"));
        var builder = WebApplication.CreateBuilder();
        builder.Logging.ClearProviders();
        builder.WebHost.UseUrls("http://127.0.0.1:0");
        var completed = new TaskCompletionSource<int>(TaskCreationOptions.RunContinuationsAsynchronously);
        builder.Services.AddSingleton(completed);
        builder.Services.AddHostedService<CreationWorker>();
        await using var app = builder.Build();
        app.MapGet("/document", () =>
        {
            var document = PVAD.Generator.Pdf.CreateDocument();
            document.AddPage().DrawText("Hosted SDK", 20, 100, 12);
            return Results.File(document.ToBytes(), "application/pdf");
        });

        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(30));
        await app.StartAsync(timeout.Token);
        try
        {
            var addresses = app.Services.GetRequiredService<IServer>().Features.Get<IServerAddressesFeature>()!;
            using var client = new HttpClient { BaseAddress = new Uri(addresses.Addresses.Single()) };
            using var response = await client.GetAsync("/document", timeout.Token);
            response.EnsureSuccessStatusCode();
            var bytes = await response.Content.ReadAsByteArrayAsync(timeout.Token);
            if (response.Content.Headers.ContentType?.MediaType != "application/pdf" ||
                !bytes.AsSpan().StartsWith("%PDF-"u8))
                throw new InvalidDataException("Hosted SDK returned invalid PDF output.");
            var spreadsheetBytes = await completed.Task.WaitAsync(timeout.Token);
            Console.WriteLine(JsonSerializer.Serialize(new { httpPdfBytes = bytes.Length, workerSpreadsheetBytes = spreadsheetBytes }));
        }
        finally
        {
            await app.StopAsync(CancellationToken.None);
        }
    }

    private sealed class CreationWorker(TaskCompletionSource<int> completed) : BackgroundService
    {
        protected override Task ExecuteAsync(CancellationToken stoppingToken)
        {
            try
            {
                stoppingToken.ThrowIfCancellationRequested();
                var workbook = PVAD.Generator.Spreadsheet.CreateWorkbook();
                workbook.AddSheet("Worker").Cell("A1").Value(42);
                var bytes = workbook.ToXlsx();
                using var archive = new System.IO.Compression.ZipArchive(new MemoryStream(bytes));
                if (archive.GetEntry("xl/worksheets/sheet1.xml") is null)
                    throw new InvalidDataException("Worker did not create XLSX output.");
                completed.SetResult(bytes.Length);
            }
            catch (Exception exception)
            {
                completed.SetException(exception);
            }
            return Task.CompletedTask;
        }
    }
}
#endif
