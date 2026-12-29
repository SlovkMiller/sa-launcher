using System.Windows;
using System.Windows.Controls;
using SaLauncher.Models;

namespace SaLauncher;

public partial class MainWindow
{
    private UIElement BuildSettingsPage()
    {
        var panel = new StackPanel();
        panel.Children.Add(Text(T("settingsSubtitle"), 24, true));
        panel.Children.Add(new Border { Height = 15, Opacity = 0 });

        var language = new ComboBox { Width = 170, Height = 36, HorizontalAlignment = HorizontalAlignment.Left, ItemsSource = new[] { "Português (Brasil)", "English" }, SelectedIndex = _state.Settings.Language == "en" ? 1 : 0 };
        language.SelectionChanged += (_, _) =>
        {
            _state.Settings.Language = language.SelectedIndex == 1 ? "en" : "pt-BR";
            SaveState();
            RefreshProfileSelector();
            RenderNavigation();
            RenderPage();
        };
        panel.Children.Add(Card(Vertical(Text(T("language"), 11, true, Brush("TextMuted")), language), new Thickness(18)));

        var minimize = new CheckBox { Content = T("minimizeOnLaunch"), IsChecked = _state.Settings.MinimizeOnLaunch, Margin = new Thickness(0, 3, 0, 14) };
        minimize.Checked += (_, _) => { _state.Settings.MinimizeOnLaunch = true; SaveState(); };
        minimize.Unchecked += (_, _) => { _state.Settings.MinimizeOnLaunch = false; SaveState(); };
        var args = new TextBox { Text = _state.Settings.LaunchArgs, MinHeight = 42, VerticalContentAlignment = VerticalAlignment.Center, Margin = new Thickness(0, 5, 0, 4) };
        args.LostFocus += (_, _) => { _state.Settings.LaunchArgs = args.Text; SaveState(); };
        var argumentsPanel = Vertical(Text(T("launchArgs"), 11, true, Brush("TextMuted")), args, Text(_state.Settings.Language == "en" ? "Arguments are passed directly to the game, without a shell." : "Os argumentos são enviados diretamente ao jogo, sem executar um shell.", 10, false, Brush("TextMuted")));
        panel.Children.Add(Card(Vertical(minimize, argumentsPanel), new Thickness(18)));

        var reset = ActionButton(T("restoreDefaults"), () =>
        {
            _state.Settings = new LauncherSettings();
            SaveState();
            RefreshProfileSelector();
            RenderNavigation();
            RenderPage();
            SetStatus(_state.Settings.Language == "en" ? "Settings restored." : "Configurações restauradas.");
        });
        panel.Children.Add(reset);
        panel.Children.Add(new Border { Height = 14, Opacity = 0 });
        panel.Children.Add(Text(_state.Settings.Language == "en" ? "Reset only restores launcher preferences; it does not remove profiles or the game folder." : "Restaurar padrões altera somente as preferências; não remove perfis nem a pasta do jogo.", 11, false, Brush("TextMuted")));
        return panel;
    }
}
