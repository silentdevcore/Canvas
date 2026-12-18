using PVAD.Pdf.Layout;
using System.Text.RegularExpressions;

namespace PVAD.Pdf;

/// <summary>Structural preflight for PVAD tagged PDF and PDF/UA-1 generation.</summary>
public static class PdfAccessibilityPreflight
{
    public const string ValidatorName = "PVAD PDF/UA-1 generator preflight 1.0";
    private static readonly Regex LanguageTagPattern = new(
        "^(?:[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*|[ix](?:-[A-Za-z0-9]{1,8})+)$",
        RegexOptions.CultureInvariant | RegexOptions.Compiled);
    private static readonly Regex CustomRolePattern = new(
        "^[A-Za-z][A-Za-z0-9_.-]{0,126}$",
        RegexOptions.CultureInvariant | RegexOptions.Compiled);
    private static readonly HashSet<string> StandardRoleNames = Enum
        .GetNames<PdfStructureRole>()
        .ToHashSet(StringComparer.Ordinal);

    public static PdfAccessibilityValidationReport Validate(PdfDocument document, PdfSaveOptions options)
    {
        ArgumentNullException.ThrowIfNull(document);
        ArgumentNullException.ThrowIfNull(options);

        var diagnostics = new List<PdfAccessibilityDiagnostic>();
        var profile = options.AccessibilityProfile;
        if (profile == PdfAccessibilityProfile.None)
            return new(profile, true, ValidatorName, diagnostics);

        if (profile != PdfAccessibilityProfile.PdfUa1)
            Add("PVADPDFUA001", "The requested accessibility profile is not supported.");
        if (string.IsNullOrWhiteSpace(document.Info.Title))
            Add("PVADPDFUA002", "PDF/UA-1 requires a document title.");
        if (string.IsNullOrWhiteSpace(document.Language))
            Add("PVADPDFUA003", "PDF/UA-1 requires a BCP 47 document language.");
        else if (!LanguageTagPattern.IsMatch(document.Language))
            Add("PVADPDFUA015", "The document language must be a valid BCP 47 language tag.");
        if (options.Encryption is not null || options.CertificateEncryption is not null)
            Add("PVADPDFUA004", "Encrypted PDF/UA output is not supported by this writer milestone.");

        var ids = new Dictionary<string, PdfAccessibilityProperties>(StringComparer.Ordinal);
        var semanticPages = new Dictionary<PdfAccessibilityProperties, int>(ReferenceEqualityComparer.Instance);
        for (var pageIndex = 0; pageIndex < document.Pages.Count; pageIndex++)
        {
            var page = document.Pages[pageIndex];
            if ((page.ComboBoxAnnotations.Count > 0 || page.ListBoxAnnotations.Count > 0)
                && (document.FontLoader is null || !document.FontLoader.TryLoad("en", out _)))
                Add("PVADPDFUA006", "Choice-control appearance fonts must be embedded. Configure PdfFontLoader with a packaged Latin font.", pageIndex + 1);
            foreach (var element in page.Elements)
            {
                if (element is TextElement renderedText && renderedText.HasMissingGlyphs())
                    Add("PVADPDFUA006", "Text contains a character missing from the embedded fonts.", pageIndex + 1,
                        element.Accessibility?.ElementId);
                if (element.IsArtifact)
                    continue;
                var semantic = element.Accessibility;
                if (semantic is null)
                {
                    Add("PVADPDFUA005", "Visible content must be tagged or explicitly marked as an artifact.", pageIndex + 1);
                    continue;
                }

                if (element is TextElement text && text.EmbeddedFont is null)
                    Add("PVADPDFUA006", "Text fonts must be embedded for reliable Unicode extraction.", pageIndex + 1, semantic.ElementId);
            }

            foreach (var semantic in page.SemanticElements)
            {
                if (!semanticPages.TryAdd(semantic, pageIndex + 1))
                    continue;
                if (semantic.Role == PdfStructureRole.Figure && string.IsNullOrWhiteSpace(semantic.AlternateText))
                    Add("PVADPDFUA007", "A meaningful Figure requires alternate text.", pageIndex + 1, semantic.ElementId);
                if (semantic.ElementId is { Length: > 0 } id)
                {
                    if (ids.TryGetValue(id, out var existing) && !ReferenceEquals(existing, semantic))
                        Add("PVADPDFUA008", $"Semantic element ID '{id}' is duplicated.", pageIndex + 1, id);
                    else
                        ids[id] = semantic;
                }
                if (semantic.Role == PdfStructureRole.TH && semantic.TableHeaderScope == PdfTableHeaderScope.None)
                    Add("PVADPDFUA009", "A table header must define row or column scope.", pageIndex + 1, semantic.ElementId);
                if (semantic.CustomRole is { Length: > 0 } customRole)
                {
                    if (!CustomRolePattern.IsMatch(customRole) || StandardRoleNames.Contains(customRole))
                        Add("PVADPDFUA025", "A custom structure role must be a distinct, portable PDF name.",
                            pageIndex + 1, semantic.ElementId);
                    if (semantic.NamespaceUri is { Length: > 0 } namespaceUri
                        && (!Uri.TryCreate(namespaceUri, UriKind.Absolute, out _) || namespaceUri.Length > 2048))
                        Add("PVADPDFUA027", "A structure namespace must be an absolute URI no longer than 2048 characters.",
                            pageIndex + 1, semantic.ElementId);
                }
                else if (!string.IsNullOrWhiteSpace(semantic.NamespaceUri))
                {
                    Add("PVADPDFUA027", "A structure namespace requires a custom structure role.",
                        pageIndex + 1, semantic.ElementId);
                }
            }

            foreach (var link in page.LinkAnnotations)
                ValidateAnnotation(link, PdfStructureRole.Link, "PVADPDFUA017", "A link requires meaningful accessible text.", pageIndex + 1);
            foreach (var field in page.ComboBoxAnnotations.Cast<IPdfAccessibleAnnotation>()
                         .Concat(page.MultilineTextFields)
                         .Concat(page.TextFields)
                         .Concat(page.CheckBoxAnnotations)
                         .Concat(page.ListBoxAnnotations)
                         .Concat(page.RadioButtonAnnotations)
                         .Concat(page.SignatureFieldAnnotations)
                         .Concat(page.PushButtonAnnotations))
                ValidateAnnotation(field, PdfStructureRole.Form, "PVADPDFUA018", "A form control requires an accessible label.", pageIndex + 1);
            foreach (var group in page.RadioButtonAnnotations.GroupBy(radio => radio.FieldName, StringComparer.Ordinal))
            {
                if (group.Count() < 2
                    || group.Select(radio => radio.OptionIndex).Distinct().Count() != group.Count()
                    || group.Select(radio => radio.ExportValue).Distinct(StringComparer.Ordinal).Count() != group.Count()
                    || group.Count(radio => radio.IsSelected) > 1)
                    Add("PVADPDFUA022", "A radio group requires at least two uniquely identified options and at most one selected value.",
                        pageIndex + 1, group.First().Accessibility?.ElementId);
            }
            if (page.ReviewAnnotations.Count > 0)
                Add("PVADPDFUA010", "Review annotations require dedicated structure-parent support and are not yet accepted for PDF/UA-1 export.", pageIndex + 1);
        }

        foreach (var item in semanticPages)
        {
            var semantic = item.Key;
            var page = item.Value;
            if (semantic?.ParentElementId is { Length: > 0 } parentId)
            {
                if (semantic.ElementId == parentId)
                    Add("PVADPDFUA012", "A semantic element cannot be its own parent.", page, semantic.ElementId);
                else if (!ids.ContainsKey(parentId))
                    Add("PVADPDFUA013", $"Semantic parent '{parentId}' does not identify an element.", page, semantic.ElementId);
            }
            if (semantic?.TableHeaderIds is not { Count: > 0 })
                continue;
            foreach (var headerId in semantic.TableHeaderIds.Where(headerId => !ids.ContainsKey(headerId)))
                Add("PVADPDFUA011", $"Table header reference '{headerId}' does not identify a semantic element.", page, semantic.ElementId);
        }

        foreach (var mapping in semanticPages.Keys
                     .Where(semantic => !string.IsNullOrWhiteSpace(semantic.CustomRole))
                     .GroupBy(semantic => semantic.CustomRole!, StringComparer.Ordinal))
        {
            if (mapping.Select(semantic => semantic.Role).Distinct().Count() > 1)
                Add("PVADPDFUA026", $"Custom structure role '{mapping.Key}' maps to more than one standard role.");
            if (mapping.Select(semantic => semantic.NamespaceUri ?? string.Empty).Distinct(StringComparer.Ordinal).Count() > 1)
                Add("PVADPDFUA028", $"Custom structure role '{mapping.Key}' is used by more than one namespace in PDF/UA-1.");
        }

        var annotationSemantics = document.Pages
            .SelectMany(page => page.LinkAnnotations.Cast<IPdfAccessibleAnnotation>()
                .Concat(page.ComboBoxAnnotations)
                .Concat(page.MultilineTextFields)
                .Concat(page.TextFields)
                .Concat(page.CheckBoxAnnotations)
                .Concat(page.ListBoxAnnotations)
                .Concat(page.RadioButtonAnnotations)
                .Concat(page.SignatureFieldAnnotations)
                .Concat(page.PushButtonAnnotations))
            .Where(annotation => annotation.Accessibility is not null)
            .Select(annotation => annotation.Accessibility!)
            .ToHashSet(ReferenceEqualityComparer.Instance);

        for (var pageIndex = 0; pageIndex < document.Pages.Count; pageIndex++)
        {
            var interactiveSemantics = GetAccessibleAnnotations(document.Pages[pageIndex])
                .Where(annotation => annotation.Accessibility is not null)
                .Select(annotation => annotation.Accessibility!)
                .Distinct((IEqualityComparer<PdfAccessibilityProperties>)ReferenceEqualityComparer.Instance)
                .ToList();
            foreach (var semantic in interactiveSemantics.Where(semantic => semantic.ReadingOrder is null))
                AddWarning("PVADPDFUA023", "The interactive control uses implicit focus order; set an explicit reading order for deterministic keyboard navigation.",
                    pageIndex + 1, semantic.ElementId);
            foreach (var duplicateOrder in interactiveSemantics
                         .Where(semantic => semantic.ReadingOrder is not null)
                         .GroupBy(semantic => semantic.ReadingOrder!.Value)
                         .Where(group => group.Count() > 1))
            {
                foreach (var semantic in duplicateOrder)
                    AddWarning("PVADPDFUA024", $"Reading order {duplicateOrder.Key} is shared by multiple interactive controls.",
                        pageIndex + 1, semantic.ElementId);
            }
        }

        foreach (var semantic in semanticPages.Keys)
        {
            var visited = new HashSet<PdfAccessibilityProperties>(ReferenceEqualityComparer.Instance);
            var current = semantic;
            while (current.ParentElementId is { Length: > 0 } parentId && ids.TryGetValue(parentId, out var parent))
            {
                if (!visited.Add(parent))
                {
                    Add("PVADPDFUA014", "The semantic parent hierarchy contains a cycle.", element: semantic.ElementId);
                    break;
                }
                current = parent;
            }

            if (semantic.Role == PdfStructureRole.Table)
            {
                if (string.IsNullOrWhiteSpace(semantic.ElementId))
                    Add("PVADPDFUA020", "A table requires a stable semantic element ID.", semanticPages[semantic]);
                else
                {
                    var rows = semanticPages.Keys.Where(candidate =>
                        candidate.Role == PdfStructureRole.TR && candidate.ParentElementId == semantic.ElementId).ToList();
                    if (rows.Count == 0 || rows.Any(row => string.IsNullOrWhiteSpace(row.ElementId)
                            || !semanticPages.Keys.Any(cell =>
                                cell.ParentElementId == row.ElementId && cell.Role is PdfStructureRole.TH or PdfStructureRole.TD)))
                        Add("PVADPDFUA020", "A table must contain TR rows with TH or TD cells.", semanticPages[semantic], semantic.ElementId);
                }
            }
            if (semantic.Role is PdfStructureRole.Link or PdfStructureRole.Form
                && !annotationSemantics.Contains(semantic))
                Add("PVADPDFUA010", $"The {semantic.Role} structure element is not associated with an annotation.",
                    semanticPages[semantic], semantic.ElementId);
        }

        if (diagnostics.Count == 0)
            diagnostics.Add(new("PVADPDFUA000", PdfAccessibilityDiagnosticSeverity.Information,
                "The document satisfies the PVAD structural generator preflight for PDF/UA-1.",
                LocalizationKey: "diagnostics.PVADPDFUA000",
                LocalizationParameters: DiagnosticParameters("PVADPDFUA000", null, null)));

        return new(profile, diagnostics.All(d => d.Severity != PdfAccessibilityDiagnosticSeverity.Error), ValidatorName, diagnostics);

        void Add(string code, string message, int? page = null, string? element = null) =>
            diagnostics.Add(new(code, PdfAccessibilityDiagnosticSeverity.Error, message, page, element,
                $"diagnostics.{code}", DiagnosticParameters(code, page, element)));

        void AddWarning(string code, string message, int? page = null, string? element = null) =>
            diagnostics.Add(new(code, PdfAccessibilityDiagnosticSeverity.Warning, message, page, element,
                $"diagnostics.{code}", DiagnosticParameters(code, page, element)));

        void ValidateAnnotation(
            IPdfAccessibleAnnotation annotation,
            PdfStructureRole expectedRole,
            string labelCode,
            string labelMessage,
            int page)
        {
            var semantic = annotation.Accessibility;
            if (semantic is null || semantic.Role != expectedRole)
            {
                Add("PVADPDFUA010", $"The annotation must be associated with a {expectedRole} structure element.", page,
                    semantic?.ElementId);
                return;
            }

            if (string.IsNullOrWhiteSpace(semantic.AlternateText) && string.IsNullOrWhiteSpace(semantic.ActualText))
                Add(labelCode, labelMessage, page, semantic.ElementId);
        }
    }

    private static IReadOnlyDictionary<string, string> DiagnosticParameters(
        string code,
        int? pageNumber,
        string? elementId)
    {
        var parameters = new Dictionary<string, string>(StringComparer.Ordinal) { ["code"] = code };
        if (pageNumber is { } page)
            parameters["pageNumber"] = page.ToString(System.Globalization.CultureInfo.InvariantCulture);
        if (!string.IsNullOrWhiteSpace(elementId))
            parameters["elementId"] = elementId;
        return parameters;
    }

    private static IEnumerable<IPdfAccessibleAnnotation> GetAccessibleAnnotations(PdfPage page) =>
        page.LinkAnnotations.Cast<IPdfAccessibleAnnotation>()
            .Concat(page.ComboBoxAnnotations)
            .Concat(page.MultilineTextFields)
            .Concat(page.TextFields)
            .Concat(page.CheckBoxAnnotations)
            .Concat(page.ListBoxAnnotations)
            .Concat(page.RadioButtonAnnotations)
            .Concat(page.SignatureFieldAnnotations)
            .Concat(page.PushButtonAnnotations);
}
