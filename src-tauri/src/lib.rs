use serde::{Deserialize, Serialize};
use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
    process::Command,
};
use tauri::Manager;

mod essentials;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ProfileType {
    Vanilla,
    Mods,
}

impl Default for ProfileType {
    fn default() -> Self {
        Self::Vanilla
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub description: String,
    #[serde(default = "default_icon")]
    pub icon: String,
    #[serde(default)]
    pub created_at: String,
    #[serde(default)]
    pub mods_path: Option<String>,
    #[serde(default, rename = "type")]
    pub profile_type: ProfileType,
    #[serde(default)]
    pub essentials_installed: bool,
}

fn default_icon() -> String {
    "layers".into()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    #[serde(default)]
    pub minimize_on_launch: bool,
    #[serde(default)]
    pub launch_args: String,
    #[serde(default = "default_language")]
    pub language: String,
}

fn default_language() -> String {
    "pt-BR".into()
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            minimize_on_launch: false,
            launch_args: String::new(),
            language: default_language(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppState {
    #[serde(default)]
    pub installation_path: Option<String>,
    #[serde(default = "default_profiles")]
    pub profiles: Vec<Profile>,
    #[serde(default = "default_profile_id")]
    pub selected_profile_id: String,
    #[serde(default)]
    pub last_profile_id: Option<String>,
    #[serde(default)]
    pub settings: Settings,
}

fn default_profile_id() -> String {
    "vanilla-default".into()
}
fn default_profiles() -> Vec<Profile> {
    vec![Profile {
        id: default_profile_id(),
        name: "Vanilla".into(),
        description: "A experiência original de San Andreas.".into(),
        icon: "layers".into(),
        created_at: "".into(),
        mods_path: None,
        profile_type: ProfileType::Vanilla,
        essentials_installed: false,
    }]
}
impl Default for AppState {
    fn default() -> Self {
        Self {
            installation_path: None,
            profiles: default_profiles(),
            selected_profile_id: default_profile_id(),
            last_profile_id: None,
            settings: Settings::default(),
        }
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallationCheck {
    pub valid: bool,
    pub path: Option<String>,
    pub executable_path: Option<String>,
    pub message: String,
}

fn state_file(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let directory = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Não foi possível localizar a pasta de dados do aplicativo: {e}"))?;
    fs::create_dir_all(&directory)
        .map_err(|e| format!("Não foi possível criar a pasta de dados: {e}"))?;
    Ok(directory.join("launcher-state.json"))
}

fn normalize(mut state: AppState) -> AppState {
    state
        .profiles
        .retain(|profile| !profile.id.trim().is_empty() && !profile.name.trim().is_empty());
    if state.profiles.is_empty() {
        state.profiles = default_profiles();
    }
    if !state
        .profiles
        .iter()
        .any(|p| p.id == state.selected_profile_id)
    {
        state.selected_profile_id = state.profiles[0].id.clone();
    }
    if let Some(last) = &state.last_profile_id {
        if !state.profiles.iter().any(|p| &p.id == last) {
            state.last_profile_id = None;
        }
    }
    if state.settings.language != "pt-BR" && state.settings.language != "en" {
        state.settings.language = default_language();
    }
    state
}

#[tauri::command]
fn load_state(app: tauri::AppHandle) -> Result<AppState, String> {
    let path = state_file(&app)?;
    if !path.exists() {
        let state = AppState::default();
        write_state(&path, &state)?;
        return Ok(state);
    }
    let data = fs::read_to_string(path)
        .map_err(|e| format!("Não foi possível ler as preferências locais: {e}"))?;
    let parsed: AppState =
        serde_json::from_str(&data).map_err(|e| format!("Os dados locais estão inválidos: {e}"))?;
    Ok(normalize(parsed))
}

fn write_state(path: &PathBuf, state: &AppState) -> Result<(), String> {
    let bytes = serde_json::to_vec_pretty(state)
        .map_err(|e| format!("Não foi possível serializar as preferências: {e}"))?;
    let temporary = path.with_extension("json.tmp");
    let mut file = fs::File::create(&temporary)
        .map_err(|e| format!("Não foi possível salvar as preferências: {e}"))?;
    file.write_all(&bytes)
        .and_then(|_| file.sync_all())
        .map_err(|e| format!("Falha ao gravar os dados locais: {e}"))?;
    #[cfg(windows)]
    if path.exists() {
        fs::remove_file(path)
            .map_err(|e| format!("Não foi possível atualizar os dados locais: {e}"))?;
    }
    fs::rename(&temporary, path)
        .map_err(|e| format!("Não foi possível concluir o salvamento local: {e}"))
}

#[tauri::command]
fn save_state(app: tauri::AppHandle, state: AppState) -> Result<AppState, String> {
    let normalized = normalize(state);
    write_state(&state_file(&app)?, &normalized)?;
    Ok(normalized)
}

fn game_executable(directory: &Path) -> Option<PathBuf> {
    // O Steam usa `gta-sa.exe`; releases antigas/modificadas podem usar `gta_sa.exe`.
    // Normalizamos separadores e caixa para reconhecer variantes sem aceitar executáveis arbitrários.
    let entries = fs::read_dir(directory).ok()?;
    let mut candidates: Vec<PathBuf> = entries
        .filter_map(Result::ok)
        .map(|e| e.path())
        .filter(|p| p.is_file())
        .collect();
    candidates.sort_by_key(|p| {
        let name = p
            .file_name()
            .unwrap_or_default()
            .to_string_lossy()
            .to_ascii_lowercase();
        if name == "gta_sa.exe" || name == "gta-sa.exe" {
            0
        } else {
            1
        }
    });
    candidates.into_iter().find(|p| {
        let name = p
            .file_name()
            .unwrap_or_default()
            .to_string_lossy()
            .to_ascii_lowercase();
        if !name.ends_with(".exe") {
            return false;
        }
        let stem = name.trim_end_matches(".exe");
        let normalized: String = stem.chars().filter(|c| c.is_ascii_alphanumeric()).collect();
        normalized == "gtasa" || normalized == "gtasanandreas"
    })
}

fn candidate_steam_roots() -> Vec<PathBuf> {
    let mut roots = Vec::new();
    #[cfg(windows)]
    {
        for drive in b'C'..=b'Z' {
            for suffix in [
                "Program Files (x86)\\Steam",
                "Program Files\\Steam",
                "Steam",
            ] {
                let base = PathBuf::from(format!("{}:\\{}", drive as char, suffix));
                if base.is_dir() && !roots.contains(&base) {
                    roots.push(base);
                }
            }
        }
        if let Some(local) = std::env::var_os("LOCALAPPDATA") {
            let steam = PathBuf::from(local).join("Steam");
            if steam.is_dir() {
                roots.push(steam);
            }
        }
        let mut expanded = roots.clone();
        for root in &roots {
            let vdf = root.join("steamapps/libraryfolders.vdf");
            if let Ok(contents) = fs::read_to_string(vdf) {
                // libraryfolders.vdf paths are quoted and escaped; retain only existing directories.
                for line in contents.lines() {
                    let quoted: Vec<&str> = line.split('"').collect();
                    for field in quoted.iter().skip(1).step_by(2) {
                        if field.contains(':') || field.starts_with("\\\\") {
                            let decoded = field.replace("\\\\", "\\");
                            let candidate = PathBuf::from(decoded).join("steamapps");
                            if candidate.is_dir() {
                                expanded.push(
                                    candidate.parent().unwrap_or(Path::new("")).to_path_buf(),
                                );
                            }
                            break;
                        }
                    }
                }
            }
        }
        roots = expanded;
    }
    roots
        .into_iter()
        .map(|root| root.join("steamapps/common/Grand Theft Auto San Andreas"))
        .collect()
}

#[tauri::command]
fn detect_installation() -> InstallationCheck {
    for candidate in candidate_steam_roots() {
        if candidate.is_dir() {
            let result = validate_directory(candidate);
            if result.valid {
                return result;
            }
        }
    }
    InstallationCheck { valid: false, path: None, executable_path: None, message: "Não encontrei uma instalação Steam automaticamente. Selecione manualmente a pasta do GTA San Andreas.".into() }
}

fn validate_directory(directory: PathBuf) -> InstallationCheck {
    let Some(executable) = game_executable(&directory) else {
        return InstallationCheck { valid: false, path: Some(directory.to_string_lossy().into_owned()), executable_path: None, message: "Não encontrei um executável do GTA San Andreas nesta pasta. São aceitos gta_sa.exe, gta-sa.exe e variantes de caixa/separadores.".into() };
    };
    let canonical_directory = directory.canonicalize().unwrap_or(directory);
    let executable = canonical_directory.join(executable.file_name().unwrap_or_default());
    InstallationCheck {
        valid: true,
        path: Some(canonical_directory.to_string_lossy().into_owned()),
        executable_path: Some(executable.to_string_lossy().into_owned()),
        message: format!(
            "Instalação válida: {} encontrado.",
            executable.file_name().unwrap_or_default().to_string_lossy()
        ),
    }
}

#[tauri::command]
fn validate_installation(path: Option<String>) -> InstallationCheck {
    let Some(input) = path.filter(|p| !p.trim().is_empty()) else {
        return InstallationCheck {
            valid: false,
            path: None,
            executable_path: None,
            message: "Selecione a pasta onde o jogo está instalado.".into(),
        };
    };
    let directory = PathBuf::from(&input);
    if !directory.is_dir() {
        return InstallationCheck {
            valid: false,
            path: Some(input),
            executable_path: None,
            message: "A pasta selecionada não existe ou não pode ser acessada.".into(),
        };
    }
    validate_directory(directory)
}

#[tauri::command]
fn launch_game(
    path: String,
    arguments: String,
    profile_type: ProfileType,
    profile_id: String,
) -> Result<(), String> {
    let directory = PathBuf::from(&path);
    if !directory.is_dir() {
        return Err("A pasta configurada para o jogo não existe mais.".into());
    }
    let executable = game_executable(&directory).ok_or_else(|| "Não foi encontrado um executável compatível do GTA San Andreas (gta_sa.exe / gta-sa.exe).".to_string())?;
    // A linha é dividida em argumentos; nunca é executada por um shell.
    let mut parsed_args = shell_words::split(&arguments)
        .map_err(|e| format!("Confira os argumentos de inicialização: {e}"))?;
    if parsed_args.iter().any(|arg| {
        matches!(
            arg.to_ascii_lowercase().as_str(),
            "-nomods" | "-mod" | "-modprof"
        )
    }) {
        return Err("Remova -nomods, -mod e -modprof dos argumentos personalizados; o launcher escolhe o perfil selecionado.".into());
    }
    match profile_type {
        ProfileType::Vanilla => {
            if directory.join("modloader.asi").is_file() {
                parsed_args.push("-nomods".into());
            }
        }
        ProfileType::Mods => {
            let name = essentials::profile_name(&profile_id)?;
            let modloader = directory.join("modloader");
            let profile_ini = modloader.join(".profiles").join(format!("{name}.ini"));
            let mods_dir = modloader.join(&name);
            if !directory.join("modloader.asi").is_file()
                || !profile_ini.is_file()
                || !mods_dir.is_dir()
            {
                return Err("Este perfil ainda não está preparado no ModLoader. Edite-o e instale o Essentials Pack para continuar.".into());
            }
            parsed_args.push("-modprof".into());
            parsed_args.push(name);
        }
    }
    Command::new(&executable)
        .args(parsed_args)
        .current_dir(&directory)
        .spawn()
        .map(|_| ())
        .map_err(|e| format!("Não foi possível iniciar GTA San Andreas: {e}"))
}

#[tauri::command(rename_all = "camelCase")]
fn preview_essentials_pack(
    archive_path: String,
    game_path: String,
    include_fastman: bool,
) -> Result<essentials::PackPreview, String> {
    essentials::preview_pack(&archive_path, &game_path, include_fastman)
}

#[tauri::command(rename_all = "camelCase")]
fn prepare_mod_profile(
    archive_path: String,
    game_path: String,
    profile_id: String,
    include_fastman: bool,
) -> Result<essentials::PreparedProfile, String> {
    essentials::install_and_prepare(&archive_path, &game_path, &profile_id, include_fastman)
}

#[tauri::command(rename_all = "camelCase")]
fn duplicate_mod_profile(
    game_path: String,
    source_profile_id: String,
    target_profile_id: String,
) -> Result<String, String> {
    essentials::duplicate_profile(&game_path, &source_profile_id, &target_profile_id)
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstalledMod {
    pub name: String,
    pub path: String,
    pub kind: String,
    pub source: String,
}

fn is_launcher_support_entry(container: &str, name: &str) -> bool {
    let normalized = name.to_ascii_lowercase();
    match container {
        "modloader" => {
            matches!(
                normalized.as_str(),
                ".data" | ".profiles" | ".cache" | "_essentials"
            ) || normalized.starts_with("sa_launcher_")
        }
        "CLEO" => matches!(normalized.as_str(), "cleo_saves" | "cleo_text"),
        _ => false,
    }
}

#[tauri::command]
fn list_installed_mods(game_path: Option<String>) -> Result<Vec<InstalledMod>, String> {
    let Some(root) = game_path
        .filter(|p| !p.trim().is_empty())
        .map(PathBuf::from)
    else {
        return Ok(Vec::new());
    };
    if !root.is_dir() {
        return Err("A pasta do jogo não está acessível.".into());
    }
    let mut result = Vec::new();
    for (folder_name, kind) in [("modloader", "ModLoader"), ("CLEO", "CLEO")] {
        let folder = root.join(folder_name);
        if let Ok(entries) = fs::read_dir(&folder) {
            for entry in entries.flatten() {
                let path = entry.path();
                let entry_name = entry.file_name().to_string_lossy().into_owned();
                if is_launcher_support_entry(folder_name, &entry_name) {
                    continue;
                }
                if path.is_dir()
                    || path.extension().is_some_and(|ext| {
                        ext.to_string_lossy().eq_ignore_ascii_case("asi")
                            || ext.to_string_lossy().eq_ignore_ascii_case("cleo")
                    })
                {
                    result.push(InstalledMod {
                        name: entry.file_name().to_string_lossy().into_owned(),
                        path: path.to_string_lossy().into_owned(),
                        kind: kind.into(),
                        source: folder_name.into(),
                    });
                }
            }
        }
    }
    if let Ok(entries) = fs::read_dir(&root) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_file()
                && path
                    .extension()
                    .is_some_and(|ext| ext.to_string_lossy().eq_ignore_ascii_case("asi"))
            {
                result.push(InstalledMod {
                    name: entry.file_name().to_string_lossy().into_owned(),
                    path: path.to_string_lossy().into_owned(),
                    kind: "ASI".into(),
                    source: "raiz".into(),
                });
            }
        }
    }
    result.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(result)
}

#[cfg(test)]
mod mod_inventory_tests {
    use super::is_launcher_support_entry;

    #[test]
    fn excludes_launcher_profiles_and_support_folders_from_mod_inventory() {
        for folder in [".data", ".profiles", "_ESSENTIALS", "SA_LAUNCHER_ABC"] {
            assert!(is_launcher_support_entry("modloader", folder));
        }
        for folder in ["cleo_saves", "CLEO_TEXT"] {
            assert!(is_launcher_support_entry("CLEO", folder));
        }
        assert!(!is_launcher_support_entry("modloader", "VehiclePack"));
        assert!(!is_launcher_support_entry("CLEO", "my-script.cs"));
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![
            load_state,
            save_state,
            validate_installation,
            detect_installation,
            list_installed_mods,
            launch_game,
            preview_essentials_pack,
            prepare_mod_profile,
            duplicate_mod_profile
        ])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o SA Launcher");
}
