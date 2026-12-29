import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronRight, CircleHelp, FolderOpen, Gamepad2, Layers3, Leaf, PackageCheck, Play, Settings2, Sparkles, Wrench } from 'lucide-react';
import type { AppState, InstallationCheck, InstalledMod, PageId, Translate } from '../types';
import { listInstalledMods } from '../services/launcher';

interface Props {
  state: AppState;
  check: InstallationCheck | null;
  updateAvailable: boolean;
  updateVersion: string | null;
  launching: boolean;
  error: string;
  t: Translate;
  onPlay: () => void;
  onOpenFolder: () => void;
  onNavigate: (page: PageId) => void;
}

export default function HomePage({ state, check, updateAvailable, updateVersion, launching, error, t, onPlay, onOpenFolder, onNavigate }: Props) {
  const profile = state.profiles.find((item) => item.id === state.selectedProfileId) ?? state.profiles[0];
  const last = state.profiles.find((item) => item.id === state.lastProfileId);
  const valid = check?.valid ?? false;
  const [mods, setMods] = useState<InstalledMod[]>([]);
  const [modsLoading, setModsLoading] = useState(false);
  const [modsError, setModsError] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!state.installationPath) {
      setMods([]);
      setModsError('');
      setModsLoading(false);
      return;
    }
    setModsLoading(true);
    setModsError('');
    void listInstalledMods(state.installationPath)
      .then((result) => { if (!cancelled) setMods(result); })
      .catch((reason) => { if (!cancelled) setModsError(String(reason)); })
      .finally(() => { if (!cancelled) setModsLoading(false); });
    return () => { cancelled = true; };
  }, [state.installationPath]);

  return <div className="home-page page-enter">
    <section className="hero-card home-hero">
      <div className="hero-art" />
      <div className="hero-grain" />
      <div className="hero-copy">
        <div className="hero-label"><span className="label-line" />SAN ANDREAS <span className="label-separator">/</span> 1992</div>
        <h2>Grand Theft<br /><em>Auto:</em> San Andreas</h2>
        <p>{t('gameDescription')}</p>
        <div className="hero-actions">
          <button className="button button-play" onClick={onPlay} disabled={launching}>
            <span className="play-icon">{launching ? <span className="spinner" /> : <Play size={17} fill="currentColor" />}</span>
            <span>{launching ? t('playing') : t('play')}</span><ArrowRight size={17} className="play-arrow" />
          </button>
          <button className="button button-glass" onClick={onOpenFolder} disabled={!state.installationPath}><FolderOpen size={16} />{t('openFolder')}</button>
        </div>
        {!valid && <button className="setup-callout" onClick={() => onNavigate('installation')}><CircleHelp size={14} /><span>{state.installationPath ? t('invalidInstallToast') : t('installRequired')}</span><ChevronRight size={14} /></button>}
        {error && <div className="home-error" role="alert">{error}</div>}
      </div>
      <div className="hero-edition">LOS SANTOS <span>·</span> SAN ANDREAS</div>
      <div className="hero-index">SA <span>/</span> GTA SAN ANDREAS</div>
      <div className="art-disclosure">{t('artDisclosure')}</div>
      <div className="hero-profile-chip"><span className={`hero-profile-glyph ${profile.type === 'mods' ? 'modded' : ''}`}>{profile.type === 'mods' ? <Sparkles size={15} /> : <Leaf size={15} />}</span><span><small>{t('activeProfile')}</small><strong>{profile.name}</strong></span><span className={`profile-mode-badge ${profile.type === 'mods' ? 'modded' : ''}`}>{profile.type === 'mods' ? t('moddedProfile') : 'Vanilla'}</span></div>
    </section>

    <section className="home-status-grid" aria-label={t('quickAccess')}>
      <button className={`home-status-card ${valid ? 'good' : 'warn'}`} onClick={() => onNavigate('installation')}>
        <span className="home-status-icon">{valid ? <CheckCircle2 size={18} /> : <Settings2 size={18} />}</span>
        <span className="home-status-copy"><small>{t('installStatus')}</small><strong>{valid ? t('detected') : t('notDetected')}</strong><em title={state.installationPath ?? undefined}>{valid ? (check?.executablePath?.split(/[\\/]/).pop() ?? t('validInstall')) : t('setupNow')}</em></span>
        <ChevronRight size={16} className="home-status-arrow" />
      </button>
      <button className="home-status-card" onClick={() => onNavigate('profiles')}>
        <span className="home-status-icon violet"><Layers3 size={18} /></span>
        <span className="home-status-copy"><small>{t('profiles')}</small><strong>{state.profiles.length.toString().padStart(2, '0')} {t('profileCount')}</strong><em>{t('changeProfile')}</em></span>
        <ChevronRight size={16} className="home-status-arrow" />
      </button>
      <button className="home-status-card" onClick={() => onNavigate('library')} title={t('openLibrary')}>
        <span className="home-status-icon blue"><Wrench size={18} /></span>
        <span className="home-status-copy"><small>{t('modsInstalled')}</small><strong>{modsLoading ? '…' : modsError ? '—' : mods.length.toString().padStart(2, '0')}</strong><em>{modsError ? t('couldNotScanMods') : modsLoading ? t('scanningMods') : t('openLibrary')}</em></span>
        <ChevronRight size={16} className="home-status-arrow" />
      </button>
      <button className="home-status-card" onClick={() => onNavigate('news')}>
        <span className={`home-status-icon ${updateAvailable ? 'amber' : 'violet'}`}><PackageCheck size={18} /></span>
        <span className="home-status-copy"><small>{t('launcherUpdates')}</small><strong>{updateAvailable ? `${t('updateAvailable')} ${updateVersion ?? ''}`.trim() : t('officialReleaseFeed')}</strong><em>{t('seeOfficialReleases')}</em></span>
        <ChevronRight size={16} className="home-status-arrow" />
      </button>
    </section>

    <div className="home-lower-grid">
      <section className="home-panel recent-panel">
        <div className="home-panel-heading"><div><span className="eyebrow">{t('recentSession')}</span><h3>{last ? last.name : t('readyToStart')}</h3></div><span className="recent-profile-icon"><Gamepad2 size={18} /></span></div>
        <p>{last ? (last.description || (last.type === 'mods' ? t('moddedDesc') : t('vanillaDesc'))) : t('noRecentSession')}</p>
        <div className="home-panel-footer"><span className={`panel-state-dot ${valid ? 'on' : ''}`} />{valid ? t('validInstall') : t('setupNow')}<button onClick={() => onNavigate('profiles')}>{t('profiles')}<ArrowRight size={14} /></button></div>
      </section>
      <section className="home-panel shortcuts-panel">
        <div className="home-panel-heading"><div><span className="eyebrow">{t('quickAccess')}</span><h3>{t('manageGame')}</h3></div><span className="recent-profile-icon violet"><Settings2 size={18} /></span></div>
        <div className="home-shortcuts">
          <button onClick={() => onNavigate('profiles')}><Layers3 size={15} /><span>{t('profiles')}</span><ChevronRight size={14} /></button>
          <button onClick={() => onNavigate('library')}><Wrench size={15} /><span>{t('libraryPage')}</span><ChevronRight size={14} /></button>
          <button onClick={() => onNavigate('installation')}><FolderOpen size={15} /><span>{t('installation')}</span><ChevronRight size={14} /></button>
        </div>
      </section>
    </div>
    <div className="home-footer"><span><span className={`status-dot ${valid ? '' : 'status-dot-warn'}`} />{valid ? t('validInstall') : t('notDetected')}</span><span>SA LAUNCHER <i>•</i> GTA: SAN ANDREAS</span></div>
  </div>;
}
