using System.Diagnostics;
using System.Runtime.InteropServices;

static int Fail(int code, string message)
{
    NativeMethods.MessageBoxW(IntPtr.Zero, message, "SA Launcher — atualização", 0x10);
    return code;
}

if (args.Length != 4 || !int.TryParse(args[0], out var parentPid))
    return Fail(2, "Não foi possível iniciar o atualizador: argumentos inválidos.");

var installerPath = Path.GetFullPath(args[1]);
var launcherPath = Path.GetFullPath(args[2]);
var installDirectory = Path.GetFullPath(args[3]);

try
{
    using var parent = Process.GetProcessById(parentPid);
    if (!parent.WaitForExit(60_000)) return Fail(5, "O SA Launcher não fechou dentro do prazo. A atualização foi cancelada; tente novamente.");
}
catch (ArgumentException) { }

if (!File.Exists(installerPath)) return Fail(3, "O instalador baixado não foi encontrado. Verifique a conexão e tente novamente.");
var install = new ProcessStartInfo { FileName = installerPath, UseShellExecute = false, CreateNoWindow = true };
install.ArgumentList.Add("/S");
install.ArgumentList.Add($"/D={installDirectory}");
Process? installer;
try { installer = Process.Start(install); }
catch (Exception ex) { return Fail(4, $"Não foi possível executar o instalador: {ex.Message}"); }
if (installer is null) return Fail(4, "O Windows não iniciou o instalador da atualização.");
using (installer)
{
    await installer.WaitForExitAsync();
    if (installer.ExitCode != 0) return Fail(installer.ExitCode, $"A instalação da atualização terminou com código {installer.ExitCode}. O launcher não foi reiniciado.");
}

if (!File.Exists(launcherPath)) return Fail(6, "A atualização terminou, mas o executável do launcher não foi encontrado.");
try { Process.Start(new ProcessStartInfo { FileName = launcherPath, UseShellExecute = true, WorkingDirectory = installDirectory }); }
catch (Exception ex) { return Fail(7, $"A atualização foi instalada, mas o launcher não pôde ser reiniciado: {ex.Message}"); }
try { File.Delete(installerPath); } catch { }
return 0;

internal static class NativeMethods
{
    [DllImport("user32.dll", CharSet = CharSet.Unicode, EntryPoint = "MessageBoxW")]
    internal static extern int MessageBoxW(IntPtr window, string text, string caption, uint type);
}
