import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { documentationCode } from './designer-examples.mjs';
const directory = mkdtempSync(join(tmpdir(), 'pvad-docs-csharp-'));
const core = fileURLToPath(new URL('../../src/Core/PVAD.Core/PVAD.Core.csproj', import.meta.url));
const http = documentationCode('rest-api').find(block => block.lang === 'http').code;
const design = JSON.parse(http.split('\n\n')[1].split('\n────────────────')[0]);
try {
  writeFileSync(join(directory, 'Verify.csproj'), `<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net10.0</TargetFramework><ImplicitUsings>enable</ImplicitUsings><Nullable>enable</Nullable></PropertyGroup><ItemGroup><ProjectReference Include="${core}" /></ItemGroup></Project>`);
  writeFileSync(join(directory, 'Program.cs'), documentationCode('csharp-examples').map(block => block.code).join('\n\n') + `
if (imported.Pages.Count != 1 || template.Pages[0].Elements[0].Style?["fontSize"] is not int size || size != 28)
    throw new Exception("Canonical DTO example did not preserve content");
var roundtrip = JsonSerializer.Deserialize<DesignExportDto>(exportedJson, exportOptions)!;
if (roundtrip.Pages[0].Elements[0].Content != "INVOICE") throw new Exception("Roundtrip failed");
using var client = new HttpClient(new ExampleHandler()) { BaseAddress = new Uri("https://example.test") };
var bytes = await RenderStoredTemplateAsync(client, "invoice / 1", new { customer = "Synthetic" });
if (bytes.Length == 0) throw new Exception("No response bytes");
Console.WriteLine("Designer documentation C# compilation, DTO roundtrip and HTTP request composition passed.");
sealed class ExampleHandler : HttpMessageHandler {
    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token) {
        if (request.RequestUri!.PathAndQuery != "/api/pvad/templates/render?templateId=invoice%20%2F%201") throw new Exception("Wrong query path");
        var payload = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(token)).RootElement;
        if (payload.GetProperty("customer").GetString() != "Synthetic" || payload.TryGetProperty("template", out _)) throw new Exception("Wrong body shape");
        return new HttpResponseMessage(System.Net.HttpStatusCode.OK) { Content = new ByteArrayContent(new byte[] { 1, 2, 3 }) };
    }
}
`);
  writeFileSync(join(directory, 'invoice.json'), JSON.stringify(design));
  const result = spawnSync('dotnet', ['run', '--project', join(directory, 'Verify.csproj'), '--verbosity', 'quiet', '-p:NuGetAudit=false', '-p:BuildInParallel=false', '-p:UseSharedCompilation=false', '-nodeReuse:false'], { cwd: directory, encoding: 'utf8', timeout: 180000, env: { ...process.env, MSBUILDDISABLENODEREUSE: '1' } });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = result.status ?? 1;
} finally { rmSync(directory, { recursive: true, force: true }); }
