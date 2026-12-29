using System.Windows;
using System.Windows.Controls;
using Microsoft.Win32;
using SaLauncher.Models;

namespace SaLauncher;

public partial class MainWindow
{
    private UIElement BuildProfilesPage()
    {
        var panel = new StackPanel();
        var header = new DockPanel();
        var create = ActionButton(T("newProfile"), () => EditProfile(null), primary: true);
        DockPanel.SetDock(create, Dock.Right);
        header.Children.Add(create);
        header.Children.Add(Vertical(Text(T("yourProfiles"), 24, true), Text(_state.Settings.Language == "en" ? "Profiles are stored locally on this computer." : "Os perfis são armazenados localmente neste computador.", 12, false, Brush("TextMuted"))));
        panel.Children.Add(header);
        panel.Children.Add(new Border { Height = 16, Opacity = 0 });
        foreach (var profile in _state.Profiles)
        {
            var active = profile.Id == _state.SelectedProfileId;
            var row = new DockPanel();
            var actions = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            if (!active) actions.Children.Add(ActionButton(T("select"), () => SelectProfile(profile.Id)));
            actions.Children.Add(ActionButton(T("edit"), () => EditProfile(profile)));
            actions.Children.Add(ActionButton(T("duplicate"), () => DuplicateProfile(profile)));
            var delete = ActionButton(T("delete"), () => DeleteProfile(profile));
            delete.IsEnabled = _state.Profiles.Count > 1;
            actions.Children.Add(delete);
            DockPanel.SetDock(actions, Dock.Right);
            row.Children.Add(actions);
            var details = Vertical(
                Horizontal(Text(active ? "●" : "○", 16, true, active ? Brush("Accent") : Brush("TextMuted")), Text("  " + profile.Name, 18, true)),
                Text(string.IsNullOrWhiteSpace(profile.Description) ? "—" : profile.Description, 12, false, Brush("TextMuted")),
                Text($"{T("modsFolder")}: {profile.ModsPath ?? T("noMods")}", 10, false, Brush("TextMuted")));
            row.Children.Add(details);
            panel.Children.Add(Card(row, new Thickness(18)));
        }
        return panel;
    }

    private void SelectProfile(string id)
    {
        _state.SelectedProfileId = id;
        SaveState();
        RefreshProfileSelector();
        RenderPage();
    }

    private void DuplicateProfile(Profile source)
    {
        var copy = source.Copy(source.Name + (_state.Settings.Language == "en" ? " (copy)" : " (cópia)"));
        _state.Profiles.Add(copy);
        SaveState();
        RefreshProfileSelector();
        RenderPage();
        SetStatus(_state.Settings.Language == "en" ? "Profile duplicated." : "Perfil duplicado.");
    }

    private void DeleteProfile(Profile profile)
    {
        if (_state.Profiles.Count <= 1) { SetStatus(T("cannotDeleteLast"), true); return; }
        if (MessageBox.Show(this, $"{T("confirmDelete")}\n\n{profile.Name}", "SA Launcher", MessageBoxButton.YesNo, MessageBoxImage.Warning) != MessageBoxResult.Yes) return;
        _state.Profiles.RemoveAll(p => p.Id == profile.Id);
        if (_state.SelectedProfileId == profile.Id) _state.SelectedProfileId = _state.Profiles[0].Id;
        if (_state.LastProfileId == profile.Id) _state.LastProfileId = null;
        SaveState();
        RefreshProfileSelector();
        RenderPage();
    }

    private void EditProfile(Profile? existing)
    {
        var name = new TextBox { Text = existing?.Name ?? "", MinWidth = 360, Margin = new Thickness(0, 4, 0, 12) };
        var description = new TextBox { Text = existing?.Description ?? "", MinWidth = 360, MinHeight = 65, TextWrapping = TextWrapping.Wrap, AcceptsReturn = true, Margin = new Thickness(0, 4, 0, 12) };
        var modsPath = new TextBox { Text = existing?.ModsPath ?? "", MinWidth = 300, Margin = new Thickness(0, 4, 0, 12) };
        var browse = ActionButton(T("chooseInstall"), () =>
        {
            var picker = new OpenFolderDialog { Title = T("modsFolder") };
            if (picker.ShowDialog(this) == true) modsPath.Text = picker.FolderName;
        });
        var pathRow = Horizontal(modsPath, browse);
        var form = Vertical(Text(T("name"), 11, true, Brush("TextMuted")), name, Text(T("description"), 11, true, Brush("TextMuted")), description, Text(T("modsFolder"), 11, true, Brush("TextMuted")), pathRow);
        var window = new Window
        {
            Title = existing is null ? T("newProfile") : T("edit"),
            Owner = this,
            WindowStartupLocation = WindowStartupLocation.CenterOwner,
            SizeToContent = SizeToContent.WidthAndHeight,
            ResizeMode = ResizeMode.NoResize,
            Background = Brush("Panel"),
            Foreground = Brush("TextPrimary"),
            Padding = new Thickness(20),
            Content = new StackPanel { Margin = new Thickness(20), Children = { form } }
        };
        var buttons = Horizontal(ActionButton(T("cancel"), () => window.DialogResult = false), ActionButton(T("save"), () => window.DialogResult = true, primary: true));
        ((StackPanel)window.Content).Children.Add(buttons);
        if (window.ShowDialog() != true) return;
        if (string.IsNullOrWhiteSpace(name.Text)) { SetStatus(_state.Settings.Language == "en" ? "A profile name is required." : "Informe o nome do perfil.", true); return; }
        if (existing is null)
            _state.Profiles.Add(new Profile { Name = name.Text.Trim(), Description = description.Text.Trim(), ModsPath = string.IsNullOrWhiteSpace(modsPath.Text) ? null : modsPath.Text.Trim(), Icon = "layers" });
        else
        {
            existing.Name = name.Text.Trim();
            existing.Description = description.Text.Trim();
            existing.ModsPath = string.IsNullOrWhiteSpace(modsPath.Text) ? null : modsPath.Text.Trim();
        }
        SaveState();
        RefreshProfileSelector();
        RenderPage();
    }
}
