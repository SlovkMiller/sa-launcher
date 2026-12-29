import { useEffect, useState } from 'react';
import { open } from '@tauri-apps/plugin-dialog';
import { invoke } from '@tauri-apps/api/core';
import { Check, CheckCircle2, ChevronRight, FileWarning, Folder, FolderOpen, RefreshCw, ShieldCheck, Search } from 'lucide-react';
import type { AppState, InstallationCheck, Translate } from '../types';

interface Props { state: AppState; check: InstallationCheck | null; t: Translate; onSetPath: (path: string | null) => void; onCheck: (check: InstallationCheck) => void; }
export default function InstallationPage({ state, check, t, onSetPath, onCheck }: Props) {
  const [checking, setChecking] = useState(false);
  const [operationError, setOperationError] = useState('');

  const verify = async (path: string | null) => {
    setChecking(true);
    setOperationError('');
    try {
      const result = await invoke<InstallationCheck>('validate_installation', { path });
      onCheck(result);
    } catch (error) {
      setOperationError(String(error));
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => { if (!check && state.installationPath) void verify(state.installationPath); }, [check, state.installationPath]);

  const choose = async () => {
    setOperationError('');
    try {
      const selection = await open({ directory: true, multiple: false, title: t('gameFolder') });
      if (typeof selection === 'string') {
        onSetPath(selection);
        await verify(selection);
      }
    } catch (error) {
      setOperationError(String(error));
    }
  };

  const valid = Boolean(check?.valid);
  const autoDetect = async () => {
    setChecking(true);
    setOperationError('');
    try {
      const result = await invoke<InstallationCheck>('detect_installation');
      onCheck(result);
      if (result.valid && result.path) onSetPath(result.path);
    } catch (error) {
      setOperationError(String(error));
    } finally {
      setChecking(false);
    }
  };

  return <div className="installation-page page-enter">
    <div className="page-intro-row install-intro"><div><span className="eyebrow">SA LAUNCHER / SYSTEM</span><h2>{t('installTitle')}</h2><p>{t('installSubtitle')}</p></div><div className={`install-state-pill ${valid ? 'valid' : 'invalid'}`}><span className="state-indicator" />{valid ? t('validInstall') : t('invalidInstall')}</div></div>
    <div className="installation-layout">
      <section className="install-main-card">
        <div className="install-card-header"><div className="large-icon-box"><FolderOpen size={21} /></div><div><span className="eyebrow">{t('gameFolder')}</span><h3>Grand Theft Auto: San Andreas</h3></div></div>
        <div className="install-path-panel"><div className="path-icon"><Folder size={17} /></div><div className="path-copy"><small>{t('gameFolder')}</small><span title={state.installationPath ?? undefined}>{state.installationPath || '—'}</span></div><button className="button button-outline" onClick={() => void choose()} disabled={checking}><FolderOpen size={15} />{t('chooseFolder')}</button><button className="button button-quiet" onClick={() => void autoDetect()} disabled={checking}><Search size={15} />{t('autoDetect')}</button></div>
        <div className="install-feedback"><div className={`feedback-icon ${valid ? 'success' : 'warning'}`}>{valid ? <CheckCircle2 size={17} /> : <FileWarning size={17} />}</div><div><strong>{valid ? `${t('exeFound')}: ${check?.executablePath?.split(/[\\/]/).pop() ?? ''}` : t('exeMissing')}</strong><p>{check?.message ?? t('installHelp')}</p></div><button className="refresh-check" onClick={() => void verify(state.installationPath)} disabled={checking} aria-label={t('checkAgain')}><RefreshCw size={15} className={checking ? 'spinning' : ''} /></button></div>
        {operationError && <div className="install-operation-error" role="alert">{operationError}</div>}
        <div className="install-actions"><button className="button button-primary" onClick={() => void choose()} disabled={checking}>{t('chooseFolder')}<ChevronRight size={15} /></button><span><ShieldCheck size={14} />{t('installHelp')}</span></div>
      </section>
      <aside className="install-side-card"><span className="side-card-index">01 <span>/ CHECK</span></span><div className="side-check-illustration"><div className="check-orbit orbit-one" /><div className="check-orbit orbit-two" /><div className="check-file"><span /><span /><span /><i>{valid ? <Check size={12} /> : <Folder size={13} />}</i></div></div><div className="side-card-copy"><span className="eyebrow">AUTOMATIC CHECK</span><h3>{valid ? t('detected') : t('gameInstall')}</h3><p>{t('installHelp')}</p></div><div className="validation-checks"><div><span className={state.installationPath ? 'check-on' : ''}>{state.installationPath ? <Check size={11} /> : '1'}</span><p>Diretório acessível</p></div><div><span className={valid ? 'check-on' : ''}>{valid ? <Check size={11} /> : '2'}</span><p>Executável encontrado</p></div></div></aside>
    </div>
    <div className="install-footnote"><span><i>i</i>{t('installHelp')}</span><span>GTA SAN ANDREAS <b>·</b> WINDOWS</span></div>
  </div>;
}
