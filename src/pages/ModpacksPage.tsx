import { useEffect, useState } from 'react';
import { Download, PackageOpen, Plus, Trash2 } from 'lucide-react';
import type { Translate } from '../types';

type Pack = { id: string; name: string; description: string; createdAt: string };
const STORAGE_KEY = 'sa-launcher-modpacks';

export default function ModpacksPage({ t }: { t: Translate }) {
  const [packs, setPacks] = useState<Pack[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [storageError, setStorageError] = useState('');

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(saved)) setPacks(saved.filter((item) => Boolean(item && typeof item.id === 'string' && typeof item.name === 'string')).map((item) => ({ id: item.id, name: item.name, description: typeof item.description === 'string' ? item.description : '', createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString() })));
      else setStorageError('Os dados locais de modpacks têm um formato inválido.');
    } catch (error) {
      setStorageError(`Não foi possível carregar os modpacks salvos: ${String(error)}`);
    }
  }, []);

  const save = (next: Pack[]): boolean => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setPacks(next);
      setStorageError('');
      return true;
    } catch (error) {
      setStorageError(`Não foi possível salvar os modpacks: ${String(error)}`);
      return false;
    }
  };

  const create = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    if (save([...packs, { id: crypto.randomUUID(), name: cleanName, description: description.trim(), createdAt: new Date().toISOString() }])) {
      setName('');
      setDescription('');
    }
  };

  const exportPack = (pack: Pack) => {
    const blobUrl = URL.createObjectURL(new Blob([JSON.stringify({ format: 'sa-launcher-modpack', version: 1, ...pack, mods: [] }, null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = `${pack.name.replace(/[^a-z0-9-_]/gi, '_') || 'modpack'}.json`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  };

  return <div className="page-enter mods-page">
    <div className="page-intro-row"><div><span className="eyebrow">SA LAUNCHER / COLEÇÕES</span><h2>{t('modpacks')}</h2><p>Organize e exporte coleções locais; a instalação de pacotes ainda não é automatizada.</p></div></div>
    {storageError && <div className="source-note storage-warning" role="alert"><PackageOpen size={18} /><p>{storageError}</p></div>}
    <form className="pack-create" onSubmit={create}>
      <h3><Plus size={17} />Novo modpack</h3>
      <div className="pack-fields"><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome do modpack" aria-label="Nome do modpack" maxLength={64} required /><input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Descrição opcional" aria-label="Descrição opcional" maxLength={180} /><button className="button button-primary" type="submit"><Plus size={15} />Criar</button></div>
    </form>
    <div className="section-heading"><div><span className="eyebrow">{packs.length} COLEÇÕES</span><p>Os manifestos ficam armazenados localmente neste dispositivo.</p></div><div className="heading-rule" /></div>
    {!packs.length ? <div className="empty-mods"><PackageOpen size={28} /><h3>Comece uma coleção</h3><p>Crie um modpack e exporte um manifesto JSON para compartilhar.</p></div> : <div className="source-grid">{packs.map((pack) => <article className="source-card" key={pack.id}>
      <div className="card-topline"><div className="card-icon purple"><PackageOpen size={18} /></div><span className="eyebrow">MANIFESTO LOCAL</span></div><h3>{pack.name}</h3><p>{pack.description || 'Sem descrição.'}</p><p className="pack-meta">0 mods associados · Criado em {new Date(pack.createdAt).toLocaleDateString(t('languageEn') === 'English' ? 'en-US' : 'pt-BR')}</p><div className="pack-actions"><button className="button button-outline" onClick={() => exportPack(pack)} type="button"><Download size={15} />Exportar JSON</button><button className="button button-quiet danger" onClick={() => save(packs.filter((item) => item.id !== pack.id))} type="button" aria-label={`Excluir ${pack.name}`} title="Excluir"><Trash2 size={15} /></button></div>
    </article>)}</div>}
  </div>;
}
