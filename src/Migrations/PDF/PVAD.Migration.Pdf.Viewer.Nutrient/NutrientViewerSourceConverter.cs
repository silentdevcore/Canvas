using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using PVAD.Migration.Abstractions;
using PVAD.Licensing;
using Esprima;
using Esprima.Ast;

namespace PVAD.Migration.Pdf.Viewer.Nutrient;

/// <summary>Analyzes supported Nutrient/PSPDFKit Viewer initialization source and generates PVAD integration artifacts.</summary>
/// <remarks>Public conversion requires native PDF Viewer Migration rights for <c>nutrient-viewer</c>.
/// Source is parsed, not executed; callback/application logic and unsupported settings require review.</remarks>
public sealed class NutrientViewerSourceConverter
{
    /// <summary>The maximum accepted UTF-8 source size, two MiB.</summary>
    public const int MaximumSourceBytes = 2 * 1024 * 1024;

    private static readonly HashSet<string> PackageNames = new(StringComparer.OrdinalIgnoreCase)
    {
        "@nutrient-sdk/viewer",
        "pspdfkit"
    };

    /// <summary>Converts supported JavaScript initialization without evaluating customer code.</summary>
    /// <param name="source">The JavaScript source text.</param>
    /// <param name="sourceLanguage">JavaScript language identifier, <c>javascript</c> or <c>js</c>.</param>
    /// <param name="sourceName">Optional source label used in the conversion result.</param>
    /// <returns>Normalized settings, integration source, review diagnostics and checksums.</returns>
    /// <exception cref="PvadLicenseException">Native PDF Viewer Migration rights for Nutrient are unavailable.</exception>
    /// <exception cref="NutrientViewerSourceException">The language, size, syntax or supported initialization shape is invalid.</exception>
    public NutrientViewerSourceResult Convert(string source, string sourceLanguage = "javascript", string? sourceName = null)
    {
        using var operation = PvadLicense.BeginOperation(PvadNativeOperation.PdfViewerMigration, NutrientInstantJsonConverter.ProviderKey);
        return ConvertCore(source, sourceLanguage, sourceName);
    }

    internal NutrientViewerSourceResult ConvertForDesigner(string source, string sourceLanguage, string? sourceName)
    {
        PvadLicense.DemandMigrationContinuation(PvadLicenseProducts.PdfDesignerMigration, NutrientInstantJsonConverter.ProviderKey);
        return ConvertCore(source, sourceLanguage, sourceName);
    }

    private static NutrientViewerSourceResult ConvertCore(string source, string sourceLanguage, string? sourceName)
    {
        ArgumentNullException.ThrowIfNull(source);
        if (!string.Equals(sourceLanguage, "javascript", StringComparison.OrdinalIgnoreCase)
            && !string.Equals(sourceLanguage, "js", StringComparison.OrdinalIgnoreCase))
        {
            throw new NutrientViewerSourceException(
                "CANMIGNUTWEB003",
                "TypeScript-specific syntax requires the planned TypeScript Compiler API worker. Submit transpiled JavaScript for this migration phase.");
        }

        return ConvertParsedSource(source, source, "javascript", sourceName ?? "nutrient-viewer.js", []);
    }

    /// <summary>Converts externally transpiled JavaScript while retaining the original TypeScript checksum.</summary>
    /// <param name="source">Original TypeScript source; not compiled by this method.</param>
    /// <param name="transpiledJavaScript">JavaScript produced by the caller's TypeScript compiler.</param>
    /// <param name="sourceName">Optional source label.</param>
    /// <param name="compilerDiagnostics">Optional compiler messages, capped and returned as review diagnostics.</param>
    /// <returns>Integration artifacts with original-source and generated-artifact checksums.</returns>
    /// <remarks>The caller is responsible for the original/transpiled source correspondence.
    /// This API neither runs a TypeScript compiler nor executes the generated JavaScript.
    /// Source-map locations refer to the transpiled JavaScript, not original TypeScript positions.</remarks>
    /// <exception cref="PvadLicenseException">Native PDF Viewer Migration rights for Nutrient are unavailable.</exception>
    /// <exception cref="NutrientViewerSourceException">Input limits or supported initialization requirements are violated.</exception>
    public NutrientViewerSourceResult ConvertTranspiledTypeScript(
        string source,
        string transpiledJavaScript,
        string? sourceName = null,
        IReadOnlyList<string>? compilerDiagnostics = null)
    {
        using var operation = PvadLicense.BeginOperation(PvadNativeOperation.PdfViewerMigration, NutrientInstantJsonConverter.ProviderKey);
        return ConvertTranspiledTypeScriptCore(source, transpiledJavaScript, sourceName, compilerDiagnostics);
    }

    internal NutrientViewerSourceResult ConvertTranspiledTypeScriptForDesigner(
        string source, string transpiledJavaScript, string? sourceName, IReadOnlyList<string>? compilerDiagnostics)
    {
        PvadLicense.DemandMigrationContinuation(PvadLicenseProducts.PdfDesignerMigration, NutrientInstantJsonConverter.ProviderKey);
        return ConvertTranspiledTypeScriptCore(source, transpiledJavaScript, sourceName, compilerDiagnostics);
    }

    private static NutrientViewerSourceResult ConvertTranspiledTypeScriptCore(
        string source, string transpiledJavaScript, string? sourceName, IReadOnlyList<string>? compilerDiagnostics)
    {
        ArgumentNullException.ThrowIfNull(source);
        ArgumentNullException.ThrowIfNull(transpiledJavaScript);
        ValidateSize(source, "TypeScript source");
        ValidateSize(transpiledJavaScript, "Transpiled Viewer source");

        if (string.IsNullOrWhiteSpace(transpiledJavaScript))
        {
            throw new NutrientViewerSourceException(
                "CANMIGNUTWEB007",
                "The TypeScript compiler returned no JavaScript source.");
        }

        var diagnostics = (compilerDiagnostics ?? [])
            .Where(static message => !string.IsNullOrWhiteSpace(message))
            .Take(50)
            .Select(static message => Warning("CANMIGNUTWEB008", $"TypeScript compiler: {message}"))
            .ToArray();

        return ConvertParsedSource(
            transpiledJavaScript,
            source,
            "typescript",
            Path.ChangeExtension(sourceName ?? "nutrient-viewer.ts", ".js"),
            diagnostics);
    }

    private static NutrientViewerSourceResult ConvertParsedSource(
        string parsedSource,
        string checksumSource,
        string sourceLanguage,
        string sourceName,
        IEnumerable<NutrientViewerDiagnostic> initialDiagnostics)
    {
        ValidateSize(parsedSource, "Viewer source");

        Program program;
        try
        {
            var parser = new JavaScriptParser(new ParserOptions
            {
                MaxAssignmentDepth = 100,
                Tolerant = false
            });
            program = parser.ParseModule(parsedSource, sourceName);
        }
        catch (ParserException exception)
        {
            throw new NutrientViewerSourceException("CANMIGNUTWEB004", $"Viewer source is not valid ECMAScript: {exception.Description}", exception);
        }

        var aliases = FindViewerAliases(program);
        var variables = FindVariables(program);
        var loadCall = program.DescendantNodesAndSelf()
            .OfType<CallExpression>()
            .FirstOrDefault(call => IsViewerLoadCall(call.Callee, aliases));

        if (loadCall is null)
        {
            throw new NutrientViewerSourceException(
                "CANMIGNUTWEB005",
                "No NutrientViewer.load(...) or PSPDFKit.load(...) call was found.");
        }

        var detectedProduct = DetectProduct(loadCall.Callee, aliases);
        var configExpression = loadCall.Arguments.Count > 0 ? ResolveExpression(loadCall.Arguments[0], variables) : null;
        if (configExpression is NewExpression newExpression && newExpression.Arguments.Count > 0)
        {
            configExpression = ResolveExpression(newExpression.Arguments[0], variables);
        }

        if (configExpression is not ObjectExpression configObject)
        {
            throw new NutrientViewerSourceException(
                "CANMIGNUTWEB006",
                "The Viewer load configuration must be an object literal or a const variable initialized with an object literal.");
        }

        // Lines are only reported when the parsed text is the user's source (not transpiled TypeScript).
        var locate = string.Equals(parsedSource, checksumSource, StringComparison.Ordinal);
        var diagnostics = new List<NutrientViewerDiagnostic>(initialDiagnostics);
        var keyLines = new Dictionary<string, (int Start, int End)>(StringComparer.Ordinal);
        var config = ReadObject(configObject, variables, diagnostics, "config", locate, keyLines);
        var normalized = Normalize(config, diagnostics, keyLines);
        if (program.DescendantNodesAndSelf().OfType<CallExpression>().FirstOrDefault(IsEventRegistration) is { } eventCall)
        {
            using var location = Locate(eventCall, locate);
            diagnostics.Add(Warning("CANMIGNUTWEB034", "Viewer event integration requires review. Application-owned callback logic was not regenerated."));
        }
        var trustReport = NutrientViewerTrustEvidence.FromViewerSource(parsedSource);
        foreach (var evidence in trustReport.Evidence)
        {
            if (diagnostics.Any(item => string.Equals(item.Code, evidence.DiagnosticId, StringComparison.Ordinal)))
                continue;
            using var location = locate ? EnterMarkerLine(parsedSource, evidence.SourceOperation) : null;
            diagnostics.Add(Warning(
                evidence.DiagnosticId,
                $"Nutrient {evidence.Capability} usage requires an explicit PVADE Trust migration. See {evidence.DocumentationPath}."));
        }
        var hasReview = diagnostics.Any(item => string.Equals(item.Severity, "Warning", StringComparison.OrdinalIgnoreCase));
        var sourceLine = FindLoadLine(parsedSource, detectedProduct.StartsWith("PSPDFKit", StringComparison.Ordinal) ? "PSPDFKit" : "NutrientViewer", aliases);
        var generated = GenerateIntegrationModule(normalized);
        var normalizedJson = normalized.ToJsonString(new JsonSerializerOptions { WriteIndented = true });
        var capabilityReport = NutrientMigrationCapabilityReport.FromDiagnostics(
            migrated: Math.Max(1, normalized.Count - 3),
            diagnostics);

        return new NutrientViewerSourceResult(
            "Nutrient",
            "nutrient-viewer",
            detectedProduct,
            sourceLanguage,
            hasReview ? "reviewRequired" : "compatible",
            "regenerated",
            normalizedJson,
            generated,
            diagnostics,
            [new NutrientViewerSourceMap(sourceLine, 1, "openMigratedPdfViewer", "/pdf/viewer")],
            Sha256(checksumSource),
            Sha256(normalizedJson),
            Sha256(generated),
            capabilityReport)
        {
            PdfTrust = trustReport
        };
    }

    private static void ValidateSize(string source, string label)
    {
        if (Encoding.UTF8.GetByteCount(source) > MaximumSourceBytes)
        {
            throw new NutrientViewerSourceException("CANMIGNUTWEB002", $"{label} exceeds the 2 MiB migration limit.");
        }
    }

    private static HashSet<string> FindViewerAliases(Program program)
    {
        var aliases = new HashSet<string>(StringComparer.Ordinal) { "NutrientViewer", "PSPDFKit" };
        foreach (var import in program.Body.OfType<ImportDeclaration>())
        {
            if (import.Source.StringValue is not { } package || !PackageNames.Contains(package))
            {
                continue;
            }

            foreach (var specifier in import.Specifiers)
            {
                aliases.Add(specifier.Local.Name);
            }
        }

        return aliases;
    }

    private static Dictionary<string, Expression> FindVariables(Program program)
    {
        var variables = new Dictionary<string, Expression>(StringComparer.Ordinal);
        foreach (var declaration in program.DescendantNodesAndSelf().OfType<VariableDeclarator>())
        {
            if (declaration.Id is Identifier identifier && declaration.Init is not null)
            {
                variables[identifier.Name] = declaration.Init;
            }
        }

        return variables;
    }

    private static bool IsViewerLoadCall(Expression callee, IReadOnlySet<string> aliases) =>
        callee is MemberExpression
        {
            Object: Identifier owner,
            Property: Identifier { Name: "load" }
        } && aliases.Contains(owner.Name);

    private static string DetectProduct(Expression callee, IReadOnlySet<string> aliases)
    {
        if (callee is MemberExpression { Object: Identifier owner })
        {
            if (string.Equals(owner.Name, "PSPDFKit", StringComparison.Ordinal))
            {
                return "PSPDFKit Web SDK";
            }

            if (string.Equals(owner.Name, "NutrientViewer", StringComparison.Ordinal))
            {
                return "Nutrient Web SDK";
            }

            return aliases.Contains(owner.Name) ? "Nutrient Web SDK" : "Nutrient/PSPDFKit Web SDK";
        }

        return "Nutrient/PSPDFKit Web SDK";
    }

    private static Expression? ResolveExpression(Node? node, IReadOnlyDictionary<string, Expression> variables, int depth = 0)
    {
        if (depth > 12)
        {
            return null;
        }

        return node switch
        {
            Identifier identifier when variables.TryGetValue(identifier.Name, out var expression) => ResolveExpression(expression, variables, depth + 1),
            Expression expression => expression,
            _ => null
        };
    }

    private static JsonObject ReadObject(
        ObjectExpression expression,
        IReadOnlyDictionary<string, Expression> variables,
        ICollection<NutrientViewerDiagnostic> diagnostics,
        string path,
        bool locate,
        IDictionary<string, (int Start, int End)>? keyLines = null)
    {
        var result = new JsonObject();
        foreach (var item in expression.Properties)
        {
            using var location = Locate(item, locate);
            if (item is Property { Key: var key } named && PropertyName(key) is { } keyName && keyLines is not null && locate)
                keyLines.TryAdd(keyName, (named.Location.Start.Line, named.Location.End.Line));
            if (item is not Property property || PropertyName(property.Key) is not { } name)
            {
                diagnostics.Add(Warning("CANMIGNUTWEB020", $"Dynamic or spread property at '{path}' requires manual migration."));
                continue;
            }

            var value = ReadValue(ResolveExpression(property.Value, variables), variables, diagnostics, $"{path}.{name}", locate);
            if (value is not null)
            {
                result[name] = value;
            }
        }

        return result;
    }

    private static JsonNode? ReadValue(
        Expression? expression,
        IReadOnlyDictionary<string, Expression> variables,
        ICollection<NutrientViewerDiagnostic> diagnostics,
        string path,
        bool locate)
    {
        switch (expression)
        {
            case Literal literal when literal.Value is null:
                return JsonValue.Create((string?) null);
            case Literal literal when literal.Value is string text:
                return JsonValue.Create(text);
            case Literal literal when literal.Value is bool boolean:
                return JsonValue.Create(boolean);
            case Literal literal when literal.NumericValue is { } number:
                return JsonValue.Create(number);
            case ObjectExpression objectExpression:
                return ReadObject(objectExpression, variables, diagnostics, path, locate);
            case NewExpression newExpression when newExpression.Arguments.Count > 0:
                return ReadValue(ResolveExpression(newExpression.Arguments[0], variables), variables, diagnostics, path, locate);
            case ArrayExpression arrayExpression:
            {
                var array = new JsonArray();
                foreach (var item in arrayExpression.Elements)
                {
                    using var location = Locate(item, locate);
                    var value = ReadValue(ResolveExpression(item, variables), variables, diagnostics, $"{path}[]", locate);
                    if (value is not null)
                    {
                        array.Add(value);
                    }
                }

                return array;
            }
            case UnaryExpression { Operator: UnaryOperator.Minus, Argument: Literal literal } when literal.NumericValue is { } number:
                return JsonValue.Create(-number);
            default:
                diagnostics.Add(Warning("CANMIGNUTWEB021", $"Dynamic value at '{path}' was not copied and requires manual migration."));
                return null;
        }
    }

    private static JsonObject Normalize(
        JsonObject source,
        ICollection<NutrientViewerDiagnostic> diagnostics,
        IReadOnlyDictionary<string, (int Start, int End)> keyLines)
    {
        // Findings about configuration keys point at the first of those keys in the source.
        IDisposable At(params string[] keys)
        {
            foreach (var key in keys)
                if (keyLines.TryGetValue(key, out var lines))
                    return MigrationSourceScope.Enter(lines.Start, lines.End);
            return MigrationSourceScope.Enter(0);
        }

        var normalized = new JsonObject
        {
            ["schemaVersion"] = 1,
            ["providerKey"] = "nutrient-viewer",
            ["route"] = "/pdf/viewer"
        };

        CopyString(source, normalized, "container", "mountSelector");
        CopyString(source, normalized, "locale", "locale");
        CopyString(source, normalized, "theme", "theme");

        var document = StringValue(source["document"] ?? source["documentUrl"]);
        if (!string.IsNullOrWhiteSpace(document))
        {
            if (!IsApplicationOwnedDocumentSource(document))
            {
                using var location = At("document", "documentUrl");
                diagnostics.Add(Warning("CANMIGNUTWEB030", "The external or unsafe document path was not copied. Resolve the PDF through the authenticated PVADE application or asset service."));
                normalized["sourceReviewRequired"] = true;
            }
            else
            {
                normalized["documentSource"] = document;
            }
        }

        if (source.ContainsKey("licenseKey"))
        {
            using var location = At("licenseKey");
            diagnostics.Add(Warning("CANMIGNUTWEB031", "A Nutrient license key was detected and removed. Configure PVADE licensing separately."));
        }

        if (source.ContainsKey("serverUrl") || source.ContainsKey("jwt") || source.ContainsKey("authPayload"))
        {
            using var location = At("serverUrl", "jwt", "authPayload");
            diagnostics.Add(Warning("CANMIGNUTWEB032", "Document Engine or server authentication settings were detected and removed. Review deployment, tenant, and data-flow integration manually."));
            normalized["documentEngineReviewRequired"] = true;
        }

        var viewState = source["initialViewState"] as JsonObject;
        if (NumberValue(viewState?["currentPageIndex"]) is { } pageIndex)
        {
            normalized["initialPageNumber"] = Math.Max(1, (int) pageIndex + 1);
        }

        var zoom = StringValue(viewState?["zoom"] ?? source["initialZoom"]);
        if (!string.IsNullOrWhiteSpace(zoom))
        {
            normalized["initialFitMode"] = zoom.Contains("WIDTH", StringComparison.OrdinalIgnoreCase) ? "width" : "page";
        }

        if (source["toolbarItems"] is JsonArray toolbar)
        {
            normalized["requestedToolbarItems"] = toolbar.DeepClone();
            using var location = At("toolbarItems");
            diagnostics.Add(Warning("CANMIGNUTWEB033", "Toolbar items were retained as UI requests only. PVADE permissions and entitlements remain authoritative."));
        }

        var reviewKeys = new[]
        {
            "scrollMode", "pageTransition", "spreadMode", "layoutMode", "customUI", "customRenderers", "renderers"
        }.Where(source.ContainsKey).ToArray();
        if (reviewKeys.Length > 0)
        {
            normalized["configurationReviewItems"] = new JsonArray(reviewKeys.Select(value => JsonValue.Create(value)).ToArray());
            using var location = At(reviewKeys);
            diagnostics.Add(Warning("CANMIGNUTWEB035", $"Viewer configuration requires manual review: {string.Join(", ", reviewKeys)}."));
        }

        return normalized;
    }

    private static string GenerateIntegrationModule(JsonObject normalized)
    {
        var json = normalized.ToJsonString(new JsonSerializerOptions { WriteIndented = true });
        return $$"""
            import { openMigratedPdfViewer } from '@/features/pdf-viewer/migrationAdapter';
            import type { MigratedPdfViewerConfig } from '@/features/pdf-viewer/migrationAdapter';

            const viewerConfig = {{json}} satisfies MigratedPdfViewerConfig;

            export const openViewer = (): void => {
              openMigratedPdfViewer(viewerConfig);
            };
            """;
    }

    private static string? PropertyName(Expression key) => key switch
    {
        Identifier identifier => identifier.Name,
        Literal literal => literal.StringValue,
        _ => null
    };

    private static bool IsEventRegistration(CallExpression call) => call.Callee is MemberExpression
    {
        Property: Identifier { Name: "addEventListener" or "addListener" or "on" }
    };

    private static void CopyString(JsonObject source, JsonObject target, string sourceName, string targetName)
    {
        if (StringValue(source[sourceName]) is { Length: > 0 } value)
        {
            target[targetName] = value;
        }
    }

    private static string? StringValue(JsonNode? node) => node is JsonValue value && value.TryGetValue<string>(out var result) ? result : null;

    private static bool IsApplicationOwnedDocumentSource(string source) =>
        (source.StartsWith("/", StringComparison.Ordinal) && !source.StartsWith("//", StringComparison.Ordinal))
        || (source.StartsWith("./", StringComparison.Ordinal) && !source.Contains("../", StringComparison.Ordinal));

    private static double? NumberValue(JsonNode? node) => node is JsonValue value && value.TryGetValue<double>(out var result) ? result : null;

    private static int FindLoadLine(string source, string expectedOwner, IReadOnlySet<string> aliases)
    {
        var owners = new[] { expectedOwner }.Concat(aliases).Distinct(StringComparer.Ordinal);
        var bestIndex = owners.Select(owner => source.IndexOf($"{owner}.load", StringComparison.Ordinal)).Where(index => index >= 0).DefaultIfEmpty(0).Min();
        return source.AsSpan(0, bestIndex).Count('\n') + 1;
    }

    private static string Sha256(string value) => System.Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value))).ToLowerInvariant();

    private static NutrientViewerDiagnostic Warning(string code, string message) =>
        new(code, "Warning", message, MigrationSourceScope.CurrentLine, MigrationSourceScope.CurrentEndLine);

    private static IDisposable? Locate(Node? node, bool locate) =>
        locate && node is not null ? MigrationSourceScope.Enter(node.Location.Start.Line, node.Location.End.Line) : null;

    /// <summary>First line containing one of the comma-separated markers a trust finding was detected by.</summary>
    private static IDisposable EnterMarkerLine(string source, string markers)
    {
        var lines = source.Split('\n');
        var names = markers.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        for (var index = 0; index < lines.Length; index++)
            if (names.Any(marker => lines[index].Contains(marker, StringComparison.OrdinalIgnoreCase)))
                return MigrationSourceScope.Enter(index + 1);
        return MigrationSourceScope.Enter(0);
    }
}

/// <summary>Contains Viewer integration artifacts and conversion evidence, not an imported or rendered PDF.</summary>
/// <param name="Provider">Display name of the source provider.</param>
/// <param name="ProviderKey">Stable migration provider identifier.</param>
/// <param name="DetectedProduct">Detected source SDK/product name.</param>
/// <param name="SourceLanguage">The recognized source representation.</param>
/// <param name="DocumentFidelity">Reported conversion fidelity; not a guarantee of document equivalence.</param>
/// <param name="SourcePreservation">Reported source-preservation outcome.</param>
/// <param name="NormalizedViewerSettingsJson">Normalized target settings as JSON.</param>
/// <param name="GeneratedIntegrationModule">Generated integration source for review.</param>
/// <param name="Diagnostics">Unsupported, approximated and review findings.</param>
/// <param name="SourceMap">Parsed JavaScript positions associated with generated symbols/routes; not a TypeScript compiler source map.</param>
/// <param name="SourceChecksum">SHA-256 of the original UTF-8 source text.</param>
/// <param name="NormalizedChecksum">SHA-256 of normalized settings.</param>
/// <param name="GeneratedChecksum">SHA-256 of the generated module.</param>
/// <param name="CapabilityReport">Diagnostic-derived conversion counts.</param>
public sealed record NutrientViewerSourceResult(
    string Provider,
    string ProviderKey,
    string DetectedProduct,
    string SourceLanguage,
    string DocumentFidelity,
    string SourcePreservation,
    string NormalizedViewerSettingsJson,
    string GeneratedIntegrationModule,
    IReadOnlyList<NutrientViewerDiagnostic> Diagnostics,
    IReadOnlyList<NutrientViewerSourceMap> SourceMap,
    string SourceChecksum,
    string NormalizedChecksum,
    string GeneratedChecksum,
    NutrientMigrationCapabilityReport CapabilityReport)
{
    /// <summary>Gets Trust-related source claims, not independent PDF validation.</summary>
    public PdfTrustMigrationReport? PdfTrust { get; init; }
}

/// <summary>Maps a one-based source location to a generated integration symbol and target route.</summary>
/// <param name="SourceLine">One-based source line.</param>
/// <param name="SourceColumn">One-based source column.</param>
/// <param name="TargetSymbol">Generated target symbol.</param>
/// <param name="TargetRoute">Target application route.</param>
public sealed record NutrientViewerSourceMap(int SourceLine, int SourceColumn, string TargetSymbol, string TargetRoute);

/// <summary>Reports a source-conversion failure with a stable migration diagnostic code.</summary>
public sealed class NutrientViewerSourceException : Exception
{
    /// <summary>Creates a source-conversion failure without changing license state.</summary>
    /// <param name="code">The stable diagnostic identifier.</param>
    /// <param name="message">An explanatory error message.</param>
    /// <param name="innerException">Optional underlying parsing exception.</param>
    public NutrientViewerSourceException(string code, string message, Exception? innerException = null)
        : base(message, innerException) => Code = code;

    /// <summary>Gets the stable diagnostic identifier.</summary>
    public string Code { get; }
}
