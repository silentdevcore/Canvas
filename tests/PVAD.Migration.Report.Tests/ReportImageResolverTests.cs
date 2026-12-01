using PVAD.Core.Contracts;

namespace PVAD.Migration.Report.Tests;

public sealed class ReportImageResolverTests
{
    private static readonly string Png = Convert.ToBase64String([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0]);
    private static readonly string Jpeg = Convert.ToBase64String([0xFF, 0xD8, 0xFF, 0xE0, 0, 0x10]);

    private static ElementDto Image(string id, string? name, string? content = null, string? binding = null) =>
        new() { Id = id, Name = name, Type = "image", Content = content, Binding = binding };

    [Fact]
    public void Classifies_images_and_embeds_matching_uploads_by_name_path_or_file_name()
    {
        var design = new DesignExportDto
        {
            Pages = [new PageDto { Id = "p1", Elements = [
                Image("e1", "logo", "data:image/png;base64,AAAA"),
                Image("e2", "signature"),
                Image("e3", "footer", @"C:\Reports\footer.png"),
                Image("e4", "photo", "{{Employee.Photo}}", binding: "Employee.Photo"),
                Image("e5", "stamp"),
                Image("e6", "banner", "https://intranet.example/banner.jpg"),
                new ElementDto { Id = "t1", Name = "title", Type = "text", Content = "Invoice" },
            ] }],
            SharedElements = [Image("s1", null)],
        };

        var images = ReportImageResolver.Resolve(design, new Dictionary<string, string>
        {
            ["signature"] = Png,
            ["FOOTER.PNG"] = Jpeg,
            ["stamp"] = Convert.ToBase64String("not an image"u8.ToArray()),
            ["https://intranet.example/banner.jpg"] = "data:image/jpeg;base64," + Jpeg,
        });

        Assert.Equal(
            [("logo", ReportImageStatus.Embedded), ("signature", ReportImageStatus.Provided), ("footer", ReportImageStatus.Provided),
             ("photo", ReportImageStatus.Bound), ("stamp", ReportImageStatus.Missing), ("banner", ReportImageStatus.Provided),
             ("s1", ReportImageStatus.Missing)],
            images.Select(image => (image.Key, image.Status)));
        var elements = design.Pages[0].Elements;
        Assert.Equal($"data:image/png;base64,{Png}", elements[1].Content);
        Assert.Equal($"data:image/jpeg;base64,{Jpeg}", elements[2].Content);
        Assert.Equal(@"C:\Reports\footer.png", images[2].Reference);
        Assert.Equal("FOOTER.PNG", images[2].ProvidedBy);
        Assert.Null(elements[4].Content);
        Assert.Equal("data:image/png;base64,AAAA", elements[0].Content);
    }

    [Fact]
    public void Without_uploads_external_references_stay_visible_as_external()
    {
        var design = new DesignExportDto { Pages = [new PageDto { Id = "p1", Elements = [Image("e1", "footer", "footer.png")] }] };

        var image = Assert.Single(ReportImageResolver.Resolve(design, null));

        Assert.Equal((ReportImageStatus.External, "footer.png"), (image.Status, image.Reference));
        Assert.Equal("footer.png", design.Pages[0].Elements[0].Content);
    }

    [Fact]
    public void A_converted_rdl_report_lists_its_external_image_and_takes_the_uploaded_file()
    {
        var source = """
            <?xml version="1.0" encoding="utf-8"?>
            <Report xmlns="http://schemas.microsoft.com/sqlserver/reporting/2016/01/reportdefinition" Name="Invoice">
              <ReportSections><ReportSection><Body><ReportItems>
                <Image Name="logo">
                  <Source>External</Source><Value>file:///C:/Reports/logo.png</Value>
                  <Top>0in</Top><Left>0in</Left><Height>1in</Height><Width>2in</Width>
                </Image>
              </ReportItems><Height>2in</Height></Body><Page><PageHeight>11in</PageHeight><PageWidth>8.5in</PageWidth></Page></ReportSection></ReportSections>
            </Report>
            """;
        var design = ReportMigrationProviders.Create("rdl").Convert(source).Design;

        var image = Assert.Single(ReportImageResolver.Resolve(design, new Dictionary<string, string> { ["logo.png"] = Png }));

        Assert.Equal(("logo", ReportImageStatus.Provided, "logo.png"), (image.Key, image.Status, image.ProvidedBy));
        Assert.StartsWith("data:image/png;base64,", design.Pages.SelectMany(page => page.Elements).Single(element => element.Type == "image").Content);
    }
}
