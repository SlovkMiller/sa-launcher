import { useEffect, useState } from 'react';
import { open } from '@tauri-apps/plugin-dialog';
import { Check, FolderOpen, Layers3, Leaf, Sparkles, Gamepad2, X } from 'lucide-react';
import type { Profile, Translate } from '../types';

const iconOptions = [
  { id: 'layers', Icon: Layers3 }, { id: 'leaf', Icon: Leaf },
  { id: 'sparkles', Icon: Sparkles }, { id: 'gamepad', Icon: Gamepad2 },
];

interface EditorProps {
  initial?: Profile;
  title: string;
  onCancel: () => void;
  onSave: (profile: Omit<Profile, 'id' | 'createdAt'>) => void;
  t: Translate;
}

export function ProfileEditor({ initial, title, onCancel, onSave, t }: EditorProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [icon, setIcon] = useState(initial?.icon ?? 'layers');
  const [modsPath, setModsPath] = useState(initial?.modsPath ?? '');
  const [error, setError] = useState('');
  useEffect(() => { const handle = (e: KeyboardEvent) => e.key === 'Escape' && onCancel(); window.addEventListener('keydown', handle); return () => window.removeEventListener('keydown', handle); }, [onCancel]);
  const chooseMods = async () => {
    const chosen = await open({ directory: true, multiple: false, title: t('chooseModsFolder') });
    if (typeof chosen === 'string') setModsPath(chosen);
  };
  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
    <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="profile-modal-title">
      <div className="modal-header"><div><span className="eyebrow">SA LAUNCHER / PERFIL</span><h2 id="profile-modal-title">{title}</h2></div><button className="icon-button" aria-label={t('close')} onClick={onCancel}><X size={18} /></button></div>
      <div className="modal-body">
        <label className="field-label" htmlFor="profile-name">{t('profileName')}</label>
        <input id="profile-name" autoFocus maxLength={40} className="text-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Minha instalação" />
        <label className="field-label field-label-spaced" htmlFor="profile-description">{t('profileDescription')} <span>{t('optional')}</span></label>
        <textarea id="profile-description" maxLength={160} rows={3} className="text-input text-area" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Uma nota curta sobre este perfil" />
        <div className="field-label field-label-spaced">{t('profileIcon')}</div>
        <div className="icon-picker">{iconOptions.map(({ id, Icon }) => <button type="button" key={id} className={`icon-choice ${icon === id ? 'selected' : ''}`} aria-label={id} onClick={() => setIcon(id)}><Icon size={19} />{icon === id && <Check size={11} className="icon-check" />}</button>)}</div>
        <div className="field-label field-label-spaced">{t('modsFolder')}</div>
        <button className="folder-select-row" type="button" onClick={() => void chooseMods()}><FolderOpen size={16} /><span>{modsPath || t('noAssociation')}</span><span className="folder-action">{t('chooseFolder')}</span></button>
        {error && <div className="form-error">{error}</div>}
      </div>
      <div className="modal-footer"><button className="button button-quiet" onClick={onCancel}>{t('cancel')}</button><button className="button button-primary" onClick={() => { const clean = name.trim(); if (!clean) { setError(t('profileName') + ' — campo obrigatório'); return; } onSave({ name: clean, description: description.trim(), icon, modsPath: modsPath || null }); }}>{initial ? t('saveChanges') : t('create')}</button></div>
    </div>
  </div>;
}

interface ConfirmProps { title: string; description: string; confirmText: string; onCancel: () => void; onConfirm: () => void; t: Translate; danger?: boolean }
export function ConfirmDialog({ title, description, confirmText, onCancel, onConfirm, t, danger = false }: ConfirmProps) {
  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
    <div className="confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className={`confirm-icon ${danger ? 'danger' : ''}`}><Layers3 size={21} /></div>
      <h2 id="confirm-title">{title}</h2><p>{description}</p>
      <div className="confirm-actions"><button className="button button-quiet" onClick={onCancel}>{t('cancel')}</button><button className={`button ${danger ? 'button-danger' : 'button-primary'}`} onClick={onConfirm}>{confirmText}</button></div>
    </div>
  </div>;
}
