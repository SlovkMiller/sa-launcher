import { ArrowDownRight, ArrowRight, CheckCircle2, ChevronRight, CircleHelp, FolderOpen, Gamepad2, Layers3, Play, Settings2 } from 'lucide-react';
import type { AppState, InstallationCheck, Translate } from '../types';

interface Props {
  state: AppState; check: InstallationCheck | null; launching: boolean; error: string;
  t: Translate; onPlay: () => void; onOpenFolder: () => void; onNavigate: (page: 'profiles' | 'installation' | 'settings') => void;
}
export default function HomePage({ state, check, launching, error, t, onPlay, onOpenFolder, onNavigate }: Props) {
  const profile = state.profiles.find((p) => p.id === state.selectedProfileId) ?? state.profiles[0];
  const last = state.profiles.find((p) => p.id === state.lastProfileId);
  const valid = check?.valid ?? false;
  return <div className="home-page page-enter">
    <section className="hero-card">
      <div className="hero-art" />
      <div className="hero-grain" />
      <div className="hero-copy">
        <div className="hero-label"><span className="label-line" />ROCKSTAR CLASSICS <span className="label-separator">/</span> 2004</div>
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
        {error && <div className="home-error">{error}</div>}
      </div>
      <div className="hero-edition">SAN ANDREAS <span>·</span> LOS SANTOS</div>
      <div className="hero-index">01 <span>/</span> 01</div>
    </section>

    <div className="section-heading"><div><span className="eyebrow">{t('quickAccess')}</span><p>{t('launchDescription')}</p></div><div className="heading-rule" /></div>
    <section className="quick-grid">
      <article className="quick-card profile-card">
        <div className="card-topline"><div className="card-icon purple"><Layers3 size={17} /></div><span className="eyebrow">{t('activeProfile')}</span><button className="card-arrow" onClick={() => onNavigate('profiles')} aria-label={t('profiles')}><ArrowDownRight size={16} /></button></div>
        <div className="quick-main"><h3>{profile.name}</h3><p>{profile.description || t('vanillaDesc')}</p></div>
        <button className="text-link" onClick={() => onNavigate('profiles')}>{t('changeProfile')}<ArrowRight size={14} /></button>
      </article>
      <article className="quick-card install-card">
        <div className="card-topline"><div className={`card-icon ${valid ? 'green' : 'amber'}`}>{valid ? <CheckCircle2 size={17} /> : <Settings2 size={17} />}</div><span className="eyebrow">{t('installStatus')}</span><button className="card-arrow" onClick={() => onNavigate('installation')} aria-label={t('installation')}><ArrowDownRight size={16} /></button></div>
        <div className="quick-main"><h3>{valid ? t('detected') : t('notDetected')}</h3><p className="path-preview" title={state.installationPath ?? undefined}>{state.installationPath || t('setupNow')}</p></div>
        <button className="text-link" onClick={() => onNavigate('installation')}>{valid ? t('checkAgain') : t('setupNow')}<ArrowRight size={14} /></button>
      </article>
      <article className="quick-card last-card">
        <div className="card-topline"><div className="card-icon muted-icon"><Gamepad2 size={17} /></div><span className="eyebrow">{t('lastPlayed')}</span><span className="card-arrow static"><ArrowDownRight size={16} /></span></div>
        <div className="quick-main"><h3>{last?.name ?? t('neverPlayed')}</h3><p>{last ? (last.description || t('vanillaDesc')) : t('launchDescription')}</p></div>
        <button className="text-link" onClick={() => onNavigate('settings')}>{t('settings')}<ArrowRight size={14} /></button>
      </article>
    </section>
    <div className="home-footer"><span><span className="status-dot" />{t('ready')}</span><span>SA LAUNCHER <i>•</i> GTA: SAN ANDREAS</span></div>
  </div>;
}
