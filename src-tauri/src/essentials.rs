use serde::Serialize;
use std::{
    collections::HashSet,
    fs::{self, File, OpenOptions},
    io::{Read, Write},
    path::{Component, Path, PathBuf},
    time::{SystemTime, UNIX_EPOCH},
};
use zip::ZipArchive;

const MAX_ARCHIVE_BYTES: u64 = 128 * 1024 * 1024;
const MAX_ENTRY_BYTES: u64 = 32 * 1024 * 1024;
const MAX_TOTAL_UNCOMPRESSED: u64 = 128 * 1024 * 1024;
const MAX_ENTRIES: usize = 512;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FilePreview {
    path: String,
    component: String,
    will_backup: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PackPreview {
    files: Vec<FilePreview>,
    fastman_file_count: usize,
    excluded_executable_files: Vec<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PreparedProfile {
    pub mods_path: String,
    pub backup_path: Option<String>,
}

#[derive(Debug, Clone)]
struct ArchiveItem {
    index: usize,
    source_path: String,
    target_path: String,
    component: &'static str,
    size: u64,
}

#[derive(Debug)]
struct CommitRecord {
    destination: PathBuf,
    backup: Option<PathBuf>,
}

pub fn profile_name(id: &str) -> Result<String, String> {
    if id.is_empty() || id.len() > 80 || !id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-')
    {
        return Err("O identificador deste perfil não é válido para o ModLoader.".into());
    }
    let normalized = id.replace('-', "_").to_ascii_uppercase();
    Ok(format!("SA_LAUNCHER_{normalized}"))
}

fn game_root(path: &str) -> Result<PathBuf, String> {
    let input = PathBuf::from(path);
    if !input.is_dir() || crate::game_executable(&input).is_none() {
        return Err(
            "A pasta configurada não contém uma instalação válida do GTA San Andreas.".into(),
        );
    }
    input
        .canonicalize()
        .map_err(|e| format!("Não foi possível resolver a pasta do jogo: {e}"))
}

fn normalize_archive_name(raw: &str) -> Result<String, String> {
    if raw.is_empty()
        || raw.contains('\\')
        || raw.starts_with('/')
        || raw.contains(':')
        || raw.contains('\0')
    {
        return Err(format!("O ZIP contém um caminho inseguro: {raw}"));
    }
    let without_trailing_slash = raw.strip_suffix('/').unwrap_or(raw);
    if without_trailing_slash.is_empty() {
        return Err("O ZIP contém uma entrada de caminho vazia.".into());
    }
    let parts: Vec<&str> = without_trailing_slash.split('/').collect();
    if parts
        .iter()
        .any(|part| part.is_empty() || *part == "." || *part == "..")
    {
        return Err(format!("O ZIP contém um caminho inseguro: {raw}"));
    }
    Ok(parts.join("/"))
}

fn fastman_file(path: &str) -> bool {
    matches!(
        path,
        "$fastman92limitAdjuster.asi"
            | "$fastman92limitAdjuster.exp"
            | "$fastman92limitAdjuster.lib"
            | "DllTricks.dll"
            | "MinHook.x86.dll"
            | "data/Paths/gtasa_tracks_config.dat"
            | "data/cheatStrings.dat"
            | "data/gtasa_melee_config.dat"
            | "data/gtasa_radarBlipSpriteFilenames.dat"
            | "data/gtasa_trainTypeCarriages.dat"
            | "data/gtasa_vehicleAudioSettings.cfg"
            | "data/gtasa_weapon_config.dat"
            | "data/model_special_features.dat"
    )
}

fn approved_component(path: &str, include_fastman: bool) -> Option<&'static str> {
    if matches!(
        path,
        "bass.dll"
            | "CLEO.asi"
            | "CrashInfo.ini"
            | "CrashInfo.SA.asi"
            | "CrashList.txt"
            | "libcurl.dll"
            | "modloader.asi"
            | "vorbisFile.dll"
            | "vorbisHooked.dll"
            | "zlib1.dll"
            | "_noDEP.asi"
    ) {
        return Some("Essentials");
    }
    if matches!(
        path,
        "CLEO/CLEO+.cleo"
            | "CLEO/FileSystemOperations.cleo"
            | "CLEO/IniFiles.cleo"
            | "CLEO/IntOperations.cleo"
    ) {
        return Some("CLEO");
    }
    if approved_modloader_file(path) {
        return Some("ModLoader");
    }
    if include_fastman && fastman_file(path) {
        return Some("fastman92");
    }
    None
}

fn approved_modloader_file(path: &str) -> bool {
    const EXACT: &[&str] = &[
        "modloader/.data/CHANGELOG.md",
        "modloader/.data/Command Line Arguments.md",
        "modloader/.data/config.ini.0",
        "modloader/.data/Leia-me.md",
        "modloader/.data/LICENSE",
        "modloader/.data/modloader.ini.0",
        "modloader/.data/plugins.ini.0",
        "modloader/.data/Profiles.md",
        "modloader/.data/Readme.md",
        "modloader/.data/licenses/boost.txt",
        "modloader/.data/licenses/cereal.txt",
        "modloader/.data/licenses/tinympl.txt",
        "modloader/.data/licenses/utf8-cpp.txt",
        "modloader/.data/plugins/gta3/std.asi.dll",
        "modloader/.data/plugins/gta3/std.asi.md",
        "modloader/.data/plugins/gta3/std.bank.dll",
        "modloader/.data/plugins/gta3/std.bank.md",
        "modloader/.data/plugins/gta3/std.data.dll",
        "modloader/.data/plugins/gta3/std.data.md",
        "modloader/.data/plugins/gta3/std.dmaudio.dll",
        "modloader/.data/plugins/gta3/std.dmaudio.md",
        "modloader/.data/plugins/gta3/std.fx.dll",
        "modloader/.data/plugins/gta3/std.fx.md",
        "modloader/.data/plugins/gta3/std.movies.dll",
        "modloader/.data/plugins/gta3/std.movies.md",
        "modloader/.data/plugins/gta3/std.scm.dll",
        "modloader/.data/plugins/gta3/std.scm.md",
        "modloader/.data/plugins/gta3/std.sprites.dll",
        "modloader/.data/plugins/gta3/std.sprites.md",
        "modloader/.data/plugins/gta3/std.stream.dll",
        "modloader/.data/plugins/gta3/std.stream.md",
        "modloader/.data/plugins/gta3/std.text.dll",
        "modloader/.data/plugins/gta3/std.text.md",
        "modloader/.data/plugins/gta3/std.tracks.dll",
        "modloader/.data/plugins/gta3/std.tracks.md",
        "modloader/.data/text/1033/menu.fxt",
        "modloader/.data/text/1046/menu.fxt",
        "modloader/.data/text/2070/menu.fxt",
        "modloader/_ESSENTIALS/FramerateVigilante/Framerate Vigilante.url",
        "modloader/_ESSENTIALS/FramerateVigilante/FramerateVigilante.ini",
        "modloader/_ESSENTIALS/FramerateVigilante/FramerateVigilante.SA.asi",
        "modloader/_ESSENTIALS/RepairGTA/RepairGTA.SA.asi",
        "modloader/_ESSENTIALS/RepairGTA/RepairGTA.url",
        "modloader/_ESSENTIALS/RunDLL32 Fix/RunDLL32 Fix.url",
        "modloader/_ESSENTIALS/RunDLL32 Fix/rundll32exefix.asi",
        "modloader/_ESSENTIALS/SilentPatch/SilentPatch.url",
        "modloader/_ESSENTIALS/SilentPatch/SilentPatchSA.asi",
        "modloader/_ESSENTIALS/SilentPatch/SilentPatchSA.ini",
        "modloader/_ESSENTIALS/Widescreen Fix by ThirteenAG/GTASA.WidescreenFix.asi",
        "modloader/_ESSENTIALS/Widescreen Fix by ThirteenAG/GTASA.WidescreenFix.ini",
        "modloader/_ESSENTIALS/Widescreen Fix by ThirteenAG/Widescreen Fix.url",
        "modloader/_ESSENTIALS/Windowed Mode/III.VC.SA.WindowedMode.asi",
        "modloader/_ESSENTIALS/Windowed Mode/III.VC.SA.WindowedMode.ini",
    ];
    EXACT.contains(&path)
}

fn inspect_pack(archive_path: &str, include_fastman: bool) -> Result<Vec<ArchiveItem>, String> {
    let archive_file =
        File::open(archive_path).map_err(|e| format!("Não foi possível abrir o ZIP: {e}"))?;
    let archive_size = archive_file
        .metadata()
        .map_err(|e| format!("Não foi possível ler o ZIP: {e}"))?
        .len();
    if archive_size > MAX_ARCHIVE_BYTES {
        return Err("O arquivo ZIP é maior que o limite aceito de 128 MiB.".into());
    }
    let mut archive =
        ZipArchive::new(archive_file).map_err(|e| format!("O arquivo não é um ZIP válido: {e}"))?;
    if archive.len() == 0 || archive.len() > MAX_ENTRIES {
        return Err("O ZIP está vazio ou excede o limite de entradas aceito.".into());
    }

    let mut seen = HashSet::new();
    let mut total_uncompressed = 0u64;
    let mut approved = Vec::new();
    for index in 0..archive.len() {
        let file = archive
            .by_index(index)
            .map_err(|e| format!("Não foi possível ler uma entrada do ZIP: {e}"))?;
        let raw_name = file
            .name()
            .map_err(|e| format!("Não foi possível ler o nome da entrada ZIP: {e}"))?;
        let normalized = normalize_archive_name(raw_name.as_ref())?;
        if !seen.insert(normalized.clone()) {
            return Err(format!("O ZIP contém uma entrada repetida: {normalized}"));
        }
        if file
            .unix_mode()
            .is_some_and(|mode| mode & 0o170000 == 0o120000)
        {
            return Err(format!(
                "O ZIP contém um link simbólico, que não será instalado: {normalized}"
            ));
        }
        if file.is_dir() {
            continue;
        }
        let size = file.size();
        if size > MAX_ENTRY_BYTES {
            return Err(format!(
                "A entrada {normalized} excede o limite de tamanho aceito."
            ));
        }
        total_uncompressed = total_uncompressed.saturating_add(size);
        if total_uncompressed > MAX_TOTAL_UNCOMPRESSED {
            return Err("O conteúdo descompactado do ZIP excede 128 MiB.".into());
        }
        if let Some(component) = approved_component(&normalized, include_fastman) {
            approved.push(ArchiveItem {
                index,
                source_path: normalized.clone(),
                target_path: normalized,
                component,
                size,
            });
        }
    }

    for required in [
        "modloader.asi",
        "modloader/.data/Profiles.md",
        "modloader/_ESSENTIALS/SilentPatch/SilentPatchSA.asi",
    ] {
        if !approved.iter().any(|item| item.source_path == required) {
            return Err(format!(
                "Este ZIP não parece ser o Essentials Pack esperado: falta {required}."
            ));
        }
    }
    if include_fastman
        && !approved
            .iter()
            .any(|item| item.source_path == "$fastman92limitAdjuster.asi")
    {
        return Err("A opção fastman92 foi marcada, mas o componente não existe neste ZIP.".into());
    }
    Ok(approved)
}

fn ensure_safe_parent(root: &Path, relative: &Path, create: bool) -> Result<PathBuf, String> {
    let mut current = root.to_path_buf();
    let components: Vec<_> = relative.components().collect();
    if components.is_empty()
        || components
            .iter()
            .any(|part| !matches!(part, Component::Normal(_)))
    {
        return Err("Um destino de instalação não é um caminho relativo seguro.".into());
    }
    for component in components.iter().take(components.len() - 1) {
        current.push(component.as_os_str());
        match fs::symlink_metadata(&current) {
            Ok(metadata) if metadata.file_type().is_symlink() => {
                return Err(format!(
                    "Foi encontrado um link simbólico no destino: {}",
                    current.display()
                ))
            }
            Ok(metadata) if !metadata.is_dir() => {
                return Err(format!(
                    "Um arquivo impede a criação da pasta: {}",
                    current.display()
                ))
            }
            Ok(_) => {}
            Err(error) if error.kind() == std::io::ErrorKind::NotFound && create => {
                fs::create_dir(&current)
                    .map_err(|e| format!("Não foi possível criar {}: {e}", current.display()))?;
            }
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => {}
            Err(error) => {
                return Err(format!(
                    "Não foi possível verificar {}: {error}",
                    current.display()
                ))
            }
        }
    }
    let name = components.last().ok_or("Destino sem nome")?;
    current.push(name.as_os_str());
    Ok(current)
}

fn target_status(root: &Path, relative: &str) -> Result<bool, String> {
    let relative_path = Path::new(relative);
    let destination = ensure_safe_parent(root, relative_path, false)?;
    match fs::symlink_metadata(&destination) {
        Ok(metadata) if metadata.file_type().is_symlink() => Err(format!(
            "O destino é um link simbólico e foi recusado: {relative}"
        )),
        Ok(metadata) if metadata.is_file() => Ok(true),
        Ok(_) => Err(format!(
            "O destino já existe e não é um arquivo regular: {relative}"
        )),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(false),
        Err(error) => Err(format!(
            "Não foi possível verificar o destino {relative}: {error}"
        )),
    }
}

pub fn preview_pack(
    archive_path: &str,
    game_path: &str,
    include_fastman: bool,
) -> Result<PackPreview, String> {
    let root = game_root(game_path)?;
    let items = inspect_pack(archive_path, include_fastman)?;
    let mut fastman_file_count = 0;
    let mut files = Vec::with_capacity(items.len());
    for item in items {
        let will_backup = target_status(&root, &item.target_path)?;
        if item.component == "fastman92" {
            fastman_file_count += 1;
        }
        files.push(FilePreview {
            path: item.target_path,
            component: item.component.into(),
            will_backup,
        });
    }
    Ok(PackPreview {
        files,
        fastman_file_count,
        excluded_executable_files: vec!["gta_sa.exe".into(), "gta_sa.pdb".into()],
    })
}

fn profile_ini_bytes(name: &str) -> Vec<u8> {
    format!(
        "[Profiles.{name}.Config]\r\nParents = $None\r\nExcludeAllMods = true\r\n\r\n[Profiles.{name}.IncludeMods]\r\n_ESSENTIALS\r\n{name}\r\n"
    ).into_bytes()
}

fn prepare_profile_layout(root: &Path, id: &str) -> Result<PathBuf, String> {
    let name = profile_name(id)?;
    let modloader = root.join("modloader");
    if !modloader.is_dir() {
        return Err(
            "O ModLoader não foi instalado corretamente; a pasta modloader não existe.".into(),
        );
    }
    let mods_dir = modloader.join(&name);
    let ini_dir = modloader.join(".profiles");
    let ini_path = ini_dir.join(format!("{name}.ini"));
    for path in [&mods_dir, &ini_dir] {
        if let Ok(metadata) = fs::symlink_metadata(path) {
            if metadata.file_type().is_symlink() {
                return Err(format!(
                    "Foi encontrado um link simbólico no perfil: {}",
                    path.display()
                ));
            }
            if !metadata.is_dir() {
                return Err(format!(
                    "O destino do perfil não é uma pasta: {}",
                    path.display()
                ));
            }
        }
    }
    let expected_ini = profile_ini_bytes(&name);
    if let Ok(metadata) = fs::symlink_metadata(&ini_path) {
        if metadata.file_type().is_symlink() || !metadata.is_file() {
            return Err("O arquivo INI deste perfil existe, mas não é um arquivo regular.".into());
        }
        let existing = fs::read(&ini_path)
            .map_err(|e| format!("Não foi possível ler o INI do perfil: {e}"))?;
        if existing != expected_ini {
            return Err("Já existe um perfil ModLoader diferente com este identificador; nada foi sobrescrito.".into());
        }
    }

    let mut created_dir = false;
    if !mods_dir.exists() {
        fs::create_dir(&mods_dir)
            .map_err(|e| format!("Não foi possível criar a pasta isolada do perfil: {e}"))?;
        created_dir = true;
    }
    if !ini_dir.exists() {
        if let Err(error) = fs::create_dir(&ini_dir) {
            if created_dir {
                let _ = fs::remove_dir(&mods_dir);
            }
            return Err(format!(
                "Não foi possível criar modloader/.profiles: {error}"
            ));
        }
    }
    if !ini_path.exists() {
        let result = (|| -> std::io::Result<()> {
            let mut file = OpenOptions::new()
                .write(true)
                .create_new(true)
                .open(&ini_path)?;
            file.write_all(&expected_ini)?;
            file.sync_all()
        })();
        if let Err(error) = result {
            let _ = fs::remove_file(&ini_path);
            if created_dir {
                let _ = fs::remove_dir(&mods_dir);
            }
            return Err(format!(
                "Não foi possível gravar o perfil do ModLoader: {error}"
            ));
        }
    }
    Ok(mods_dir)
}

fn rollback(records: &[CommitRecord]) {
    for record in records.iter().rev() {
        let _ = fs::remove_file(&record.destination);
        if let Some(backup) = &record.backup {
            let _ = fs::rename(backup, &record.destination);
        }
    }
}

fn install_staged(
    root: &Path,
    stage_root: &Path,
    items: &[ArchiveItem],
) -> Result<(Vec<CommitRecord>, Option<PathBuf>), String> {
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_nanos();
    let backup_dir = root
        .join(".sa-launcher-backups")
        .join(format!("Essentials-{timestamp}"));
    let mut backup_created = false;
    let mut records = Vec::with_capacity(items.len());
    for item in items {
        let relative = Path::new(&item.target_path);
        let destination = match ensure_safe_parent(root, relative, true) {
            Ok(path) => path,
            Err(error) => {
                rollback(&records);
                return Err(error);
            }
        };
        let staged = stage_root.join(relative);
        let has_conflict = match target_status(root, &item.target_path) {
            Ok(conflict) => conflict,
            Err(error) => {
                rollback(&records);
                return Err(error);
            }
        };
        let backup = if has_conflict {
            if !backup_created {
                let backup_root = root.join(".sa-launcher-backups");
                match fs::symlink_metadata(&backup_root) {
                    Ok(metadata) if metadata.file_type().is_symlink() || !metadata.is_dir() => {
                        rollback(&records);
                        return Err(
                            "A pasta de backups existe, mas não é um diretório seguro.".into()
                        );
                    }
                    Ok(_) => {}
                    Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
                        if let Err(error) = fs::create_dir(&backup_root) {
                            rollback(&records);
                            return Err(format!(
                                "Não foi possível criar a pasta de backups: {error}"
                            ));
                        }
                    }
                    Err(error) => {
                        rollback(&records);
                        return Err(format!(
                            "Não foi possível verificar a pasta de backups: {error}"
                        ));
                    }
                }
                if let Err(error) = fs::create_dir(&backup_dir) {
                    rollback(&records);
                    return Err(format!("Não foi possível criar o backup: {error}"));
                }
                backup_created = true;
            }
            let backup_path = backup_dir.join(relative);
            if let Some(parent) = backup_path.parent() {
                if let Err(error) = fs::create_dir_all(parent) {
                    rollback(&records);
                    return Err(format!("Não foi possível preparar o backup: {error}"));
                }
            }
            if let Err(error) = fs::rename(&destination, &backup_path) {
                rollback(&records);
                return Err(format!(
                    "Não foi possível mover o arquivo existente para o backup ({}): {error}",
                    item.target_path
                ));
            }
            Some(backup_path)
        } else {
            None
        };
        if let Err(error) = fs::rename(&staged, &destination) {
            if let Some(backup_path) = &backup {
                let _ = fs::rename(backup_path, &destination);
            }
            rollback(&records);
            return Err(format!(
                "Não foi possível instalar {}: {error}",
                item.target_path
            ));
        }
        records.push(CommitRecord {
            destination,
            backup,
        });
    }
    Ok((
        records,
        if backup_created {
            Some(backup_dir)
        } else {
            None
        },
    ))
}

pub fn install_and_prepare(
    archive_path: &str,
    game_path: &str,
    profile_id: &str,
    include_fastman: bool,
) -> Result<PreparedProfile, String> {
    profile_name(profile_id)?;
    let root = game_root(game_path)?;
    let items = inspect_pack(archive_path, include_fastman)?;
    for item in &items {
        let _ = target_status(&root, &item.target_path)?;
    }

    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_nanos();
    let stage = root.join(format!(".sa-launcher-stage-{timestamp}"));
    fs::create_dir(&stage)
        .map_err(|e| format!("Não foi possível criar a área temporária de instalação: {e}"))?;
    let stage_files = stage.join("files");
    fs::create_dir(&stage_files)
        .map_err(|e| format!("Não foi possível preparar a área temporária: {e}"))?;

    let extraction_result = (|| -> Result<(), String> {
        let input =
            File::open(archive_path).map_err(|e| format!("Não foi possível abrir o ZIP: {e}"))?;
        let mut archive =
            ZipArchive::new(input).map_err(|e| format!("O arquivo não é um ZIP válido: {e}"))?;
        let mut extracted_total = 0u64;
        for item in &items {
            let relative = Path::new(&item.target_path);
            let destination = ensure_safe_parent(&stage_files, relative, true)?;
            let source = archive
                .by_index(item.index)
                .map_err(|e| format!("Não foi possível ler {}: {e}", item.source_path))?;
            let mut output = OpenOptions::new()
                .write(true)
                .create_new(true)
                .open(&destination)
                .map_err(|e| format!("Não foi possível preparar {}: {e}", item.target_path))?;
            let entry_limit =
                MAX_ENTRY_BYTES.min(MAX_TOTAL_UNCOMPRESSED.saturating_sub(extracted_total));
            let mut limited_source = source.take(entry_limit.saturating_add(1));
            let copied = std::io::copy(&mut limited_source, &mut output)
                .map_err(|e| format!("Falha ao extrair {}: {e}", item.source_path))?;
            if copied > entry_limit {
                return Err("O conteúdo realmente descompactado excede o limite de 32 MiB por arquivo ou 128 MiB no total.".into());
            }
            if copied != item.size {
                return Err(format!(
                    "O tamanho de {} não corresponde ao cabeçalho do ZIP.",
                    item.source_path
                ));
            }
            extracted_total = extracted_total.saturating_add(copied);
            output
                .sync_all()
                .map_err(|e| format!("Falha ao validar {}: {e}", item.source_path))?;
        }
        Ok(())
    })();
    if let Err(error) = extraction_result {
        let _ = fs::remove_dir_all(&stage);
        return Err(error);
    }

    let (records, backup_path) = match install_staged(&root, &stage_files, &items) {
        Ok(result) => result,
        Err(error) => {
            let _ = fs::remove_dir_all(&stage);
            return Err(error);
        }
    };
    let mods_dir = match prepare_profile_layout(&root, profile_id) {
        Ok(result) => result,
        Err(error) => {
            rollback(&records);
            let _ = fs::remove_dir_all(&stage);
            return Err(error);
        }
    };
    let _ = fs::remove_dir_all(&stage);
    Ok(PreparedProfile {
        mods_path: mods_dir.to_string_lossy().into_owned(),
        backup_path: backup_path.map(|path| path.to_string_lossy().into_owned()),
    })
}

fn copy_profile_tree(source: &Path, destination: &Path, total: &mut u64) -> Result<(), String> {
    fs::create_dir(destination)
        .map_err(|e| format!("Não foi possível criar a cópia do perfil: {e}"))?;
    for entry in
        fs::read_dir(source).map_err(|e| format!("Não foi possível ler a pasta de mods: {e}"))?
    {
        let entry = entry.map_err(|e| format!("Não foi possível ler um arquivo de mods: {e}"))?;
        let metadata = fs::symlink_metadata(entry.path())
            .map_err(|e| format!("Não foi possível verificar um arquivo de mods: {e}"))?;
        if metadata.file_type().is_symlink() {
            return Err("A cópia foi cancelada: o perfil contém um link simbólico.".into());
        }
        let target = destination.join(entry.file_name());
        if metadata.is_dir() {
            copy_profile_tree(&entry.path(), &target, total)?;
        } else if metadata.is_file() {
            *total = total.saturating_add(metadata.len());
            if *total > 512 * 1024 * 1024 {
                return Err("A pasta de mods excede o limite de 512 MiB para duplicação.".into());
            }
            fs::copy(entry.path(), target)
                .map_err(|e| format!("Não foi possível copiar um arquivo de mods: {e}"))?;
        } else {
            return Err(
                "A cópia foi cancelada: o perfil contém um tipo de arquivo não suportado.".into(),
            );
        }
    }
    Ok(())
}

fn require_real_directory(path: &Path, label: &str) -> Result<(), String> {
    let metadata = fs::symlink_metadata(path)
        .map_err(|e| format!("Não foi possível verificar {label}: {e}"))?;
    if metadata.file_type().is_symlink() || !metadata.is_dir() {
        return Err(format!("{label} não é um diretório seguro."));
    }
    Ok(())
}

fn require_absent(path: &Path, label: &str) -> Result<(), String> {
    match fs::symlink_metadata(path) {
        Ok(_) => Err(format!("{label} já existe; nenhum arquivo foi alterado.")),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(error) => Err(format!("Não foi possível verificar {label}: {error}")),
    }
}

pub fn duplicate_profile(
    game_path: &str,
    source_id: &str,
    target_id: &str,
) -> Result<String, String> {
    let root = game_root(game_path)?;
    let source_name = profile_name(source_id)?;
    let target_name = profile_name(target_id)?;
    if source_name == target_name {
        return Err("A origem e o destino da duplicação precisam ser diferentes.".into());
    }
    let modloader = root.join("modloader");
    let source = modloader.join(&source_name);
    let destination = modloader.join(&target_name);
    require_real_directory(&modloader, "A pasta modloader")?;
    require_real_directory(&source, "A pasta de mods do perfil original")?;
    require_absent(&destination, "A pasta de destino da cópia")?;
    let ini_dir = modloader.join(".profiles");
    require_real_directory(&ini_dir, "O diretório .profiles do ModLoader")?;
    let ini_path = ini_dir.join(format!("{target_name}.ini"));
    require_absent(&ini_path, "O INI de destino")?;

    let mut total = 0;
    if let Err(error) = copy_profile_tree(&source, &destination, &mut total) {
        let _ = fs::remove_dir_all(&destination);
        return Err(error);
    }
    let result = (|| -> std::io::Result<()> {
        let mut file = OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&ini_path)?;
        file.write_all(&profile_ini_bytes(&target_name))?;
        file.sync_all()
    })();
    if let Err(error) = result {
        let _ = fs::remove_file(&ini_path);
        let _ = fs::remove_dir_all(&destination);
        return Err(format!(
            "Não foi possível gravar o perfil ModLoader duplicado: {error}"
        ));
    }
    Ok(destination.to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_traversal_and_windows_paths() {
        for value in [
            "../escape",
            "a/../../b",
            "/absolute",
            "C:/game",
            "a\\..\\b",
            "a//b",
        ] {
            assert!(normalize_archive_name(value).is_err(), "accepted {value}");
        }
        assert_eq!(
            normalize_archive_name("modloader/Profiles.md").unwrap(),
            "modloader/Profiles.md"
        );
    }

    #[test]
    fn never_approves_game_executable_or_pdb() {
        assert_eq!(approved_component("gta_sa.exe", true), None);
        assert_eq!(approved_component("gta_sa.pdb", true), None);
        assert_eq!(
            approved_component("modloader.asi", false),
            Some("Essentials")
        );
        assert_eq!(
            approved_component("$fastman92limitAdjuster.asi", false),
            None
        );
        assert_eq!(
            approved_component("$fastman92limitAdjuster.asi", true),
            Some("fastman92")
        );
        assert_eq!(
            approved_component("data/cheatStrings.dat", true),
            Some("fastman92")
        );
        assert_eq!(approved_component("data/unlisted.dat", true), None);
    }

    #[test]
    fn profile_ids_are_confined_to_safe_modloader_names() {
        assert_eq!(profile_name("c46f-12").unwrap(), "SA_LAUNCHER_C46F_12");
        assert!(profile_name("../escape").is_err());
        assert!(profile_name("").is_err());
    }

    #[test]
    fn generated_modloader_profile_isolated_to_essentials_and_own_folder() {
        let text = String::from_utf8(profile_ini_bytes("SA_LAUNCHER_TEST")).unwrap();
        assert!(text.contains("ExcludeAllMods = true"));
        assert!(text.contains("_ESSENTIALS\r\nSA_LAUNCHER_TEST"));
    }
}
