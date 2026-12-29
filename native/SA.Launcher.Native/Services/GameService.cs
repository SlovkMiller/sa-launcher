using System.ComponentModel;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using Microsoft.Win32;
using SaLauncher.Models;

namespace SaLauncher.Services;

public sealed class GameService
{
    public InstallationCheck Validate(string? path)
    {
        if (string.IsNullOrWhiteSpace(path)) return new(false, null, null, "Selecione a pasta onde o jogo está instalado.");
        if (!Directory.Exists(path)) return new(false, path, null, "A pasta selecionada não existe ou não pode ser acessada.");
        var exe = FindGameExecutable(path);
        if (exe is null) return new(false, path, null, "Não encontrei um executável compatível do GTA San Andreas nesta pasta.");
        var canonical = Path.GetFullPath(path);
        var canonicalExe = Path.Combine(canonical, Path.GetFileName(exe));
        return new(true, canonical, canonicalExe, $"Instalação válida: {Path.GetFileName(exe)} encontrado.");
    }

    public InstallationCheck DetectSteamInstallation()
    {
        foreach (var library in GetSteamLibraries())
        {
            var game = Path.Combine(library, "steamapps", "common", "Grand Theft Auto San Andreas");
            if (!Directory.Exists(game)) continue;
            var result = Validate(game);
            if (result.Valid) return result;
        }
        return new(false, null, null, "Não encontrei uma instalação Steam automaticamente. Selecione manualmente a pasta do GTA San Andreas.");
    }

    public static string? FindGameExecutable(string directory)
    {
        if (!Directory.Exists(directory)) return null;
        try
        {
            return Directory.EnumerateFiles(directory, "*", SearchOption.TopDirectoryOnly)
                .Where(p => string.Equals(Path.GetExtension(p), ".exe", StringComparison.OrdinalIgnoreCase))
                .OrderBy(p => ExactPriority(Path.GetFileName(p)))
                .FirstOrDefault(p => IsGameName(Path.GetFileName(p)));
        }
        catch (UnauthorizedAccessException) { return null; }
        catch (IOException) { return null; }
    }

    private static int ExactPriority(string file) => file.Equals("gta_sa.exe", StringComparison.OrdinalIgnoreCase) || file.Equals("gta-sa.exe", StringComparison.OrdinalIgnoreCase) ? 0 : 1;

    private static bool IsGameName(string file)
    {
        if (!file.EndsWith(".exe", StringComparison.OrdinalIgnoreCase)) return false;
        var stem = Path.GetFileNameWithoutExtension(file);
        var normalized = new string(stem.Where(char.IsLetterOrDigit).Select(char.ToLowerInvariant).ToArray());
        return normalized is "gtasa" or "gtasanandreas";
    }

    private static IEnumerable<string> GetSteamLibraries()
    {
        var roots = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var drive in Enumerable.Range('C', 'Z' - 'C' + 1).Select(n => (char)n))
        {
            foreach (var suffix in new[] { @"Program Files (x86)\Steam", @"Program Files\Steam", "Steam" })
            {
                var candidate = $"{drive}:\\{suffix}";
                if (Directory.Exists(candidate)) roots.Add(candidate);
            }
        }
        var localSteam = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Steam");
        if (Directory.Exists(localSteam)) roots.Add(localSteam);
        foreach (var hive in new[] { Registry.CurrentUser, Registry.LocalMachine })
        {
            foreach (var keyName in new[] { @"Software\Valve\Steam", @"Software\WOW6432Node\Valve\Steam" })
            {
                try
                {
                    using var key = hive.OpenSubKey(keyName);
                    var value = key?.GetValue("SteamPath") ?? key?.GetValue("InstallPath");
                    if (value is string path && Directory.Exists(path)) roots.Add(path);
                }
                catch (System.Security.SecurityException) { }
            }
        }
        foreach (var root in roots.ToArray())
        {
            var vdf = Path.Combine(root, "steamapps", "libraryfolders.vdf");
            if (!File.Exists(vdf)) continue;
            string contents;
            try { contents = File.ReadAllText(vdf); } catch { continue; }
            foreach (Match match in Regex.Matches(contents, "\\\"(?:path|[0-9]+)\\\"\\s+\\\"((?:\\\\\\\\|[^\\\"])*)\\\""))
            {
                var libraryPath = match.Groups[1].Value.Replace("\\\\", "\\");
                if (Directory.Exists(libraryPath)) roots.Add(libraryPath);
            }
        }
        return roots;
    }

    public Process Launch(string directory, string rawArguments)
    {
        var check = Validate(directory);
        if (!check.Valid || check.ExecutablePath is null) throw new InvalidOperationException(check.Message);
        var start = new ProcessStartInfo
        {
            FileName = check.ExecutablePath,
            WorkingDirectory = check.Path!,
            UseShellExecute = false
        };
        foreach (var arg in WindowsArgumentParser.Parse(rawArguments)) start.ArgumentList.Add(arg);
        return Process.Start(start) ?? throw new InvalidOperationException("O Windows não conseguiu iniciar o GTA San Andreas.");
    }
}

internal static class WindowsArgumentParser
{
    [DllImport("shell32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern IntPtr CommandLineToArgvW(string commandLine, out int argumentCount);
    [DllImport("kernel32.dll")]
    private static extern IntPtr LocalFree(IntPtr memory);

    public static IReadOnlyList<string> Parse(string commandLine)
    {
        if (string.IsNullOrWhiteSpace(commandLine)) return [];
        var pointer = CommandLineToArgvW(commandLine, out var count);
        if (pointer == IntPtr.Zero) throw new Win32Exception(Marshal.GetLastWin32Error(), "Os argumentos de inicialização são inválidos.");
        try
        {
            var result = new List<string>(count);
            for (var i = 0; i < count; i++) result.Add(Marshal.PtrToStringUni(Marshal.ReadIntPtr(pointer, i * IntPtr.Size)) ?? "");
            return result;
        }
        finally { LocalFree(pointer); }
    }
}
