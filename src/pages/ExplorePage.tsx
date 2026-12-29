import { useMemo, useState } from 'react';
import { ArrowUpRight, Search, ShieldAlert, Globe2, ExternalLink } from 'lucide-react';
import type { Translate } from '../types';

const sources = [
  { name: 'GTAinside', url: 'https://www.gtainside.com/en/sanandreas/', description: 'Catálogo comunitário de modificações para San Andreas.' },
  { name: 'MixMods', url: 'https://www.mixmods.com.br/', description: 'Mods, correções e ferramentas; conteúdo em português.' },
  { name: 'LibertyCity', url: 'https://libertycity.net/files/gta-san-andreas/', description: 'Arquivos e modificações enviados pela comunidade.' },
  { name: 'Nexus Mods', url: 'https://www.nexusmods.com/games/grandtheftautosanandreas', description: 'Verifique disponibilidade e requisitos diretamente no site.' },
];
const categories = ['Gráficos','Veículos','Armas','Personagens','CLEO','Scripts ASI','Áudio','Interface e HUD','Mapas','Gameplay','Texturas'];
export default function ExplorePage({t}:{t:Translate}) {
 const [query,setQuery]=useState(''); const [category,setCategory]=useState('Todas');
 const matches=useMemo(()=>sources.filter(x=>`${x.name} ${x.description}`.toLowerCase().includes(query.toLowerCase())),[query]);
 return <div className="page-enter mods-page"><div className="page-intro-row"><div><span className="eyebrow">SA LAUNCHER / COMUNIDADE</span><h2>{t('explore')} mods</h2><p>Descubra conteúdo nas fontes originais e escolha o que deseja baixar.</p></div></div>
 <div className="mods-search"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar fontes de mods…" aria-label="Buscar fontes"/></div>
 <div className="category-row"><button className={category==='Todas'?'selected':''} onClick={()=>setCategory('Todas')}>Todas</button>{categories.map(c=><button key={c} className={category===c?'selected':''} onClick={()=>setCategory(category===c?'Todas':c)}>{c}</button>)}</div>
 <section className="source-note"><ShieldAlert size={18}/><p><strong>Pesquisa via sites oficiais</strong><br/>Não exibimos uma lista de resultados simulada. A integração usa acesso aos sites originais e importação manual; disponibilidade e regras pertencem a cada provedor.</p></section>
 <div className="section-heading"><div><span className="eyebrow">FONTES DISPONÍVEIS</span><p>Abra a fonte para buscar e baixar um mod.</p></div><div className="heading-rule"/></div>
 <div className="source-grid">{matches.map(s=><a className="source-card" href={s.url} target="_blank" rel="noreferrer" key={s.name}><div className="card-topline"><div className="card-icon purple"><Globe2 size={18}/></div><span className="eyebrow">SITE EXTERNO</span><ArrowUpRight size={16}/></div><h3>{s.name}</h3><p>{s.description}</p><span className="text-link">Acessar fonte <ExternalLink size={14}/></span></a>)}</div>
 <p className="provider-footnote">Categorias são filtros planejados para metadados locais; fontes externas não oferecem necessariamente API pública. Importe somente arquivos de fontes confiáveis.</p></div>
}
