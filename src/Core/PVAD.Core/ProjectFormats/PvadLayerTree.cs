using PVAD.Core.Contracts;

namespace PVAD.Core.ProjectFormats;

/// <summary>Validates a scope-local hierarchy against the flat paint list.</summary>
public static class PvadLayerTree
{
    public static void Validate(DesignExportDto document)
    {
        foreach (var element in document.Pages.SelectMany(page => page.Elements).Concat(document.SharedElements))
            if (element.LayoutTransform is { } matrix && (matrix.Count != 6 || matrix.Any(value => !double.IsFinite(value) || Math.Abs(value) > 1e9) || Math.Abs(matrix[0]*matrix[3]-matrix[1]*matrix[2]) < 1e-12))
                throw new ArgumentException("Element transforms must be finite, invertible matrices with six values.");
        var groupIds = new HashSet<string>(StringComparer.Ordinal);
        var allIds = document.Pages.SelectMany(p => p.Elements).Concat(document.SharedElements)
            .Select(e => e.Id).Concat(document.Pages.Select(p => p.Id)).Append(document.Id)
            .ToHashSet(StringComparer.Ordinal);
        foreach (var page in document.Pages)
        {
            if (page.Guides is not { } guides) continue;
            if (guides.Count > 1000) throw new ArgumentException("A page may contain at most 1000 guides.");
            foreach (var guide in guides)
                if (guide is null || string.IsNullOrWhiteSpace(guide.Id) || guide.Id.Length > 200 || !allIds.Add(guide.Id) ||
                    guide.Axis is not ("x" or "y") || !double.IsFinite(guide.Position) || guide.Position < 0 || guide.Position > 1e9)
                    throw new ArgumentException("Page guide metadata is invalid.");
        }
        foreach (var page in document.Pages) ValidateScope(page.LayerTree, page.Elements, groupIds, allIds);
        ValidateScope(document.SharedLayerTree, document.SharedElements, groupIds, allIds);
    }

    private static void ValidateScope(List<LayerNodeDto>? tree, List<ElementDto> elements,
        HashSet<string> groupIds, HashSet<string> allIds)
    {
        if (tree is null) return;
        var order = new List<string>();
        var objects = new HashSet<LayerNodeDto>();
        var pending = new Stack<LayerNodeDto>(tree.AsEnumerable().Reverse());
        while (pending.TryPop(out var node))
        {
            if (node is null || !objects.Add(node)) throw new ArgumentException("Repeated or cyclic layer node.");
            if (node.Kind == "element")
            {
                if (string.IsNullOrWhiteSpace(node.ElementId) || node.Id is not null || node.Children is not null)
                    throw new ArgumentException("Invalid element layer.");
                order.Add(node.ElementId);
            }
            else if (node.Kind == "group")
            {
                if (string.IsNullOrWhiteSpace(node.Id) || node.Id.Length > 200 || allIds.Contains(node.Id) ||
                    !groupIds.Add(node.Id) || node.ElementId is not null || node.Children is not { Count: > 0 } ||
                    string.IsNullOrWhiteSpace(node.Name) || node.Name.Length > 200)
                    throw new ArgumentException("Invalid group layer.");
                foreach (var child in node.Children.AsEnumerable().Reverse()) pending.Push(child);
            }
            else throw new ArgumentException("Unknown layer kind.");
        }
        if (!order.SequenceEqual(elements.Select(e => e.Id), StringComparer.Ordinal) ||
            order.Distinct(StringComparer.Ordinal).Count() != order.Count)
            throw new ArgumentException("Layer order must match scope element paint order exactly.");
    }

    public static HashSet<string> HiddenElementIds(DesignExportDto document)
    {
        if (document.SharedLayerTree is null && (document.Pages?.All(page => page.LayerTree is null) ?? true)) return [];
        Validate(document);
        var hidden = new HashSet<string>(StringComparer.Ordinal);
        var roots = document.Pages.SelectMany(page => page.LayerTree ?? []).Concat(document.SharedLayerTree ?? []);
        var pending = new Stack<(LayerNodeDto Node, bool Hidden)>(roots.Select(node => (node, false)));
        while (pending.TryPop(out var entry))
        {
            if (entry.Node.Kind == "element") { if (entry.Hidden) hidden.Add(entry.Node.ElementId!); }
            else foreach (var child in entry.Node.Children ?? []) pending.Push((child, entry.Hidden || entry.Node.Hidden == true));
        }
        return hidden;
    }

    /// <summary>Exporter-only projection; original child visibility remains unchanged.</summary>
    public static DesignExportDto ForRendering(DesignExportDto document)
    {
        var hidden = HiddenElementIds(document);
        if (hidden.Count == 0) return document;
        var copy = System.Text.Json.JsonSerializer.Deserialize<DesignExportDto>(System.Text.Json.JsonSerializer.Serialize(document))!;
        foreach (var element in copy.Pages.SelectMany(page => page.Elements).Concat(copy.SharedElements))
            if (hidden.Contains(element.Id)) element.Hidden = true;
        return copy;
    }

    public static IEnumerable<LayerNodeDto> Nodes(DesignExportDto document)
    {
        var pending = new Stack<LayerNodeDto>(document.Pages.SelectMany(p => p.LayerTree ?? [])
            .Concat(document.SharedLayerTree ?? []));
        while (pending.TryPop(out var node))
        {
            yield return node;
            foreach (var child in node.Children ?? []) pending.Push(child);
        }
    }
}
