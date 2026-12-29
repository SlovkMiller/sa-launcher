export type PageId = 'home' | 'explore' | 'library' | 'profiles' | 'modpacks' | 'installation' | 'settings';
export type Language = 'pt-BR' | 'en';
export type ProfileType = 'vanilla' | 'mods';

export interface Profile {
  id: string;
  name: string;
  description: string;
  icon: string;
  createdAt: string;
  modsPath: string | null;
  type: ProfileType;
  essentialsInstalled: boolean;
}

export interface EssentialsFilePreview {
  path: string;
  component: string;
  willBackup: boolean;
}

export interface EssentialsPackPreview {
  files: EssentialsFilePreview[];
  fastmanFileCount: number;
  excludedExecutableFiles: string[];
}

export interface ProfileSaveOptions {
  archivePath: string;
  includeFastman: boolean;
}

export interface Settings {
  minimizeOnLaunch: boolean;
  launchArgs: string;
  language: Language;
}

export interface AppState {
  installationPath: string | null;
  profiles: Profile[];
  selectedProfileId: string;
  lastProfileId: string | null;
  settings: Settings;
}

export interface InstallationCheck {
  valid: boolean;
  path: string | null;
  executablePath: string | null;
  message: string;
}

export type Translate = (key: string) => string;

export interface InstalledMod { name: string; path: string; kind: string; source: string; }
