import { useEffect, useState } from 'react';
import { FolderOpen, RefreshCw, Puzzle, AlertTriangle } from 'lucide-react';
import { openPath } from '@tauri-apps/plugin-opener';
import type { AppState, InstalledMod, Translate } from '../types';
import { listInstalledMods } from '../services/launcher';
export default function LibraryPage({state,t}:{state:AppState;t:Translate}) {
 const [items,setItems]=useState<InstalledMod[]>([]); const [busy,setBusy]=useState(false); const [error,setError]=useState('');
 const scan=async()=>{setBusy(true);setError('');try{setItems(await listInstalledMods(state.installationPath));}catch(e){setError(String(e));}finally{setBusy(false);}};
 useEffect(()=>{void scan();},[state.installationPath]);
 return <div className="page-enter mods-page"><div className="page-intro-row"><div><span className="eyebrow">SA LAUNCHER / MODS LOCAIS</span><h2>{t('libraryPage')}</h2><p>Itens reais encontrados em ModLoader, CLEO e na raiz do jogo.</p></div><button className="button button-outline" onClick={()=>void scan()} disabled={busy}><RefreshCw size={15} className={busy?'spinning':''}/>Atualizar</button></div>
 {!state.installationPath&&<div className="source-note"><AlertTriangle size={18}/><p>Configure primeiro a pasta do jogo em Instalação.</p></div>}
 {error&&<div className="source-note"><AlertTriangle size={18}/><p>{error}</p></div>}
 <div className="section-heading"><div><span className="eyebrow">{items.length} ITENS DETECTADOS</span><p>Leitura somente; nenhum arquivo será alterado nesta tela.</p></div><div className="heading-rule"/></div>
 {items.length===0&&!error?<div className="empty-mods"><Puzzle size={28}/><h3>Nenhum mod detectado</h3><p>Os arquivos aparecerão aqui quando encontrados em ModLoader, CLEO ou na raiz.</p></div>:<div className="installed-list">{items.map((mod)=><article className="installed-row" key={mod.path}><div className="card-icon purple"><Puzzle size={17}/></div><div className="installed-info"><strong>{mod.name}</strong><span>{mod.kind} · {mod.source}</span></div><button className="button button-quiet" title="Abrir localização" onClick={()=>void openPath(mod.path)}><FolderOpen size={15}/>Pasta</button></article>)}</div>}
 </div>
}
