using System.Text.Json;
using System.Text.Json.Serialization;
using SaLauncher.Models;

namespace SaLauncher.Services;

public sealed class StateStore
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        WriteIndented = true,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public string DataDirectory { get; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "com.salabs.launcher");

    public string StatePath => Path.Combine(DataDirectory, "launcher-state.json");

    public AppState Load()
    {
        Directory.CreateDirectory(DataDirectory);
        if (!File.Exists(StatePath)) return new AppState();
        try
        {
            var state = JsonSerializer.Deserialize<AppState>(File.ReadAllText(StatePath), JsonOptions) ?? new AppState();
            return Normalize(state);
        }
        catch (JsonException)
        {
            var backup = StatePath + ".corrupt-" + DateTimeOffset.Now.ToString("yyyyMMdd-HHmmss");
            try { File.Copy(StatePath, backup, overwrite: false); } catch { }
            return new AppState();
        }
    }

    public void Save(AppState state)
    {
        Directory.CreateDirectory(DataDirectory);
        var normalized = Normalize(state);
        var temp = StatePath + ".tmp";
        File.WriteAllText(temp, JsonSerializer.Serialize(normalized, JsonOptions));
        using (var stream = new FileStream(temp, FileMode.Open, FileAccess.ReadWrite, FileShare.None)) stream.Flush(flushToDisk: true);
        File.Move(temp, StatePath, overwrite: true);
    }

    private static AppState Normalize(AppState state)
    {
        state.Profiles ??= [];
        state.Profiles = state.Profiles.Where(p => p is not null && !string.IsNullOrWhiteSpace(p.Id) && !string.IsNullOrWhiteSpace(p.Name)).ToList();
        if (state.Profiles.Count == 0) state.Profiles.Add(Profile.Default());
        if (!state.Profiles.Any(p => p.Id == state.SelectedProfileId)) state.SelectedProfileId = state.Profiles[0].Id;
        if (state.LastProfileId is not null && !state.Profiles.Any(p => p.Id == state.LastProfileId)) state.LastProfileId = null;
        state.Settings ??= new LauncherSettings();
        if (state.Settings.Language is not ("pt-BR" or "en")) state.Settings.Language = "pt-BR";
        return state;
    }
}
