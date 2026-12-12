using System.Text;

public sealed class DocumentationPdfExampleTests
{
    [Fact]
    public void CompleteExampleWritesActualPdfAndRefusesToOverwriteIt()
    {
        var directory = Directory.CreateTempSubdirectory("pvad-doc-example-").FullName;
        try
        {
            var path = Path.Combine(directory, "offer.pdf");
            FirstPdfExample.Write(path);
            var bytes = File.ReadAllBytes(path);
            Assert.True(bytes.Length > 100);
            var pdf = Encoding.ASCII.GetString(bytes);
            Assert.StartsWith("%PDF-", pdf);
            Assert.Contains("%%EOF", pdf);
            Assert.Single(System.Text.RegularExpressions.Regex.Matches(pdf, @"/Type\s*/Page\b"));
            Assert.Throws<IOException>(() => FirstPdfExample.Write(path));
            Assert.Equal(bytes, File.ReadAllBytes(path));
        }
        finally { Directory.Delete(directory, recursive: true); }
    }
}
