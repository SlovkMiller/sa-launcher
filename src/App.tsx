import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { openPath } from '@tauri-apps/plugin-opener';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { check as checkForUpdate, type Update } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
import { AlertTriangle, Check, X } from 'lucide-react';
import AppShell from './components/AppShell';
import { ConfirmDialog } from './components/Dialogs';
import HomePage from './pages/HomePage';
import ProfilesPage from './pages/ProfilesPage';
import InstallationPage from './pages/InstallationPage';
import SettingsPage from './pages/SettingsPage';
import ExplorePage from './pages/ExplorePage';
import LibraryPage from './pages/LibraryPage';
import ModpacksPage from './pages/ModpacksPage';
import NewsPage from './pages/NewsPage';
import AboutPage from './pages/AboutPage';
import { detectInstallation, duplicateModProfile, launchGame, loadState, persistState, prepareModProfile, validateInstallation } from './services/launcher';
import { translate } from './services/i18n';
import type { AppState, InstallationCheck, PageId, Profile, ProfileSaveOptions } from './types';

const defaults: AppState = {
  installationPath: null,
  profiles: [{ id: 'vanilla-default', name: 'Vanilla', description: 'A experiência original de San Andreas.', icon: 'layers', createdAt: new Date().toISOString(), modsPath: null, type: 'vanilla', essentialsInstalled: false }],
  selectedProfileId: 'vanilla-default',
  lastProfileId: null,
  settings: { minimizeOnLaunch: false, launchArgs: '', language: 'pt-BR' },
};

type Notice = { id: number; text: string; kind: 'success' | 'error' };

export default function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [page, setPage] = useState<PageId>('home');
  const [check, setCheck] = useState<InstallationCheck | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [launchError, setLaunchError] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [availableUpdate, setAvailableUpdate] = useState<Update | null>(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [installingUpdate, setInstallingUpdate] = useState(false);
  const [updateProgress, setUpdateProgress] = useState('');
  const updateCheckInProgress = useRef(false);
  const t = useCallback((key: string) => translate(state?.settings.language ?? 'pt-BR', key), [state?.settings.language]);
  const showNotice = useCallback((text: string, kind: Notice['kind'] = 'success') => {
    setNotice({ id: Date.now(), text, kind });
  }, []);
  const runUpdateCheck = useCallback(async (manual: boolean) => {
    if (updateCheckInProgress.current) return;
    updateCheckInProgress.current = true;
    setCheckingUpdates(true);
    try {
      const update = await checkForUpdate();
      if (update) setAvailableUpdate(update);
      else if (manual) showNotice(t('upToDate'));
    } catch (error) {
      console.warn('Não foi possível verificar atualizações:', error);
      if (manual) showNotice(`${t('updateCheckFailed')} ${String(error)}`, 'error');
    } finally {
      updateCheckInProgress.current = false;
      setCheckingUpdates(false);
    }
  }, [showNotice, t]);

  const refresh = useCallback(async () => {
    setLoading(true); setLoadError('');
    try {
      const loaded = await loadState();
      const withProfileDates = {
        ...loaded,
        profiles: loaded.profiles.map((profile) => profile.createdAt ? profile : { ...profile, createdAt: new Date().toISOString() }),
      };
      setState(withProfileDates);
      if (loaded.installationPath) {
        try { setCheck(await validateInstallation(loaded.installationPath)); }
        catch { setCheck({ valid: false, path: loaded.installationPath, executablePath: null, message: 'Não foi possível verificar a pasta.' }); }
      } else {
        try { const detected = await detectInstallation(); setCheck(detected); if (detected.valid && detected.path) setState({ ...withProfileDates, installationPath: detected.path }); }
        catch { setCheck({ valid: false, path: null, executablePath: null, message: 'Selecione manualmente a pasta do jogo.' }); }
      }
    } catch (error) {
      setLoadError(String(error));
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (!state) return;
    void runUpdateCheck(false);
    const timer = window.setInterval(() => void runUpdateCheck(false), 30 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [state !== null, runUpdateCheck]);
  useEffect(() => {
    if (!state) return;
    const timer = window.setTimeout(() => {
      void persistState(state).catch((error) => showNotice(`${t('saveFailed')} ${String(error)}`, 'error'));
    }, 280);
    return () => window.clearTimeout(timer);
  }, [state, t]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const activeProfile = useMemo(() => state?.profiles.find((item) => item.id === state.selectedProfileId) ?? state?.profiles[0] ?? defaults.profiles[0], [state]);

  const updateSettings = (partial: Partial<AppState['settings']>) => {
    setState((previous) => previous ? ({ ...previous, settings: { ...previous.settings, ...partial } }) : previous);
  };
  const selectProfile = (id: string) => setState((previous) => previous ? ({ ...previous, selectedProfileId: id }) : previous);
  const createProfile = async (data: Omit<Profile, 'id' | 'createdAt'>, setup?: ProfileSaveOptions) => {
    if (!state) throw new Error(t('storageError'));
    const id = crypto.randomUUID();
    let prepared: { modsPath: string; backupPath: string | null } | null = null;
    if (setup) {
      if (!state.installationPath) throw new Error(t('chooseInstallFirst'));
      prepared = await prepareModProfile(setup.archivePath, state.installationPath, id);
    }
    const item: Profile = {
      ...data,
      id,
      createdAt: new Date().toISOString(),
      modsPath: prepared?.modsPath ?? data.modsPath,
      essentialsInstalled: prepared ? true : data.essentialsInstalled,
    };
    setState((previous) => previous ? ({ ...previous, profiles: [...previous.profiles, item] }) : previous);
    showNotice(prepared?.backupPath ? `${t('profileReady')} ${t('backupAt')} ${prepared.backupPath}` : t('profileReady'));
  };
  const editProfile = async (id: string, data: Omit<Profile, 'id' | 'createdAt'>, setup?: ProfileSaveOptions) => {
    if (!state) throw new Error(t('storageError'));
    let prepared: { modsPath: string; backupPath: string | null } | null = null;
    if (setup) {
      if (!state.installationPath) throw new Error(t('chooseInstallFirst'));
      prepared = await prepareModProfile(setup.archivePath, state.installationPath, id);
    }
    const updated = { ...data, ...(prepared ? { modsPath: prepared.modsPath, essentialsInstalled: true } : {}) };
    setState((previous) => previous ? ({ ...previous, profiles: previous.profiles.map((item) => item.id === id ? { ...item, ...updated } : item) }) : previous);
    showNotice(prepared?.backupPath ? `${t('profileReady')} ${t('backupAt')} ${prepared.backupPath}` : t('saved'));
  };
  const duplicateProfile = async (id: string) => {
    const original = state?.profiles.find((item) => item.id === id);
    if (!original || !state) return;
    const idCopy = crypto.randomUUID();
    try {
      let modsPath = original.modsPath;
      if (original.type === 'mods') {
        if (!state.installationPath) throw new Error(t('chooseInstallFirst'));
        modsPath = await duplicateModProfile(state.installationPath, original.id, idCopy);
      }
      const copy: Profile = { ...original, id: idCopy, name: `${original.name} (cópia)`, createdAt: new Date().toISOString(), modsPath };
      setState((previous) => previous ? ({ ...previous, profiles: [...previous.profiles, copy] }) : previous);
      showNotice(t('saved'));
    } catch (error) {
      showNotice(`${t('launchFailed')} ${String(error)}`, 'error');
    }
  };
  const deleteProfile = (id: string) => {
    if (!state || state.profiles.length <= 1) return;
    const profiles = state.profiles.filter((item) => item.id !== id);
    const replacement = profiles[0].id;
    setState({ ...state, profiles, selectedProfileId: state.selectedProfileId === id ? replacement : state.selectedProfileId, lastProfileId: state.lastProfileId === id ? null : state.lastProfileId });
    showNotice(t('saved'));
  };
  const chooseInstall = (path: string | null) => {
    if (!state) return;
    setState({ ...state, installationPath: path });
    setLaunchError('');
  };
  const handleInstallCheck = (nextCheck: InstallationCheck) => {
    setCheck(nextCheck);
    if (nextCheck.valid && nextCheck.path && state) {
      setState((previous) => previous ? ({ ...previous, installationPath: nextCheck.path }) : previous);
    }
  };
  const handleOpenFolder = async () => {
    if (!state?.installationPath) { setPage('installation'); return; }
    try { await openPath(state.installationPath); }
    catch (error) { showNotice(`${t('openFolderFailed')} ${String(error)}`, 'error'); }
  };
  const handlePlay = async (profileId?: string) => {
    setLaunchError('');
    if (!state?.installationPath) { setLaunchError(t('chooseInstallFirst')); setPage('installation'); return; }
    const profileToLaunch = state.profiles.find((item) => item.id === profileId) ?? activeProfile;
    let status = check;
    try { status = await validateInstallation(state.installationPath); setCheck(status); }
    catch (error) { setLaunchError(String(error)); return; }
    if (!status?.valid) { setLaunchError(t('invalidInstallToast')); setPage('installation'); return; }
    setStarting(true);
    try {
      await launchGame(status.path ?? state.installationPath, state.settings.launchArgs, profileToLaunch.type ?? 'vanilla', profileToLaunch.id);
      setState((previous) => previous ? ({ ...previous, selectedProfileId: profileToLaunch.id, lastProfileId: profileToLaunch.id }) : previous);
      showNotice(t('launchSuccess'));
      if (state.settings.minimizeOnLaunch) await getCurrentWindow().minimize();
    } catch (error) { setLaunchError(String(error)); showNotice(`${t('launchFailed')} ${String(error)}`, 'error'); }
    finally { setStarting(false); }
  };
  const resetSettings = () => {
    updateSettings({ ...defaults.settings });
    setResetConfirm(false);
    showNotice(t('saved'));
  };
  const installAvailableUpdate = async () => {
    if (!availableUpdate || installingUpdate) return;
    setInstallingUpdate(true);
    setUpdateProgress(t('downloadingUpdate'));
    try {
      await availableUpdate.downloadAndInstall((event) => {
        if (event.event === 'Progress') setUpdateProgress(t('downloadingUpdate'));
        if (event.event === 'Finished') setUpdateProgress(t('installingUpdate'));
      });
      setUpdateProgress(t('restartingUpdate'));
      await relaunch();
    } catch (error) {
      setInstallingUpdate(false);
      setAvailableUpdate(null);
      showNotice(`${t('updateFailed')} ${String(error)}`, 'error');
    }
  };

  if (loading) return <div className="loading-screen"><div className="loading-brand"><span className="brand-mark"><span className="spinner" /></span><div><strong>SA <span>Launcher</span></strong><small>{t('loading')}</small></div></div><div className="loading-line"><span /></div></div>;
  if (loadError || !state) return <div className="fatal-screen"><div className="fatal-card"><div className="fatal-icon"><AlertTriangle size={22} /></div><span className="eyebrow">SA LAUNCHER / LOCAL DATA</span><h1>{t('storageError')}</h1><p>{loadError}</p><button className="button button-primary" onClick={() => void refresh()}>{t('retry')}</button></div></div>;

  return <>
    <AppShell page={page} onNavigate={setPage} profile={activeProfile} profiles={state.profiles} onSelectProfile={selectProfile} installationValid={check?.valid ?? false} t={t}>
      {page === 'home' && <HomePage state={state} check={check} updateAvailable={availableUpdate !== null} updateVersion={availableUpdate?.version ?? null} launching={starting} error={launchError} t={t} onPlay={() => void handlePlay()} onOpenFolder={() => void handleOpenFolder()} onNavigate={setPage} />}
      {page === 'explore' && <ExplorePage t={t} />}
      {page === 'library' && <LibraryPage state={state} t={t} />}
      {page === 'modpacks' && <ModpacksPage t={t} />}
      {page === 'profiles' && <ProfilesPage state={state} t={t} onSelect={selectProfile} onPlay={(id) => void handlePlay(id)} onCreate={createProfile} onEdit={editProfile} onDuplicate={(id) => void duplicateProfile(id)} onDelete={deleteProfile} />}
      {page === 'installation' && <InstallationPage state={state} check={check} t={t} onSetPath={chooseInstall} onCheck={handleInstallCheck} />}
      {page === 'settings' && <SettingsPage state={state} t={t} onSettings={updateSettings} onConfirmReset={() => setResetConfirm(true)} onCheckUpdates={() => void runUpdateCheck(true)} checkingUpdates={checkingUpdates} />}
      {page === 'news' && <NewsPage t={t} />}
      {page === 'about' && <AboutPage t={t} />}
    </AppShell>
    {notice && <div className={`toast toast-${notice.kind}`} role="status"><span className="toast-icon">{notice.kind === 'success' ? <Check size={15} /> : <AlertTriangle size={15} />}</span><span>{notice.text}</span><button onClick={() => setNotice(null)} aria-label={t('close')}><X size={15} /></button></div>}
    {resetConfirm && <ConfirmDialog title={t('resetConfirm')} description={t('resetDescription')} confirmText={t('confirm')} onCancel={() => setResetConfirm(false)} onConfirm={resetSettings} t={t} />}
    {availableUpdate && <ConfirmDialog title={installingUpdate ? t('updateInstalling') : t('updateAvailable')} description={installingUpdate ? updateProgress : `${t('updateVersion')} ${availableUpdate.version}${availableUpdate.body ? `\n\n${availableUpdate.body}` : ''}`} confirmText={installingUpdate ? updateProgress : t('installUpdate')} onCancel={() => { if (!installingUpdate) setAvailableUpdate(null); }} onConfirm={() => void installAvailableUpdate()} t={t} />}
  </>;
}
