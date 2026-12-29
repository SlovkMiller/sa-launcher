using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using Microsoft.Win32;
using SaLauncher.Models;

namespace SaLauncher;

public partial class MainWindow
{
    private UIElement BuildHomePage()
    {
        var content = new StackPanel();
        content.Children.Add(Text("SAN ANDREAS / DESKTOP LAUNCHER", 10, true, Brush("Accent")));
        content.Children.Add(Text(_state.Settings.Language == "en" ? "Your city. Your rules." : "Sua cidade. Suas regras.", 32, true));
        content.Children.Add(Text(_state.Settings.Language == "en" ? "Launch the game, manage local profiles and keep track of mods already installed." : "Inicie o jogo, organize perfis locais e veja os mods já presentes na instalação.", 13, false, Brush("TextMuted")));
        content.Children.Add(new Border { Height = 18, Opacity = 0 });

        var game = new StackPanel();
        game.Children.Add(Text(T("gameFolder"), 10, true, Brush("TextMuted")));
        game.Children.Add(Text(_installation.Valid ? T("validInstall") : T("notConfigured"), 21, true));
        game.Children.Add(Text(_installation.Path ?? T("notConfigured"), 12, false, Brush("TextMuted")));
        game.Children.Add(new Border { Height = 16, Opacity = 0 });
        var gameActions = Horizontal(
            ActionButton(T("play"), PlayGame, primary: true),
            ActionButton(T("openFolder"), () => { if (_installation.Valid && _installation.Path is not null) OpenPath(_installation.Path); else Navigate("installation"); }));
        game.Children.Add(gameActions);
        var statusCard = Card(game, new Thickness(24));
        statusCard.Background = new SolidColorBrush(Color.FromRgb(25, 28, 23));
        statusCard.BorderBrush = new SolidColorBrush(Color.FromRgb(67, 78, 51));
        content.Children.Add(statusCard);

        var lower = new Grid();
        lower.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1.4, GridUnitType.Star) });
        lower.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(14) });
        lower.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        var profile = _state.Profiles.FirstOrDefault(p => p.Id == _state.SelectedProfileId) ?? _state.Profiles[0];
        var profilePanel = Vertical(
            Text(T("activeProfile"), 10, true, Brush("TextMuted")),
            Text(profile.Name, 22, true),
            Text(string.IsNullOrWhiteSpace(profile.Description) ? "A experiência original de San Andreas." : profile.Description, 12, false, Brush("TextMuted")),
            ActionButton(T("navProfiles"), () => Navigate("profiles"), marginLeft: 0));
        var profileCard = Card(profilePanel, new Thickness(20));
        Grid.SetColumn(profileCard, 0);
        lower.Children.Add(profileCard);
        var quickPanel = Vertical(Text(T("quickActions"), 10, true, Brush("TextMuted")));
        quickPanel.Children.Add(ActionButton(T("navInstallation"), () => Navigate("installation"), marginLeft: 0));
        quickPanel.Children.Add(ActionButton(T("navLibrary"), () => Navigate("library"), marginLeft: 0));
        quickPanel.Children.Add(ActionButton(T("navSettings"), () => Navigate("settings"), marginLeft: 0));
        var quickCard = Card(quickPanel, new Thickness(20));
        Grid.SetColumn(quickCard, 2);
        lower.Children.Add(quickCard);
        content.Children.Add(lower);
        if (!_installation.Valid)
        {
            var tip = Card(Vertical(Text(_installation.Message, 12, false, Brush("TextMuted")), ActionButton(T("chooseInstall"), BrowseGameFolder, marginLeft: 0)), new Thickness(16));
            content.Children.Add(tip);
        }
        return content;
    }

    private void PlayGame()
    {
        var check = _gameService.Validate(_state.InstallationPath);
        _installation = check;
        if (!check.Valid || check.Path is null)
        {
            SetStatus(check.Message, true);
            Navigate("installation");
            return;
        }
        try
        {
            _gameService.Launch(check.Path, _state.Settings.LaunchArgs);
            _state.LastProfileId = _state.SelectedProfileId;
            SaveState();
            SetStatus(_state.Settings.Language == "en" ? "GTA San Andreas started." : "GTA San Andreas iniciado.");
            if (_state.Settings.MinimizeOnLaunch) WindowState = WindowState.Minimized;
            RenderPage();
        }
        catch (Exception ex) { SetStatus(ex.Message, true); }
    }

    private UIElement BuildInstallationPage()
    {
        var panel = new StackPanel();
        panel.Children.Add(Text(T("gameFolder"), 10, true, Brush("TextMuted")));
        panel.Children.Add(Text(T("installationSubtitle"), 25, true));
        panel.Children.Add(Text(_installation.Message, 13, false, _installation.Valid ? Brush("Accent") : Brush("TextMuted")));
        var pathBox = new TextBox { Text = _state.InstallationPath ?? "", Margin = new Thickness(0, 18, 0, 14), MinHeight = 42, VerticalContentAlignment = VerticalAlignment.Center };
        pathBox.ToolTip = _state.Settings.Language == "en" ? "Folder containing gta-sa.exe or gta_sa.exe" : "Pasta que contém gta-sa.exe ou gta_sa.exe";
        var choose = ActionButton(T("chooseInstall"), BrowseGameFolder, primary: true);
        var detect = ActionButton(T("detectSteam"), () =>
        {
            var result = _gameService.DetectSteamInstallation();
            ApplyInstallation(result);
            pathBox.Text = result.Path ?? "";
            SetStatus(result.Message, !result.Valid);
        });
        var validate = ActionButton(T("validate"), () =>
        {
            var result = _gameService.Validate(pathBox.Text.Trim());
            ApplyInstallation(result);
            SetStatus(result.Message, !result.Valid);
        });
        panel.Children.Add(Horizontal(choose, detect, validate));
        panel.Children.Add(new Border { Height = 16, Opacity = 0 });
        panel.Children.Add(Card(Vertical(Text(_state.Settings.Language == "en" ? "Supported executable names" : "Executáveis reconhecidos", 12, true),
            Text("gta_sa.exe · gta-sa.exe · gtasanandreas.exe · variações de caixa e separadores", 12, false, Brush("TextMuted"))), new Thickness(18)));
        return panel;
    }

    private void BrowseGameFolder()
    {
        var dialog = new OpenFolderDialog
        {
            Title = _state.Settings.Language == "en" ? "Select the GTA San Andreas folder" : "Selecione a pasta do GTA San Andreas",
            InitialDirectory = Directory.Exists(_state.InstallationPath) ? _state.InstallationPath : Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86)
        };
        if (dialog.ShowDialog(this) != true) return;
        var result = _gameService.Validate(dialog.FolderName);
        ApplyInstallation(result);
        SetStatus(result.Message, !result.Valid);
        if (!result.Valid) Navigate("installation");
    }

    private void ApplyInstallation(InstallationCheck result)
    {
        _installation = result;
        _state.InstallationPath = result.Valid ? result.Path : null;
        SaveState();
        if (_page is "home" or "installation") RenderPage();
    }
}
