using System.Windows;
using System.Windows.Controls;
using Microsoft.Win32;
using SaLauncher.Models;

namespace SaLauncher;

public partial class MainWindow
{
    private UIElement BuildModpacksPage()
    {
        var panel = new StackPanel();
        var header = new DockPanel();
        var actions = new StackPanel { Orientation = Orientation.Horizontal };
        actions.Children.Add(ActionButton(T("import"), ImportModpack));
        actions.Children.Add(ActionButton(T("createModpack"), CreateModpack, primary: true));
        DockPanel.SetDock(actions, Dock.Right);
        header.Children.Add(actions);
        header.Children.Add(Vertical(Text(T("navModpacks"), 24, true), Text(T("modpacksSubtitle"), 12, false, Brush("TextMuted"))));
        panel.Children.Add(header);
        panel.Children.Add(new Border { Height = 16, Opacity = 0 });
        var packs = _modpackStore.Load();
        if (packs.Count == 0)
        {
            panel.Children.Add(Card(Vertical(Text(T("noModpacks"), 15, true), Text(_state.Settings.Language == "en" ? "Modpacks are local manifests only; they do not install or change files." : "Modpacks são apenas manifestos locais; não instalam nem alteram arquivos.", 12, false, Brush("TextMuted"))), new Thickness(18)));
            return panel;
        }
        foreach (var pack in packs)
        {
            var row = new DockPanel();
            var buttons = new StackPanel { Orientation = Orientation.Horizontal };
            buttons.Children.Add(ActionButton(T("export"), () => ExportModpack(pack)));
            buttons.Children.Add(ActionButton(T("delete"), () => DeleteModpack(pack), marginLeft: 0));
            DockPanel.SetDock(buttons, Dock.Right);
            row.Children.Add(buttons);
            var date = DateTimeOffset.TryParse(pack.CreatedAt, out var created) ? created.ToLocalTime().ToString("d") : "—";
            row.Children.Add(Vertical(Text(pack.Name, 16, true), Text(pack.Description, 12, false, Brush("TextMuted")), Text($"{date} · {pack.Mods.Count} {(_state.Settings.Language == "en" ? "entries" : "itens")}", 10, false, Brush("TextMuted"))));
            panel.Children.Add(Card(row, new Thickness(17)));
        }
        return panel;
    }

    private void CreateModpack()
    {
        var dialog = new Window { Title = T("createModpack"), Owner = this, WindowStartupLocation = WindowStartupLocation.CenterOwner, SizeToContent = SizeToContent.WidthAndHeight, ResizeMode = ResizeMode.NoResize, Background = Brush("Panel"), Foreground = Brush("TextPrimary") };
        var name = new TextBox { MinWidth = 380, Margin = new Thickness(0, 4, 0, 12) };
        var description = new TextBox { MinWidth = 380, MinHeight = 65, TextWrapping = TextWrapping.Wrap, AcceptsReturn = true, Margin = new Thickness(0, 4, 0, 14) };
        var form = new StackPanel { Margin = new Thickness(22) };
        form.Children.Add(Text(T("name"), 11, true, Brush("TextMuted")));
        form.Children.Add(name);
        form.Children.Add(Text(T("description"), 11, true, Brush("TextMuted")));
        form.Children.Add(description);
        var buttons = Horizontal(ActionButton(T("cancel"), () => dialog.DialogResult = false), ActionButton(T("create"), () => dialog.DialogResult = true, primary: true));
        form.Children.Add(buttons);
        dialog.Content = form;
        dialog.Loaded += (_, _) => name.Focus();
        if (dialog.ShowDialog() != true) return;
        if (string.IsNullOrWhiteSpace(name.Text)) { SetStatus(_state.Settings.Language == "en" ? "A name is required." : "Informe um nome.", true); return; }
        var packs = _modpackStore.Load();
        packs.Add(new Modpack { Name = name.Text.Trim(), Description = description.Text.Trim() });
        _modpackStore.Save(packs);
        RenderPage();
        SetStatus(_state.Settings.Language == "en" ? "Modpack created." : "Modpack criado.");
    }

    private void ImportModpack()
    {
        var dialog = new OpenFileDialog { Title = T("import"), Filter = "SA Launcher Modpack (*.json)|*.json|JSON (*.json)|*.json" };
        if (dialog.ShowDialog(this) != true) return;
        try
        {
            var packs = _modpackStore.Load();
            packs.Add(ModpackStore.Import(dialog.FileName));
            _modpackStore.Save(packs);
            RenderPage();
            SetStatus(_state.Settings.Language == "en" ? "Modpack imported." : "Modpack importado.");
        }
        catch (Exception ex) { SetStatus(ex.Message, true); }
    }

    private void ExportModpack(Modpack pack)
    {
        var dialog = new SaveFileDialog { FileName = SanitizeFileName(pack.Name) + ".json", Filter = "SA Launcher Modpack (*.json)|*.json" };
        if (dialog.ShowDialog(this) != true) return;
        try { ModpackStore.Export(pack, dialog.FileName); SetStatus(_state.Settings.Language == "en" ? "Manifest exported." : "Manifesto exportado."); }
        catch (Exception ex) { SetStatus(ex.Message, true); }
    }

    private void DeleteModpack(Modpack pack)
    {
        if (MessageBox.Show(this, $"{T("delete")}: {pack.Name}?", "SA Launcher", MessageBoxButton.YesNo, MessageBoxImage.Warning) != MessageBoxResult.Yes) return;
        var packs = _modpackStore.Load();
        packs.RemoveAll(p => p.Id == pack.Id);
        _modpackStore.Save(packs);
        RenderPage();
    }

    private static string SanitizeFileName(string name)
    {
        foreach (var invalid in Path.GetInvalidFileNameChars()) name = name.Replace(invalid, '_');
        return string.IsNullOrWhiteSpace(name) ? "modpack" : name;
    }
}
