using SaLauncher.Models;

namespace SaLauncher.Services;

public sealed class ModScanner
{
    public IReadOnlyList<InstalledMod> List(string? gamePath)
    {
        if (string.IsNullOrWhiteSpace(gamePath) || !Directory.Exists(gamePath)) return [];
        var result = new List<InstalledMod>();
        AddFromFolder(Path.Combine(gamePath, "modloader"), "ModLoader", "modloader", result);
        AddFromFolder(Path.Combine(gamePath, "CLEO"), "CLEO", "CLEO", result);
        try
        {
            foreach (var file in Directory.EnumerateFiles(gamePath, "*.asi", SearchOption.TopDirectoryOnly))
                result.Add(new(Path.GetFileName(file), file, "ASI", "raiz"));
        }
        catch (UnauthorizedAccessException) { }
        catch (IOException) { }
        return result.OrderBy(m => m.Name, StringComparer.OrdinalIgnoreCase).ToArray();
    }

    private static void AddFromFolder(string folder, string kind, string source, List<InstalledMod> result)
    {
        if (!Directory.Exists(folder)) return;
        try
        {
            foreach (var entry in Directory.EnumerateFileSystemEntries(folder, "*", SearchOption.TopDirectoryOnly))
            {
                var isDirectory = Directory.Exists(entry);
                var extension = Path.GetExtension(entry);
                if (isDirectory || extension.Equals(".asi", StringComparison.OrdinalIgnoreCase) || extension.Equals(".cleo", StringComparison.OrdinalIgnoreCase))
                    result.Add(new(Path.GetFileName(entry), entry, kind, source));
            }
        }
        catch (UnauthorizedAccessException) { }
        catch (IOException) { }
    }
}
