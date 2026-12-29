namespace SaLauncher.Models;

public sealed class AppState
{
    public string? InstallationPath { get; set; }
    public List<Profile> Profiles { get; set; } = [Profile.Default()];
    public string SelectedProfileId { get; set; } = "vanilla-default";
    public string? LastProfileId { get; set; }
    public LauncherSettings Settings { get; set; } = new();
}

public sealed class Profile
{
    public string Id { get; set; } = Guid.NewGuid().ToString("D");
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public string Icon { get; set; } = "layers";
    public string CreatedAt { get; set; } = DateTimeOffset.Now.ToString("O");
    public string? ModsPath { get; set; }

    public static Profile Default() => new()
    {
        Id = "vanilla-default",
        Name = "Vanilla",
        Description = "A experiência original de San Andreas.",
        Icon = "layers",
        CreatedAt = DateTimeOffset.Now.ToString("O")
    };

    public Profile Copy(string? name = null) => new()
    {
        Id = Guid.NewGuid().ToString("D"),
        Name = name ?? Name,
        Description = Description,
        Icon = Icon,
        CreatedAt = DateTimeOffset.Now.ToString("O"),
        ModsPath = ModsPath
    };
}

public sealed class LauncherSettings
{
    public bool MinimizeOnLaunch { get; set; }
    public string LaunchArgs { get; set; } = "";
    public string Language { get; set; } = "pt-BR";
}

public sealed class Modpack
{
    public string Id { get; set; } = Guid.NewGuid().ToString("D");
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public string CreatedAt { get; set; } = DateTimeOffset.Now.ToString("O");
    public List<string> Mods { get; set; } = [];
}

public sealed record InstallationCheck(bool Valid, string? Path, string? ExecutablePath, string Message);
public sealed record InstalledMod(string Name, string Path, string Kind, string Source);
public sealed record UpdateManifest(string Version, string Url, string Sha256, string? Notes);
