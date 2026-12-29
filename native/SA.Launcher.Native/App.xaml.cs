using System.Windows;
using SaLauncher.Services;

namespace SaLauncher;

public partial class App : Application
{
    public StateStore StateStore { get; } = new();
    public GameService GameService { get; } = new();
    public ModScanner ModScanner { get; } = new();
    public ModpackStore ModpackStore { get; } = new();

    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        var window = new MainWindow(StateStore, GameService, ModScanner, ModpackStore);
        MainWindow = window;
        window.Show();
    }
}
