import { useState } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { Gamepad2, Home, Layers3, Settings2, FolderCog, Minus, Square, X, ChevronDown, Compass, Library, PackageOpen, Check, Newspaper, Info } from 'lucide-react';
import packageInfo from '../../package.json';
import type { PageId, Profile, Translate } from '../types';

interface Props {
  page: PageId;
  onNavigate: (page: PageId) => void;
  profile: Profile;
  profiles: Profile[];
  onSelectProfile: (id: string) => void;
  installationValid: boolean;
  t: Translate;
  children: React.ReactNode;
}

const navGroups: { label: string; items: { id: PageId; icon: typeof Home }[] }[] = [
  { label: 'navPrimary', items: [{ id: 'home', icon: Home }, { id: 'explore', icon: Compass }, { id: 'library', icon: Library }] },
  { label: 'navManage', items: [{ id: 'profiles', icon: Layers3 }, { id: 'modpacks', icon: PackageOpen }, { id: 'installation', icon: FolderCog }] },
  { label: 'navOther', items: [{ id: 'news', icon: Newspaper }, { id: 'settings', icon: Settings2 }, { id: 'about', icon: Info }] },
];

export default function AppShell({ page, onNavigate, profile, profiles, onSelectProfile, installationValid, t, children }: Props) {
  const [profileMenu, setProfileMenu] = useState(false);
  const title = t(page);
  const win = getCurrentWindow();
  return <div className="app-frame">
    <aside className="sidebar">
      <div className="brand" data-tauri-drag-region>
        <div className="brand-mark"><Gamepad2 size={21} strokeWidth={2.15} /></div>
        <div className="brand-copy"><strong>SA <span>Launcher</span></strong><small>FOR SAN ANDREAS</small></div>
      </div>
      <nav className="side-nav" aria-label="Navegação principal">
        {navGroups.map((group) => <div className="nav-group" key={group.label}><div className="nav-caption">{t(group.label)}</div>{group.items.map(({ id, icon: Icon }) => <button key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => onNavigate(id)}>
          <Icon size={18} strokeWidth={1.8} /><span>{t(id)}</span>{page === id && <span className="nav-current" />}
        </button>)}</div>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-status" title={installationValid ? t('validInstall') : t('notDetected')}><span className={`status-dot ${installationValid ? '' : 'status-dot-warn'}`} /><span>{installationValid ? t('validInstall') : t('notDetected')}</span></div>
        <div className="version-label">{t('appName')} · v{packageInfo.version}</div>
      </div>
    </aside>
    <section className="main-shell">
      <header className="topbar" data-tauri-drag-region>
        <div className="topbar-heading"><span className="topbar-kicker">SA LAUNCHER</span><h1>{title}</h1></div>
        <div className="topbar-right">
          <div className="profile-switch-wrap">
            <button className="top-profile" onClick={() => setProfileMenu(!profileMenu)} aria-expanded={profileMenu} aria-haspopup="menu">
              <span className="mini-profile-icon"><Layers3 size={15} /></span>
              <span className="top-profile-text"><small>{t('activeProfile')}</small><strong>{profile.name}</strong></span>
              <ChevronDown size={14} className="muted" />
            </button>
            {profileMenu && <div className="top-profile-menu" role="menu">
              <div className="menu-heading">{t('changeProfile')}</div>
              <div className="profile-menu-options">{profiles.map((item) => <button className={`profile-menu-option ${item.id === profile.id ? 'selected' : ''}`} key={item.id} role="menuitemradio" aria-checked={item.id === profile.id} onClick={() => { onSelectProfile(item.id); setProfileMenu(false); }}>
                <span className="profile-menu-option-icon"><Layers3 size={14} /></span><span className="profile-menu-option-copy"><strong>{item.name}</strong><small>{item.description || t('vanillaDesc')}</small></span>{item.id === profile.id && <Check size={15} className="profile-menu-check" />}
              </button>)}</div>
              <button className="menu-action" onClick={() => { onNavigate('profiles'); setProfileMenu(false); }}>{t('profiles')} <span>→</span></button>
            </div>}
          </div>
          <div className="window-controls" data-tauri-drag-region="false">
            <button aria-label="Minimizar" onClick={() => void win.minimize()}><Minus size={15} /></button>
            <button aria-label="Maximizar" onClick={() => void win.toggleMaximize()}><Square size={12} /></button>
            <button aria-label="Fechar" className="close-window" onClick={() => void win.close()}><X size={16} /></button>
          </div>
        </div>
      </header>
      <main className="page-content" key={page}>{children}</main>
    </section>
  </div>;
}
