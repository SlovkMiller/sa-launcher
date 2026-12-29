using System.Diagnostics;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using SaLauncher.Models;
using SaLauncher.Services;

namespace SaLauncher;

public partial class MainWindow : Window
{
    private readonly StateStore _stateStore;
    private readonly GameService _gameService;
    private readonly ModScanner _modScanner;
    private readonly ModpackStore _modpackStore;
    private AppState _state;
    private InstallationCheck _installation = new(false, null, null, "Selecione a pasta do jogo.");
    private string _page = "home";
    private bool _updatingProfileSelector;

    public MainWindow(StateStore stateStore, GameService gameService, ModScanner modScanner, ModpackStore modpackStore)
    {
        InitializeComponent();
        _stateStore = stateStore;
        _gameService = gameService;
        _modScanner = modScanner;
        _modpackStore = modpackStore;
        _state = _stateStore.Load();
        if (!string.IsNullOrWhiteSpace(_state.InstallationPath)) _installation = _gameService.Validate(_state.InstallationPath);
        if (!_installation.Valid)
        {
            var detected = _gameService.DetectSteamInstallation();
            if (detected.Valid)
            {
                _installation = detected;
                _state.InstallationPath = detected.Path;
                SaveState();
            }
            else if (_state.InstallationPath is null) _installation = detected;
        }
        RefreshProfileSelector();
        RenderNavigation();
        RenderPage();
        Loaded += async (_, _) =>
        {
            await CheckForUpdatesAsync(showNoUpdate: false);
            StartUpdateTimer();
        };
    }

    private void RenderNavigation()
    {
        Navigation.Children.Clear();
        AddNavGroup(T("groupMain"), ("home", "⌂", T("navHome")), ("explore", "◇", T("navExplore")));
        AddNavGroup(T("groupManage"), ("library", "▧", T("navLibrary")), ("profiles", "♙", T("navProfiles")), ("modpacks", "▤", T("navModpacks")));
        AddNavGroup(T("groupOther"), ("installation", "◉", T("navInstallation")), ("settings", "⚙", T("navSettings")));
    }

    private void AddNavGroup(string title, params (string Page, string Icon, string Label)[] items)
    {
        Navigation.Children.Add(new TextBlock { Text = title.ToUpperInvariant(), FontSize = 9, FontWeight = FontWeights.SemiBold, Foreground = Brush("TextMuted"), Margin = new Thickness(12, 12, 0, 7) });
        foreach (var item in items)
        {
            var content = new StackPanel { Orientation = Orientation.Horizontal };
            content.Children.Add(new TextBlock { Text = item.Icon, FontSize = 16, Width = 27, VerticalAlignment = VerticalAlignment.Center, Foreground = _page == item.Page ? Brush("Accent") : Brush("TextMuted") });
            content.Children.Add(new TextBlock { Text = item.Label, VerticalAlignment = VerticalAlignment.Center });
            var button = new Button { Content = content, Tag = item.Page, Style = (Style)FindResource("NavButtonStyle"), Margin = new Thickness(0, 1, 0, 1) };
            if (_page == item.Page) { button.Background = new SolidColorBrush(Color.FromRgb(37, 37, 45)); button.Foreground = Brush("TextPrimary"); }
            button.Click += (_, _) => Navigate(item.Page);
            Navigation.Children.Add(button);
        }
    }

    private void Navigate(string page) { _page = page; RenderNavigation(); RenderPage(); }

    private void RenderPage()
    {
        var metadata = _page switch
        {
            "home" => (T("navHome"), T("homeSubtitle")), "explore" => (T("navExplore"), T("exploreSubtitle")),
            "library" => (T("navLibrary"), T("librarySubtitle")), "profiles" => (T("navProfiles"), T("profilesSubtitle")),
            "modpacks" => (T("navModpacks"), T("modpacksSubtitle")), "installation" => (T("navInstallation"), T("installationSubtitle")),
            "settings" => (T("navSettings"), T("settingsSubtitle")), _ => (T("navHome"), T("homeSubtitle"))
        };
        PageTitle.Text = metadata.Item1;
        PageSubtitle.Text = metadata.Item2;
        PageHost.Children.Clear();
        UIElement page = _page switch
        {
            "home" => BuildHomePage(), "explore" => BuildExplorePage(), "library" => BuildLibraryPage(), "profiles" => BuildProfilesPage(),
            "modpacks" => BuildModpacksPage(), "installation" => BuildInstallationPage(), "settings" => BuildSettingsPage(), _ => BuildHomePage()
        };
        PageHost.Children.Add(page);
        VersionText.Text = $"Windows · {(Environment.Is64BitProcess ? "x64" : "x86")}";
    }

    private void RefreshProfileSelector()
    {
        _updatingProfileSelector = true;
        ProfileSelector.ItemsSource = null;
        ProfileSelector.ItemsSource = _state.Profiles;
        ProfileSelector.SelectedItem = _state.Profiles.FirstOrDefault(p => p.Id == _state.SelectedProfileId) ?? _state.Profiles.FirstOrDefault();
        _updatingProfileSelector = false;
    }

    private void ProfileSelector_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (_updatingProfileSelector || ProfileSelector.SelectedItem is not Profile profile) return;
        _state.SelectedProfileId = profile.Id;
        SaveState();
        if (_page == "home") RenderPage();
    }

    private void SaveState() { try { _stateStore.Save(_state); } catch (Exception ex) { SetStatus($"{T("saveFailed")}: {ex.Message}", true); } }
    private void SetStatus(string message, bool error = false) { StatusText.Text = message; StatusText.Foreground = error ? Brush("Danger") : Brush("TextMuted"); }
    private SolidColorBrush Brush(string key) => (SolidColorBrush)FindResource(key);

    private TextBlock Text(string value, double size = 14, bool bold = false, Brush? foreground = null)
        => new() { Text = value, FontSize = size, FontWeight = bold ? FontWeights.SemiBold : FontWeights.Normal, Foreground = foreground ?? Brush("TextPrimary"), TextWrapping = TextWrapping.Wrap };

    private Border Card(UIElement content, Thickness? padding = null)
        => new() { Background = Brush("Panel"), BorderBrush = Brush("BorderBrushSoft"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(13), Padding = padding ?? new Thickness(20), Margin = new Thickness(0, 0, 0, 14), Child = content };

    private StackPanel Vertical(params UIElement[] children) { var p = new StackPanel(); foreach (var child in children) p.Children.Add(child); return p; }
    private StackPanel Horizontal(params UIElement[] children) { var p = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center }; foreach (var child in children) p.Children.Add(child); return p; }

    private Button ActionButton(string label, Action action, bool primary = false, double marginLeft = 0)
    {
        var button = new Button { Content = label, Style = (Style)FindResource(primary ? "PrimaryButtonStyle" : "SecondaryButtonStyle"), Margin = new Thickness(marginLeft, 0, 8, 0) };
        button.Click += (_, _) => action();
        return button;
    }

    private void OpenPath(string path)
    {
        if (!Directory.Exists(path) && !File.Exists(path)) { SetStatus(T("pathUnavailable"), true); return; }
        try { Process.Start(new ProcessStartInfo { FileName = path, UseShellExecute = true }); } catch (Exception ex) { SetStatus(ex.Message, true); }
    }

    private void OpenUrl(string url)
    {
        try { Process.Start(new ProcessStartInfo { FileName = url, UseShellExecute = true }); } catch (Exception ex) { SetStatus(ex.Message, true); }
    }

    private string T(string key)
    {
        var en = _state?.Settings?.Language == "en";
        return key switch
        {
            "groupMain" => en ? "MAIN" : "PRINCIPAL", "groupManage" => en ? "MANAGE" : "GERENCIAR", "groupOther" => en ? "OTHER" : "OUTROS",
            "navHome" => en ? "Home" : "Início", "navExplore" => en ? "Explore" : "Explorar", "navLibrary" => en ? "Library" : "Biblioteca", "navProfiles" => en ? "Profiles" : "Perfis", "navModpacks" => "Modpacks", "navInstallation" => en ? "Installation" : "Instalação", "navSettings" => en ? "Settings" : "Configurações",
            "homeSubtitle" => en ? "Quick access to San Andreas." : "Seu acesso rápido ao San Andreas.", "exploreSubtitle" => en ? "Discover community mod sources." : "Descubra fontes de mods da comunidade.", "librarySubtitle" => en ? "Read-only view of mods found in the game folder." : "Leitura dos mods encontrados na pasta do jogo.", "profilesSubtitle" => en ? "Separate local launcher configurations." : "Configurações locais separadas do launcher.", "modpacksSubtitle" => en ? "Organize and export local modpack manifests." : "Organize e exporte manifestos locais de modpacks.", "installationSubtitle" => en ? "Choose or detect your GTA San Andreas installation." : "Escolha ou detecte a instalação do GTA San Andreas.", "settingsSubtitle" => en ? "Personalize launcher behavior." : "Personalize o comportamento do launcher.",
            "play" => en ? "PLAY" : "JOGAR", "openFolder" => en ? "Open game folder" : "Abrir pasta do jogo", "chooseInstall" => en ? "Choose folder" : "Selecionar pasta", "detectSteam" => en ? "Detect Steam" : "Detectar Steam", "validate" => en ? "Validate" : "Validar", "gameFolder" => en ? "GAME FOLDER" : "PASTA DO JOGO", "notConfigured" => en ? "No game folder configured" : "Nenhuma pasta do jogo configurada", "validInstall" => en ? "Installation found" : "Instalação encontrada", "activeProfile" => en ? "ACTIVE PROFILE" : "PERFIL ATIVO", "quickActions" => en ? "QUICK ACTIONS" : "AÇÕES RÁPIDAS",
            "yourProfiles" => en ? "Your profiles" : "Seus perfis", "newProfile" => en ? "New profile" : "Novo perfil", "create" => en ? "Create" : "Criar", "save" => en ? "Save" : "Salvar", "cancel" => en ? "Cancel" : "Cancelar", "edit" => en ? "Edit" : "Editar", "duplicate" => en ? "Duplicate" : "Duplicar", "delete" => en ? "Delete" : "Excluir", "select" => en ? "Select" : "Selecionar", "name" => en ? "Name" : "Nome", "description" => en ? "Description" : "Descrição", "modsFolder" => en ? "Mods folder (optional)" : "Pasta de mods (opcional)", "noMods" => en ? "No mods folder linked" : "Nenhuma pasta de mods associada", "confirmDelete" => en ? "Delete this profile?" : "Excluir este perfil?", "cannotDeleteLast" => en ? "You cannot delete the last profile." : "Não é possível excluir o último perfil.",
            "launchArgs" => en ? "Launch arguments" : "Argumentos de inicialização", "minimizeOnLaunch" => en ? "Minimize launcher after starting the game" : "Minimizar o launcher depois de iniciar o jogo", "language" => en ? "Language" : "Idioma", "restoreDefaults" => en ? "Restore defaults" : "Restaurar padrões", "saveFailed" => en ? "Could not save local data" : "Não foi possível salvar os dados locais", "pathUnavailable" => en ? "The selected path is unavailable." : "O caminho selecionado não está disponível.", "modsFound" => en ? "mods found" : "mods encontrados", "refresh" => en ? "Refresh" : "Atualizar lista", "noModsFound" => en ? "No supported mods found in the game folder." : "Nenhum mod compatível encontrado na pasta do jogo.", "createModpack" => en ? "Create modpack" : "Criar modpack", "import" => en ? "Import" : "Importar", "export" => en ? "Export" : "Exportar", "noModpacks" => en ? "No local modpacks yet." : "Ainda não há modpacks locais.", "openWebsite" => en ? "Open source page" : "Abrir página", "updateAvailable" => en ? "A new version is available:" : "Uma nova versão está disponível:",
            _ => key
        };
    }

    private static readonly (string Name, string Description, string Url)[] ModSources =
    [
        ("GTAinside", "Biblioteca comunitária de modificações para GTA.", "https://www.gtainside.com/en/sanandreas/"),
        ("MixMods", "Mods e ferramentas para San Andreas.", "https://www.mixmods.com.br/"),
        ("LibertyCity", "Catálogo comunitário de mods e veículos.", "https://libertycity.net/files/gta-san-andreas/"),
        ("Nexus Mods", "Comunidade de mods com categorias e coleções.", "https://www.nexusmods.com/games/grandtheftautosanandreas")
    ];
}
