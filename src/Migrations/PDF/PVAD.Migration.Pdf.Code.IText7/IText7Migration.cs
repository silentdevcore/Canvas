using PVAD.Migration.Abstractions;
using PVAD.Licensing;
using PVAD.Migration.Roslyn;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;

namespace PVAD.Migration.Pdf.Code.IText7;

/// <summary>Rewrites supported iText 7 C# source to native PVAD PDF code.</summary>
/// <remarks>Requires PDF Code Migration rights for <c>itext7</c>. Returned diagnostics identify
/// unsupported or approximated behavior; this operation does not execute or render the source.</remarks>
public sealed class IText7Migration : CSharpSourceMigration, IAdmittedCodeMigration
{
    /// <inheritdoc cref="ISourceMigration.Migrate"/>
    /// <exception cref="PvadLicenseException">Native migration rights for this provider are unavailable.</exception>
    public override MigrationResult Migrate(string sourceCode)
    {
        using var operation = CodeMigrationAdmission.Begin(PvadLicenseProducts.PdfCodeMigration, "itext7");
        return ((IAdmittedCodeMigration)this).MigrateAdmitted(sourceCode);
    }

    MigrationResult IAdmittedCodeMigration.MigrateAdmitted(string sourceCode)
    {
        CodeMigrationAdmission.Demand(PvadLicenseProducts.PdfCodeMigration, "itext7");
        if (string.IsNullOrWhiteSpace(sourceCode))
        {
            throw new ArgumentException("Source code cannot be null or empty.", nameof(sourceCode));
        }

        var tree = CSharpSyntaxTree.ParseText(sourceCode);
        var root = tree.GetCompilationUnitRoot();
        var rewriter = new IText7SyntaxRewriter(root);
        var migratedRoot = (CompilationUnitSyntax)rewriter.Visit(root)!;
        migratedRoot = EnsurePvadUsing(RemoveITextUsings(migratedRoot));

        return new MigrationResult
        {
            MigratedCode = NormalizeLineEndings(migratedRoot.NormalizeWhitespace().ToFullString()),
            Diagnostics = rewriter.Diagnostics
        };
    }

    private static string NormalizeLineEndings(string value)
    {
        return value.Replace("\r\n", "\n", StringComparison.Ordinal);
    }

    private static CompilationUnitSyntax RemoveITextUsings(CompilationUnitSyntax root)
    {
        var usings = root.Usings
            .Where(static directive => directive.Name?.ToString().StartsWith("iText.", StringComparison.Ordinal) != true)
            .ToArray();

        return root.WithUsings(SyntaxFactory.List(usings));
    }

    private static CompilationUnitSyntax EnsurePvadUsing(CompilationUnitSyntax root)
    {
        if (root.Usings.Any(static directive => directive.Name?.ToString() == "PVAD.Pdf"))
        {
            return root;
        }

        var canvasUsing = SyntaxFactory.UsingDirective(SyntaxFactory.ParseName("PVAD.Pdf"));
        return root.WithUsings(root.Usings.Insert(0, canvasUsing));
    }

    /// <summary>A local variable in its declaring scope (start of the method, local function or lambda; -1 top level).</summary>
    private readonly record struct ScopedName(int Scope, string Name);

    private sealed class IText7SyntaxRewriter : LocatingCSharpSyntaxRewriter
    {
        private readonly List<MigrationDiagnostic> _diagnostics = new();
        // Keyed by the declaring scope (method, local function, lambda; -1 for top-level statements) and the variable
        // name, so equal names in different methods keep their own writer target and paragraph position.
        private readonly Dictionary<ScopedName, ExpressionSyntax> _writerTargetByVariable;
        private readonly Dictionary<ScopedName, string> _pdfWriterByVariable;
        private readonly Dictionary<ScopedName, ITextDocumentInfo> _documentInfoByVariable;
        private readonly Stack<int> _scopes = new([TopLevelScope]);
        private readonly HashSet<string> _pdfCanvasVariables;
        private readonly HashSet<string> _removablePdfCanvasVariables;
        // Top position of the next flowing paragraph per layout document: iText places paragraphs one below the other.
        private readonly Dictionary<ScopedName, double> _nextParagraphTop = new();
        private bool _paragraphFlowReported;

        public IText7SyntaxRewriter(CompilationUnitSyntax root)
        {
            _writerTargetByVariable = FindWriterTargets(root);
            _pdfWriterByVariable = FindPdfDocuments(root, _writerTargetByVariable);
            _documentInfoByVariable = FindLayoutDocuments(root, _pdfWriterByVariable, _writerTargetByVariable);
            _pdfCanvasVariables = FindPdfCanvasVariables(root);
            _removablePdfCanvasVariables = FindRemovablePdfCanvasVariables(root, _pdfCanvasVariables);
            AddUnsupportedFeatureDiagnostics(root);
        }

        public IReadOnlyList<MigrationDiagnostic> Diagnostics => _diagnostics;

        public override SyntaxNode? Visit(SyntaxNode? node)
        {
            if (node is null || !IsScope(node))
            {
                return base.Visit(node);
            }

            _scopes.Push(node.SpanStart);
            try
            {
                return base.Visit(node);
            }
            finally
            {
                _scopes.Pop();
            }
        }

        /// <summary>The document a name refers to here: the innermost enclosing scope that declares it.</summary>
        private bool TryGetDocument(string variableName, out ScopedName key, out ITextDocumentInfo documentInfo)
        {
            foreach (var scope in _scopes)
            {
                key = new ScopedName(scope, variableName);
                if (_documentInfoByVariable.TryGetValue(key, out documentInfo!))
                {
                    return true;
                }
            }

            key = default;
            documentInfo = null!;
            return false;
        }

        private bool DeclaresHere<T>(IReadOnlyDictionary<ScopedName, T> variables, string variableName) =>
            variables.ContainsKey(new ScopedName(_scopes.Peek(), variableName));

        public override SyntaxNode? VisitCompilationUnit(CompilationUnitSyntax node)
        {
            var visited = (CompilationUnitSyntax)base.VisitCompilationUnit(node)!;
            var rewrittenMembers = RewriteSeparatedPdfCanvasTextState(visited.Members);
            var statements = WithPageDeclarations(
                rewrittenMembers.OfType<GlobalStatementSyntax>().Select(member => member.Statement), TopLevelScope, out var declared);
            if (declared.Count == 0)
            {
                return visited.WithMembers(rewrittenMembers);
            }

            // Top-level statements come before any type declaration, so they can be rebuilt in front of them.
            statements = ApplyDocumentLifetimes(statements, declared, TopLevelScope, node);
            var members = statements.Select(statement => (MemberDeclarationSyntax)SyntaxFactory.GlobalStatement(statement))
                .Concat(rewrittenMembers.Where(member => member is not GlobalStatementSyntax));
            return visited.WithMembers(SyntaxFactory.List(members));
        }

        public override SyntaxNode? VisitBlock(BlockSyntax node)
        {
            var visited = (BlockSyntax)base.VisitBlock(node)!;
            var statements = RewriteSeparatedPdfCanvasTextState(visited.Statements);
            var result = WithPageDeclarations(statements, _scopes.Peek(), out var declared);
            if (declared.Count == 0)
            {
                return visited.WithStatements(statements);
            }

            return visited.WithStatements(SyntaxFactory.List(ApplyDocumentLifetimes(result, declared, _scopes.Peek(), node)));
        }

        /// <summary>Adds the page right after each document declared directly in these statements.</summary>
        private List<StatementSyntax> WithPageDeclarations(IEnumerable<StatementSyntax> statements, int scope, out List<string> declared)
        {
            var result = new List<StatementSyntax>();
            declared = new List<string>();
            foreach (var statement in statements)
            {
                result.Add(statement);
                if (statement is LocalDeclarationStatementSyntax localDeclaration
                    && TryGetOnlyVariableName(localDeclaration, out var variableName)
                    && _documentInfoByVariable.TryGetValue(new ScopedName(scope, variableName), out var documentInfo)
                    && !declared.Contains(variableName))
                {
                    declared.Add(variableName);
                    result.Add(CreatePageDeclaration(variableName, documentInfo));
                }
            }

            return result;
        }

        /// <summary>
        /// Writes each document when the original wrote it. A using declaration disposed (and wrote) the iText document
        /// on every exit of its block, whatever made it leave; a plain declaration wrote it at Close().
        /// </summary>
        /// <param name="statements">The rewritten statements of the block, with the page declarations.</param>
        /// <param name="declared">Documents declared directly in these statements.</param>
        /// <param name="scope">The method, lambda or local function the block belongs to.</param>
        /// <param name="original">The block or compilation unit before rewriting, to find the names around it.</param>
        private List<StatementSyntax> ApplyDocumentLifetimes(List<StatementSyntax> statements, List<string> declared, int scope, SyntaxNode original)
        {
            var result = statements;
            var endSaves = new List<string>();
            var guarded = new List<string>();
            foreach (var variableName in declared)
            {
                _diagnostics.Add(Info("CANMIGITEXT007", "iText7 PdfWriter target was migrated to PVAD document.Save(...)."));
                var documentInfo = _documentInfoByVariable[new ScopedName(scope, variableName)];
                var closeNames = documentInfo.CloseNames;
                var close = result.FindIndex(statement => IsCloseOf(statement, closeNames));
                if (documentInfo.IsUsing)
                {
                    result = KeepExplicitClose(result, variableName, documentInfo, original);
                    guarded.Add(variableName);
                }
                else if (close >= 0)
                {
                    // Written exactly where the original closed it, so an exception before Close() still writes nothing.
                    result[close] = CreateSaveStatement(variableName, documentInfo.SaveTarget).WithTriviaFrom(result[close]);
                    _diagnostics.Add(Info("CANMIGITEXT016", "document.Close() became document.Save(...) at the same place."));
                }
                else
                {
                    endSaves.Add(variableName);
                    _diagnostics.Add(Warning("CANMIGITEXT022",
                        $"iText7 document '{variableName}' is neither in a using declaration nor closed, so the original never finished the file; document.Save(...) was added at the end of the block. Review whether the file should be written."));
                }
            }

            if (guarded.Count > 0)
            {
                // Like the dispose of the using declaration: every way out of the block saves, also exceptions that no
                // syntax shows (a division, a property getter, an indexer).
                var withFinally = TryGuardWithFinally(result, guarded, scope);
                if (withFinally is not null)
                {
                    _diagnostics.Add(Info("CANMIGITEXT021", "iText7 using declaration: document.Save(...) was placed in a finally block, like the dispose, so every exit of the block saves, also an exception."));
                    return AppendEndSaves(withFinally, endSaves, scope);
                }

                _diagnostics.Add(Warning("CANMIGITEXT020",
                    "document.Save(...) could not be placed in a finally block because a local function needs variables declared after the document and is also used before it. Save runs only at the end, so a return or an exception before it leaves the file unwritten; review the exits."));
            }

            return AppendEndSaves(result, [.. endSaves, .. guarded], scope);
        }

        /// <summary>
        /// An explicit Close() of a using document finished the file at that point; the later dispose did nothing.
        /// At the very end of the block the finally block does the same. Anywhere else the close becomes a save that
        /// runs once, and the finally block saves only when it has not run.
        /// </summary>
        private List<StatementSyntax> KeepExplicitClose(List<StatementSyntax> statements, string variableName, ITextDocumentInfo documentInfo, SyntaxNode original)
        {
            var closeNames = documentInfo.CloseNames;
            var closes = statements.SelectMany(statement => statement.DescendantNodesAndSelf())
                .OfType<ExpressionStatementSyntax>()
                .Where(statement => IsCloseOf(statement, closeNames))
                .ToList();
            if (closes.Count == 0)
            {
                return statements;
            }

            if (closes.Count == 1 && ReferenceEquals(closes[0], statements[^1]))
            {
                _diagnostics.Add(Info("CANMIGITEXT016", "document.Close() at the end of the block removed — the finally block saves the document there."));
                return statements.Take(statements.Count - 1).ToList();
            }

            // The marker is a new local: its name must be free in the whole declaration space it lands in (CS0136/CS0128).
            var flag = UniqueName($"{variableName}Saved", [DeclarationSpaceOf(original), .. statements]);
            documentInfo.SavedFlag = flag;
            var closeSet = closes.ToHashSet();
            var result = statements
                .Select(statement => closeSet.Contains(statement)
                    ? CreateSaveOnce(variableName, documentInfo).WithTriviaFrom(statement)
                    : statement.ReplaceNodes(
                        statement.DescendantNodes().OfType<ExpressionStatementSyntax>().Where(closeSet.Contains),
                        (original, _) => CreateSaveOnce(variableName, documentInfo).WithTriviaFrom(original)))
                .ToList();
            var page = result.FindIndex(statement => IsPageDeclarationOf(statement, variableName));
            result.Insert(page, SyntaxFactory.ParseStatement($"var {flag} = false;").WithTrailingTrivia(SyntaxFactory.ElasticCarriageReturnLineFeed));
            _diagnostics.Add(Info("CANMIGITEXT016", "document.Close() became document.Save(...) at the same place, so the file is complete before the code after it; the finally block saves only if that did not run."));
            return result;
        }

        /// <summary><c>if (!flag) { flag = true; document.Save(target); }</c>: marks first, so a failing save is not repeated.</summary>
        private static StatementSyntax CreateSaveOnce(string variableName, ITextDocumentInfo documentInfo) =>
            SyntaxFactory.IfStatement(
                SyntaxFactory.PrefixUnaryExpression(SyntaxKind.LogicalNotExpression, SyntaxFactory.IdentifierName(documentInfo.SavedFlag!)),
                SyntaxFactory.Block(
                    SyntaxFactory.ParseStatement($"{documentInfo.SavedFlag} = true;"),
                    CreateSaveStatement(variableName, documentInfo.SaveTarget)));

        /// <summary>The save of the document at the end of its lifetime; conditional when an explicit close may have saved.</summary>
        private StatementSyntax CreateFinalSave(string variableName, int scope)
        {
            var documentInfo = _documentInfoByVariable[new ScopedName(scope, variableName)];
            var save = CreateSaveStatement(variableName, documentInfo.SaveTarget);
            return documentInfo.SavedFlag is null
                ? save
                : SyntaxFactory.IfStatement(
                    SyntaxFactory.PrefixUnaryExpression(SyntaxKind.LogicalNotExpression, SyntaxFactory.IdentifierName(documentInfo.SavedFlag)),
                    save);
        }

        /// <summary>
        /// The first free name: none of the identifiers in the nodes. Every identifier token counts, declared ones
        /// (parameters, locals, also unused or declared later, range variables, local functions) as well as used ones,
        /// so a generated local can neither clash with a declaration nor hide a field or type the code refers to.
        /// </summary>
        private static string UniqueName(string preferred, IEnumerable<SyntaxNode> nodes)
        {
            var taken = nodes.SelectMany(node => node.DescendantTokens())
                .Where(token => token.IsKind(SyntaxKind.IdentifierToken))
                .Select(token => token.ValueText)
                .ToHashSet(StringComparer.Ordinal);
            var name = preferred;
            for (var suffix = 2; taken.Contains(name); suffix++)
            {
                name = preferred + suffix;
            }

            return name;
        }

        /// <summary>
        /// Where a new local of this block is declared, as C# sees it: the whole member around it (method, constructor,
        /// accessor, initializer; lambdas and local functions inside it share its names), or all top-level statements.
        /// </summary>
        private static SyntaxNode DeclarationSpaceOf(SyntaxNode original) =>
            original.AncestorsAndSelf().FirstOrDefault(node => node is MemberDeclarationSyntax
                and not BaseTypeDeclarationSyntax and not BaseNamespaceDeclarationSyntax and not GlobalStatementSyntax)
            ?? original.AncestorsAndSelf().OfType<CompilationUnitSyntax>().FirstOrDefault()
            ?? original;

        /// <summary>Saves at the end of the statements, before a final return.</summary>
        private List<StatementSyntax> AppendEndSaves(List<StatementSyntax> statements, IEnumerable<string> variableNames, int scope)
        {
            var result = statements.ToList();
            var insertAt = result.Count > 0 && result[^1] is ReturnStatementSyntax ? result.Count - 1 : result.Count;
            foreach (var variableName in variableNames)
            {
                result.Insert(insertAt++, CreateFinalSave(variableName, scope));
            }

            return result;
        }

        /// <summary>
        /// Wraps the code after each page in try/finally (inner documents first, so they save first like nested
        /// using declarations). Local functions go inside the try when they use its variables, otherwise after it so
        /// earlier code still sees them. Returns null when one local function would need both.
        /// </summary>
        private List<StatementSyntax>? TryGuardWithFinally(List<StatementSyntax> statements, List<string> documents, int scope)
        {
            var result = statements;
            for (var index = documents.Count - 1; index >= 0; index--)
            {
                var variableName = documents[index];
                var page = result.FindIndex(statement => IsPageDeclarationOf(statement, variableName));
                var before = result.Take(page + 1).ToList();
                var body = result.Skip(page + 1).ToList();
                var functions = body.OfType<LocalFunctionStatementSyntax>().ToList();
                var code = body.Where(statement => statement is not LocalFunctionStatementSyntax).ToList();
                if (!TryPlaceLocalFunctions(before, code, functions, out var inside))
                {
                    return null;
                }

                var guarded = SyntaxFactory.TryStatement(
                    SyntaxFactory.Block(body.Where(statement => statement is not LocalFunctionStatementSyntax function || inside.Contains(function))),
                    default,
                    SyntaxFactory.FinallyClause(SyntaxFactory.Block(CreateFinalSave(variableName, scope))));
                result = [.. before, guarded, .. functions.Where(function => !inside.Contains(function))];
            }

            return result;
        }

        private static bool TryPlaceLocalFunctions(
            List<StatementSyntax> before, List<StatementSyntax> code, List<LocalFunctionStatementSyntax> functions,
            out HashSet<LocalFunctionStatementSyntax> inside)
        {
            var tryVariables = DeclaredNames(code);
            // Names declared before the document cannot also be block-level variables after it (CS0136).
            tryVariables.ExceptWith(DeclaredNames(before));
            var placedInside = functions.Where(function => Uses(function, tryVariables)).ToHashSet();
            inside = placedInside;
            // A function calling one that must be inside must be inside too.
            for (var changed = true; changed;)
            {
                var insideNames = placedInside.Select(function => function.Identifier.ValueText).ToHashSet(StringComparer.Ordinal);
                var added = functions.Where(function => !placedInside.Contains(function) && Uses(function, insideNames)).ToList();
                placedInside.UnionWith(added);
                changed = added.Count > 0;
            }

            // Everything before the try must still see the functions it uses, and must not use the try's variables.
            var names = functions.ToDictionary(function => function.Identifier.ValueText, StringComparer.Ordinal);
            var outsideNames = new HashSet<string>(StringComparer.Ordinal);
            var pending = new Queue<SyntaxNode>(before);
            var allInside = placedInside.Select(function => function.Identifier.ValueText).ToHashSet(StringComparer.Ordinal);
            while (pending.Count > 0)
            {
                var node = pending.Dequeue();
                if (Uses(node, tryVariables) || Uses(node, allInside))
                {
                    return false;
                }

                foreach (var name in names.Keys.Where(name => !outsideNames.Contains(name) && Uses(node, new HashSet<string>(StringComparer.Ordinal) { name })))
                {
                    outsideNames.Add(name);
                    pending.Enqueue(names[name]);
                }
            }

            return true;
        }

        /// <summary>Names declared by the statements, including nested blocks (a safe over-approximation).</summary>
        private static HashSet<string> DeclaredNames(IEnumerable<SyntaxNode> nodes) => nodes
            .SelectMany(node => node.DescendantNodesAndSelf(child => child is not (AnonymousFunctionExpressionSyntax or LocalFunctionStatementSyntax)))
            .Select(node => node switch
            {
                VariableDeclaratorSyntax variable => variable.Identifier.ValueText,
                SingleVariableDesignationSyntax designation => designation.Identifier.ValueText,
                ForEachStatementSyntax loop => loop.Identifier.ValueText,
                CatchDeclarationSyntax { Identifier.ValueText.Length: > 0 } declaration => declaration.Identifier.ValueText,
                _ => null,
            })
            .OfType<string>()
            .ToHashSet(StringComparer.Ordinal);

        /// <summary>Whether the node refers to one of the names, ignoring member names and its own declarations.</summary>
        private static bool Uses(SyntaxNode node, IReadOnlySet<string> names)
        {
            if (names.Count == 0)
            {
                return false;
            }

            var own = node is LocalFunctionStatementSyntax function
                ? DeclaredNames([(SyntaxNode?)function.Body ?? function.ExpressionBody!])
                    .Concat(function.ParameterList.Parameters.Select(parameter => parameter.Identifier.ValueText))
                    .ToHashSet(StringComparer.Ordinal)
                : new HashSet<string>(StringComparer.Ordinal);
            return node.DescendantNodesAndSelf().OfType<IdentifierNameSyntax>().Any(identifier =>
                names.Contains(identifier.Identifier.ValueText)
                && !own.Contains(identifier.Identifier.ValueText)
                && !(identifier.Parent is MemberAccessExpressionSyntax access && access.Name == identifier));
        }

        /// <summary>Close() of the layout document or of the PdfDocument under it; both finished the file.</summary>
        private static bool IsCloseOf(StatementSyntax statement, IReadOnlyCollection<string> names) =>
            statement is ExpressionStatementSyntax
            {
                Expression: InvocationExpressionSyntax
                {
                    Expression: MemberAccessExpressionSyntax { Name.Identifier.ValueText: "Close", Expression: IdentifierNameSyntax owner },
                    ArgumentList.Arguments.Count: 0,
                },
            }
            && names.Contains(owner.Identifier.ValueText);

        private static bool IsPageDeclarationOf(StatementSyntax statement, string documentVariableName) =>
            statement is LocalDeclarationStatementSyntax
            {
                Declaration.Variables: [{ Initializer.Value: InvocationExpressionSyntax { Expression: MemberAccessExpressionSyntax { Name.Identifier.ValueText: "AddPage", Expression: IdentifierNameSyntax owner } } }]
            }
            && owner.Identifier.ValueText == documentVariableName;

        private static bool IsScope(SyntaxNode node) =>
            node is BaseMethodDeclarationSyntax or AccessorDeclarationSyntax or LocalFunctionStatementSyntax or AnonymousFunctionExpressionSyntax;

        private static int ScopeOf(SyntaxNode node) => node.Ancestors().FirstOrDefault(IsScope)?.SpanStart ?? TopLevelScope;

        private const int TopLevelScope = -1;

        public override SyntaxNode? VisitGlobalStatement(GlobalStatementSyntax node)
        {
            if (node.Statement is LocalDeclarationStatementSyntax localDeclaration)
            {
                if (ShouldRemovePdfCanvasDeclaration(localDeclaration))
                {
                    return null;
                }

                if (ShouldRemoveWriterOrPdfDeclaration(localDeclaration))
                {
                    return null;
                }

                if (TryMigrateDocumentDeclaration(localDeclaration, out var migratedDeclaration, out var pageVariableName))
                {
                    return SyntaxFactory.GlobalStatement(migratedDeclaration);
                }
            }

            if (node.Statement is ExpressionStatementSyntax exprStmt &&
                exprStmt.Expression is InvocationExpressionSyntax exprInv &&
                exprInv.Expression is MemberAccessExpressionSyntax exprMa &&
                exprMa.Expression is IdentifierNameSyntax docIdent &&
                _documentInfoByVariable.ContainsKey(new ScopedName(TopLevelScope, docIdent.Identifier.ValueText)))
            {
                var method = exprMa.Name.Identifier.ValueText;
                // Close() is handled with the document's lifetime (ApplyDocumentLifetimes).
                if (method == "SetMargins")
                {
                    _diagnostics.Add(Info("CANMIGITEXT017", "document.SetMargins() removed — configure page margins via PVAD.Pdf page layout options."));
                    return null;
                }
            }

            return base.VisitGlobalStatement(node);
        }

        public override SyntaxNode? VisitLocalDeclarationStatement(LocalDeclarationStatementSyntax node)
        {
            if (node.Parent is GlobalStatementSyntax)
            {
                return base.VisitLocalDeclarationStatement(node);
            }

            if (ShouldRemovePdfCanvasDeclaration(node))
            {
                return null;
            }

            if (ShouldRemoveWriterOrPdfDeclaration(node))
            {
                return null;
            }

            if (TryMigrateDocumentDeclaration(node, out var migratedDeclaration, out _))
            {
                return migratedDeclaration;
            }

            return base.VisitLocalDeclarationStatement(node);
        }

        public override SyntaxNode? VisitInvocationExpression(InvocationExpressionSyntax node)
        {
            var visited = (InvocationExpressionSyntax)base.VisitInvocationExpression(node)!;

            if (TryMigrateShowTextAligned(visited, out var alignedTextMigration))
            {
                _diagnostics.Add(Info("CANMIGITEXT009", "Simple iText7 ShowTextAligned call was migrated to PVAD DrawText."));
                return alignedTextMigration;
            }

            if (TryMigratePdfCanvasInvocation(visited, out var canvasMigration, out var canvasDiagnosticId, out var canvasDiagnosticMessage))
            {
                _diagnostics.Add(Info(canvasDiagnosticId, canvasDiagnosticMessage));
                return canvasMigration;
            }

            if (TryMigrateParagraphAdd(visited, out var migrated))
            {
                _diagnostics.Add(Info("CANMIGITEXT003", "Simple iText7 Paragraph addition was migrated to PVAD DrawTextFromTop."));
                return migrated;
            }

            if (TryCreateUnsupportedInvocationDiagnostic(visited, out var diagnostic))
            {
                _diagnostics.Add(diagnostic);
            }

            return visited;
        }

        private void AddUnsupportedFeatureDiagnostics(CompilationUnitSyntax root)
        {
            var identifierNames = root.DescendantNodes()
                .OfType<IdentifierNameSyntax>()
                .Select(static identifier => identifier.Identifier.ValueText)
                .ToHashSet(StringComparer.Ordinal);

            if (identifierNames.Contains("Table"))
            {
                _diagnostics.Add(Warning("CANMIGITEXT005", "iText7 Table usage requires manual PVAD table migration."));
            }

            if (identifierNames.Overlaps(new[]
                {
                    "PdfSigner",
                    "PdfSignatureAppearance",
                    "WriterProperties",
                    "EncryptionConstants",
                    "PdfAcroForm",
                    "PdfFormField",
                    "PdfMerger",
                    "PdfDocumentInfo"
                }))
            {
                _diagnostics.Add(Warning("CANMIGITEXT006", "iText7 signatures, encryption, forms, metadata, or existing-PDF processing are outside the v1 migration scope."));
            }
        }

        private bool ShouldRemoveWriterOrPdfDeclaration(LocalDeclarationStatementSyntax declaration)
        {
            if (!TryGetOnlyVariableName(declaration, out var variableName))
            {
                return false;
            }

            if (DeclaresHere(_writerTargetByVariable, variableName))
            {
                _diagnostics.Add(Info("CANMIGITEXT001", "iText7 PdfWriter construction was folded into PVAD document.Save(...)."));
                return true;
            }

            if (DeclaresHere(_pdfWriterByVariable, variableName))
            {
                _diagnostics.Add(Info("CANMIGITEXT002", "iText7 kernel PdfDocument construction was folded into PVAD PdfDocument."));
                return true;
            }

            return false;
        }

        private bool ShouldRemovePdfCanvasDeclaration(LocalDeclarationStatementSyntax declaration)
        {
            if (!TryGetOnlyVariableName(declaration, out var variableName)
                || !_removablePdfCanvasVariables.Contains(variableName))
            {
                return false;
            }

            _diagnostics.Add(Info("CANMIGITEXT013", "Supported iText7 PdfCanvas variable was removed after its drawing calls were migrated."));
            return true;
        }

        private bool TryMigrateDocumentDeclaration(
            LocalDeclarationStatementSyntax declaration,
            out LocalDeclarationStatementSyntax migrated,
            out string pageVariableName)
        {
            migrated = declaration;
            pageVariableName = "page";

            if (!TryGetOnlyVariableName(declaration, out var variableName)
                || !_documentInfoByVariable.TryGetValue(new ScopedName(_scopes.Peek(), variableName), out var documentInfo))
            {
                return false;
            }

            pageVariableName = documentInfo.PageVariableName;
            _diagnostics.Add(Info("CANMIGITEXT004", "iText7 layout Document construction was migrated to PVAD PdfDocument."));
            if (documentInfo.PageSize is not null)
            {
                _diagnostics.Add(Info("CANMIGITEXT008", "iText7 PageSize was migrated to PVAD PdfPagePreset."));
            }

            var variable = declaration.Declaration.Variables[0]
                .WithInitializer(SyntaxFactory.EqualsValueClause(
                    SyntaxFactory.ObjectCreationExpression(SyntaxFactory.ParseTypeName("PdfDocument"))
                        .WithArgumentList(SyntaxFactory.ArgumentList())));

            return true.WithMigratedDeclaration(declaration, variable, out migrated);
        }

        private bool TryMigrateParagraphAdd(
            InvocationExpressionSyntax invocation,
            out InvocationExpressionSyntax migrated)
        {
            migrated = invocation;

            if (invocation.Expression is not MemberAccessExpressionSyntax memberAccess
                || memberAccess.Name.Identifier.ValueText != "Add"
                || memberAccess.Expression is not IdentifierNameSyntax documentIdentifier
                || !TryGetDocument(documentIdentifier.Identifier.ValueText, out var documentKey, out var documentInfo)
                || invocation.ArgumentList.Arguments.Count != 1
                || !TryExtractParagraphInfo(invocation.ArgumentList.Arguments[0].Expression,
                    out var textExpression, out var fontSizeExpression, out var hasFontSize))
            {
                return false;
            }

            if (hasFontSize)
                _diagnostics.Add(Info("CANMIGITEXT018", "Paragraph.SetFontSize(N) mapped to DrawTextFromTop fontSize argument."));

            var documentName = documentIdentifier.Identifier.ValueText;
            var top = _nextParagraphTop.TryGetValue(documentKey, out var next) ? next : 40;
            var fontSize = fontSizeExpression is LiteralExpressionSyntax { Token.Value: var value } && value is IConvertible
                ? Convert.ToDouble(value, System.Globalization.CultureInfo.InvariantCulture)
                : 12;
            _nextParagraphTop[documentKey] = top + Math.Ceiling(fontSize * 1.2 + 8);
            if (top > 40 && !_paragraphFlowReported)
            {
                _paragraphFlowReported = true;
                _diagnostics.Add(Info("CANMIGITEXT019", "Consecutive iText7 paragraphs are placed one below the other with an estimated line height; check spacing, margins and page breaks."));
            }

            migrated = SyntaxFactory.InvocationExpression(
                SyntaxFactory.MemberAccessExpression(
                    SyntaxKind.SimpleMemberAccessExpression,
                    SyntaxFactory.IdentifierName(documentInfo.PageVariableName),
                    SyntaxFactory.IdentifierName("DrawTextFromTop")),
                SyntaxFactory.ArgumentList(SyntaxFactory.SeparatedList(new[]
                {
                    SyntaxFactory.Argument(textExpression),
                    SyntaxFactory.Argument(SyntaxFactory.LiteralExpression(SyntaxKind.NumericLiteralExpression, SyntaxFactory.Literal(40))),
                    SyntaxFactory.Argument(SyntaxFactory.LiteralExpression(SyntaxKind.NumericLiteralExpression, SyntaxFactory.Literal((int)top))),
                    SyntaxFactory.Argument(fontSizeExpression)
                })));
            return true;
        }

        private bool TryMigrateShowTextAligned(
            InvocationExpressionSyntax invocation,
            out InvocationExpressionSyntax migrated)
        {
            migrated = invocation;

            if (invocation.Expression is not MemberAccessExpressionSyntax memberAccess
                || memberAccess.Name.Identifier.ValueText != "ShowTextAligned"
                || memberAccess.Expression is not IdentifierNameSyntax documentIdentifier
                || !TryGetDocument(documentIdentifier.Identifier.ValueText, out var documentKey, out var documentInfo)
                || invocation.ArgumentList.Arguments.Count < 4
                || !TryExtractParagraphInfo(invocation.ArgumentList.Arguments[0].Expression,
                    out var textExpression, out var fontSizeExpression, out var hasFontSize)
                || !IsLeftTextAlignment(invocation.ArgumentList.Arguments[3].Expression))
            {
                return false;
            }

            if (hasFontSize)
                _diagnostics.Add(Info("CANMIGITEXT018", "Paragraph.SetFontSize(N) mapped to DrawText fontSize argument."));

            migrated = SyntaxFactory.InvocationExpression(
                SyntaxFactory.MemberAccessExpression(
                    SyntaxKind.SimpleMemberAccessExpression,
                    SyntaxFactory.IdentifierName(documentInfo.PageVariableName),
                    SyntaxFactory.IdentifierName("DrawText")),
                SyntaxFactory.ArgumentList(SyntaxFactory.SeparatedList(new[]
                {
                    SyntaxFactory.Argument(textExpression),
                    invocation.ArgumentList.Arguments[1],
                    invocation.ArgumentList.Arguments[2],
                    SyntaxFactory.Argument(fontSizeExpression)
                })));
            return true;
        }

        private bool TryMigratePdfCanvasInvocation(
            InvocationExpressionSyntax invocation,
            out InvocationExpressionSyntax migrated,
            out string diagnosticId,
            out string diagnosticMessage)
        {
            diagnosticId = string.Empty;
            diagnosticMessage = string.Empty;

            if (TryMigratePdfCanvasLine(invocation, _pdfCanvasVariables, out migrated))
            {
                diagnosticId = "CANMIGITEXT011";
                diagnosticMessage = "Simple iText7 PdfCanvas line was migrated to PVAD DrawLine.";
                return true;
            }

            if (TryMigratePdfCanvasRectangle(invocation, _pdfCanvasVariables, out migrated, out var fill))
            {
                diagnosticId = "CANMIGITEXT012";
                diagnosticMessage = fill
                    ? "Simple iText7 PdfCanvas filled rectangle was migrated to PVAD DrawRectangle."
                    : "Simple iText7 PdfCanvas stroked rectangle was migrated to PVAD DrawRectangle.";
                return true;
            }

            if (TryMigratePdfCanvasText(invocation, _pdfCanvasVariables, out migrated))
            {
                diagnosticId = "CANMIGITEXT014";
                diagnosticMessage = "Simple iText7 PdfCanvas text chain was migrated to PVAD DrawText.";
                return true;
            }

            migrated = invocation;
            return false;
        }

        private static bool TryMigratePdfCanvasLine(
            InvocationExpressionSyntax invocation,
            IReadOnlySet<string> pdfCanvasVariables,
            out InvocationExpressionSyntax migrated)
        {
            migrated = invocation;

            if (invocation.Expression is not MemberAccessExpressionSyntax strokeAccess
                || strokeAccess.Name.Identifier.ValueText != "Stroke"
                || strokeAccess.Expression is not InvocationExpressionSyntax lineToInvocation
                || lineToInvocation.Expression is not MemberAccessExpressionSyntax lineToAccess
                || lineToAccess.Name.Identifier.ValueText != "LineTo"
                || lineToInvocation.ArgumentList.Arguments.Count != 2
                || lineToAccess.Expression is not InvocationExpressionSyntax moveToInvocation
                || moveToInvocation.Expression is not MemberAccessExpressionSyntax moveToAccess
                || moveToAccess.Name.Identifier.ValueText != "MoveTo"
                || moveToInvocation.ArgumentList.Arguments.Count != 2
                || moveToAccess.Expression is not IdentifierNameSyntax canvasIdentifier
                || !pdfCanvasVariables.Contains(canvasIdentifier.Identifier.ValueText))
            {
                return false;
            }

            migrated = SyntaxFactory.InvocationExpression(
                SyntaxFactory.MemberAccessExpression(
                    SyntaxKind.SimpleMemberAccessExpression,
                    SyntaxFactory.IdentifierName("page"),
                    SyntaxFactory.IdentifierName("DrawLine")),
                SyntaxFactory.ArgumentList(SyntaxFactory.SeparatedList(new[]
                {
                    moveToInvocation.ArgumentList.Arguments[0],
                    moveToInvocation.ArgumentList.Arguments[1],
                    lineToInvocation.ArgumentList.Arguments[0],
                    lineToInvocation.ArgumentList.Arguments[1],
                    SyntaxFactory.Argument(SyntaxFactory.LiteralExpression(SyntaxKind.NumericLiteralExpression, SyntaxFactory.Literal(1)))
                })));
            return true;
        }

        private static bool TryMigratePdfCanvasRectangle(
            InvocationExpressionSyntax invocation,
            IReadOnlySet<string> pdfCanvasVariables,
            out InvocationExpressionSyntax migrated,
            out bool fill)
        {
            migrated = invocation;
            fill = false;

            if (invocation.Expression is not MemberAccessExpressionSyntax terminalAccess
                || terminalAccess.Name.Identifier.ValueText is not "Stroke" and not "Fill"
                || terminalAccess.Expression is not InvocationExpressionSyntax rectangleInvocation
                || rectangleInvocation.Expression is not MemberAccessExpressionSyntax rectangleAccess
                || rectangleAccess.Name.Identifier.ValueText != "Rectangle"
                || rectangleInvocation.ArgumentList.Arguments.Count != 4
                || rectangleAccess.Expression is not IdentifierNameSyntax canvasIdentifier
                || !pdfCanvasVariables.Contains(canvasIdentifier.Identifier.ValueText))
            {
                return false;
            }

            fill = terminalAccess.Name.Identifier.ValueText == "Fill";
            migrated = SyntaxFactory.InvocationExpression(
                SyntaxFactory.MemberAccessExpression(
                    SyntaxKind.SimpleMemberAccessExpression,
                    SyntaxFactory.IdentifierName("page"),
                    SyntaxFactory.IdentifierName("DrawRectangle")),
                SyntaxFactory.ArgumentList(SyntaxFactory.SeparatedList(new[]
                {
                    rectangleInvocation.ArgumentList.Arguments[0],
                    rectangleInvocation.ArgumentList.Arguments[1],
                    rectangleInvocation.ArgumentList.Arguments[2],
                    rectangleInvocation.ArgumentList.Arguments[3],
                    SyntaxFactory.Argument(SyntaxFactory.LiteralExpression(SyntaxKind.NumericLiteralExpression, SyntaxFactory.Literal(1))),
                    SyntaxFactory.Argument(SyntaxFactory.LiteralExpression(
                        fill
                            ? SyntaxKind.TrueLiteralExpression
                            : SyntaxKind.FalseLiteralExpression))
                })));
            return true;
        }

        private static bool TryMigratePdfCanvasText(
            InvocationExpressionSyntax invocation,
            IReadOnlySet<string> pdfCanvasVariables,
            out InvocationExpressionSyntax migrated)
        {
            migrated = invocation;

            if (invocation.Expression is not MemberAccessExpressionSyntax endTextAccess
                || endTextAccess.Name.Identifier.ValueText != "EndText"
                || endTextAccess.Expression is not InvocationExpressionSyntax showTextInvocation
                || showTextInvocation.Expression is not MemberAccessExpressionSyntax showTextAccess
                || showTextAccess.Name.Identifier.ValueText != "ShowText"
                || showTextInvocation.ArgumentList.Arguments.Count != 1
                || showTextAccess.Expression is not InvocationExpressionSyntax moveTextInvocation
                || moveTextInvocation.Expression is not MemberAccessExpressionSyntax moveTextAccess
                || moveTextAccess.Name.Identifier.ValueText != "MoveText"
                || moveTextInvocation.ArgumentList.Arguments.Count != 2
                || moveTextAccess.Expression is not InvocationExpressionSyntax beginTextInvocation
                || beginTextInvocation.Expression is not MemberAccessExpressionSyntax beginTextAccess
                || beginTextAccess.Name.Identifier.ValueText != "BeginText"
                || beginTextInvocation.ArgumentList.Arguments.Count != 0
                || beginTextAccess.Expression is not IdentifierNameSyntax canvasIdentifier
                || !pdfCanvasVariables.Contains(canvasIdentifier.Identifier.ValueText))
            {
                return false;
            }

            migrated = SyntaxFactory.InvocationExpression(
                SyntaxFactory.MemberAccessExpression(
                    SyntaxKind.SimpleMemberAccessExpression,
                    SyntaxFactory.IdentifierName("page"),
                    SyntaxFactory.IdentifierName("DrawText")),
                SyntaxFactory.ArgumentList(SyntaxFactory.SeparatedList(new[]
                {
                    showTextInvocation.ArgumentList.Arguments[0],
                    moveTextInvocation.ArgumentList.Arguments[0],
                    moveTextInvocation.ArgumentList.Arguments[1],
                    SyntaxFactory.Argument(SyntaxFactory.LiteralExpression(SyntaxKind.NumericLiteralExpression, SyntaxFactory.Literal(12)))
            })));
            return true;
        }

        private SyntaxList<MemberDeclarationSyntax> RewriteSeparatedPdfCanvasTextState(SyntaxList<MemberDeclarationSyntax> members)
        {
            var rewritten = new List<MemberDeclarationSyntax>();

            for (var index = 0; index < members.Count; index++)
            {
                if (TryMatchSeparatedPdfCanvasTextState(members, index, _pdfCanvasVariables, out var migrated, out var consumed))
                {
                    rewritten.Add(SyntaxFactory.GlobalStatement(migrated));
                    _diagnostics.Add(Info("CANMIGITEXT015", "Separated iText7 PdfCanvas text state statements were migrated to PVAD DrawText."));
                    index += consumed - 1;
                    continue;
                }

                rewritten.Add(members[index]);
            }

            return SyntaxFactory.List(rewritten);
        }

        private SyntaxList<StatementSyntax> RewriteSeparatedPdfCanvasTextState(SyntaxList<StatementSyntax> statements)
        {
            var rewritten = new List<StatementSyntax>();

            for (var index = 0; index < statements.Count; index++)
            {
                if (TryMatchSeparatedPdfCanvasTextState(statements, index, _pdfCanvasVariables, out var migrated, out var consumed))
                {
                    rewritten.Add(migrated);
                    _diagnostics.Add(Info("CANMIGITEXT015", "Separated iText7 PdfCanvas text state statements were migrated to PVAD DrawText."));
                    index += consumed - 1;
                    continue;
                }

                rewritten.Add(statements[index]);
            }

            return SyntaxFactory.List(rewritten);
        }

        private static bool TryMatchSeparatedPdfCanvasTextState(
            SyntaxList<MemberDeclarationSyntax> members,
            int startIndex,
            IReadOnlySet<string> pdfCanvasVariables,
            out ExpressionStatementSyntax migrated,
            out int consumed)
        {
            migrated = SyntaxFactory.ExpressionStatement(SyntaxFactory.LiteralExpression(SyntaxKind.NullLiteralExpression));
            consumed = 0;

            if (startIndex + 3 >= members.Count
                || members[startIndex] is not GlobalStatementSyntax beginStatement
                || members[startIndex + 1] is not GlobalStatementSyntax moveStatement
                || members[startIndex + 2] is not GlobalStatementSyntax showStatement
                || members[startIndex + 3] is not GlobalStatementSyntax endStatement)
            {
                return false;
            }

            return TryMatchSeparatedPdfCanvasTextState(
                beginStatement.Statement,
                moveStatement.Statement,
                showStatement.Statement,
                endStatement.Statement,
                pdfCanvasVariables,
                out migrated,
                out consumed);
        }

        private static bool TryMatchSeparatedPdfCanvasTextState(
            SyntaxList<StatementSyntax> statements,
            int startIndex,
            IReadOnlySet<string> pdfCanvasVariables,
            out ExpressionStatementSyntax migrated,
            out int consumed)
        {
            migrated = SyntaxFactory.ExpressionStatement(SyntaxFactory.LiteralExpression(SyntaxKind.NullLiteralExpression));
            consumed = 0;

            if (startIndex + 3 >= statements.Count)
            {
                return false;
            }

            return TryMatchSeparatedPdfCanvasTextState(
                statements[startIndex],
                statements[startIndex + 1],
                statements[startIndex + 2],
                statements[startIndex + 3],
                pdfCanvasVariables,
                out migrated,
                out consumed);
        }

        private static bool TryMatchSeparatedPdfCanvasTextState(
            StatementSyntax beginStatement,
            StatementSyntax moveStatement,
            StatementSyntax showStatement,
            StatementSyntax endStatement,
            IReadOnlySet<string> pdfCanvasVariables,
            out ExpressionStatementSyntax migrated,
            out int consumed)
        {
            migrated = SyntaxFactory.ExpressionStatement(SyntaxFactory.LiteralExpression(SyntaxKind.NullLiteralExpression));
            consumed = 0;

            if (!TryGetCanvasInvocation(beginStatement, "BeginText", out var canvasName, out var beginInvocation)
                || beginInvocation.ArgumentList.Arguments.Count != 0
                || !TryGetCanvasInvocation(moveStatement, "MoveText", out var moveCanvasName, out var moveInvocation)
                || moveCanvasName != canvasName
                || moveInvocation.ArgumentList.Arguments.Count != 2
                || !TryGetCanvasInvocation(showStatement, "ShowText", out var showCanvasName, out var showInvocation)
                || showCanvasName != canvasName
                || showInvocation.ArgumentList.Arguments.Count != 1
                || !TryGetCanvasInvocation(endStatement, "EndText", out var endCanvasName, out var endInvocation)
                || endCanvasName != canvasName
                || endInvocation.ArgumentList.Arguments.Count != 0
                || !pdfCanvasVariables.Contains(canvasName))
            {
                return false;
            }

            migrated = SyntaxFactory.ExpressionStatement(SyntaxFactory.InvocationExpression(
                SyntaxFactory.MemberAccessExpression(
                    SyntaxKind.SimpleMemberAccessExpression,
                    SyntaxFactory.IdentifierName("page"),
                    SyntaxFactory.IdentifierName("DrawText")),
                SyntaxFactory.ArgumentList(SyntaxFactory.SeparatedList(new[]
                {
                    showInvocation.ArgumentList.Arguments[0],
                    moveInvocation.ArgumentList.Arguments[0],
                    moveInvocation.ArgumentList.Arguments[1],
                    SyntaxFactory.Argument(SyntaxFactory.LiteralExpression(SyntaxKind.NumericLiteralExpression, SyntaxFactory.Literal(12)))
                }))));
            consumed = 4;
            return true;
        }

        private static bool TryGetCanvasInvocation(
            StatementSyntax statement,
            string methodName,
            out string canvasName,
            out InvocationExpressionSyntax invocation)
        {
            canvasName = string.Empty;
            invocation = SyntaxFactory.InvocationExpression(SyntaxFactory.IdentifierName("missing"));

            if (statement is not ExpressionStatementSyntax expressionStatement
                || expressionStatement.Expression is not InvocationExpressionSyntax candidate
                || candidate.Expression is not MemberAccessExpressionSyntax memberAccess
                || memberAccess.Name.Identifier.ValueText != methodName
                || memberAccess.Expression is not IdentifierNameSyntax canvasIdentifier)
            {
                return false;
            }

            canvasName = canvasIdentifier.Identifier.ValueText;
            invocation = candidate;
            return true;
        }

        private static bool TryCreateUnsupportedInvocationDiagnostic(
            InvocationExpressionSyntax invocation,
            out MigrationDiagnostic diagnostic)
        {
            if (invocation.Expression is MemberAccessExpressionSyntax memberAccess
                && memberAccess.Name.Identifier.ValueText == "ShowTextAligned"
                && invocation.ArgumentList.Arguments.Count >= 4
                && IsCenterOrRightTextAlignment(invocation.ArgumentList.Arguments[3].Expression))
            {
                diagnostic = Warning("CANMIGITEXT010", "iText7 ShowTextAligned center/right anchor alignment needs manual PVAD positioning review.");
                return true;
            }

            diagnostic = Info("CANMIGITEXT000", "No migration was applied.");
            return false;
        }

        private static bool TryExtractParagraphInfo(
            ExpressionSyntax expression,
            out ExpressionSyntax textExpression,
            out ExpressionSyntax fontSizeExpression,
            out bool hasFontSize)
        {
            textExpression = expression;
            fontSizeExpression = SyntaxFactory.LiteralExpression(SyntaxKind.NumericLiteralExpression, SyntaxFactory.Literal(12));
            hasFontSize = false;

            // Unwrap fluent chain: new Paragraph("text").SetFontSize(N).SetBold()...
            var current = expression;
            ExpressionSyntax? extractedFontSize = null;

            while (current is InvocationExpressionSyntax chainInv &&
                   chainInv.Expression is MemberAccessExpressionSyntax chainAccess)
            {
                if (chainAccess.Name.Identifier.ValueText == "SetFontSize" &&
                    chainInv.ArgumentList.Arguments.Count == 1)
                {
                    extractedFontSize = chainInv.ArgumentList.Arguments[0].Expression;
                }
                current = chainAccess.Expression;
            }

            if (current is not ObjectCreationExpressionSyntax paragraphCreation
                || paragraphCreation.Type.ToString() != "Paragraph"
                || paragraphCreation.ArgumentList?.Arguments.Count != 1)
            {
                return false;
            }

            textExpression = paragraphCreation.ArgumentList.Arguments[0].Expression;
            if (extractedFontSize is not null)
            {
                fontSizeExpression = extractedFontSize;
                hasFontSize = true;
            }
            return true;
        }

        private static bool IsLeftTextAlignment(ExpressionSyntax expression)
        {
            return expression.ToString().Split('.').Last() == "LEFT";
        }

        private static bool IsCenterOrRightTextAlignment(ExpressionSyntax expression)
        {
            return expression.ToString().Split('.').Last() is "CENTER" or "RIGHT";
        }

        private static Dictionary<ScopedName, ExpressionSyntax> FindWriterTargets(CompilationUnitSyntax root)
        {
            var result = new Dictionary<ScopedName, ExpressionSyntax>();

            foreach (var declaration in root.DescendantNodes().OfType<LocalDeclarationStatementSyntax>())
            {
                if (!TryGetOnlyVariableName(declaration, out var variableName)
                    || declaration.Declaration.Variables[0].Initializer?.Value is not ObjectCreationExpressionSyntax creation
                    || creation.Type.ToString() != "PdfWriter"
                    || creation.ArgumentList?.Arguments.Count != 1)
                {
                    continue;
                }

                result[new ScopedName(ScopeOf(declaration), variableName)] = creation.ArgumentList.Arguments[0].Expression;
            }

            return result;
        }

        private static HashSet<string> FindPdfCanvasVariables(CompilationUnitSyntax root)
        {
            var result = new HashSet<string>(StringComparer.Ordinal);

            foreach (var declaration in root.DescendantNodes().OfType<LocalDeclarationStatementSyntax>())
            {
                if (!TryGetOnlyVariableName(declaration, out var variableName)
                    || declaration.Declaration.Variables[0].Initializer?.Value is not ObjectCreationExpressionSyntax creation
                    || creation.Type.ToString() != "PdfCanvas")
                {
                    continue;
                }

                result.Add(variableName);
            }

            return result;
        }

        private static HashSet<string> FindRemovablePdfCanvasVariables(
            CompilationUnitSyntax root,
            IReadOnlySet<string> pdfCanvasVariables)
        {
            var removable = new HashSet<string>(StringComparer.Ordinal);

            foreach (var variableName in pdfCanvasVariables)
            {
                var statements = root
                    .DescendantNodes()
                    .OfType<ExpressionStatementSyntax>()
                    .Where(statement => ContainsIdentifier(statement, variableName))
                    .ToArray();

                if (statements.Length > 0
                    && ArePdfCanvasStatementsFullyMigratable(statements, pdfCanvasVariables))
                {
                    removable.Add(variableName);
                }
            }

            return removable;
        }

        private static bool ArePdfCanvasStatementsFullyMigratable(
            IReadOnlyList<ExpressionStatementSyntax> statements,
            IReadOnlySet<string> pdfCanvasVariables)
        {
            for (var index = 0; index < statements.Count; index++)
            {
                if (statements[index].Expression is InvocationExpressionSyntax invocation
                    && (TryMigratePdfCanvasLine(invocation, pdfCanvasVariables, out _)
                        || TryMigratePdfCanvasRectangle(invocation, pdfCanvasVariables, out _, out _)
                        || TryMigratePdfCanvasText(invocation, pdfCanvasVariables, out _)))
                {
                    continue;
                }

                if (TryMatchSeparatedPdfCanvasTextState(
                    SyntaxFactory.List(statements.Select(static statement => (StatementSyntax)statement)),
                    index,
                    pdfCanvasVariables,
                    out _,
                    out var consumed))
                {
                    index += consumed - 1;
                    continue;
                }

                return false;
            }

            return true;
        }

        private static bool ContainsIdentifier(SyntaxNode node, string identifierName)
        {
            return node.DescendantNodesAndSelf()
                .OfType<IdentifierNameSyntax>()
                .Any(identifier => identifier.Identifier.ValueText == identifierName);
        }

        private static Dictionary<ScopedName, string> FindPdfDocuments(
            CompilationUnitSyntax root,
            IReadOnlyDictionary<ScopedName, ExpressionSyntax> writerTargetByVariable)
        {
            var result = new Dictionary<ScopedName, string>();

            foreach (var declaration in root.DescendantNodes().OfType<LocalDeclarationStatementSyntax>())
            {
                if (!TryGetOnlyVariableName(declaration, out var variableName)
                    || declaration.Declaration.Variables[0].Initializer?.Value is not ObjectCreationExpressionSyntax creation
                    || creation.Type.ToString() != "PdfDocument"
                    || creation.ArgumentList?.Arguments.Count != 1
                    || creation.ArgumentList.Arguments[0].Expression is not IdentifierNameSyntax writerIdentifier
                    || !writerTargetByVariable.ContainsKey(new ScopedName(ScopeOf(declaration), writerIdentifier.Identifier.ValueText)))
                {
                    continue;
                }

                result[new ScopedName(ScopeOf(declaration), variableName)] = writerIdentifier.Identifier.ValueText;
            }

            return result;
        }

        private static Dictionary<ScopedName, ITextDocumentInfo> FindLayoutDocuments(
            CompilationUnitSyntax root,
            IReadOnlyDictionary<ScopedName, string> pdfWriterByVariable,
            IReadOnlyDictionary<ScopedName, ExpressionSyntax> writerTargetByVariable)
        {
            var result = new Dictionary<ScopedName, ITextDocumentInfo>();

            foreach (var declaration in root.DescendantNodes().OfType<LocalDeclarationStatementSyntax>())
            {
                if (!TryGetOnlyVariableName(declaration, out var variableName)
                    || declaration.Declaration.Variables[0].Initializer?.Value is not ObjectCreationExpressionSyntax creation
                || creation.Type.ToString() != "Document"
                || creation.ArgumentList?.Arguments.Count is not (1 or 2)
                || creation.ArgumentList.Arguments[0].Expression is not IdentifierNameSyntax pdfIdentifier
                || !pdfWriterByVariable.TryGetValue(new ScopedName(ScopeOf(declaration), pdfIdentifier.Identifier.ValueText), out var writerVariable)
                || !writerTargetByVariable.TryGetValue(new ScopedName(ScopeOf(declaration), writerVariable), out var saveTarget))
            {
                continue;
            }

                ITextPageSizeInfo? pageSize = null;

                if (creation.ArgumentList.Arguments.Count == 2
                    && !TryMapPageSize(creation.ArgumentList.Arguments[1].Expression, out pageSize))
                {
                    continue;
                }

                // The first document of a scope draws on "page"; further documents get their own page variable.
                var scope = ScopeOf(declaration);
                var pageVariableName = result.Keys.Any(key => key.Scope == scope && key.Name != variableName)
                    ? $"{variableName}Page"
                    : "page";
                // Disposing the writer or the PdfDocument also finished the file, so a using on any of the three counts.
                var pdfVariable = pdfIdentifier.Identifier.ValueText;
                var isUsing = declaration.UsingKeyword.IsKind(SyntaxKind.UsingKeyword)
                    || IsUsingDeclared(root, scope, pdfVariable)
                    || IsUsingDeclared(root, scope, writerVariable);
                result[new ScopedName(scope, variableName)] = new ITextDocumentInfo(
                    pageVariableName, saveTarget, pageSize, isUsing, [variableName, pdfVariable]);
            }

            return result;
        }

        private static bool IsUsingDeclared(CompilationUnitSyntax root, int scope, string variableName) =>
            root.DescendantNodes().OfType<LocalDeclarationStatementSyntax>().Any(declaration =>
                declaration.UsingKeyword.IsKind(SyntaxKind.UsingKeyword)
                && ScopeOf(declaration) == scope
                && declaration.Declaration.Variables.Any(variable => variable.Identifier.ValueText == variableName));

        private static bool TryMapPageSize(ExpressionSyntax expression, out ITextPageSizeInfo? pageSize)
        {
            pageSize = null;
            var pageSizeExpression = expression;
            var landscape = false;

            if (expression is InvocationExpressionSyntax invocation
                && invocation.Expression is MemberAccessExpressionSyntax rotateAccess
                && rotateAccess.Name.Identifier.ValueText == "Rotate")
            {
                pageSizeExpression = rotateAccess.Expression;
                landscape = true;
            }

            if (pageSizeExpression is not MemberAccessExpressionSyntax pageSizeAccess
                || pageSizeAccess.Expression.ToString() != "PageSize")
            {
                return false;
            }

            var presetName = pageSizeAccess.Name.Identifier.ValueText switch
            {
                "A4" => "A4",
                "A3" => "A3",
                "LETTER" or "Letter" => "Letter",
                _ => null
            };

            if (presetName is null)
            {
                return false;
            }

            pageSize = new ITextPageSizeInfo(presetName, landscape);
            return true;
        }

        private static bool TryGetOnlyVariableName(LocalDeclarationStatementSyntax declaration, out string variableName)
        {
            variableName = string.Empty;

            if (declaration.Declaration.Variables.Count != 1)
            {
                return false;
            }

            variableName = declaration.Declaration.Variables[0].Identifier.ValueText;
            return true;
        }

        private static LocalDeclarationStatementSyntax CreatePageDeclaration(string documentVariableName, ITextDocumentInfo documentInfo)
        {
            var addPageArguments = documentInfo.PageSize is null
                ? SyntaxFactory.ArgumentList()
                : SyntaxFactory.ArgumentList(SyntaxFactory.SeparatedList(new[]
                {
                    SyntaxFactory.Argument(SyntaxFactory.MemberAccessExpression(
                        SyntaxKind.SimpleMemberAccessExpression,
                        SyntaxFactory.IdentifierName("PdfPagePreset"),
                        SyntaxFactory.IdentifierName(documentInfo.PageSize.PresetName))),
                    SyntaxFactory.Argument(SyntaxFactory.LiteralExpression(
                        documentInfo.PageSize.Landscape
                            ? SyntaxKind.TrueLiteralExpression
                            : SyntaxKind.FalseLiteralExpression))
                }));

            return SyntaxFactory.LocalDeclarationStatement(
                SyntaxFactory.VariableDeclaration(SyntaxFactory.IdentifierName("var"))
                    .WithVariables(SyntaxFactory.SingletonSeparatedList(
                        SyntaxFactory.VariableDeclarator(SyntaxFactory.Identifier(documentInfo.PageVariableName))
                            .WithInitializer(SyntaxFactory.EqualsValueClause(
                                SyntaxFactory.InvocationExpression(
                                    SyntaxFactory.MemberAccessExpression(
                                        SyntaxKind.SimpleMemberAccessExpression,
                                        SyntaxFactory.IdentifierName(documentVariableName),
                                        SyntaxFactory.IdentifierName("AddPage")),
                                    addPageArguments))))));
        }

        private static ExpressionStatementSyntax CreateSaveStatement(string documentVariableName, ExpressionSyntax saveTarget)
        {
            return SyntaxFactory.ExpressionStatement(
                SyntaxFactory.InvocationExpression(
                    SyntaxFactory.MemberAccessExpression(
                        SyntaxKind.SimpleMemberAccessExpression,
                        SyntaxFactory.IdentifierName(documentVariableName),
                        SyntaxFactory.IdentifierName("Save")),
                    SyntaxFactory.ArgumentList(SyntaxFactory.SingletonSeparatedList(
                        SyntaxFactory.Argument(saveTarget)))));
        }

        private static MigrationDiagnostic Info(string id, string message)
        {
            return new MigrationDiagnostic
            {
                Id = id,
                Message = message,
                Severity = MigrationDiagnosticSeverity.Info
            };
        }

        private static MigrationDiagnostic Warning(string id, string message)
        {
            return new MigrationDiagnostic
            {
                Id = id,
                Message = message,
                Severity = MigrationDiagnosticSeverity.Warning
            };
        }

        private sealed record ITextDocumentInfo(
            string PageVariableName,
            ExpressionSyntax SaveTarget,
            ITextPageSizeInfo? PageSize,
            bool IsUsing,
            IReadOnlyCollection<string> CloseNames)
        {
            /// <summary>Set when an explicit Close() in the middle of the block saves; the final save then checks it.</summary>
            public string? SavedFlag { get; set; }
        }

        private sealed record ITextPageSizeInfo(
            string PresetName,
            bool Landscape);
    }
}

file static class IText7SyntaxExtensions
{
    public static bool WithMigratedDeclaration(
        this bool value,
        LocalDeclarationStatementSyntax original,
        VariableDeclaratorSyntax variable,
        out LocalDeclarationStatementSyntax migrated)
    {
        migrated = original
            .WithUsingKeyword(default)
            .WithAwaitKeyword(default)
            .WithDeclaration(original.Declaration
                .WithType(SyntaxFactory.IdentifierName("var"))
                .WithVariables(SyntaxFactory.SingletonSeparatedList(variable)));

        return value;
    }
}
