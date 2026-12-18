using System.Text.Json;
using System.Security.Cryptography;
using System.Text;
using PVAD.WebApi.Services;

namespace PVAD.Api.Tests;

public sealed class PdfViewerAnnotationStoreRenameTests
{
    [Fact]
    public void Restart_preserves_existing_annotation_file_names_and_contents_without_rebranding()
    {
        var root = Directory.CreateTempSubdirectory("pvad-annotation-rename-").FullName;
        try
        {
            var mount = Path.Combine(root, "retained-pvad-mount");
            var organizationId = Guid.NewGuid();
            using var payload = JsonDocument.Parse("[{\"id\":\"note-1\",\"text\":\"Synthetic PVAD source text\"}]");
            var original = new PdfViewerAnnotationStore(mount).Save(organizationId, "synthetic-pvad-document", 1,
                "Synthetic PVAD source.pdf", DateTimeOffset.Parse("2026-10-21T00:00:00Z"), payload.RootElement);
            var path = Assert.Single(Directory.GetFiles(mount, "*.json", SearchOption.AllDirectories));
            var bytes = File.ReadAllBytes(path);
            var restarted = new PdfViewerAnnotationStore(mount);
            Assert.True(restarted.TryGet(organizationId, original.DocumentId, out var restored));
            Assert.Equal(original.DocumentId, restored.DocumentId);
            Assert.Equal(original.SourceName, restored.SourceName);
            Assert.Equal(original.Version, restored.Version);
            Assert.Equal(original.ExportedAt, restored.ExportedAt);
            Assert.Equal(original.SavedAt, restored.SavedAt);
            Assert.True(JsonElement.DeepEquals(original.Annotations, restored.Annotations));
            Assert.Equal(bytes, File.ReadAllBytes(path));
            Assert.Equal(path, Assert.Single(Directory.GetFiles(mount, "*.json", SearchOption.AllDirectories)));
            Assert.False(new PdfViewerAnnotationStore(Path.Combine(root, "different-mount"))
                .TryGet(organizationId, original.DocumentId, out _));
        }
        finally
        {
            Directory.Delete(root, recursive: true);
        }
    }

    [Fact]
    public void LegacyUnassignedSidecar_RemainsUnclaimedAndUnmodified()
    {
        var root = Directory.CreateTempSubdirectory("pvad-annotation-unassigned-").FullName;
        try
        {
            const string documentId = "legacy-document";
            var hash = Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(documentId)));
            var path = Path.Combine(root, hash + ".json");
            const string original = """{"documentId":"legacy-document","version":1,"sourceName":"old.pdf","annotations":[]}""";
            File.WriteAllText(path, original);
            var organizationId = Guid.NewGuid();
            var store = new PdfViewerAnnotationStore(root);
            Assert.False(store.TryGet(organizationId, documentId, out _));
            Assert.False(store.Delete(organizationId, documentId));
            using var annotations = JsonDocument.Parse("[]");
            store.Save(organizationId, documentId, 1, "new.pdf", DateTimeOffset.UtcNow, annotations.RootElement);
            Assert.Equal(original, File.ReadAllText(path));
            Assert.True(store.TryGet(organizationId, documentId, out var scoped));
            Assert.Equal("new.pdf", scoped.SourceName);
        }
        finally
        {
            Directory.Delete(root, recursive: true);
        }
    }
}
