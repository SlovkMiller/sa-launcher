using System.Text.Json;
using System.Text.Json.Serialization;
using SaLauncher.Models;

namespace SaLauncher.Services;

public sealed class ModpackStore
{
    private static readonly JsonSerializerOptions Options = new()
    {
        PropertyNameCaseInsensitive = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        WriteIndented = true
    };

    private static string DataDirectory => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "com.salabs.launcher");
    private static string StorePath => Path.Combine(DataDirectory, "modpacks.json");

    public List<Modpack> Load()
    {
        Directory.CreateDirectory(DataDirectory);
        if (!File.Exists(StorePath)) return [];
        try { return JsonSerializer.Deserialize<List<Modpack>>(File.ReadAllText(StorePath), Options) ?? []; }
        catch (JsonException) { return []; }
    }

    public void Save(IEnumerable<Modpack> packs)
    {
        Directory.CreateDirectory(DataDirectory);
        var temp = StorePath + ".tmp";
        File.WriteAllText(temp, JsonSerializer.Serialize(packs, Options));
        File.Move(temp, StorePath, overwrite: true);
    }

    public static void Export(Modpack pack, string filePath)
    {
        var payload = new
        {
            format = "sa-launcher-modpack",
            version = 1,
            name = pack.Name,
            description = pack.Description,
            createdAt = pack.CreatedAt,
            mods = pack.Mods
        };
        File.WriteAllText(filePath, JsonSerializer.Serialize(payload, Options));
    }

    public static Modpack Import(string filePath)
    {
        using var document = JsonDocument.Parse(File.ReadAllText(filePath));
        var root = document.RootElement;
        if (!root.TryGetProperty("format", out var format) || format.GetString() != "sa-launcher-modpack")
            throw new InvalidDataException("O arquivo selecionado não é um manifesto de modpack SA Launcher.");
        var pack = new Modpack
        {
            Name = root.TryGetProperty("name", out var name) ? name.GetString() ?? "Modpack importado" : "Modpack importado",
            Description = root.TryGetProperty("description", out var description) ? description.GetString() ?? "" : "",
            CreatedAt = DateTimeOffset.Now.ToString("O")
        };
        if (root.TryGetProperty("mods", out var mods) && mods.ValueKind == JsonValueKind.Array)
            pack.Mods = mods.EnumerateArray().Select(x => x.GetString() ?? "").Where(x => x.Length > 0).ToList();
        return pack;
    }
}
