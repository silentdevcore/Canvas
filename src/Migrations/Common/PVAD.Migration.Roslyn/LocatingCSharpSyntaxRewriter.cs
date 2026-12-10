using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using PVAD.Migration.Abstractions;

namespace PVAD.Migration.Roslyn;

/// <summary>
/// Rewriter that makes the statement being visited the current <see cref="MigrationSourceScope"/>,
/// so diagnostics raised while migrating it point at its lines in the original source.
/// Nodes built during the migration (not part of the source tree) keep the enclosing location.
/// </summary>
public abstract class LocatingCSharpSyntaxRewriter : CSharpSyntaxRewriter
{
    private SyntaxTree? sourceTree;

    protected LocatingCSharpSyntaxRewriter(bool visitIntoStructuredTrivia = false)
        : base(visitIntoStructuredTrivia)
    {
    }

    public override SyntaxNode? Visit(SyntaxNode? node)
    {
        if (node is null) return base.Visit(node);
        // The first visited node belongs to the source; later nodes from other trees are synthesized.
        sourceTree ??= node.SyntaxTree;
        if (!IsLocated(node) || !ReferenceEquals(node.SyntaxTree, sourceTree)) return base.Visit(node);

        using var location = LocateAt(node);
        return base.Visit(node);
    }

    /// <summary>
    /// Makes <paramref name="node"/> the current location, for converters that transform statements
    /// in their own loop instead of visiting them. Nodes outside the source tree are ignored.
    /// </summary>
    protected IDisposable LocateAt(SyntaxNode node)
    {
        if (sourceTree is not null && !ReferenceEquals(node.SyntaxTree, sourceTree)) return MigrationSourceScope.Enter(0);
        var span = node.GetLocation().GetLineSpan();
        return MigrationSourceScope.Enter(span.StartLinePosition.Line + 1, span.EndLinePosition.Line + 1);
    }

    /// <summary>Statements and declarations are the granularity users read diagnostics at.</summary>
    private static bool IsLocated(SyntaxNode node) => node switch
    {
        BlockSyntax => false,
        StatementSyntax => true,
        GlobalStatementSyntax => true,
        UsingDirectiveSyntax => true,
        MemberDeclarationSyntax and not BaseNamespaceDeclarationSyntax and not BaseTypeDeclarationSyntax => true,
        _ => false,
    };
}
