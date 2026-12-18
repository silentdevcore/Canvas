using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;

namespace PVAD.WebApi.Services;

public sealed class PdfViewerAnnotationStore
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = true,
    };

    private readonly string _storageRoot;

    public PdfViewerAnnotationStore(IConfiguration configuration, IWebHostEnvironment environment)
        : this(ResolveStorageRoot(configuration, environment))
    {
    }

    public PdfViewerAnnotationStore(string storageRoot)
    {
        _storageRoot = storageRoot;
        Directory.CreateDirectory(_storageRoot);
    }

    public StoredPdfViewerAnnotations Save(
        Guid organizationId,
        string documentId,
        int version,
        string? sourceName,
        DateTimeOffset exportedAt,
        JsonElement annotations)
    {
        var stored = new StoredPdfViewerAnnotations(
            organizationId,
            documentId.Trim(),
            version,
            sourceName,
            exportedAt,
            DateTimeOffset.UtcNow,
            annotations.Clone());

        WriteToDisk(stored);
        return stored;
    }

    public bool TryGet(Guid organizationId, string documentId, out StoredPdfViewerAnnotations annotations)
    {
        annotations = null!;
        var path = GetPath(organizationId, documentId);
        if (!File.Exists(path))
            return false;

        try
        {
            var stored = JsonSerializer.Deserialize<StoredPdfViewerAnnotations>(File.ReadAllText(path), JsonOptions);
            if (stored is null || stored.OrganizationId != organizationId ||
                !string.Equals(stored.DocumentId, documentId.Trim(), StringComparison.Ordinal))
                return false;

            annotations = stored;
            return true;
        }
        catch (JsonException)
        {
            return false;
        }
        catch (IOException)
        {
            return false;
        }
    }

    public bool Delete(Guid organizationId, string documentId)
    {
        var path = GetPath(organizationId, documentId);
        if (!File.Exists(path))
            return false;

        File.Delete(path);
        return true;
    }

    private void WriteToDisk(StoredPdfViewerAnnotations stored)
    {
        var path = GetPath(stored.OrganizationId, stored.DocumentId);
        var directory = Path.GetDirectoryName(path)!;
        Directory.CreateDirectory(directory);
        var tempPath = Path.Combine(directory, $"{Path.GetFileNameWithoutExtension(path)}.{Guid.NewGuid():N}.tmp");
        try
        {
            File.WriteAllText(tempPath, JsonSerializer.Serialize(stored, JsonOptions));
            File.Move(tempPath, path, overwrite: true);
        }
        finally
        {
            File.Delete(tempPath);
        }
    }

    private string GetPath(Guid organizationId, string documentId)
    {
        if (organizationId == Guid.Empty)
            throw new ArgumentException("An organization is required.", nameof(organizationId));

        return Path.Combine(_storageRoot, organizationId.ToString("N"), $"{HashDocumentId(documentId)}.json");
    }

    private static string ResolveStorageRoot(IConfiguration configuration, IWebHostEnvironment environment)
    {
        var configured = configuration["PdfViewer:AnnotationStoragePath"];
        if (string.IsNullOrWhiteSpace(configured))
            return Path.Combine(environment.ContentRootPath, "App_Data", "pdf-viewer-annotations");

        return Path.IsPathRooted(configured)
            ? configured
            : Path.Combine(environment.ContentRootPath, configured);
    }

    private static string HashDocumentId(string documentId)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(documentId.Trim()));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }
}

public sealed record StoredPdfViewerAnnotations(
    Guid OrganizationId,
    string DocumentId,
    int Version,
    string? SourceName,
    DateTimeOffset ExportedAt,
    DateTimeOffset SavedAt,
    JsonElement Annotations);
