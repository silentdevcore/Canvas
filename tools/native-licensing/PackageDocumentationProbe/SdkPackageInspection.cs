using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Xml;
using System.Xml.Linq;

internal static class SdkPackageInspection
{
    internal static object Inspect(string path)
    {
        using var archive = ZipFile.OpenRead(path);
        if (archive.Entries.Count > 10000) throw new InvalidDataException("Too many package entries.");
        var files = new SortedDictionary<string, string>(StringComparer.Ordinal);
        var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var forbiddenExtensions = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
            { ".cs", ".pdb", ".map", ".pem", ".snk", ".pfx", ".snupkg" };
        XDocument? nuspec = null;
        foreach (var entry in archive.Entries.Where(entry => !entry.FullName.EndsWith('/')))
        {
            var name = entry.FullName;
            if (!names.Add(name) || name.Contains('\\') || name.StartsWith('/') ||
                name.Split('/').Any(segment => segment is "" or "." or "..") ||
                forbiddenExtensions.Contains(Path.GetExtension(name)) ||
                name == ".signature.p7s" || entry.Length > 128 * 1024 * 1024)
                throw new InvalidDataException("Unexpected SDK rehearsal package content: " + name);
            using var stream = entry.Open();
            using var content = new MemoryStream();
            stream.CopyTo(content);
            var bytes = content.ToArray();
            var text = Encoding.UTF8.GetString(bytes);
            if (text.Contains("-----BEGIN PRIVATE KEY-----", StringComparison.Ordinal) ||
                text.Contains("-----BEGIN EC PRIVATE KEY-----", StringComparison.Ordinal) ||
                text.Contains("-----BEGIN RSA PRIVATE KEY-----", StringComparison.Ordinal))
                throw new InvalidDataException("Private signing material is forbidden in the package.");
            files.Add(name, Convert.ToHexStringLower(SHA256.HashData(bytes)));
            if (name.EndsWith(".nuspec", StringComparison.OrdinalIgnoreCase))
            {
                if (nuspec is not null) throw new InvalidDataException("Multiple nuspec files.");
                using var reader = XmlReader.Create(new MemoryStream(bytes), new XmlReaderSettings
                    { DtdProcessing = DtdProcessing.Prohibit, XmlResolver = null, MaxCharactersInDocument = 1024 * 1024 });
                nuspec = XDocument.Load(reader);
            }
        }
        var metadata = nuspec?.Root?.Elements().Single(element => element.Name.LocalName == "metadata")
            ?? throw new InvalidDataException("Package metadata is missing.");
        string Value(string key) => metadata.Elements().Single(element => element.Name.LocalName == key).Value;
        var dependencies = metadata.Descendants().Where(element => element.Name.LocalName == "dependency")
            .Select(element => new
            {
                id = (string?)element.Attribute("id"),
                version = (string?)element.Attribute("version"),
            }).OrderBy(dependency => dependency.id, StringComparer.Ordinal).ToArray();
        return new { id = Value("id"), version = Value("version"), description = Value("description"), dependencies, files };
    }
}
