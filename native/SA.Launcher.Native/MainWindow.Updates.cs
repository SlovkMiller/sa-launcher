using System.Diagnostics;
using System.Net.Http;
using System.Reflection;
using System.Security.Cryptography;
using System.Text.Json;
using System.Windows;
using System.Windows.Threading;
using SaLauncher.Models;

namespace SaLauncher;

public partial class MainWindow
{
    private static readonly HttpClient UpdateHttp = new() { Timeout = TimeSpan.FromMinutes(10) };
    private const string UpdateManifestUrl = "https://github.com/MarlonMotamiller/sa-launcher/releases/latest/download/latest.json";
    private const long MaxInstallerBytes = 512L * 1024 * 1024;
    private DispatcherTimer? _updateTimer;
    private bool _updateCheckRunning;

    private void StartUpdateTimer()
    {
        _updateTimer = new DispatcherTimer { Interval = TimeSpan.FromMinutes(30) };
        _updateTimer.Tick += async (_, _) => await CheckForUpdatesAsync(showNoUpdate: false);
        _updateTimer.Start();
    }

    private async Task CheckForUpdatesAsync(bool showNoUpdate)
    {
        if (_updateCheckRunning) return;
        _updateCheckRunning = true;
        try
        {
            using var response = await UpdateHttp.GetAsync(UpdateManifestUrl);
            if (!response.IsSuccessStatusCode)
            {
                if (showNoUpdate) SetStatus(_state.Settings.Language == "en" ? "No published update is available." : "Nenhuma atualização publicada está disponível.");
                return;
            }
            await using var stream = await response.Content.ReadAsStreamAsync();
            var manifest = await JsonSerializer.DeserializeAsync<UpdateManifest>(stream, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
            if (manifest is null || !IsNewerVersion(manifest.Version) || !IsTrustedReleaseUrl(manifest.Url) || !IsValidSha256(manifest.Sha256))
            {
                if (showNoUpdate) SetStatus(_state.Settings.Language == "en" ? "The launcher is up to date." : "O launcher já está atualizado.");
                return;
            }
            var notes = string.IsNullOrWhiteSpace(manifest.Notes) ? "" : manifest.Notes.Trim();
            if (notes.Length > 1200) notes = notes[..1200] + "…";
            var message = notes.Length == 0 ? $"{T("updateAvailable")} {manifest.Version}" : $"{T("updateAvailable")} {manifest.Version}\n\n{notes}";
            var answer = MessageBox.Show(this, message, "SA Launcher", MessageBoxButton.YesNo, MessageBoxImage.Information);
            if (answer == MessageBoxResult.Yes) await DownloadAndInstallUpdateAsync(manifest);
        }
        catch (Exception ex)
        {
            if (showNoUpdate) SetStatus((_state.Settings.Language == "en" ? "Update check failed: " : "Falha ao verificar atualização: ") + ex.Message, true);
        }
        finally { _updateCheckRunning = false; }
    }

    private static bool IsNewerVersion(string? version)
    {
        var current = Assembly.GetExecutingAssembly().GetName().Version ?? new Version(0, 1, 0);
        return Version.TryParse(version, out var latest) && latest > current;
    }

    private static bool IsValidSha256(string? hash) => hash is { Length: 64 } && hash.All(Uri.IsHexDigit);

    private static bool IsTrustedReleaseUrl(string url)
    {
        return Uri.TryCreate(url, UriKind.Absolute, out var uri)
            && uri.Scheme == Uri.UriSchemeHttps
            && uri.Host.Equals("github.com", StringComparison.OrdinalIgnoreCase)
            && uri.Port == 443
            && string.IsNullOrEmpty(uri.UserInfo)
            && string.IsNullOrEmpty(uri.Query)
            && string.IsNullOrEmpty(uri.Fragment)
            && uri.AbsolutePath.StartsWith("/MarlonMotamiller/sa-launcher/releases/download/", StringComparison.OrdinalIgnoreCase);
    }

    private async Task DownloadAndInstallUpdateAsync(UpdateManifest manifest)
    {
        var temporary = Path.Combine(Path.GetTempPath(), $"sa-launcher-update-{Guid.NewGuid():N}.exe");
        var helperCopy = Path.Combine(Path.GetTempPath(), $"sa-launcher-updater-{Guid.NewGuid():N}.exe");
        var helperStarted = false;
        try
        {
            SetStatus(_state.Settings.Language == "en" ? "Downloading update…" : "Baixando atualização…");
            using var response = await UpdateHttp.GetAsync(manifest.Url, HttpCompletionOption.ResponseHeadersRead);
            response.EnsureSuccessStatusCode();
            if (response.Content.Headers.ContentLength is long length && (length <= 0 || length > MaxInstallerBytes))
                throw new InvalidDataException("O tamanho do instalador está fora do limite permitido.");
            await using (var output = new FileStream(temporary, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, useAsync: true))
            await using (var input = await response.Content.ReadAsStreamAsync())
            {
                var buffer = new byte[81920];
                long total = 0;
                int read;
                while ((read = await input.ReadAsync(buffer)) > 0)
                {
                    total += read;
                    if (total > MaxInstallerBytes) throw new InvalidDataException("O instalador excede o limite de tamanho permitido.");
                    await output.WriteAsync(buffer.AsMemory(0, read));
                }
                if (total == 0) throw new InvalidDataException("O instalador baixado está vazio.");
            }
            await using var file = File.OpenRead(temporary);
            var actualHash = Convert.ToHexString(await SHA256.HashDataAsync(file));
            if (!actualHash.Equals(manifest.Sha256, StringComparison.OrdinalIgnoreCase))
                throw new CryptographicException("O instalador baixado não corresponde ao hash SHA-256 publicado.");
            var launcherPath = Environment.ProcessPath ?? throw new InvalidOperationException("Não foi possível localizar o executável do launcher.");
            var helperSource = Path.Combine(AppContext.BaseDirectory, "SA Launcher Updater.exe");
            if (!File.Exists(helperSource)) throw new FileNotFoundException("O helper de atualização não foi instalado.", helperSource);
            File.Copy(helperSource, helperCopy);
            var helper = new ProcessStartInfo { FileName = helperCopy, UseShellExecute = true };
            helper.ArgumentList.Add(Environment.ProcessId.ToString());
            helper.ArgumentList.Add(temporary);
            helper.ArgumentList.Add(launcherPath);
            helper.ArgumentList.Add(AppContext.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar));
            using var started = Process.Start(helper) ?? throw new InvalidOperationException("Não foi possível iniciar o helper de atualização.");
            helperStarted = true;
            Application.Current.Shutdown();
        }
        catch (Exception ex)
        {
            try { if (File.Exists(temporary)) File.Delete(temporary); } catch { }
            if (!helperStarted) try { if (File.Exists(helperCopy)) File.Delete(helperCopy); } catch { }
            SetStatus((_state.Settings.Language == "en" ? "Update failed: " : "Falha na atualização: ") + ex.Message, true);
        }
    }
}
