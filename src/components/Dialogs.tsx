import { useEffect, useState } from 'react';
import { open } from '@tauri-apps/plugin-dialog';
import { Check, FolderOpen, Layers3, Leaf, Sparkles, Gamepad2, X, PackageCheck, ShieldAlert } from 'lucide-react';
import type { EssentialsPackPreview, Profile, ProfileSaveOptions, ProfileType, Translate } from '../types';
import { previewEssentialsPack } from '../services/launcher';

const iconOptions = [
  { id: 'layers', Icon: Layers3 }, { id: 'leaf', Icon: Leaf },
  { id: 'sparkles', Icon: Sparkles }, { id: 'gamepad', Icon: Gamepad2 },
];

type ProfileFormData = Omit<Profile, 'id' | 'createdAt'>;
interface EditorProps {
  initial?: Profile;
  title: string;
  installationPath: string | null;
  onCancel: () => void;
  onSave: (profile: ProfileFormData, setup?: ProfileSaveOptions) => Promise<void>;
  t: Translate;
}

export function ProfileEditor({ initial, title, installationPath, onCancel, onSave, t }: EditorProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [icon, setIcon] = useState(initial?.icon ?? 'layers');
  const [profileType, setProfileType] = useState<ProfileType>(initial?.type ?? 'vanilla');
  const [modsPath, setModsPath] = useState(initial?.modsPath ?? '');
  const [packPath, setPackPath] = useState('');
  const [includeFastman, setIncludeFastman] = useState(true);
  const [reinstallPack, setReinstallPack] = useState(false);
  const [preview, setPreview] = useState<EssentialsPackPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const needsPack = profileType === 'mods' && (!initial?.essentialsInstalled || reinstallPack);

  useEffect(() => {
    const handle = (e: KeyboardEvent) => { if (e.key === 'Escape' && !saving) onCancel(); };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [onCancel, saving]);

  useEffect(() => {
    let cancelled = false;
    setPreview(null);
    setPreviewError('');
    if (profileType !== 'mods' || !packPath) return () => { cancelled = true; };
    if (!installationPath) {
      setPreviewError(t('installGameFirst'));
      return () => { cancelled = true; };
    }
    setPreviewLoading(true);
    void previewEssentialsPack(packPath, installationPath, includeFastman)
      .then((result) => { if (!cancelled) setPreview(result); })
      .catch((reason) => { if (!cancelled) setPreviewError(String(reason)); })
      .finally(() => { if (!cancelled) setPreviewLoading(false); });
    return () => { cancelled = true; };
  }, [profileType, packPath, includeFastman, installationPath, t]);

  const chooseMods = async () => {
    const chosen = await open({ directory: true, multiple: false, title: t('chooseModsFolder') });
    if (typeof chosen === 'string') setModsPath(chosen);
  };
  const choosePack = async () => {
    const chosen = await open({
      directory: false,
      multiple: false,
      title: t('chooseEssentialsZip'),
      filters: [{ name: 'Essentials Pack', extensions: ['zip'] }],
    });
    if (typeof chosen === 'string') { setPackPath(chosen); setError(''); }
  };
  const save = async () => {
    const clean = name.trim();
    if (!clean) { setError(`${t('profileName')} — campo obrigatório`); return; }
    if (needsPack && !packPath) { setError(t('selectEssentialsZip')); return; }
    if (needsPack && (!preview || previewLoading || previewError)) { setError(previewError || t('waitPackPreview')); return; }
    setSaving(true);
    setError('');
    try {
      await onSave({
        name: clean,
        description: description.trim(),
        icon,
        modsPath: profileType === 'vanilla' ? (modsPath || null) : (initial?.modsPath ?? null),
        type: profileType,
        essentialsInstalled: initial?.essentialsInstalled ?? false,
      }, needsPack ? { archivePath: packPath, includeFastman } : undefined);
    } catch (reason) {
      setError(String(reason));
    } finally {
      setSaving(false);
    }
  };

  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && onCancel()}>
    <div className="modal-card profile-editor-card" role="dialog" aria-modal="true" aria-labelledby="profile-modal-title">
      <div className="modal-header"><div><span className="eyebrow">SA LAUNCHER / PERFIL</span><h2 id="profile-modal-title">{title}</h2></div><button className="icon-button" aria-label={t('close')} disabled={saving} onClick={onCancel}><X size={18} /></button></div>
      <div className="modal-body profile-editor-body">
        <label className="field-label" htmlFor="profile-name">{t('profileName')}</label>
        <input id="profile-name" autoFocus maxLength={40} className="text-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Minha instalação" />
        <label className="field-label field-label-spaced" htmlFor="profile-description">{t('profileDescription')} <span>{t('optional')}</span></label>
        <textarea id="profile-description" maxLength={160} rows={3} className="text-input text-area" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Uma nota curta sobre este perfil" />

        <div className="field-label field-label-spaced">{t('profileMode')}</div>
        <div className="profile-type-options" role="group" aria-label={t('profileMode')}>
          <button type="button" className={`profile-type-choice ${profileType === 'vanilla' ? 'selected' : ''}`} onClick={() => setProfileType('vanilla')}>
            <span className="profile-type-icon vanilla"><Leaf size={17} /></span><span><strong>Vanilla</strong><small>{t('vanillaProfileHelp')}</small></span>{profileType === 'vanilla' && <Check size={14} className="profile-type-check" />}
          </button>
          <button type="button" className={`profile-type-choice ${profileType === 'mods' ? 'selected' : ''}`} onClick={() => setProfileType('mods')}>
            <span className="profile-type-icon modded"><Sparkles size={17} /></span><span><strong>{t('moddedProfile')}</strong><small>{t('moddedProfileHelp')}</small></span>{profileType === 'mods' && <Check size={14} className="profile-type-check" />}
          </button>
        </div>

        {profileType === 'vanilla' ? <>
          <div className="field-label field-label-spaced">{t('modsFolder')}</div>
          <button className="folder-select-row" type="button" onClick={() => void chooseMods()}><FolderOpen size={16} /><span>{modsPath || t('noAssociation')}</span><span className="folder-action">{t('chooseFolder')}</span></button>
          <div className="profile-caveat"><ShieldAlert size={14} /><span>{t('vanillaCaveat')}</span></div>
        </> : <>
          {needsPack ? <>
            <div className="field-label field-label-spaced">{t('essentialsPack')}</div>
            <button className="folder-select-row" type="button" onClick={() => void choosePack()}><FolderOpen size={16} /><span>{packPath || t('noPackSelected')}</span><span className="folder-action">{t('chooseFile')}</span></button>
            <label className="fastman-option"><input type="checkbox" checked={includeFastman} onChange={(e) => setIncludeFastman(e.target.checked)} /><span><strong>{t('includeFastman')}</strong><small>{t('fastmanGlobalNote')}</small></span></label>
            {previewLoading && <div className="pack-preview-status">{t('checkingPack')}</div>}
            {preview && <div className="pack-preview-card">
              <div className="pack-preview-heading"><PackageCheck size={15} /><strong>{preview.files.length} {t('approvedFiles')}</strong><span>{preview.files.filter((file) => file.willBackup).length} {t('backupConflicts')}</span></div>
              <p>{t('packPreviewDetail')}</p>
              <div className="pack-preview-list">{preview.files.slice(0, 4).map((file) => <span key={file.path}>{file.component}: {file.path}</span>)}{preview.files.length > 4 && <span>+ {preview.files.length - 4} {t('moreFiles')}</span>}</div>
              <p className="excluded-files">{t('excludedExecutables')}: {preview.excludedExecutableFiles.join(', ')}</p>
              <p className="backup-note">{t('backupBeforeReplace')}</p>
            </div>}
            {previewError && <div className="form-error">{previewError}</div>}
          </> : <div className="managed-mods-path"><FolderOpen size={15} /><span>{initial?.modsPath || t('profileModsAutoPath')}</span><small>{t('essentialsAlreadyInstalled')}</small><button type="button" className="button button-quiet" onClick={() => { setReinstallPack(true); setPackPath(''); setPreview(null); setPreviewError(''); setError(''); }}>{t('repairEssentials')}</button></div>}
        </>}
        <div className="field-label field-label-spaced">{t('profileIcon')}</div>
        <div className="icon-picker">{iconOptions.map(({ id, Icon }) => <button type="button" key={id} className={`icon-choice ${icon === id ? 'selected' : ''}`} aria-label={id} onClick={() => setIcon(id)}><Icon size={19} />{icon === id && <Check size={11} className="icon-check" />}</button>)}</div>
        {error && <div className="form-error">{error}</div>}
      </div>
      <div className="modal-footer"><button className="button button-quiet" disabled={saving} onClick={onCancel}>{t('cancel')}</button><button className="button button-primary" disabled={saving || (needsPack && (previewLoading || !preview || !!previewError))} onClick={() => void save()}>{saving ? t('installingPack') : needsPack ? t('installAndCreate') : initial ? t('saveChanges') : t('create')}</button></div>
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
