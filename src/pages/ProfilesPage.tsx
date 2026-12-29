import { useMemo, useState } from 'react';
import { Copy, Gamepad2, Layers3, Leaf, MoreHorizontal, Plus, Sparkles, Check, CalendarDays, FolderOpen, Pencil, Trash2, Search, SlidersHorizontal, Play } from 'lucide-react';
import type { AppState, Profile, ProfileSaveOptions, Translate } from '../types';
import { ProfileEditor, ConfirmDialog } from '../components/Dialogs';

const icons: Record<string, typeof Layers3> = { layers: Layers3, leaf: Leaf, sparkles: Sparkles, gamepad: Gamepad2 };
interface Props {
  state: AppState;
  t: Translate;
  onSelect: (id: string) => void;
  onPlay: (id: string) => void;
  onCreate: (profile: Omit<Profile, 'id' | 'createdAt'>, setup?: ProfileSaveOptions) => Promise<void>;
  onEdit: (id: string, profile: Omit<Profile, 'id' | 'createdAt'>, setup?: ProfileSaveOptions) => Promise<void>;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}
export default function ProfilesPage({ state, t, onSelect, onPlay, onCreate, onEdit, onDuplicate, onDelete }: Props) {
  const [editor, setEditor] = useState<{ mode: 'create' } | { mode: 'edit'; profile: Profile } | null>(null);
  const [confirm, setConfirm] = useState<Profile | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'vanilla' | 'mods'>('all');
  const visibleProfiles = useMemo(() => state.profiles.filter((item) => {
    const matchesQuery = `${item.name} ${item.description}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
    return matchesQuery && (filter === 'all' || item.type === filter);
  }), [state.profiles, query, filter]);
  const profile = editor?.mode === 'edit' ? editor.profile : undefined;
  const save = async (data: Omit<Profile, 'id' | 'createdAt'>, setup?: ProfileSaveOptions) => {
    if (editor?.mode === 'edit') await onEdit(editor.profile.id, data, setup);
    else await onCreate(data, setup);
    setEditor(null);
  };
  return <div className="profiles-page page-enter">
    <div className="page-intro-row"><div><span className="eyebrow">SA LAUNCHER / LIBRARY</span><h2>{t('yourProfiles')}</h2><p>{t('profilesSubtitle')}</p></div><button className="button button-primary" onClick={() => setEditor({ mode: 'create' })}><Plus size={17} />{t('newProfile')}</button></div>
    <div className="profiles-meta"><span>{String(state.profiles.length).padStart(2, '0')} <span>{t('profileCount')}</span></span><div className="meta-rule" /><span className="meta-note">PERSISTIDO NESTE DISPOSITIVO</span></div>
    <div className="profile-toolbar"><label className="profile-search"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('profileSearch')} aria-label={t('profileSearch')}/></label><div className="profile-filters" aria-label={t('profileFilters')}><SlidersHorizontal size={14}/>{(['all','vanilla','mods'] as const).map((value)=><button key={value} className={filter === value ? 'selected' : ''} onClick={() => setFilter(value)}>{value === 'all' ? t('allProfiles') : value === 'vanilla' ? 'Vanilla' : t('moddedProfile')}</button>)}</div></div>
    <div className="profile-grid">
      {visibleProfiles.map((item, index) => {
        const active = item.id === state.selectedProfileId;
        const Icon = icons[item.icon] ?? Layers3;
        return <article key={item.id} className={`profile-tile ${active ? 'is-active' : ''}`}>
          <div className="profile-tile-head"><div className={`profile-avatar avatar-${item.icon}`}><Icon size={22} strokeWidth={1.8} /></div><div className="profile-card-menu-wrap"><button className="profile-menu-trigger" onClick={() => setMenu(menu === item.id ? null : item.id)} aria-label="Mais opções"><MoreHorizontal size={19} /></button>{menu === item.id && <div className="profile-context-menu"><button onClick={() => { setEditor({ mode: 'edit', profile: item }); setMenu(null); }}><Pencil size={14} />{t('edit')}</button><button onClick={() => { onDuplicate(item.id); setMenu(null); }}><Copy size={14} />{t('duplicate')}</button><button className="menu-danger" onClick={() => { setConfirm(item); setMenu(null); }}><Trash2 size={14} />{t('delete')}</button></div>}</div></div>
          <div className="profile-tile-content"><div className="profile-title-row"><h3>{item.name}</h3><span className={`profile-mode-badge ${item.type === 'mods' ? 'modded' : ''}`}>{item.type === 'mods' ? t('moddedProfile') : 'Vanilla'}</span>{active && <span className="active-badge"><Check size={11} />{t('selected')}</span>}</div><p className="profile-description">{item.description || (item.type === 'mods' ? t('moddedDesc') : t('vanillaDesc'))}</p></div>
          <div className="profile-detail"><div><FolderOpen size={14} /><span>{item.modsPath || (item.type === 'mods' ? t('profileNotPrepared') : t('noModsFolder'))}</span></div><div><CalendarDays size={14} /><span>{t('created')} {item.createdAt ? new Date(item.createdAt).toLocaleDateString(state.settings.language === 'en' ? 'en-US' : 'pt-BR') : '—'}</span></div></div>
          <div className="profile-tile-footer">{active ? <span className="active-profile-label"><span className="status-dot" />{t('activeProfile')}</span> : <button className="button button-select" onClick={() => onSelect(item.id)}>{t('select')}<span>→</span></button>}<button className="button button-profile-play" title={t('profilePlay')} aria-label={`${t('profilePlay')}: ${item.name}`} onClick={() => onPlay(item.id)}><Play size={13} fill="currentColor" />{t('play')}</button></div>
          {active && <div className="tile-accent" />}
          <span className="profile-index">{String(index + 1).padStart(2, '0')}</span>
        </article>;
      })}
      {visibleProfiles.length === 0 && <div className="profile-empty"><Search size={22}/><strong>{t('noProfileResults')}</strong><span>{t('adjustProfileFilters')}</span></div>}
      <button className="new-profile-tile" onClick={() => setEditor({ mode: 'create' })}><span className="new-profile-icon"><Plus size={21} /></span><strong>{t('newProfile')}</strong><span>{t('createProfileHint')}</span></button>
    </div>
    {editor && <ProfileEditor title={editor.mode === 'edit' ? t('edit') : t('newProfile')} initial={profile} installationPath={state.installationPath} onCancel={() => setEditor(null)} onSave={save} t={t} />}
    {confirm && <ConfirmDialog title={t('confirmDelete')} description={`${confirm.name}. ${state.profiles.length <= 1 ? t('cannotDeleteLast') : `${t('deleteWarning')} ${confirm.type === 'mods' ? t('profileDeleteKeepsFiles') : ''}`}`} confirmText={t('delete')} danger onCancel={() => setConfirm(null)} onConfirm={() => { if (state.profiles.length > 1) onDelete(confirm.id); setConfirm(null); }} t={t} />}
  </div>;
}
