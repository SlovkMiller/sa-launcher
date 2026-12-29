import { invoke } from '@tauri-apps/api/core';
import type { AppState, InstallationCheck } from '../types';

export const loadState = () => invoke<AppState>('load_state');
export const persistState = (state: AppState) => invoke<AppState>('save_state', { state });
export const validateInstallation = (path: string | null) =>
  invoke<InstallationCheck>('validate_installation', { path });
export const launchGame = (path: string, argumentsText: string) =>
  invoke<void>('launch_game', { path, arguments: argumentsText });

export const detectInstallation = () => invoke<InstallationCheck>('detect_installation');
export const listInstalledMods = (gamePath: string | null) => invoke<import('../types').InstalledMod[]>('list_installed_mods', { gamePath });
