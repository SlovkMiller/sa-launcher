import { invoke } from '@tauri-apps/api/core';
import type { AppState, EssentialsPackPreview, InstallationCheck, ProfileType } from '../types';

export const loadState = () => invoke<AppState>('load_state');
export const persistState = (state: AppState) => invoke<AppState>('save_state', { state });
export const validateInstallation = (path: string | null) =>
  invoke<InstallationCheck>('validate_installation', { path });
export const launchGame = (path: string, argumentsText: string, profileType: ProfileType, profileId: string) =>
  invoke<void>('launch_game', { path, arguments: argumentsText, profileType, profileId });

export const detectInstallation = () => invoke<InstallationCheck>('detect_installation');
export const listInstalledMods = (gamePath: string | null) => invoke<import('../types').InstalledMod[]>('list_installed_mods', { gamePath });
export const previewEssentialsPack = (archivePath: string, gamePath: string) =>
  invoke<EssentialsPackPreview>('preview_essentials_pack', { archivePath, gamePath, includeFastman: false });
export const prepareModProfile = (archivePath: string, gamePath: string, profileId: string) =>
  invoke<{ modsPath: string; backupPath: string | null }>('prepare_mod_profile', { archivePath, gamePath, profileId, includeFastman: false });
export const duplicateModProfile = (gamePath: string, sourceProfileId: string, targetProfileId: string) =>
  invoke<string>('duplicate_mod_profile', { gamePath, sourceProfileId, targetProfileId });
