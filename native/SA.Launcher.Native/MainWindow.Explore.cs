using System.Windows;
using System.Windows.Controls;

namespace SaLauncher;

public partial class MainWindow
{
    private UIElement BuildExplorePage()
    {
        var panel = new StackPanel();
        panel.Children.Add(Text(T("exploreSubtitle"), 24, true));
        panel.Children.Add(Text(_state.Settings.Language == "en" ? "These links open the providers' pages in your default browser; the launcher does not download or install mods." : "Os links abrem as páginas dos provedores no navegador padrão; o launcher não baixa nem instala mods.", 12, false, Brush("TextMuted")));
        var search = new TextBox { Margin = new Thickness(0, 18, 0, 15), MinHeight = 40, VerticalContentAlignment = VerticalAlignment.Center, ToolTip = _state.Settings.Language == "en" ? "Filter mod sources" : "Filtrar fontes de mods" };
        panel.Children.Add(search);
        var results = new StackPanel();
        panel.Children.Add(results);
        void Refresh(string query)
        {
            results.Children.Clear();
            var list = ModSources.Where(x => string.IsNullOrWhiteSpace(query) || x.Name.Contains(query, StringComparison.OrdinalIgnoreCase) || x.Description.Contains(query, StringComparison.OrdinalIgnoreCase)).ToArray();
            foreach (var source in list)
            {
                var row = new DockPanel();
                var open = ActionButton(T("openWebsite"), () => OpenUrl(source.Url), primary: true);
                DockPanel.SetDock(open, Dock.Right);
                row.Children.Add(open);
                var text = Vertical(Text(source.Name, 17, true), Text(source.Description, 12, false, Brush("TextMuted")));
                row.Children.Add(text);
                results.Children.Add(Card(row, new Thickness(18)));
            }
            if (list.Length == 0) results.Children.Add(Card(Text(_state.Settings.Language == "en" ? "No sources match this filter." : "Nenhuma fonte corresponde ao filtro.", 12, false, Brush("TextMuted"))));
        }
        search.TextChanged += (_, _) => Refresh(search.Text.Trim());
        Refresh("");
        return panel;
    }
}
