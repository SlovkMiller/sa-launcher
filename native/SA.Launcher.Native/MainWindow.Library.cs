using System.Windows;
using System.Windows.Controls;
using SaLauncher.Models;

namespace SaLauncher;

public partial class MainWindow
{
    private UIElement BuildLibraryPage()
    {
        var panel = new StackPanel();
        var header = new DockPanel();
        var refresh = ActionButton(T("refresh"), () => { RenderPage(); SetStatus(_state.Settings.Language == "en" ? "Mod list refreshed." : "Lista de mods atualizada."); }, primary: true);
        DockPanel.SetDock(refresh, Dock.Right);
        header.Children.Add(refresh);
        header.Children.Add(Vertical(Text(T("librarySubtitle"), 23, true), Text(_state.InstallationPath ?? T("notConfigured"), 11, false, Brush("TextMuted"))));
        panel.Children.Add(header);
        panel.Children.Add(new Border { Height = 14, Opacity = 0 });
        if (!_installation.Valid || _installation.Path is null)
        {
            panel.Children.Add(Card(Vertical(Text(T("notConfigured"), 16, true), Text(_installation.Message, 12, false, Brush("TextMuted")), ActionButton(T("chooseInstall"), () => Navigate("installation"), primary: true)), new Thickness(18)));
            return panel;
        }
        var mods = _modScanner.List(_installation.Path);
        panel.Children.Add(Text($"{mods.Count:D2} {T("modsFound")}", 11, true, Brush("Accent")));
        panel.Children.Add(new Border { Height = 8, Opacity = 0 });
        if (mods.Count == 0)
        {
            panel.Children.Add(Card(Text(T("noModsFound"), 13, false, Brush("TextMuted"))));
            return panel;
        }
        foreach (var mod in mods)
        {
            var row = new DockPanel();
            var open = ActionButton(_state.Settings.Language == "en" ? "Open location" : "Abrir local", () => OpenPath(Path.GetDirectoryName(mod.Path) ?? mod.Path));
            DockPanel.SetDock(open, Dock.Right);
            row.Children.Add(open);
            row.Children.Add(Vertical(Text(mod.Name, 14, true), Text($"{mod.Kind} · {mod.Source} · {mod.Path}", 10, false, Brush("TextMuted"))));
            panel.Children.Add(Card(row, new Thickness(16)));
        }
        panel.Children.Add(Text(_state.Settings.Language == "en" ? "The library is read-only. Files are not changed by this screen." : "A biblioteca é somente leitura. Esta tela não altera arquivos.", 11, false, Brush("TextMuted")));
        return panel;
    }
}
