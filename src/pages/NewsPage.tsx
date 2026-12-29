import { useEffect, useState } from 'react';
import { ArrowUpRight, CalendarDays, ExternalLink, Newspaper, RefreshCw, Sparkles } from 'lucide-react';
import type { Translate } from '../types';

type Release = {
  tag_name: string;
  name: string;
  published_at: string;
  body: string;
  html_url: string;
  prerelease: boolean;
  draft: boolean;
};

const API_URL = 'https://api.github.com/repos/MarlonMotamiller/sa-launcher/releases?per_page=12';

export default function NewsPage({ t }: { t: Translate }) {
  const [releases, setReleases] = useState<Release[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async (signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(API_URL, {
        headers: { Accept: 'application/vnd.github+json' },
        signal,
      });
      if (!response.ok) throw new Error(`GitHub API (${response.status})`);
      const data: unknown = await response.json();
      if (!Array.isArray(data)) throw new Error('Formato inesperado da API de Releases.');
      setReleases(data.filter((item): item is Release => Boolean(
        item && typeof item.tag_name === 'string' && typeof item.html_url === 'string'
        && !item.draft && !item.prerelease,
      )));
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === 'AbortError') return;
      setError(String(reason));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, []);

  return <div className="page-enter info-page">
    <div className="page-intro-row">
      <div><span className="eyebrow">SA LAUNCHER / GITHUB RELEASES</span><h2>{t('news')}</h2><p>Versões estáveis e notas publicadas no repositório oficial.</p></div>
      <button className="button button-outline" onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? 'spinning' : ''} />Atualizar</button>
    </div>
    <div className="release-source"><span className="release-source-icon"><Newspaper size={19} /></span><div><strong>Fonte oficial do projeto</strong><p>Este feed lê GitHub Releases em tempo real. Commits comuns e changelogs não publicados não são apresentados como releases.</p></div><a href="https://github.com/MarlonMotamiller/sa-launcher/releases" target="_blank" rel="noreferrer" aria-label="Abrir GitHub Releases"><ExternalLink size={16} /></a></div>
    {loading && <div className="empty-mods"><span className="spinner" /><h3>Carregando releases…</h3><p>Consultando a API pública do GitHub.</p></div>}
    {!loading && error && <div className="release-error" role="alert"><strong>Não foi possível carregar as novidades.</strong><p>{error}</p><button className="button button-outline" onClick={() => void load()}><RefreshCw size={14} />Tentar novamente</button></div>}
    {!loading && !error && releases.length === 0 && <div className="empty-mods"><Sparkles size={28} /><h3>Nenhuma release estável encontrada</h3><p>Confira o repositório oficial para mais informações.</p></div>}
    {!loading && !error && releases.length > 0 && <div className="release-list">{releases.map((release, index) => <article className={`release-card ${index === 0 ? 'release-current' : ''}`} key={release.tag_name}>
      <div className="release-rail"><span>{index === 0 ? <Sparkles size={16} /> : <span className="release-dot" />}</span><i /></div>
      <div className="release-content"><div className="release-heading"><div><span className="eyebrow">{index === 0 ? 'RELEASE MAIS RECENTE' : 'VERSÃO ESTÁVEL'}</span><h3>{release.name || `SA Launcher ${release.tag_name}`}</h3></div><span className="release-version">{release.tag_name}</span></div>
        {release.published_at && <div className="release-date"><CalendarDays size={14} />{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date(release.published_at))}</div>}
        <pre className="release-notes">{release.body?.trim() || 'Esta release não publicou notas de versão.'}</pre>
        <a className="release-link" href={release.html_url} target="_blank" rel="noreferrer">Ver release e downloads no GitHub <ArrowUpRight size={15} /></a>
      </div>
    </article>)}</div>}
  </div>;
}
