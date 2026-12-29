import { useMemo, useState } from 'react';
import { ArrowUpRight, Search, ShieldAlert, Globe2, ExternalLink } from 'lucide-react';
import type { Translate } from '../types';

const sources = [
  { name: 'GTAinside', url: 'https://www.gtainside.com/en/sanandreas/', description: 'Catálogo comunitário de modificações para San Andreas.' },
  { name: 'MixMods', url: 'https://www.mixmods.com.br/', description: 'Mods, correções e ferramentas; conteúdo em português.' },
  { name: 'LibertyCity', url: 'https://libertycity.net/files/gta-san-andreas/', description: 'Arquivos e modificações enviados pela comunidade.' },
  { name: 'Nexus Mods', url: 'https://www.nexusmods.com/games/grandtheftautosanandreas', description: 'Consulte disponibilidade e requisitos diretamente no site.' },
];

export default function ExplorePage({ t }: { t: Translate }) {
  const [query, setQuery] = useState('');
  const matches = useMemo(() => sources.filter((source) => `${source.name} ${source.description}`.toLowerCase().includes(query.trim().toLowerCase())), [query]);

  return <div className="page-enter mods-page">
    <div className="page-intro-row"><div><span className="eyebrow">SA LAUNCHER / COMUNIDADE</span><h2>{t('explore')} mods</h2><p>Encontre fontes da comunidade e escolha onde procurar seus mods.</p></div></div>
    <label className="mods-search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por site ou descrição…" aria-label="Buscar fontes de mods" /></label>
    <section className="source-note"><ShieldAlert size={18} /><p><strong>Downloads nos sites originais</strong><br />Estes atalhos abrem fontes externas. O SA Launcher não baixa nem instala mods nesta tela.</p></section>
    <div className="section-heading"><div><span className="eyebrow">FONTES DA COMUNIDADE</span><p>Escolha uma fonte para continuar a busca fora do launcher.</p></div><div className="heading-rule" /></div>
    {matches.length > 0 ? <div className="source-grid">{matches.map((source) => <a className="source-card" href={source.url} target="_blank" rel="noreferrer" key={source.name}>
      <div className="card-topline"><div className="card-icon purple"><Globe2 size={18} /></div><span className="eyebrow">SITE EXTERNO</span><ArrowUpRight size={16} /></div><h3>{source.name}</h3><p>{source.description}</p><span className="text-link">Acessar fonte <ExternalLink size={14} /></span>
    </a>)}</div> : <div className="empty-mods"><Search size={26} /><h3>Nenhuma fonte encontrada</h3><p>Tente buscar pelo nome de um site ou por outra palavra.</p></div>}
    <p className="provider-footnote">Disponibilidade, conteúdo e regras de download são definidos por cada provedor. Verifique os requisitos e a origem dos arquivos antes de instalar.</p>
  </div>;
}
