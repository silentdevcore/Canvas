using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using PVAD.Pdf;
using PVAD.Pdf.Serialization;
using PVAD.Infrastructure.Pdf.Charts;
using DesignLayoutPlanner = PVAD.Core.Primitives.DesignLayoutPlanner;
using PageLayoutResolver = PVAD.Core.Primitives.PageLayoutResolver;

namespace PVAD.WebApi.Infrastructure;

public static class DesignJsonMapper
{
    private static readonly IChartRenderer ChartRenderer = new PvadChartPdfRenderer();
    /// <summary>
    /// Builds PDF security and archival-compliance save options for a design.
    /// </summary>
    public static PdfSaveOptions? BuildSaveOptions(DesignExportDto design)
    {
        var settings = design.PageSettings;
        PdfTrustSettingsValidator.ThrowIfInvalid(settings);
        var enc = settings?.Encryption;
        var complianceProfile = settings?.ComplianceProfile?.Trim() switch
        {
            null or "" or "None" => PdfComplianceProfile.None,
            "PdfA2B" => PdfComplianceProfile.PdfA2B,
            "PdfA3B" => PdfComplianceProfile.PdfA3B,
            var value => throw new InvalidDataException($"Unsupported PDF compliance profile '{value}'.")
        };
        var accessibilityProfile = settings?.AccessibilityProfile?.Trim() switch
        {
            null or "" or "None" => PdfAccessibilityProfile.None,
            "PdfUa1" => PdfAccessibilityProfile.PdfUa1,
            var value => throw new InvalidDataException($"Unsupported PDF accessibility profile '{value}'.")
        };

        if ((enc is null || !enc.Enabled) && complianceProfile == PdfComplianceProfile.None
            && accessibilityProfile == PdfAccessibilityProfile.None)
            return null;

        if (enc is null || !enc.Enabled)
        {
            return new PdfSaveOptions { ComplianceProfile = complianceProfile, AccessibilityProfile = accessibilityProfile };
        }

        var p = enc.Permissions ?? new PdfEncryptionPermissionsDto();
        var permissions = PdfPermissions.None;
        if (p.Print) permissions |= PdfPermissions.Print;
        if (p.Modify) permissions |= PdfPermissions.Modify;
        if (p.Copy) permissions |= PdfPermissions.Copy;
        if (p.Annotate) permissions |= PdfPermissions.AnnotateAndFillForms;
        if (p.FillForms) permissions |= PdfPermissions.FillForms;
        if (p.ExtractAccessibility) permissions |= PdfPermissions.ExtractForAccessibility;
        if (p.Assemble) permissions |= PdfPermissions.Assemble;
        if (p.PrintHighResolution) permissions |= PdfPermissions.PrintHighResolution;

        var algorithm = enc.Algorithm?.Trim().ToUpperInvariant() switch
        {
            "AES256" => PdfEncryptionAlgorithm.Aes256,
            "RC4_128" => PdfEncryptionAlgorithm.Rc4_128,
            "AES128" => PdfEncryptionAlgorithm.Aes128,
            _ => throw new InvalidDataException(
                $"Unsupported PDF encryption algorithm '{enc.Algorithm}'. Use Aes256, Aes128 compatibility, or explicit legacy Rc4_128.")
        };

        return new PdfSaveOptions
        {
            ComplianceProfile = complianceProfile,
            AccessibilityProfile = accessibilityProfile,
            Encryption = new PdfEncryptionOptions
            {
                UserPassword = enc.UserPassword,
                OwnerPassword = enc.OwnerPassword,
                Permissions = permissions,
                Algorithm = algorithm
            }
        };
    }

    public static PdfDocument MapToPdfDocument(
        DesignExportDto design,
        PdfFontLoader? fontLoader = null,
        string? targetLanguage = null,
        DateTimeOffset? renderInstant = null)
    {
#pragma warning disable PVAD0001 // Public mapping retains ordinary PDF admission.
        var document = new PdfDocument();
#pragma warning restore PVAD0001
        PopulatePdfDocument(document, design, fontLoader, targetLanguage, renderInstant);
        return document;
    }

    // Only the built-in OCR result reaches this byte-only adapter; no public callback or handle escapes.
    internal static byte[] RenderImportedImage(DesignExportDto design, PdfFontLoader? fontLoader) =>
        PdfWriter.RenderOcrResult(document => PopulatePdfDocument(document, design, fontLoader, null, null));

    private static void PopulatePdfDocument(
        PdfDocument document, DesignExportDto design, PdfFontLoader? fontLoader,
        string? targetLanguage, DateTimeOffset? renderInstant)
    {
        if (design.Pages.SelectMany(page => page.Elements).Concat(design.SharedElements).Any(element => element.LayoutTransform is not null)) PVAD.Core.ProjectFormats.PvadLayerTree.Validate(design);
        var hiddenLayers = PVAD.Core.ProjectFormats.PvadLayerTree.HiddenElementIds(design);
        var instant = renderInstant ?? DateTimeOffset.UtcNow;
        // Query-param language > JSON body targetLanguage > systemLanguage
        targetLanguage ??= design.PageSettings?.TargetLanguage;
        // Per-language data bindings replace the element's content before any substitution.
        design = PVAD.Core.Primitives.DesignDataLanguage.ForLanguage(design, targetLanguage ?? design.PageSettings?.SystemLanguage);

        // Resolve localized property values and apply them as content substitutions.
        var resolvedProps = LocalizedPropertyResolver.Resolve(
            design.PageSettings?.LocalizedProperties,
            targetLanguage ?? design.PageSettings?.SystemLanguage,
            design.PageSettings?.SystemLanguage);
        var evaluationProps = BuildEvaluationProperties(design, resolvedProps);

        if (evaluationProps.Count > 0)
            design = ApplyPropertySubstitutions(design, evaluationProps);

        document.FontLoader = fontLoader;
        document.Info.Title   = string.IsNullOrWhiteSpace(design.PageSettings?.Metadata?.Title)
            ? design.Name
            : design.PageSettings.Metadata.Title;
        document.Info.Author  = design.PageSettings?.Metadata?.Author  ?? "";
        document.Info.Subject = design.PageSettings?.Metadata?.Subject ?? design.Category ?? "";
        document.Info.Keywords = design.PageSettings?.Metadata?.Keywords ?? "";
        document.Info.Creator = "PVAD PDF Renderer";
        document.Language = design.PageSettings?.TargetLanguage ?? design.PageSettings?.SystemLanguage;

        var ps = design.PageSettings ?? new PageSettingsDto();
        var plannedPages = DesignLayoutPlanner.BuildPages(design);
        var chartMetadata = PVAD.Core.Primitives.ChartMetadataCodec.Encode(plannedPages);
        if (!string.IsNullOrWhiteSpace(chartMetadata))
            document.Info.CustomProperties[PVAD.Core.Primitives.ChartMetadataCodec.PdfInfoKey] = chartMetadata;
        var totalPages = plannedPages.Count;
        var sourcePages = design.Pages ?? [];
        // Shared elements are repeating headers/footers and must not duplicate the logical reading order.
        var sharedElementIds = (design.SharedElements ?? [])
            .Select(element => element.Id)
            .Where(id => !string.IsNullOrWhiteSpace(id))
            .ToHashSet(StringComparer.Ordinal);

        // Collect elements with a cross-page scope (watermarks, page-number overlays, etc.)
        // These must be rendered on every page that matches their scope, regardless of which
        // page they were originally placed on.
        var effectiveLang = targetLanguage ?? design.PageSettings?.SystemLanguage;
        var scopedElements = sourcePages
            .SelectMany(p => p.Elements ?? [])
            .Where(e => e.Hidden != true && !hiddenLayers.Contains(e.Id) && e.PageScope is not (null or "current") &&
                VisibleExpressionAllows(e, evaluationProps) &&
                (e.ElementLanguage is null || string.Equals(
                    LocalizedPropertyResolver.NormalizeTag(e.ElementLanguage),
                    LocalizedPropertyResolver.NormalizeTag(effectiveLang ?? ""),
                    StringComparison.OrdinalIgnoreCase)))
            .ToList();

        // ── Add PDF bookmarks BEFORE page rendering so case "toc" can read them ─
        for (var bi = 0; bi < plannedPages.Count; bi++)
        {
            foreach (var bel in plannedPages[bi].Elements.Where(e =>
                e.HeadingLevel is >= 1 and <= 3 &&
                e.Hidden != true && !hiddenLayers.Contains(e.Id) &&
                VisibleExpressionAllows(e, evaluationProps)))
            {
                var bmTitle = Regex.Replace((bel.Content ?? bel.HtmlContent ?? "").Trim(), "<[^>]+>", "").Trim();
                if (string.IsNullOrWhiteSpace(bmTitle))
                    bmTitle = $"Heading {bel.HeadingLevel}";
                document.AddBookmark(bmTitle, bi + 1, bel.HeadingLevel!.Value);
            }
        }

        for (var pi = 0; pi < plannedPages.Count; pi++)
        {
            var plannedPage = plannedPages[pi];
            var layout = plannedPage.Layout;
            var pageWidth = layout.Width ?? PageLayoutResolver.DefaultWidth;
            var pageHeight = layout.Height ?? PageLayoutResolver.DefaultHeight;
            var margins = layout.Margins ?? new MarginsDto();
            var marginLeft = margins.Left;
            var marginTop = margins.Top;
            var page = document.AddPage(pageWidth, pageHeight);
            var bleed = Math.Min(layout.BleedSize ?? 0, Math.Min(pageWidth, pageHeight) / 2 - 0.01);
            if (bleed > 0)
            {
                page.SetPageBoundary(PdfPageBoundary.BleedBox, new PdfPoint(0, 0), new PdfPoint(pageWidth, pageHeight));
                page.SetPageBoundary(PdfPageBoundary.TrimBox, new PdfPoint(bleed, bleed), new PdfPoint(pageWidth - bleed, pageHeight - bleed));
            }
            var pageNumber = pi + 1;

            // Page background color (skip default white to keep PDF clean)
            if (!string.IsNullOrEmpty(layout.BackgroundColor) && layout.BackgroundColor != "#ffffff")
            {
                using var backgroundArtifact = page.BeginArtifact();
                var bg = ParseColor(layout.BackgroundColor);
                page.DrawRectangle(0, 0, pageWidth, pageHeight, lineWidth: 0.01, fill: true, strokeColor: bg, fillColor: bg);
            }

            // Page background image (data: URLs only; external URLs are not reachable server-side)
            if (!string.IsNullOrEmpty(layout.BackgroundImage) &&
                layout.BackgroundImage.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
            {
                try
                {
                    var commaIdx = layout.BackgroundImage.IndexOf(',', StringComparison.Ordinal);
                    if (commaIdx >= 0)
                    {
                        var bytes = Convert.FromBase64String(layout.BackgroundImage[(commaIdx + 1)..]);
                        var ext = layout.BackgroundImage.Contains("jpeg", StringComparison.OrdinalIgnoreCase) ? ".jpg" : ".png";
                        var tempPath = Path.ChangeExtension(Path.GetTempFileName(), ext);
                        File.WriteAllBytes(tempPath, bytes);
                        try
                        {
                            using var backgroundArtifact = page.BeginArtifact();
                            switch (layout.BackgroundImageFit)
                            {
                                case "contain":
                                    page.DrawImageFitCenter(tempPath, 0, 0, pageWidth, pageHeight);
                                    break;
                                case "tile":
                                    const double tileSize = 100;
                                    for (var ty = 0.0; ty < pageHeight; ty += tileSize)
                                    for (var tx = 0.0; tx < pageWidth;  tx += tileSize)
                                        page.DrawImage(tempPath, tx, ty, tileSize, tileSize);
                                    break;
                                default:
                                    page.DrawImage(tempPath, 0, 0, pageWidth, pageHeight);
                                    break;
                            }
                        }
                        finally { TryDelete(tempPath); }
                    }
                }
                catch { /* ignore failed background image — page is still usable */ }
            }

            // Element coordinates from the frontend are page-absolute (origin = page top-left).
            // Margins are visual guides only and must NOT be added to element positions.
            // ElementLanguage: if set, only render this element when the target language matches.
            foreach (var el in plannedPage.Elements.Where(e =>
                e.PageScope is null or "current" &&
                VisibleExpressionAllows(e, evaluationProps) &&
                (e.ElementLanguage is null || string.Equals(
                    LocalizedPropertyResolver.NormalizeTag(e.ElementLanguage),
                    LocalizedPropertyResolver.NormalizeTag(effectiveLang ?? ""),
                    StringComparison.OrdinalIgnoreCase))))
                RenderAccessibleElement(document, page, el, pageHeight, pageNumber, totalPages, effectiveLang, instant,
                    forceArtifact: sharedElementIds.Contains(el.Id));

            // Scoped elements: draw on each page that satisfies the scope condition
            foreach (var el in scopedElements)
            {
                if (!MatchesPageScope(el.PageScope, el.PageRange, pageNumber, totalPages)) continue;
                RenderAccessibleElement(document, page, el, pageHeight, pageNumber, totalPages, effectiveLang, instant);
            }

            // Global watermark from page settings
            if (ps.GlobalWatermark is { } gw && !string.IsNullOrWhiteSpace(gw.Content) &&
                MatchesPageScope(gw.PageScope ?? "all", gw.PageRange, pageNumber, totalPages))
            {
                using var watermarkArtifact = page.BeginArtifact();
                var wColor = ParseColor(gw.Color ?? "#d1d5db");
                var wFs = gw.FontSize * Math.Max(gw.Scale, 0.1);
                page.DrawText(gw.Content,
                    pageWidth / 2, pageHeight / 2,
                    new PdfDrawTextOptions
                    {
                        FontSize = wFs,
                        FillColor = wColor,
                        RotationDegrees = gw.Rotation,
                    });
            }

            // Global auto page numbering from page settings
            if (ps.PageNumbering is { } pn && (pn.ShowOnFirstPage || pageNumber > 1))
            {
                using var pageNumberArtifact = page.BeginArtifact();
                var num = pageNumber + pn.StartNumber - 1;
                var numText = pn.Format switch
                {
                    "total"       => totalPages.ToString(CultureInfo.InvariantCulture),
                    "pageOfTotal" => $"{num} / {totalPages}",
                    "roman"       => ToRoman(num),
                    "alphabetic"  => ToAlpha(num),
                    _             => num.ToString(CultureInfo.InvariantCulture)
                };
                var pnText = $"{pn.Prefix ?? ""}{numText}{pn.Suffix ?? ""}";
                const double pnFs = 10;
                const double pnPad = 18;
                var (pnX, pnY) = pn.Placement switch
                {
                    "top-left"      => (marginLeft + pnPad,              pageHeight - marginTop - pnPad),
                    "top-center"    => (pageWidth / 2,                    pageHeight - marginTop - pnPad),
                    "top-right"     => (pageWidth - marginLeft - pnPad,   pageHeight - marginTop - pnPad),
                    "bottom-left"   => (marginLeft + pnPad,              margins.Bottom + pnPad),
                    "bottom-right"  => (pageWidth - marginLeft - pnPad,  margins.Bottom + pnPad),
                    _               => (pageWidth / 2,                    margins.Bottom + pnPad) // bottom-center
                };
                page.DrawText(pnText, pnX, pnY,
                    new PdfDrawTextOptions { FontSize = pnFs, FillColor = ParseColor("#374151") });
            }
        }

    }

    // ── Coordinate helpers ───────────────────────────────────────────────────
    // CSS uses top-down Y (0 = page top). PDF uses bottom-up Y (0 = page bottom).

    /// <summary>PDF Y of a text baseline, approximately at the CSS element top.</summary>
    private static double TextY(double pageH, double cssTop, double fontSize) =>
        pageH - cssTop - fontSize * 0.72;

    /// <summary>PDF Y of the bottom-left corner of a rectangle.</summary>
    private static double RectBottomY(double pageH, double cssTop, double height) =>
        pageH - cssTop - height;

    // ── Main renderer ────────────────────────────────────────────────────────

    private static void RenderAccessibleElement(
        PdfDocument document, PdfPage page, ElementDto element, double pageHeight,
        int pageIndex, int totalPages, string? effectiveLanguage, DateTimeOffset instant, bool forceArtifact = false)
    {
        using var transform = element.LayoutTransform is { Count: 6 } matrix
            ? page.BeginTransform(matrix[0], -matrix[1], -matrix[2], matrix[3], matrix[2]*pageHeight+matrix[4], pageHeight*(1-matrix[3])-matrix[5]) : null;
        if (forceArtifact || element.Accessibility?.IsArtifact == true)
        {
            using var artifact = page.BeginArtifact();
            RenderElement(document, page, element, pageHeight, pageIndex, totalPages, effectiveLanguage, instant);
            return;
        }

        if (element.Accessibility is not { } source)
        {
            RenderElement(document, page, element, pageHeight, pageIndex, totalPages, effectiveLanguage, instant);
            return;
        }

        if (!Enum.TryParse<PdfStructureRole>(source.Role, ignoreCase: true, out var role))
            throw new InvalidDataException($"Unsupported accessibility role '{source.Role}' on element '{element.Id}'.");
        var scope = source.TableHeaderScope?.Trim() switch
        {
            null or "" or "None" => PdfTableHeaderScope.None,
            "Row" => PdfTableHeaderScope.Row,
            "Column" => PdfTableHeaderScope.Column,
            "Both" => PdfTableHeaderScope.Both,
            var value => throw new InvalidDataException($"Unsupported table-header scope '{value}' on element '{element.Id}'.")
        };

        using var semantic = page.BeginAccessibilityElement(new PdfAccessibilityProperties
        {
            Role = role,
            CustomRole = source.CustomRole,
            NamespaceUri = source.NamespaceUri,
            ElementId = element.Id,
            ParentElementId = source.ParentElementId,
            ReadingOrder = source.ReadingOrder,
            Language = source.Language ?? element.Language ?? effectiveLanguage,
            AlternateText = source.AlternateText ?? (role == PdfStructureRole.Form
                ? element.FieldLabel ?? element.SignatureLabel ?? element.Name ?? element.Content
                    ?? element.Placeholder ?? (element.Options is { Length: > 0 } options ? string.Join(", ", options) : null)
                : null),
            ActualText = source.ActualText ?? (role == PdfStructureRole.Link
                ? element.Content ?? element.Href
                : null),
            TableHeaderScope = scope,
            TableHeaderIds = source.TableHeaderIds
        });
        RenderElement(document, page, element, pageHeight, pageIndex, totalPages, effectiveLanguage, instant);
    }

    private static void RenderElement(
        PdfDocument document,
        PdfPage page, ElementDto el, double pageH,
        int pageIndex, int totalPages,
        string? effectiveLang, DateTimeOffset instant)
    {
        var w    = el.Width;
        var h    = el.Height;
        var elX  = el.X;
        var elY  = el.Y;
        var style = el.Style ?? [];

        // Apply per-language position/rotation override when a target language is active.
        if (effectiveLang != null && el.LangOverrides?.Count > 0)
        {
            var key = el.LangOverrides.ContainsKey(effectiveLang)
                ? effectiveLang
                : LocalizedPropertyResolver.NormalizeTag(effectiveLang);
            if (el.LangOverrides.TryGetValue(key, out var ov))
            {
                if (ov.X.HasValue)        elX   = ov.X.Value;
                if (ov.Y.HasValue)        elY   = ov.Y.Value;
                if (ov.Width.HasValue)    w     = ov.Width.Value;
                if (ov.Height.HasValue)   h     = ov.Height.Value;
                if (ov.Rotation.HasValue)
                    style = new Dictionary<string, object>(style) { ["rotation"] = ov.Rotation.Value };
            }
        }

        if (w <= 0 || h <= 0) return;

        switch (el.Type)
        {
            case "text":
            {
                var text = el.Content ?? "";
                if (string.IsNullOrWhiteSpace(text)) return;
                DrawTextBlock(page, text, style, pageH, elX, elY, w, h, el.Language, el.TextDirection);
                break;
            }

            case "richtext":
            {
                var html = el.HtmlContent ?? el.Content ?? "";
                if (string.IsNullOrWhiteSpace(html)) return;
                var pad  = GetDouble(style, "padding", 0);
                var padL = GetDouble(style, "paddingLeft",  pad);
                var padT = GetDouble(style, "paddingTop",   pad);
                var padR = GetDouble(style, "paddingRight", pad);
                var opts = BuildParaOptions(style);
                var availW = Math.Max(w - padL - padR, 1);
                var baseColor = ParseColor(GetString(style, "color") ?? "#101828");
                PdfRichTextRenderer.Render(
                    page, html,
                    elX + padL,
                    TextY(pageH, elY + padT, opts.FontSize),
                    availW,
                    opts.FontSize,
                    baseColor,
                    opts.LineHeight,
                    opts.FontFamily ?? PdfFontFamily.Helvetica);
                break;
            }

            case "date":
            {
                var dateText = PVAD.Core.Primitives.DesignerDateFormatter.Format(el.DateMode, el.Content,
                    el.FallbackText, el.Binding, el.DateFormat, el.Locale, el.Timezone, instant).Text;
                var arabicDate = Regex.IsMatch(dateText, @"[\u0600-\u06ff]", RegexOptions.None, TimeSpan.FromSeconds(1));
                DrawTextBlock(page, dateText, style, pageH, elX, elY, w, h,
                    arabicDate ? "ar" : el.Language, arabicDate ? "rtl" : el.TextDirection);
                break;
            }

            case "pagenumber":
            {
                var fmt = el.NumberingFormat ?? "current";
                var start = el.StartNumber ?? 1;
                var num = pageIndex + start - 1;
                var numText = fmt switch
                {
                    "total"       => totalPages.ToString(CultureInfo.InvariantCulture),
                    "pageOfTotal" => $"{num} / {totalPages}",
                    "roman"       => ToRoman(num),
                    "alphabetic"  => ToAlpha(num),
                    _             => num.ToString(CultureInfo.InvariantCulture)
                };
                var full = $"{el.Prefix ?? ""}{numText}{el.Suffix ?? ""}";
                if (string.IsNullOrWhiteSpace(full)) return;
                var opts = BuildParaOptions(style, el.Language, el.TextDirection);
                page.DrawParagraph(full, elX, TextY(pageH, elY, opts.FontSize), w, opts);
                break;
            }

            case "field":
            {
                var label = el.FieldLabel ?? el.FieldName ?? "";
                var borderColor = ParseColor(GetString(style, "borderColor") ?? "#d1d5db");
                var labelColor = ParseColor(GetString(style, "color") ?? "#374151");
                var bgStr = GetString(style, "backgroundColor");
                var hasBg = !string.IsNullOrEmpty(bgStr) && bgStr != "transparent";
                var fontSize = GetDouble(style, "fontSize", 11);

                const double labelOffset = 16.0;
                var boxH = Math.Clamp(h - labelOffset, 2, 24.0);
                var boxY = RectBottomY(pageH, elY + labelOffset, boxH);
                page.DrawRectangle(elX, boxY, w, boxH,
                    lineWidth: 1, fill: hasBg,
                    strokeColor: borderColor,
                    fillColor: hasBg ? ParseColor(bgStr!) : PdfColor.White);

                // Placeholder text inside the input box
                var placeholderText = el.Placeholder ?? el.FieldName ?? "";
                if (!string.IsNullOrEmpty(placeholderText) && boxH > 10)
                    page.DrawText(placeholderText, elX + 6, TextY(pageH, elY + labelOffset + (boxH - fontSize * 1.2) / 2, fontSize),
                        new PdfDrawTextOptions { FontSize = fontSize, FillColor = ParseColor("#9ca3af"), Italic = true });

                if (!string.IsNullOrEmpty(label))
                {
                    var baseY = TextY(pageH, elY + 2, fontSize);
                    page.DrawText(label, elX, baseY,
                        new PdfDrawTextOptions { FontSize = fontSize, FillColor = labelColor });
                    if (el.Required == true)
                    {
                        var labelW = label.Length * fontSize * 0.52;
                        page.DrawText(" *", elX + labelW, baseY,
                            new PdfDrawTextOptions { FontSize = fontSize, FillColor = ParseColor("#ef4444") });
                    }
                }

                var fieldFieldName = !string.IsNullOrWhiteSpace(el.FieldName) ? el.FieldName
                    : !string.IsNullOrWhiteSpace(el.Id) ? el.Id
                    : Guid.NewGuid().ToString("N");
                page.AddTextField(fieldFieldName, elX, boxY, w, boxH,
                    defaultValue: "", fontSize: Math.Max(6, fontSize));
                break;
            }

            case "textarea":
            {
                var label = el.FieldLabel ?? el.FieldName ?? "";
                var borderColor = ParseColor(GetString(style, "borderColor") ?? "#d1d5db");
                var labelColor = ParseColor(GetString(style, "color") ?? "#374151");
                var fontSize = GetDouble(style, "fontSize", 11);
                const double taLabelOffset = 16.0;
                var boxH = Math.Clamp(h - taLabelOffset, 2, 20.0);
                var boxY = RectBottomY(pageH, elY + taLabelOffset, boxH);

                page.DrawRectangle(elX, boxY, w, boxH, lineWidth: 1, fill: true,
                    strokeColor: borderColor, fillColor: PdfColor.White);

                var placeholder = el.Placeholder ?? "";
                if (!string.IsNullOrEmpty(placeholder) && boxH > 10)
                    page.DrawText(placeholder, elX + 6,
                        TextY(pageH, elY + taLabelOffset + (boxH - fontSize * 1.2) / 2, fontSize),
                        new PdfDrawTextOptions { FontSize = fontSize, FillColor = ParseColor("#9ca3af"), Italic = true });

                if (!string.IsNullOrEmpty(label))
                {
                    var baseY = TextY(pageH, elY + 2, fontSize);
                    page.DrawText(label, elX, baseY,
                        new PdfDrawTextOptions { FontSize = fontSize, FillColor = labelColor });
                    if (el.Required == true)
                    {
                        var lw = label.Length * fontSize * 0.52;
                        page.DrawText(" *", elX + lw, baseY,
                            new PdfDrawTextOptions { FontSize = fontSize, FillColor = ParseColor("#ef4444") });
                    }
                }

                var fieldName = !string.IsNullOrWhiteSpace(el.Id) ? el.Id
                    : !string.IsNullOrWhiteSpace(el.FieldName) ? el.FieldName
                    : Guid.NewGuid().ToString("N");
                page.AddMultilineTextField(fieldName, elX, boxY, w, boxH,
                    defaultValue: "", fontSize: Math.Max(6, fontSize));
                break;
            }

            case "checkbox":
            {
                const double boxSize = 14;
                var boxCssTop = elY + (h - boxSize) / 2;
                var boxY = RectBottomY(pageH, boxCssTop, boxSize);
                var borderColor = ParseColor(GetString(style, "borderColor") ?? "#374151");
                var fillStr = GetString(style, "backgroundColor") ?? "#ffffff";
                var hasFill = fillStr != "transparent";
                var fontSize = GetDouble(style, "fontSize", 12);

                var state = el.CheckState ?? "empty";

                var cbLabel = el.FieldLabel ?? "";
                if (!string.IsNullOrEmpty(cbLabel))
                {
                    var labelY = TextY(pageH, elY + (h - fontSize) / 2, fontSize);
                    page.DrawText(cbLabel, elX + boxSize + 8, labelY, new PdfDrawTextOptions
                    {
                        FontSize = fontSize,
                        FillColor = ParseColor(GetString(style, "color") ?? "#101828")
                    });
                }
                var checkboxFieldName = !string.IsNullOrWhiteSpace(el.FieldName) ? el.FieldName
                    : !string.IsNullOrWhiteSpace(el.Id) ? el.Id
                    : Guid.NewGuid().ToString("N");
                page.AddCheckBox(new PdfCheckBoxAnnotation
                {
                    FieldName = checkboxFieldName, X = elX, Y = boxY, Width = boxSize, Height = boxSize,
                    IsChecked = state != "empty", CheckStyle = state,
                    BorderColor = borderColor, BorderWidth = 1.5,
                    BackgroundColor = hasFill ? ParseColor(fillStr) : null
                });
                break;
            }

            case "checkmark":
            {
                var color = ParseColor(GetString(style, "color") ?? "#374151");
                var bw = GetDouble(style, "borderWidth", 2);
                var fontSize = GetDouble(style, "fontSize", 12);
                var boxSize = Math.Min(h / 2.0, 16.0);
                var boxY = RectBottomY(pageH, elY + (h - boxSize) / 2, boxSize);
                var state = el.CheckState ?? "checked";

                if (el.MarkMode == "rectangle" || el.MarkMode is null)
                {
                    if (state == "empty")
                    {
                        page.DrawRectangle(elX, boxY, boxSize, boxSize, lineWidth: bw, fill: false,
                            strokeColor: color, fillColor: PdfColor.White);
                    }
                    else
                    {
                        page.DrawRectangle(elX, boxY, boxSize, boxSize, lineWidth: bw, fill: false,
                            strokeColor: color, fillColor: PdfColor.White);
                        var cx = elX + boxSize / 2;
                        var cy = boxY + boxSize / 2;
                        if (state == "checked")
                        {
                            page.DrawLine(elX + boxSize * 0.2, cy,
                                          cx - boxSize * 0.05, cy - boxSize * 0.25, lineWidth: bw, strokeColor: color);
                            page.DrawLine(cx - boxSize * 0.05, cy - boxSize * 0.25,
                                          elX + boxSize * 0.85, cy + boxSize * 0.3, lineWidth: bw, strokeColor: color);
                        }
                        else if (state == "cross")
                        {
                            page.DrawLine(elX + 4, boxY + 4, elX + boxSize - 4, boxY + boxSize - 4, lineWidth: bw, strokeColor: color);
                            page.DrawLine(elX + boxSize - 4, boxY + 4, elX + 4, boxY + boxSize - 4, lineWidth: bw, strokeColor: color);
                        }
                        else if (state == "dot")
                        {
                            page.DrawCircle(cx, cy, boxSize * 0.25, lineWidth: 1,
                                fill: true, strokeColor: color, fillColor: color);
                        }
                    }

                    // Label to the right of the box
                    var label = el.FieldLabel ?? "";
                    if (!string.IsNullOrEmpty(label) && w > boxSize + 4)
                    {
                        var labelX = elX + boxSize + 8;
                        var labelY = TextY(pageH, elY + (h - fontSize) / 2, fontSize);
                        var labelColor = ParseColor(GetString(style, "labelColor") ?? GetString(style, "color") ?? "#374151");
                        page.DrawText(label, labelX, labelY,
                            new PdfDrawTextOptions { FontSize = fontSize, FillColor = labelColor });
                    }
                }
                break;
            }

            case "signature":
            {
                var label = el.SignatureLabel ?? "Signature";
                var lineColor  = ParseColor(GetString(style, "borderColor") ?? GetString(style, "color") ?? "#9ca3af");
                var labelColor = ParseColor(GetString(style, "labelColor") ?? GetString(style, "color") ?? "#6b7280");
                var promptColor = ParseColor("#d1d5db");
                var dashStr = GetString(style, "dashStyle") ?? GetString(style, "borderStyle");
                var strokeStyle = BorderStyleToStroke(dashStr, 1);
                var pdfLineY = pageH - (elY + h - 14);

                // "Sign here" prompt inside the signing area
                if (h > 30)
                    page.DrawText("Sign here", elX + w / 2 - 25, pdfLineY + (h - 14) / 2,
                        new PdfDrawTextOptions { FontSize = 10, FillColor = promptColor, Italic = true });

                page.DrawLine(elX, pdfLineY, elX + w, pdfLineY,
                    lineWidth: 1, strokeColor: lineColor, strokeStyle: strokeStyle);
                page.DrawText(label, elX, pdfLineY - 6,
                    new PdfDrawTextOptions { FontSize = 10, FillColor = labelColor, Italic = true });
                page.AddSignatureField(
                    !string.IsNullOrWhiteSpace(el.FieldName) ? el.FieldName : el.Id,
                    elX,
                    RectBottomY(pageH, elY, h),
                    w,
                    h);
                break;
            }

            case "rect":
            case "shape":
            {
                var fillStr = GetString(style, "backgroundColor") ?? GetString(style, "fill") ?? "";
                var hasFill = !string.IsNullOrEmpty(fillStr) && fillStr != "transparent";
                var radius = ClampRadius(ParseRadius(GetString(style, "borderRadius")), w, h);
                var fillColor = hasFill ? ParseColor(fillStr) : PdfColor.White;
                var boxY = RectBottomY(pageH, elY, h);
                var rotation = GetDouble(style, "rotation", 0);
                if (rotation == 0) rotation = ParseRotation(GetString(style, "transform"));

                if (Math.Abs(rotation) > 0.0001)
                {
                    var borderWidth = GetDouble(style, "borderWidth", 0);
                    var lineWidth = borderWidth > 0 ? borderWidth : 0.01;
                    var strokeColor = borderWidth > 0
                        ? ParseColor(GetString(style, "borderColor") ?? "#000000")
                        : fillColor;
                    page.DrawPolygon(
                        RotatedRectanglePoints(elX, boxY, w, h, rotation),
                        lineWidth: lineWidth,
                        fill: hasFill,
                        strokeColor: strokeColor,
                        fillColor: fillColor);
                    break;
                }

                if (hasFill && radius > 0)
                    page.DrawRoundedRectangle(elX, boxY, w, h, radius,
                        lineWidth: 0.01, fill: true,
                        strokeColor: fillColor, fillColor: fillColor);
                else if (hasFill)
                    page.DrawRectangle(elX, boxY, w, h,
                        lineWidth: 0.01, fill: true,
                        strokeColor: fillColor, fillColor: fillColor);

                DrawElementBorder(page, style, elX, boxY, w, h);
                break;
            }

            case "circle":
            {
                var fillStr = GetString(style, "backgroundColor") ?? "#f3f4f6";
                var borderStr = GetString(style, "borderColor") ?? "#d1d5db";
                var bw = GetDouble(style, "borderWidth", 1);
                var hasFill = !string.IsNullOrEmpty(fillStr) && fillStr != "transparent";
                var cx = elX + w / 2;
                var cy = pageH - elY - h / 2;
                var strokeC = ParseColor(borderStr);
                var fillC = hasFill ? ParseColor(fillStr) : PdfColor.White;
                var lw = Math.Max(bw, 0.5);

                if (Math.Abs(w - h) < 1)
                {
                    page.DrawCircle(cx, cy, w / 2, lineWidth: lw, fill: hasFill,
                        strokeColor: strokeC, fillColor: fillC);
                }
                else
                {
                    page.DrawPolygon(EllipsePoints(cx, cy, w / 2, h / 2),
                        lineWidth: lw, fill: hasFill, strokeColor: strokeC, fillColor: fillC);
                }
                break;
            }

            case "line":
            {
                var color = ParseColor(GetString(style, "color") ?? GetString(style, "borderColor") ?? "#374151");
                var sw = Math.Max(GetDouble(style, "strokeWidth", 1), 0.5);
                var dashStr = GetString(style, "dashStyle") ?? GetString(style, "borderStyle");
                var strokeStyle = BorderStyleToStroke(dashStr, sw);

                if (w >= h)
                {
                    var midY = pageH - elY - h / 2;
                    page.DrawLine(elX, midY, elX + w, midY, lineWidth: sw, strokeColor: color, strokeStyle: strokeStyle);
                }
                else
                {
                    var midX = elX + w / 2;
                    page.DrawLine(midX, pageH - elY, midX, pageH - elY - h,
                        lineWidth: sw, strokeColor: color, strokeStyle: strokeStyle);
                }
                break;
            }

            case "arrow":
            {
                var color = ParseColor(GetString(style, "color") ?? "#374151");
                var sw = Math.Max(GetDouble(style, "strokeWidth", 1.5), 0.5);
                var lineY = pageH - elY - h / 2;
                var tipW = Math.Min(10.0, w * 0.2);
                var dotR = tipW * 0.4;

                var startMarker = el.StartMarker ?? "none";
                var endMarker   = el.EndMarker   ?? "arrow";

                var lineX0 = elX + (startMarker != "none" ? tipW : 0);
                var lineX1 = elX + w - (endMarker != "none" ? tipW : 0);

                page.DrawLine(lineX0, lineY, lineX1, lineY, lineWidth: sw, strokeColor: color);

                if (startMarker is "arrow" or "filled")
                    page.DrawPolygon([
                        new PdfPoint(elX, lineY),
                        new PdfPoint(elX + tipW, lineY + tipW / 2),
                        new PdfPoint(elX + tipW, lineY - tipW / 2)
                    ], lineWidth: 0.5, fill: true, strokeColor: color, fillColor: color);
                else if (startMarker == "dot")
                    page.DrawCircle(elX + dotR, lineY, dotR,
                        lineWidth: 0.5, fill: true, strokeColor: color, fillColor: color);

                if (endMarker is "arrow" or "filled")
                    page.DrawPolygon([
                        new PdfPoint(elX + w, lineY),
                        new PdfPoint(elX + w - tipW, lineY + tipW / 2),
                        new PdfPoint(elX + w - tipW, lineY - tipW / 2)
                    ], lineWidth: 0.5, fill: true, strokeColor: color, fillColor: color);
                else if (endMarker == "dot")
                    page.DrawCircle(elX + w - dotR, lineY, dotR,
                        lineWidth: 0.5, fill: true, strokeColor: color, fillColor: color);
                break;
            }

            case "highlight":
            {
                var fillStr = GetString(style, "backgroundColor") ?? "#fef08a";
                var c = ParseColor(fillStr);
                page.DrawRectangle(elX, RectBottomY(pageH, elY, h), w, h,
                    lineWidth: 0.01, fill: true, strokeColor: c, fillColor: c);
                break;
            }

            case "watermark":
            {
                var text = el.Content ?? "";
                if (string.IsNullOrWhiteSpace(text)) return;
                var fontSize = GetDouble(style, "fontSize", 48) * Math.Max(GetDouble(style, "scale", 1), 0.1);
                var rotation = GetDouble(style, "rotation", 0);
                if (rotation == 0) rotation = ParseRotation(GetString(style, "transform"));
                var options = new PdfDrawTextOptions
                {
                    FontSize = fontSize,
                    FontFamily = ParseFontFamily(GetString(style, "fontFamily")),
                    Bold = GetString(style, "fontWeight") is "bold" or "700" or "600",
                    Italic = GetString(style, "fontStyle") == "italic",
                    FillColor = ParseColor(GetString(style, "color") ?? "#64748b"),
                    Opacity = Math.Clamp(GetDouble(style, "opacity", 0.18), 0, 1),
                    RotationDegrees = -rotation
                };
                var radians = -rotation * Math.PI / 180;
                var dx = -page.MeasureTextWidth(text, options) / 2;
                var dy = -fontSize * 0.22;
                page.DrawText(text, elX + w / 2 + dx * Math.Cos(radians) - dy * Math.Sin(radians),
                    pageH - elY - h / 2 + dx * Math.Sin(radians) + dy * Math.Cos(radians), options);
                break;
            }

            case "table":
            {
                var rows = el.CellData;
                if (rows is null || rows.Length == 0) return;

                var fontSize = GetDouble(style, "cellFontSize", GetDouble(style, "fontSize", 11));
                var textColor = ParseColor(GetString(style, "cellColor") ?? GetString(style, "color") ?? "#101828");
                var fontFamily = ParseFontFamily(GetString(style, "cellFontFamily") ?? GetString(style, "fontFamily"));
                var borderColor = ParseColor(GetString(style, "borderColor") ?? "#e5e7eb");
                var headerBg = string.IsNullOrEmpty(el.HeaderBgColor)
                    ? new PdfColor(0.94, 0.97, 1.0)
                    : (IPdfColor)ParseColor(el.HeaderBgColor);
                var bw = GetDouble(style, "borderWidth", 0.75);
                var matrixHeaders = RdlMatrixHeaders(style);
                var visualRowCount = rows.Length + matrixHeaders.Count;
                var rowH = visualRowCount > 0 ? h / visualRowCount : 24;
                var cellPad = GetDouble(style, "cellPadding", 4);
                var footerBgStr = GetString(style, "footerBgColor");
                IPdfColor footerBg = string.IsNullOrEmpty(footerBgStr)
                    ? new PdfColor(0.97, 0.98, 0.99)
                    : ParseColor(footerBgStr);

                // Column count is determined by the first data row
                var colCount = rows[0]?.Length ?? 0;

                PdfTextAlignment[]? colAligns = null;
                if (el.ColumnAlignments is { Length: > 0 } ca && ca.Length == colCount)
                {
                    colAligns = ca.Select(a => a switch
                    {
                        "center" => PdfTextAlignment.Center,
                        "right"  => PdfTextAlignment.Right,
                        _        => PdfTextAlignment.Left
                    }).ToArray();
                }

                IPdfColor? zebraColor = null;
                if (el.ZebraEnabled == true)
                    zebraColor = string.IsNullOrEmpty(el.ZebraColor)
                        ? new PdfGrayColor(0.96)
                        : (IPdfColor)ParseColor(el.ZebraColor);

                // Only pass ColumnWidths when it matches the column count — an empty array
                // would cause the engine to throw (0 entries ≠ colCount).
                // The engine treats values as relative weights, so pixel widths work too.
                List<double>? colWidths = el.ColumnWidths is { Length: > 0 } cw && cw.Length == colCount
                    ? cw.ToList()
                    : null;

                var typedRows = new List<IReadOnlyList<string>>();
                foreach (var header in matrixHeaders)
                    typedRows.Add([header, .. Enumerable.Repeat("", Math.Max(colCount - 1, 0))]);
                typedRows.AddRange(rows.Select(r => (IReadOnlyList<string>)r.Select(c => c ?? "").ToList()).ToList());

                page.DrawSimpleTable(elX, pageH - elY, w, typedRows, new PdfTableOptions
                {
                    HasHeaderRow = (el.HeaderRow ?? false) || matrixHeaders.Count > 0,
                    HasFooterRow = el.FooterRow ?? false,
                    AutoRowHeight = true,
                    RowHeight = Math.Max(rowH, 16),
                    CellPadding = cellPad,
                    FontSize = fontSize,
                    FontFamily = fontFamily,
                    Bold = GetString(style, "cellFontWeight") is "bold" or "700" or "600",
                    TextColor = textColor,
                    BorderColor = borderColor,
                    BorderLineWidth = Math.Max(bw, 0.5),
                    HeaderFillColor = headerBg,
                    FooterFillColor = footerBg,
                    AlternateRowFillColor = zebraColor,
                    ColumnAlignments = colAligns,
                    ColumnWidths = colWidths,
                    CellStyles = el.CellStyles?.Where(cell => cell.Row >= 0 && cell.Row < rows.Length
                        && cell.Col >= 0 && cell.Col < colCount).Select(cell => new PdfTableCellStyle
                    {
                        Row = cell.Row + matrixHeaders.Count, Column = cell.Col,
                        BackgroundColor = cell.BackgroundColor is null ? null : ParseColor(cell.BackgroundColor),
                        TextColor = cell.Color is null ? null : ParseColor(cell.Color),
                        Alignment = cell.TextAlign switch { "left" => PdfTextAlignment.Left,
                            "center" => PdfTextAlignment.Center, "right" => PdfTextAlignment.Right, _ => null },
                        Padding = cell.Padding, FontSize = cell.FontSize,
                        FontFamily = ParseFontFamily(cell.FontFamily), Bold = cell.Bold, Italic = cell.Italic,
                        BorderColor = cell.BorderColor is null ? null : ParseColor(cell.BorderColor), BorderWidth = cell.BorderWidth,
                        BorderTop = MapCellBorder(cell.BorderTop), BorderRight = MapCellBorder(cell.BorderRight),
                        BorderBottom = MapCellBorder(cell.BorderBottom), BorderLeft = MapCellBorder(cell.BorderLeft)
                    }).ToArray(),
                });
                break;
            }

            case "note":
            {
                var title = el.NoteTitle ?? "Note";
                var body = el.NoteBody ?? "";
                var bgColor = ParseColor(GetString(style, "backgroundColor") ?? "#fef9c3");
                var borderColor = ParseColor(GetString(style, "borderColor") ?? "#fbbf24");
                var titleColor = ParseColor("#78350f");
                var bodyColor = ParseColor("#92400e");
                var boxY = RectBottomY(pageH, elY, h);

                page.DrawRectangle(elX, boxY, w, h, lineWidth: 1, fill: true,
                    strokeColor: borderColor, fillColor: bgColor);

                if (!string.IsNullOrWhiteSpace(title))
                    page.DrawText(title, elX + 8, TextY(pageH, elY + 4, 11),
                        new PdfDrawTextOptions { FontSize = 11, Bold = true, FillColor = titleColor });

                if (!string.IsNullOrWhiteSpace(body))
                    page.DrawParagraph(body, elX + 8, TextY(pageH, elY + 20, 10), w - 16,
                        new PdfParagraphOptions { FontSize = 10, FillColor = bodyColor });

                if (!string.IsNullOrEmpty(el.NoteAuthor))
                    page.DrawText($"— {el.NoteAuthor}", elX + 8, boxY + 12,
                        new PdfDrawTextOptions { FontSize = 9, Italic = true, FillColor = bodyColor });
                break;
            }

            case "button":
            {
                var text = el.Content ?? "";
                var bgStr = GetString(style, "backgroundColor") ?? "#1d6fff";
                var textColor = ParseColor(GetString(style, "color") ?? "#ffffff");
                var radius = ClampRadius(ParseRadius(GetString(style, "borderRadius") ?? "6"), w, h);
                var boxY = RectBottomY(pageH, elY, h);
                var bgColor = ParseColor(bgStr);

                if (radius > 0)
                    page.DrawRoundedRectangle(elX, boxY, w, h, radius,
                        lineWidth: 0.5, fill: true, strokeColor: bgColor, fillColor: bgColor);
                else
                    page.DrawRectangle(elX, boxY, w, h,
                        lineWidth: 0.5, fill: true, strokeColor: bgColor, fillColor: bgColor);

                if (!string.IsNullOrWhiteSpace(text))
                {
                    var fs = GetDouble(style, "fontSize", 12);
                    page.DrawText(text, elX + 8, TextY(pageH, elY + (h - fs * 1.4) / 2, fs),
                        new PdfDrawTextOptions { FontSize = fs, Bold = true, FillColor = textColor });
                }

                // Overlay a link annotation when a button action is configured.
                var btnAction = el.ButtonAction ?? "";
                if (btnAction.StartsWith("http", StringComparison.OrdinalIgnoreCase))
                {
                    page.AddWebLink(elX, boxY, w, h, btnAction);
                }
                else if (btnAction.StartsWith("page:", StringComparison.OrdinalIgnoreCase)
                    && int.TryParse(btnAction.AsSpan(5), out var targetPage)
                    && targetPage >= 1)
                {
                    page.AddPageLink(elX, boxY, w, h, targetPage);
                }
                else if (btnAction is "submit" or "reset")
                {
                    page.AddPushButton(
                        !string.IsNullOrWhiteSpace(el.FieldName) ? el.FieldName : el.Id,
                        text,
                        elX,
                        boxY,
                        w,
                        h,
                        btnAction);
                }
                break;
            }

            case "dropdown":
            {
                var label = el.FieldLabel ?? el.Content ?? "";
                var borderColor = ParseColor(GetString(style, "borderColor") ?? "#d1d5db");
                var textColor = ParseColor(GetString(style, "color") ?? "#374151");
                var fs = GetDouble(style, "fontSize", 12);
                var boxY = RectBottomY(pageH, elY, h);

                page.DrawRectangle(elX, boxY, w, h, lineWidth: 1, fill: true,
                    strokeColor: borderColor, fillColor: PdfColor.White);

                var dropdownOptions = el.Options is { Length: > 0 } opts ? opts : null;
                if (dropdownOptions is not null)
                {
                    var fieldName = !string.IsNullOrWhiteSpace(el.Id) ? el.Id
                        : !string.IsNullOrWhiteSpace(el.FieldName) ? el.FieldName
                        : System.Guid.NewGuid().ToString("N");
                    page.AddComboBox(fieldName, elX, boxY, w, h, dropdownOptions, el.SelectedValue, Math.Max(6, fs));
                }
                else
                {
                    if (!string.IsNullOrEmpty(label))
                        page.DrawText(label, elX + 6, TextY(pageH, elY + (h - fs * 1.4) / 2, fs),
                            new PdfDrawTextOptions { FontSize = fs, FillColor = textColor });

                    page.DrawText("v", elX + w - 14, TextY(pageH, elY + (h - fs * 1.4) / 2, fs),
                        new PdfDrawTextOptions { FontSize = fs, FillColor = ParseColor("#9ca3af") });
                }
                break;
            }

            case "radio":
            case "optionlist":
            {
                var options = el.Options ?? [];
                var fs = GetDouble(style, "fontSize", 11);
                var textColor = ParseColor(GetString(style, "color") ?? "#101828");
                var lineH = fs * 1.7;

                var fieldName = !string.IsNullOrWhiteSpace(el.FieldName) ? el.FieldName : el.Id;
                var isListBox = el.Type == "optionlist" &&
                    (!string.IsNullOrWhiteSpace(el.FieldName) || !string.IsNullOrWhiteSpace(el.FieldLabel)
                        || el.SelectedValue is not null || el.MultiSelect is not null
                        || string.Equals(el.Accessibility?.Role, "Form", StringComparison.OrdinalIgnoreCase));
                if (isListBox && options.Length > 0)
                {
                    var selectedValues = el.SelectedValue is not null ? new[] { el.SelectedValue } : [];
                    page.AddListBox(fieldName, elX, RectBottomY(pageH, elY, h), w, h, options,
                        selectedValues, el.MultiSelect == true, Math.Max(6, fs));
                    break;
                }

                var markerStyle = el.ListStyle ?? GetString(style, "markerStyle") ?? (el.Ordered == true ? "decimal" : "disc");

                for (var i = 0; i < options.Length; i++)
                {
                    var optCssY = elY + i * lineH;
                    if (optCssY + fs > elY + h) break;
                    var isSelected = options[i] == el.SelectedValue;
                    var markerSize = Math.Max(10, Math.Min(14, fs + 2));
                    if (el.Type == "radio")
                    {
                        var centerY = pageH - optCssY - markerSize / 2;
                        page.DrawCircle(elX + markerSize / 2, centerY, markerSize / 2 - 0.5,
                            lineWidth: 1, strokeColor: textColor);
                        if (isSelected || (el.SelectedValue is null && i == 0))
                            page.DrawCircle(elX + markerSize / 2, centerY, markerSize * 0.25,
                                lineWidth: 0.01, fill: true, strokeColor: textColor, fillColor: textColor);
                    }
                    var bullet = el.Type == "radio" ? "" : MarkerForStyle(markerStyle, (el.StartNumber ?? 1) + i);
                    page.DrawText($"{bullet}{options[i]}", elX + (el.Type == "radio" ? markerSize + 6 : 0), TextY(pageH, optCssY, fs),
                        new PdfDrawTextOptions { FontSize = fs, FillColor = textColor });
                }
                if (el.Type == "radio")
                {
                    for (var i = 0; i < options.Length; i++)
                    {
                        var optCssY = elY + i * lineH;
                        if (optCssY + fs > elY + h) break;
                        var markerSize = Math.Max(10, Math.Min(14, fs + 2));
                        page.AddRadioButton(fieldName, options[i], i, elX,
                            RectBottomY(pageH, optCssY, markerSize), markerSize, markerSize,
                            options[i] == el.SelectedValue || (el.SelectedValue is null && i == 0));
                    }
                }
                break;
            }

            case "subsection":
            case "area":
            {
                var boxY = RectBottomY(pageH, elY, h);
                var dash = new PdfStrokeStyle { LineWidth = 0.5, DashArray = [4, 4] };
                page.DrawRectangle(elX, boxY, w, h, lineWidth: 0.5, fill: false,
                    strokeColor: ParseColor("#d1d5db"), strokeStyle: dash);
                break;
            }

            case "image":
            {
                var content = el.Content ?? "";
                if (content.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
                {
                    DrawDataUrlImage(page, el, pageH, content, elX, elY, w, h);
                    break;
                }
                DrawPlaceholder(page, el, pageH, "[Image]", elX, elY, w, h);
                break;
            }

            case "qrcode":
            {
                var value = el.QrValue ?? "";
                if (string.IsNullOrWhiteSpace(value)) { DrawPlaceholder(page, el, pageH, "QR: (empty)"); break; }
                try
                {
                    var pngBytes = PvadSymbolRenderer.RenderQrCode(value);
                    page.DrawImage(pngBytes, elX, RectBottomY(pageH, elY, h), w, h);
                }
                catch { DrawPlaceholder(page, el, pageH, $"QR: {value}"); }
                break;
            }

            case "barcode":
            {
                var value = el.BarcodeValue ?? "";
                if (string.IsNullOrWhiteSpace(value)) { DrawPlaceholder(page, el, pageH, "Barcode: (empty)"); break; }
                try
                {
                    var pngBytes = PvadSymbolRenderer.RenderBarcode(
                        value, el.BarcodeType, (int)Math.Max(w, 1), (int)Math.Max(h * 0.7, 1));
                    page.DrawImage(pngBytes, elX, RectBottomY(pageH, elY, h * 0.7), w, h * 0.7);
                }
                catch { DrawPlaceholder(page, el, pageH, $"Barcode: {value}"); }
                break;
            }

            case "chart":
            {
                ChartRenderer.Render(page, el, elX, RectBottomY(pageH, elY, h), w, h);
                break;
            }

            case "draw":
            {
                var path = el.PathData;
                if (string.IsNullOrWhiteSpace(path)) { DrawPlaceholder(page, el, pageH, "[Drawing]"); break; }
                var strokeColor = ParseColor(GetString(style, "color") ?? "#1d4ed8");
                var lineW       = GetDouble(style, "strokeWidth", 2);
                RenderSvgPath(page, path, elX, elY, pageH, lineW, strokeColor);
                break;
            }

            case "link":
            {
                var text  = el.Content ?? el.Href ?? "";
                var href  = el.Href ?? "";
                if (string.IsNullOrWhiteSpace(text)) text = href;
                if (string.IsNullOrWhiteSpace(text)) break;
                var fs       = GetDouble(style, "fontSize", 12);
                var fgColor  = ParseColor(GetString(style, "color") ?? "#2563eb");
                var fontOptions = BuildParaOptions(style);
                page.DrawText(text, elX, TextY(pageH, elY, fs),
                    new PdfDrawTextOptions { FontSize = fs, FillColor = fgColor, Underline = true,
                        FontFamily = fontOptions.FontFamily, Bold = fontOptions.Bold, Italic = fontOptions.Italic });
                if (!string.IsNullOrWhiteSpace(href))
                    page.AddWebLink(elX, RectBottomY(pageH, elY, h), w, h, href);
                break;
            }

            case "number":
            {
                var val      = el.NumberValue ?? 0;
                var numStyle = (el.NumberStyle ?? "decimal").ToLowerInvariant();
                var decimals = el.NumberDecimals ?? 2;
                var currency = el.NumberCurrency ?? "USD";
                CultureInfo culture;
                try   { culture = CultureInfo.CreateSpecificCulture(el.NumberLocale ?? "en-US"); }
                catch { culture = CultureInfo.InvariantCulture; }

                var text = numStyle switch
                {
                    "currency"   => val.ToString($"C{decimals}", culture),
                    "percent"    => val.ToString($"P{decimals}", culture),
                    "scientific" => val.ToString($"E{decimals}", CultureInfo.InvariantCulture),
                    "ordinal"    => FormatOrdinal((long)Math.Round(val), culture),
                    _            => val.ToString($"N{decimals}", culture),
                };

                var opts = BuildParaOptions(style);
                page.DrawParagraph(text, elX, TextY(pageH, elY, opts.FontSize), w, opts);
                break;
            }

            case "bookmark":
            {
                var name = el.BookmarkName ?? el.Id;
                if (!string.IsNullOrWhiteSpace(name))
                    document.AddNamedDestination(name, pageIndex, pageH - elY);
                break;
            }

            case "footnote":
            case "endnote":
            {
                // Superscript reference marker at the element position
                var refText = el.FootnoteRef ?? "*";
                var markerFs = GetDouble(style, "fontSize", 9);
                var fgColor  = ParseColor(GetString(style, "color") ?? "#374151");
                page.DrawText(refText, elX, TextY(pageH, elY, markerFs),
                    new PdfDrawTextOptions { FontSize = markerFs, FillColor = fgColor });

                // Footnote text block at the bottom of the page
                var fnText = el.FootnoteText ?? el.Content ?? "";
                if (!string.IsNullOrWhiteSpace(fnText))
                {
                    var fnFs  = markerFs * 0.9;
                    var fnX   = elX;
                    var fnY   = 32.0 + GetDouble(style, "footnoteBottomOffset", 0);
                    var fnColor = ParseColor("#6b7280");
                    var fullNote = $"{refText} {fnText}";
                    page.DrawParagraph(fullNote, fnX, fnY, w, new PdfParagraphOptions { FontSize = fnFs, FillColor = fnColor });
                }
                break;
            }

            case "comment":
            {
                var text   = el.CommentText ?? el.Content ?? "";
                var author = el.CommentAuthor ?? "";
                var date   = el.CommentDate ?? "";
                if (string.IsNullOrWhiteSpace(text)) break;

                var bgColor  = ParseColor("#fef9c3");
                var bdColor  = ParseColor("#ca8a04");
                var txColor  = ParseColor("#1c1917");
                var metaColor = ParseColor("#78716c");
                var fs       = GetDouble(style, "fontSize", 10);

                page.DrawRectangle(elX, RectBottomY(pageH, elY, h), w, h,
                    lineWidth: 0.5, fill: true, strokeColor: bdColor, fillColor: bgColor);

                var metaLine = string.Join("  ", new[] { author, date }.Where(s => !string.IsNullOrWhiteSpace(s)));
                var curY = elY + 4;
                if (!string.IsNullOrWhiteSpace(metaLine))
                {
                    page.DrawParagraph(metaLine, elX + 4, TextY(pageH, curY, fs * 0.85), w - 8,
                        new PdfParagraphOptions { FontSize = fs * 0.85, FillColor = metaColor, Bold = true });
                    curY += fs * 1.4;
                }
                page.DrawParagraph(text, elX + 4, TextY(pageH, curY, fs), w - 8,
                    new PdfParagraphOptions { FontSize = fs, FillColor = txColor });
                break;
            }

            case "contentcontrol":
            {
                var label   = el.ContentControlTitle ?? el.ContentControlTag ?? el.Type;
                var content = el.Content ?? el.ContentControlPlaceholder ?? "";
                var fs      = GetDouble(style, "fontSize", 11);
                var fgColor = ParseColor(GetString(style, "color") ?? "#111827");
                var bdColor = ParseColor("#6b7280");

                page.DrawRectangle(elX, RectBottomY(pageH, elY, h), w, h,
                    lineWidth: 0.7, fill: false, strokeColor: bdColor);
                if (!string.IsNullOrWhiteSpace(label))
                    page.DrawText(label, elX + 3, TextY(pageH, elY, fs * 0.75) + fs * 0.75,
                        new PdfDrawTextOptions { FontSize = fs * 0.75, FillColor = bdColor });
                if (!string.IsNullOrWhiteSpace(content))
                    page.DrawParagraph(content, elX + 4, TextY(pageH, elY + fs, fs), w - 8,
                        new PdfParagraphOptions { FontSize = fs, FillColor = fgColor });
                break;
            }

            case "pageboundary":
                break;

            case "toc":
            {
                var title        = string.IsNullOrWhiteSpace(el.TocTitle) ? "Table of Contents" : el.TocTitle;
                var showPageNums = el.TocShowPageNumbers ?? true;
                var showDots     = el.TocShowLeaderDots  ?? true;
                var minLevel     = el.TocMinLevel ?? 1;
                var maxLevel     = el.TocMaxLevel ?? 3;
                var fgColor      = ParseColor(GetString(style, "color") ?? "#1f2937");
                var fs           = GetDouble(style, "fontSize", 12);
                var lineH        = fs * 1.6;
                const double indentPerLevel = 12;
                const double pageNumW       = 30;

                // Prefer frontend-computed entries; fall back to live bookmarks
                // (bookmarks are scanned before the render loop so they're always ready).
                var rawEntries = el.TocEntries is { Length: > 0 }
                    ? el.TocEntries
                          .Where(e => e.Level >= minLevel && e.Level <= maxLevel)
                          .Select(e => (e.Text, e.Level, e.Page))
                          .ToList()
                    : document.GetBookmarks()
                          .Where(b => b.Level >= minLevel && b.Level <= maxLevel)
                          .Select(b => (b.Title, b.Level, b.PageNumber))
                          .ToList();

                if (rawEntries.Count == 0) break;

                // Title row
                var titleFs   = fs * 1.4;
                var titleOpts = new PdfParagraphOptions { FontSize = titleFs, FillColor = fgColor, Bold = true };
                page.DrawParagraph(title, elX, TextY(pageH, elY, titleFs), w, titleOpts);
                var cursorY = elY + titleFs + 8;

                var entryOpts = new PdfParagraphOptions { FontSize = fs, FillColor = fgColor };

                foreach (var (text, level, targetPage) in rawEntries)
                {
                    if (string.IsNullOrWhiteSpace(text)) continue;
                    if (cursorY + lineH > elY + h) break;

                    var indent   = (level - 1) * indentPerLevel;
                    var textW    = showPageNums ? Math.Max(w - indent - pageNumW - 4, 10) : Math.Max(w - indent, 10);
                    var textX    = elX + indent;
                    var baseline = TextY(pageH, cursorY, fs);

                    page.DrawParagraph(text, textX, baseline, textW, entryOpts);

                    if (showPageNums)
                    {
                        if (showDots)
                        {
                            var dotsX = textX + textW;
                            var dotsW = w - indent - textW - pageNumW;
                            if (dotsW >= 4)
                            {
                                var dotCount = (int)(dotsW / (fs * 0.35));
                                page.DrawParagraph(new string('.', Math.Max(dotCount, 1)),
                                    dotsX, baseline, dotsW, entryOpts);
                            }
                        }
                        page.DrawParagraph(targetPage.ToString(CultureInfo.InvariantCulture),
                            elX + w - pageNumW, baseline, pageNumW,
                            new PdfParagraphOptions { FontSize = fs, FillColor = fgColor, Alignment = PdfTextAlignment.Right });
                    }

                    // Clickable link spanning the full row width
                    var linkBottomY = RectBottomY(pageH, cursorY, lineH);
                    page.AddPageLink(elX, linkBottomY, w, lineH, targetPage);

                    cursorY += lineH;
                }
                break;
            }
        }
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private static void DrawTextBlock(PdfPage page, string text, Dictionary<string, object> style,
        double pageH, double x, double top, double width, double height, string? language, string? direction)
    {
        var padding = GetDouble(style, "padding", 0);
        var left = GetDouble(style, "paddingLeft", padding);
        var right = GetDouble(style, "paddingRight", padding);
        var paddingTop = GetDouble(style, "paddingTop", padding);
        var background = GetString(style, "backgroundColor");
        if (!string.IsNullOrEmpty(background) && background != "transparent")
        {
            var color = ParseColor(background);
            page.DrawRectangle(x, RectBottomY(pageH, top, height), width, height,
                lineWidth: 0.01, fill: true, strokeColor: color, fillColor: color);
        }
        DrawElementBorder(page, style, x, RectBottomY(pageH, top, height), width, height);
        if (string.IsNullOrWhiteSpace(text)) return;
        var options = BuildParaOptions(style, language, direction);
        page.DrawParagraph(text, x + left, TextY(pageH, top + paddingTop, options.FontSize),
            Math.Max(1, width - left - right), options);
    }

    private static void DrawDataUrlImage(PdfPage page, ElementDto el, double pageH, string dataUrl,
        double x, double top, double width, double height)
    {
        try
        {
            var commaIdx = dataUrl.IndexOf(',', StringComparison.Ordinal);
            if (commaIdx < 0) throw new FormatException("Missing image data separator.");
            var bytes = Convert.FromBase64String(dataUrl[(commaIdx + 1)..]);
            var fit = el.PreserveAspectRatio == true ? PdfImageFitMode.Contain : el.FitMode switch
            {
                "cover" => PdfImageFitMode.Cover,
                "fill" => PdfImageFitMode.Fill,
                "none" => PdfImageFitMode.None,
                _ => PdfImageFitMode.Contain
            };
            page.DrawImageFitted(bytes, x, RectBottomY(pageH, top, height), width, height,
                fit, el.FocalX ?? 50, el.FocalY ?? 50);
        }
        catch { DrawPlaceholder(page, el, pageH, "[Image]", x, top, width, height); }
    }

    private static object? GetProperty(object? source, string name)
    {
        if (source is JsonElement json && json.ValueKind == JsonValueKind.Object &&
            json.TryGetProperty(name, out var prop))
            return prop;
        if (source is IDictionary<string, object> dict && dict.TryGetValue(name, out var value))
            return value;
        if (source is IReadOnlyDictionary<string, object> roDict && roDict.TryGetValue(name, out var roValue))
            return roValue;
        return null;
    }

    private static List<object?> ReadObjectArray(object? value)
    {
        if (value is JsonElement json && json.ValueKind == JsonValueKind.Array)
            return json.EnumerateArray().Cast<object?>().ToList();
        if (value is System.Collections.IEnumerable seq && value is not string)
            return seq.Cast<object?>().ToList();
        return [];
    }

    private static string[] ReadStringArray(object? value)
    {
        if (value is JsonElement json && json.ValueKind == JsonValueKind.Array)
            return json.EnumerateArray().Select(e => e.GetString() ?? "").ToArray();
        if (value is System.Collections.IEnumerable seq && value is not string)
            return seq.Cast<object?>().Select(v => Convert.ToString(v, CultureInfo.InvariantCulture) ?? "").ToArray();
        return [];
    }

    private static double[] ReadDoubleArray(object? value)
    {
        if (value is JsonElement json && json.ValueKind == JsonValueKind.Array)
            return json.EnumerateArray().Select(e => e.TryGetDouble(out var d) ? d : 0).ToArray();
        if (value is System.Collections.IEnumerable seq && value is not string)
            return seq.Cast<object?>().Select(ReadDouble).ToArray();
        return [];
    }

    private static string? ReadString(object? value) => value switch
    {
        null => null,
        JsonElement { ValueKind: JsonValueKind.String } json => json.GetString(),
        JsonElement json => json.ToString(),
        _ => Convert.ToString(value, CultureInfo.InvariantCulture)
    };

    private static List<string> RdlMatrixHeaders(Dictionary<string, object> style)
    {
        var headers = new List<string>();
        AddRdlMatrixHeaders(style, "rdlTablixColumnHierarchy", headers);
        AddRdlMatrixHeaders(style, "rdlTablixRowHierarchy", headers);
        return headers;
    }

    private static void AddRdlMatrixHeaders(Dictionary<string, object> style, string key, List<string> headers)
    {
        if (!style.TryGetValue(key, out var value) || value is null) return;

        foreach (var item in ReadObjectArray(value))
        {
            var header = ReadString(GetProperty(item, "headerText"))
                ?? ReadString(GetProperty(item, "groupName"));
            if (!string.IsNullOrWhiteSpace(header))
                headers.Add(header);
        }
    }

    private static double ReadDouble(object? value)
    {
        if (value is JsonElement json) return json.TryGetDouble(out var d) ? d : 0;
        try { return Convert.ToDouble(value, CultureInfo.InvariantCulture); }
        catch { return 0; }
    }

    private static IReadOnlyList<PdfPoint> EllipsePoints(double cx, double cy, double rx, double ry)
    {
        const int steps = 32;
        var pts = new List<PdfPoint>(steps);
        for (var i = 0; i < steps; i++)
        {
            var a = 2 * Math.PI * i / steps;
            pts.Add(new PdfPoint(cx + rx * Math.Cos(a), cy + ry * Math.Sin(a)));
        }
        return pts;
    }

    private static PdfStrokeStyle? BorderStyleToStroke(string? borderStyle, double lineW) =>
        borderStyle switch
        {
            "dashed" => new PdfStrokeStyle { LineWidth = lineW, DashArray = [8, 4] },
            "dotted" => new PdfStrokeStyle { LineWidth = lineW, DashArray = [lineW, lineW * 2] },
            _ => null
        };

    private static void DrawElementBorder(
        PdfPage page,
        Dictionary<string, object> style,
        double x,
        double y,
        double w,
        double h)
    {
        var sideBorders = new[]
        {
            ("Top", x, y + h, x + w, y + h),
            ("Right", x + w, y, x + w, y + h),
            ("Bottom", x, y, x + w, y),
            ("Left", x, y, x, y + h)
        };

        var hasSideBorder = sideBorders.Any(side => HasStyleKey(style, $"border{side.Item1}Width"));
        if (!hasSideBorder)
        {
            var borderStr = GetString(style, "borderColor") ?? "";
            var bw = GetDouble(style, "borderWidth", 0);
            if (string.IsNullOrEmpty(borderStr) || bw <= 0) return;

            var radius = ClampRadius(ParseRadius(GetString(style, "borderRadius")), w, h);
            var strokeStyle = BorderStyleToStroke(GetString(style, "borderStyle"), bw);
            var color = ParseColor(borderStr);
            if (radius > 0)
                page.DrawRoundedRectangle(x, y, w, h, radius,
                    lineWidth: bw, fill: false, strokeColor: color, strokeStyle: strokeStyle);
            else
                page.DrawRectangle(x, y, w, h,
                    lineWidth: bw, fill: false, strokeColor: color, strokeStyle: strokeStyle);
            return;
        }

        foreach (var (side, x1, y1, x2, y2) in sideBorders)
        {
            var bw = GetDouble(style, $"border{side}Width", 0);
            if (bw <= 0) continue;

            var color = ParseColor(GetString(style, $"border{side}Color") ?? GetString(style, "borderColor") ?? "#000000");
            var strokeStyle = BorderStyleToStroke(GetString(style, $"border{side}Style") ?? GetString(style, "borderStyle"), bw);
            page.DrawLine(x1, y1, x2, y2, lineWidth: bw, strokeColor: color, strokeStyle: strokeStyle);
        }
    }

    private static bool HasStyleKey(Dictionary<string, object> style, string key) =>
        style.TryGetValue(key, out var value) && value is not null;

    private static bool MatchesPageScope(string? scope, string? range, int pageNumber, int totalPages) =>
        scope switch
        {
            "all"   => true,
            "first" => pageNumber == 1,
            "last"  => pageNumber == totalPages,
            "odd"   => pageNumber % 2 == 1,
            "even"  => pageNumber % 2 == 0,
            "range" => MatchesPageRange(range, pageNumber, totalPages),
            _       => false
        };

    private static bool MatchesPageRange(string? range, int pageNumber, int totalPages)
    {
        if (string.IsNullOrWhiteSpace(range)) return false;
        foreach (var part in range.Split(','))
        {
            var seg = part.Trim();
            if (seg.Contains('-'))
            {
                var dash = seg.IndexOf('-', StringComparison.Ordinal);
                var lo = seg[..dash].Trim() == "first" ? 1 : int.TryParse(seg[..dash].Trim(), out var l) ? l : 1;
                var hi = seg[(dash + 1)..].Trim() == "last" ? totalPages : int.TryParse(seg[(dash + 1)..].Trim(), out var r) ? r : totalPages;
                if (pageNumber >= lo && pageNumber <= hi) return true;
            }
            else if (int.TryParse(seg, out var exact) && exact == pageNumber) return true;
        }
        return false;
    }

    private static void DrawPlaceholder(PdfPage page, ElementDto el, double pageH, string label,
        double? x = null, double? top = null, double? width = null, double? height = null)
    {
        var boxX = x ?? el.X;
        var boxWidth = width ?? el.Width;
        var boxHeight = height ?? el.Height;
        var boxY = RectBottomY(pageH, top ?? el.Y, boxHeight);
        var dash = new PdfStrokeStyle { LineWidth = 0.5, DashArray = [3, 3] };
        page.DrawRectangle(boxX, boxY, boxWidth, boxHeight, lineWidth: 0.5, fill: false,
            strokeColor: ParseColor("#d1d5db"), strokeStyle: dash);

        if (!string.IsNullOrEmpty(label) && boxHeight > 14)
        {
            var fs = Math.Min(10.0, boxHeight * 0.35);
            page.DrawText(label, boxX + 4, boxY + boxHeight / 2 - fs * 0.3,
                new PdfDrawTextOptions { FontSize = fs, FillColor = ParseColor("#9ca3af") });
        }
    }

    private static PdfParagraphOptions BuildParaOptions(
        Dictionary<string, object> style,
        string? language = null,
        string? textDirection = null)
    {
        var fontSize = GetDouble(style, "fontSize", 12);
        var bold = GetString(style, "fontWeight") is "bold" or "700" or "600";
        var italic = GetString(style, "fontStyle") == "italic";
        var color = ParseColor(GetString(style, "color") ?? "#101828");
        var align = ParseAlignment(GetString(style, "textAlign"));
        var family = ParseFontFamily(GetString(style, "fontFamily"));
        var lineH = GetDouble(style, "lineHeight", 0);
        var deco = GetString(style, "textDecoration") ?? "";
        var letterSpacing = GetDouble(style, "letterSpacing", 0);
        // "rotation" is stored as a direct number; "transform" uses "rotate(Ndeg)" CSS syntax
        var rotation = GetDouble(style, "rotation", 0);
        if (rotation == 0) rotation = ParseRotation(GetString(style, "transform"));

        // lineHeight from the frontend is a CSS unitless multiplier (e.g. 1.4).
        // DrawParagraph expects an absolute pixel value, so multiply by fontSize.
        // Values >= 8 are assumed to already be pixel values (legacy fallback).
        var lineHeightPx = lineH > 0 ? (lineH < 8 ? lineH * fontSize : lineH) : (double?)null;

        return new PdfParagraphOptions
        {
            FontSize = fontSize,
            Bold = bold,
            Italic = italic,
            FillColor = color,
            Alignment = align,
            FontFamily = family,
            LineHeight = lineHeightPx,
            Underline = deco.Contains("underline", StringComparison.OrdinalIgnoreCase),
            Strikethrough = deco.Contains("line-through", StringComparison.OrdinalIgnoreCase),
            CharacterSpacing = letterSpacing,
            RotationDegrees = rotation,
            Language = language,
            TextDirection = textDirection
        };
    }

    /// <summary>
    /// Resolves localized content on a private document copy so rendering never changes
    /// the canonical template or the Code Worker's returned model and checksum.
    /// </summary>
    private static DesignExportDto ApplyPropertySubstitutions(
        DesignExportDto design,
        Dictionary<string, string> props)
    {
        var renderedDesign = JsonSerializer.Deserialize<DesignExportDto>(JsonSerializer.SerializeToUtf8Bytes(design))
            ?? throw new InvalidOperationException("Cannot copy the design for localized rendering.");
        foreach (var page in renderedDesign.Pages)
            foreach (var el in page.Elements)
                SubstituteElement(el, props);
        foreach (var el in renderedDesign.SharedElements)
            SubstituteElement(el, props);
        return renderedDesign;
    }

    private static Dictionary<string, string> BuildEvaluationProperties(
        DesignExportDto design,
        Dictionary<string, string> resolvedProps)
    {
        var result = new Dictionary<string, string>(resolvedProps, StringComparer.OrdinalIgnoreCase);
        foreach (var prop in design.PageSettings?.CustomProperties ?? [])
        {
            if (!string.IsNullOrWhiteSpace(prop.Name))
                result[prop.Name] = prop.Value ?? "";
        }
        // The Designer writes document properties and translated properties as {{doc.NAME}};
        // bare names remain for documents saved before.
        foreach (var (key, value) in result.ToList())
            result.TryAdd($"doc.{key}", value);
        AddRdlReportParameterDefaults(result);
        return result;
    }

    private static void AddRdlReportParameterDefaults(Dictionary<string, string> props)
    {
        if (!props.TryGetValue("rdlReportParameters", out var json) || string.IsNullOrWhiteSpace(json))
            return;

        try
        {
            using var doc = JsonDocument.Parse(json);
            if (doc.RootElement.ValueKind != JsonValueKind.Array)
                return;

            foreach (var parameter in doc.RootElement.EnumerateArray())
            {
                if (parameter.ValueKind != JsonValueKind.Object
                    || !parameter.TryGetProperty("Name", out var nameProp)
                    || nameProp.GetString() is not { Length: > 0 } name)
                    continue;

                var value = parameter.TryGetProperty("DefaultValue", out var defaultProp)
                    ? defaultProp.GetString()
                    : null;
                if (string.IsNullOrWhiteSpace(value))
                    continue;

                props.TryAdd(name, value);
                props.TryAdd($"Parameters.{name}", value);
                props.TryAdd($"Parameters!{name}.Value", value);
            }
        }
        catch (JsonException)
        {
            // Invalid metadata should not break export; callers still have raw custom properties.
        }
    }

    private static bool VisibleExpressionAllows(ElementDto el, Dictionary<string, string> props)
    {
        if (string.IsNullOrWhiteSpace(el.VisibleExpression)) return true;
        var result = TryEvaluateVisibleExpression(el.VisibleExpression, props);
        return result ?? true;
    }

    private static bool? TryEvaluateVisibleExpression(string expression, Dictionary<string, string> props)
    {
        var expr = expression.Trim();
        if (expr.Length == 0) return true;

        if (TryParseBoolLiteral(expr, out var literal))
            return literal;

        var iif = Regex.Match(expr, @"^IIF?\((.*),\s*(True|False)\s*,\s*(True|False)\s*\)$",
            RegexOptions.IgnoreCase, TimeSpan.FromSeconds(1));
        if (iif.Success)
        {
            var condition = iif.Groups[1].Value;
            var whenTrue = bool.Parse(iif.Groups[2].Value);
            var whenFalse = bool.Parse(iif.Groups[3].Value);
            var conditionResult = TryEvaluateVisibleExpression(condition, props);
            return conditionResult is null ? null : conditionResult.Value ? whenTrue : whenFalse;
        }

        var lenCompare = Regex.Match(expr,
            @"^Len\(\s*(?<field>\[[^\]]+\](?:\.\[[^\]]+\])*)\s*\)\s*(?<op>>=|<=|==|=|!=|>|<)\s*(?<num>-?\d+(?:\.\d+)?)$",
            RegexOptions.IgnoreCase, TimeSpan.FromSeconds(1));
        if (lenCompare.Success)
        {
            if (!TryGetProp(props, lenCompare.Groups["field"].Value, out var value)) return null;
            var length = value?.Length ?? 0;
            var number = double.Parse(lenCompare.Groups["num"].Value, CultureInfo.InvariantCulture);
            return Compare(length, lenCompare.Groups["op"].Value, number);
        }

        var countCompare = Regex.Match(expr,
            @"^(?<field>\[[^\]]+\](?:\.\[[^\]]+\])*)\.Count\s*(?<op>>=|<=|==|=|!=|>|<)\s*(?<num>-?\d+(?:\.\d+)?)$",
            RegexOptions.IgnoreCase, TimeSpan.FromSeconds(1));
        if (countCompare.Success)
        {
            if (!TryGetProp(props, $"{countCompare.Groups["field"].Value}.Count", out var countValue) &&
                !TryGetProp(props, countCompare.Groups["field"].Value, out countValue))
                return null;

            var count = ParseCount(countValue);
            var number = double.Parse(countCompare.Groups["num"].Value, CultureInfo.InvariantCulture);
            return Compare(count, countCompare.Groups["op"].Value, number);
        }

        var stringCompare = Regex.Match(expr,
            @"^(?<field>\[[^\]]+\](?:\.\[[^\]]+\])*)\s*(?<op>==|=|!=)\s*'(?<value>.*)'$",
            RegexOptions.IgnoreCase, TimeSpan.FromSeconds(1));
        if (stringCompare.Success)
        {
            if (!TryGetProp(props, stringCompare.Groups["field"].Value, out var value)) return null;
            var expected = stringCompare.Groups["value"].Value;
            var equal = string.Equals(value ?? "", expected, StringComparison.OrdinalIgnoreCase);
            return stringCompare.Groups["op"].Value == "!=" ? !equal : equal;
        }

        var boolField = Regex.Match(expr, @"^(?<field>\[[^\]]+\](?:\.\[[^\]]+\])*)$", RegexOptions.IgnoreCase, TimeSpan.FromSeconds(1));
        if (boolField.Success && TryGetProp(props, boolField.Groups["field"].Value, out var boolValue) &&
            TryParseBoolLiteral(boolValue, out var parsed))
            return parsed;

        return null;
    }

    private static bool TryGetProp(Dictionary<string, string> props, string key, out string? value)
    {
        value = null;
        var normalized = NormalizeExpressionKey(key);
        foreach (var candidate in new[] { key, normalized, normalized.Replace(".", "_", StringComparison.Ordinal) })
        {
            if (props.TryGetValue(candidate, out var found))
            {
                value = found;
                return true;
            }
        }
        return false;
    }

    private static string NormalizeExpressionKey(string key) =>
        key.Replace("].[", ".", StringComparison.Ordinal)
           .Replace("[", "", StringComparison.Ordinal)
           .Replace("]", "", StringComparison.Ordinal)
           .Trim();

    private static bool TryParseBoolLiteral(string? value, out bool result)
    {
        result = false;
        if (string.IsNullOrWhiteSpace(value)) return false;
        if (bool.TryParse(value.Trim(), out result)) return true;
        if (value.Trim() == "1") { result = true; return true; }
        if (value.Trim() == "0") { result = false; return true; }
        return false;
    }

    private static double ParseCount(string? value)
    {
        if (double.TryParse(value, NumberStyles.Any, CultureInfo.InvariantCulture, out var numeric))
            return numeric;
        if (string.IsNullOrWhiteSpace(value)) return 0;
        if (value.TrimStart().StartsWith("[", StringComparison.Ordinal))
        {
            try
            {
                var json = JsonDocument.Parse(value);
                return json.RootElement.ValueKind == JsonValueKind.Array ? json.RootElement.GetArrayLength() : 1;
            }
            catch { return 1; }
        }
        return 1;
    }

    private static bool Compare(double left, string op, double right) => op switch
    {
        ">" => left > right,
        ">=" => left >= right,
        "<" => left < right,
        "<=" => left <= right,
        "!=" => Math.Abs(left - right) > double.Epsilon,
        "=" or "==" => Math.Abs(left - right) <= double.Epsilon,
        _ => false
    };

    private static void SubstituteElement(ElementDto el, Dictionary<string, string> props)
    {
        el.Content        = Substitute(el.Content,        props);
        el.HtmlContent    = Substitute(el.HtmlContent,    props);
        el.FieldLabel     = Substitute(el.FieldLabel,     props);
        el.SignatureLabel = Substitute(el.SignatureLabel,  props);
        el.QrValue        = Substitute(el.QrValue,        props);
        el.BarcodeValue   = Substitute(el.BarcodeValue,   props);
        el.NoteTitle      = Substitute(el.NoteTitle,      props);
        el.NoteBody       = Substitute(el.NoteBody,       props);
        el.FootnoteText   = Substitute(el.FootnoteText,   props);
        el.Href           = Substitute(el.Href,           props);
        el.ButtonAction   = Substitute(el.ButtonAction,   props);
        if (el.Type == "date" && el.DateMode == "binding" && !string.IsNullOrWhiteSpace(el.Binding)
            && props.TryGetValue(el.Binding.Trim(), out var dateValue)) el.Content = dateValue;
    }

    private static string? Substitute(string? text, Dictionary<string, string> props)
    {
        if (string.IsNullOrEmpty(text) || !text.Contains("{{", StringComparison.Ordinal))
            return text;
        foreach (var (key, value) in props)
            text = text.Replace("{{" + key + "}}", value, StringComparison.OrdinalIgnoreCase);
        return text;
    }

    private static string HtmlToText(string html)
    {
        if (string.IsNullOrEmpty(html)) return "";
        html = Regex.Replace(html, @"<br\s*/?>", "\n", RegexOptions.IgnoreCase, TimeSpan.FromSeconds(1));
        html = Regex.Replace(html, @"</p>|</div>|</h[1-6]>", "\n", RegexOptions.IgnoreCase, TimeSpan.FromSeconds(1));
        html = Regex.Replace(html, @"<li[^>]*>", "\n• ", RegexOptions.IgnoreCase, TimeSpan.FromSeconds(1));
        html = Regex.Replace(html, "<[^>]+>", "", RegexOptions.None, TimeSpan.FromSeconds(1));
        html = html.Replace("&nbsp;", " ", StringComparison.OrdinalIgnoreCase)
                   .Replace("&amp;", "&", StringComparison.OrdinalIgnoreCase)
                   .Replace("&lt;", "<", StringComparison.OrdinalIgnoreCase)
                   .Replace("&gt;", ">", StringComparison.OrdinalIgnoreCase)
                   .Replace("&quot;", "\"", StringComparison.OrdinalIgnoreCase)
                   .Replace("&#39;", "'", StringComparison.OrdinalIgnoreCase);
        html = Regex.Replace(html, @"\n{3,}", "\n\n", RegexOptions.None, TimeSpan.FromSeconds(1));
        return html.Trim();
    }

    private static PdfColor ParseColor(string? hex)
    {
        if (string.IsNullOrEmpty(hex) || hex == "transparent") return PdfColor.White;
        hex = hex.TrimStart('#');
        if (hex.Length == 3)
            hex = string.Concat(hex[0], hex[0], hex[1], hex[1], hex[2], hex[2]);
        if (hex.Length != 6) return PdfColor.Black;
        var r = int.Parse(hex[..2], NumberStyles.HexNumber) / 255.0;
        var g = int.Parse(hex[2..4], NumberStyles.HexNumber) / 255.0;
        var b = int.Parse(hex[4..6], NumberStyles.HexNumber) / 255.0;
        return new PdfColor(r, g, b);
    }

    private static PdfTableCellBorder? MapCellBorder(CellBorderSideDto? side) => side is null ? null : new()
    {
        Color = side.Color is null ? null : ParseColor(side.Color), Width = side.Width ?? 1
    };

    private static PdfFontFamily? ParseFontFamily(string? family)
    {
        if (string.IsNullOrEmpty(family)) return null;
        var lower = family.ToLowerInvariant().Replace("sans-serif", "", StringComparison.Ordinal);
        if (lower.Contains("times") || lower.Contains("georgia") || lower.Contains("serif"))
            return PdfFontFamily.Times;
        if (lower.Contains("courier") || lower.Contains("mono") || lower.Contains("consolas") || lower.Contains("code"))
            return PdfFontFamily.Courier;
        return PdfFontFamily.Helvetica;
    }

    private static PdfTextAlignment ParseAlignment(string? align) => align switch
    {
        "center"  => PdfTextAlignment.Center,
        "right"   => PdfTextAlignment.Right,
        "justify" => PdfTextAlignment.Justify,
        _         => PdfTextAlignment.Left
    };

    private static double ParseRotation(string? transform)
    {
        if (string.IsNullOrEmpty(transform)) return 0;
        var m = Regex.Match(transform, @"rotate\(([+-]?\d+(?:\.\d+)?)deg\)", RegexOptions.None, TimeSpan.FromSeconds(1));
        return m.Success && double.TryParse(m.Groups[1].Value, NumberStyles.Any, CultureInfo.InvariantCulture, out var d) ? d : 0;
    }

    private static double ParseRadius(string? val)
    {
        if (string.IsNullOrEmpty(val) || val == "0") return 0;
        var stripped = val.Replace("px", "", StringComparison.OrdinalIgnoreCase)
                          .Replace("%", "", StringComparison.OrdinalIgnoreCase).Trim();
        return double.TryParse(stripped, NumberStyles.Any, CultureInfo.InvariantCulture, out var r) && r > 0 ? r : 0;
    }

    private static PdfPoint[] RotatedRectanglePoints(
        double x, double y, double width, double height, double rotationDegrees)
    {
        var centerX = x + width / 2;
        var centerY = y + height / 2;
        // CSS rotates clockwise for positive angles in screen coordinates. PDF page
        // coordinates use the opposite vertical direction, so invert the angle.
        var radians = -rotationDegrees * Math.PI / 180.0;
        var cosine = Math.Cos(radians);
        var sine = Math.Sin(radians);

        PdfPoint Rotate(double pointX, double pointY)
        {
            var offsetX = pointX - centerX;
            var offsetY = pointY - centerY;
            return new PdfPoint(
                centerX + offsetX * cosine - offsetY * sine,
                centerY + offsetX * sine + offsetY * cosine);
        }

        return
        [
            Rotate(x, y),
            Rotate(x + width, y),
            Rotate(x + width, y + height),
            Rotate(x, y + height),
        ];
    }

    private static double ClampRadius(double r, double w, double h) =>
        r <= 0 ? 0 : Math.Min(r, Math.Min(w, h) / 2 - 0.01);

    private static string? GetString(Dictionary<string, object> style, string key) =>
        style.TryGetValue(key, out var v) ? v?.ToString() : null;

    private static double GetDouble(Dictionary<string, object> style, string key, double fallback)
    {
        if (!style.TryGetValue(key, out var v) || v is null) return fallback;
        return v switch
        {
            double d  => d,
            float f   => f,
            int i     => i,
            long l    => l,
            _ => double.TryParse(v.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var p) ? p : fallback
        };
    }

    private static string ToRoman(int num)
    {
        if (num <= 0) return num.ToString(CultureInfo.InvariantCulture);
        int[] values   = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
        string[] syms  = ["m", "cm", "d", "cd", "c", "xc", "l", "xl", "x", "ix", "v", "iv", "i"];
        var sb = new System.Text.StringBuilder();
        for (var i = 0; i < values.Length; i++)
            while (num >= values[i]) { sb.Append(syms[i]); num -= values[i]; }
        return sb.ToString();
    }

    private static string ToAlpha(int num)
    {
        if (num <= 0) return "";
        var sb = new System.Text.StringBuilder();
        while (num > 0) { sb.Insert(0, (char)('a' + (num - 1) % 26)); num = (num - 1) / 26; }
        return sb.ToString();
    }

    private static string MarkerForStyle(string markerStyle, int n) => markerStyle switch
    {
        "decimal"      => $"{n}. ",
        "lower-alpha"  => $"{ToAlpha(n)}. ",
        "upper-alpha"  => $"{ToAlpha(n).ToUpperInvariant()}. ",
        "lower-roman"  => $"{ToRoman(n)}. ",
        "upper-roman"  => $"{ToRoman(n).ToUpperInvariant()}. ",
        "none"         => "",
        "dash"         => "- ",
        "asterisk"     => "* ",
        "square"       => "■ ",
        "circle"       => "o ",
        _              => "• "   // disc / default bullet
    };

    private static void TryDelete(string path)
    {
        try { File.Delete(path); } catch { /* best-effort cleanup */ }
    }

    private static string FormatOrdinal(long n, CultureInfo culture)
    {
        var abs = Math.Abs(n);
        var suffix = (abs % 100) switch
        {
            11 or 12 or 13 => "th",
            _ => (abs % 10) switch { 1 => "st", 2 => "nd", 3 => "rd", _ => "th" }
        };
        return n.ToString(culture) + suffix;
    }

    // ── SVG path → PDF primitives ─────────────────────────────────────────────
    // pathData coordinates are element-local (0,0 = element top-left, Y down).
    // Transforms: pdfX = offsetX + svgX,  pdfY = pageH - offsetY - svgY

    private static void RenderSvgPath(
        PdfPage page, string pathData,
        double offsetX, double offsetY, double pageH,
        double lineWidth, IPdfColor color)
    {
        // Split on SVG command letters, keeping the letter with the following numbers
        var segments = Regex.Split(pathData.Trim(), @"(?=[MmLlCcSsHhVvZz])");
        double cx = 0, cy = 0, startX = 0, startY = 0, prevCx2 = 0, prevCy2 = 0;

        double PdfX(double x) => offsetX + x;
        double PdfY(double y) => pageH - offsetY - y;
        double[] Nums(string s) => Regex.Matches(s, @"-?[\d.]+(?:[eE][+-]?\d+)?")
            .Select(m => double.Parse(m.Value, CultureInfo.InvariantCulture)).ToArray();

        foreach (var seg in segments)
        {
            if (string.IsNullOrWhiteSpace(seg)) continue;
            var cmd  = seg[0];
            var nums = Nums(seg[1..]);
            var rel  = char.IsLower(cmd);

            switch (char.ToUpperInvariant(cmd))
            {
                case 'M':
                    for (var i = 0; i + 1 < nums.Length; i += 2)
                    {
                        var nx = rel ? cx + nums[i] : nums[i];
                        var ny = rel ? cy + nums[i + 1] : nums[i + 1];
                        if (i > 0) // subsequent coords in M are implicit L
                            page.DrawLine(PdfX(cx), PdfY(cy), PdfX(nx), PdfY(ny), lineWidth, color);
                        else { startX = nx; startY = ny; }
                        cx = nx; cy = ny;
                    }
                    prevCx2 = cx; prevCy2 = cy;
                    break;

                case 'L':
                    for (var i = 0; i + 1 < nums.Length; i += 2)
                    {
                        var nx = rel ? cx + nums[i] : nums[i];
                        var ny = rel ? cy + nums[i + 1] : nums[i + 1];
                        page.DrawLine(PdfX(cx), PdfY(cy), PdfX(nx), PdfY(ny), lineWidth, color);
                        cx = nx; cy = ny;
                    }
                    prevCx2 = cx; prevCy2 = cy;
                    break;

                case 'H':
                    foreach (var x in nums)
                    {
                        var nx = rel ? cx + x : x;
                        page.DrawLine(PdfX(cx), PdfY(cy), PdfX(nx), PdfY(cy), lineWidth, color);
                        cx = nx;
                    }
                    prevCx2 = cx; prevCy2 = cy;
                    break;

                case 'V':
                    foreach (var y in nums)
                    {
                        var ny = rel ? cy + y : y;
                        page.DrawLine(PdfX(cx), PdfY(cy), PdfX(cx), PdfY(ny), lineWidth, color);
                        cy = ny;
                    }
                    prevCx2 = cx; prevCy2 = cy;
                    break;

                case 'C':
                    for (var i = 0; i + 5 < nums.Length; i += 6)
                    {
                        var x1 = rel ? cx + nums[i]     : nums[i];
                        var y1 = rel ? cy + nums[i + 1] : nums[i + 1];
                        var x2 = rel ? cx + nums[i + 2] : nums[i + 2];
                        var y2 = rel ? cy + nums[i + 3] : nums[i + 3];
                        var ex = rel ? cx + nums[i + 4] : nums[i + 4];
                        var ey = rel ? cy + nums[i + 5] : nums[i + 5];
                        page.DrawBezierCurve(
                            new(PdfX(cx), PdfY(cy)), new(PdfX(x1), PdfY(y1)),
                            new(PdfX(x2), PdfY(y2)), new(PdfX(ex), PdfY(ey)),
                            lineWidth, color);
                        prevCx2 = x2; prevCy2 = y2; cx = ex; cy = ey;
                    }
                    break;

                case 'S': // smooth cubic — reflect previous control point 2
                    for (var i = 0; i + 3 < nums.Length; i += 4)
                    {
                        var x1 = 2 * cx - prevCx2;
                        var y1 = 2 * cy - prevCy2;
                        var x2 = rel ? cx + nums[i]     : nums[i];
                        var y2 = rel ? cy + nums[i + 1] : nums[i + 1];
                        var ex = rel ? cx + nums[i + 2] : nums[i + 2];
                        var ey = rel ? cy + nums[i + 3] : nums[i + 3];
                        page.DrawBezierCurve(
                            new(PdfX(cx), PdfY(cy)), new(PdfX(x1), PdfY(y1)),
                            new(PdfX(x2), PdfY(y2)), new(PdfX(ex), PdfY(ey)),
                            lineWidth, color);
                        prevCx2 = x2; prevCy2 = y2; cx = ex; cy = ey;
                    }
                    break;

                case 'Z':
                    page.DrawLine(PdfX(cx), PdfY(cy), PdfX(startX), PdfY(startY), lineWidth, color);
                    cx = startX; cy = startY;
                    prevCx2 = cx; prevCy2 = cy;
                    break;
            }
        }
    }
}
