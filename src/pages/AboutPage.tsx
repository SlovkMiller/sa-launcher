import { ArrowUpRight, Code2, ExternalLink, Gamepad2, Heart, ShieldCheck, Tag } from 'lucide-react';
import packageInfo from '../../package.json';
import type { Translate } from '../types';

const APP_VERSION = packageInfo.version;
const REPOSITORY = 'https://github.com/SlovkMiller/sa-launcher';

export default function AboutPage({ t }: { t: Translate }) {
  return <div className="page-enter info-page about-page">
    <div className="page-intro-row"><div><span className="eyebrow">SA LAUNCHER / PROJETO</span><h2>{t('about')}</h2><p>Informações, autoria e recursos do aplicativo.</p></div></div>
    <section className="about-hero">
      <div className="about-mark"><Gamepad2 size={30} strokeWidth={1.7} /></div>
      <span className="eyebrow">DESKTOP GAME MANAGER</span>
      <h3>SA <span>Launcher</span></h3>
      <p>Um launcher para organizar e iniciar instalações e perfis de Grand Theft Auto: San Andreas.</p>
      <span className="about-version"><Tag size={13} />Versão {APP_VERSION}</span>
      <a className="button button-primary" href={REPOSITORY} target="_blank" rel="noreferrer">Abrir repositório <ArrowUpRight size={15} /></a>
    </section>
    <div className="about-grid">
      <article className="about-card"><div className="about-card-icon"><Heart size={17} /></div><span className="eyebrow">AUTORIA</span><h3>Created by Slovk.</h3><p>Proprietário e desenvolvedor: Slovk.</p></article>
      <article className="about-card"><div className="about-card-icon"><Code2 size={17} /></div><span className="eyebrow">TECNOLOGIA</span><h3>Tauri 2 · React · TypeScript</h3><p>Interface React com TypeScript e aplicação desktop Tauri.</p></article>
      <article className="about-card"><div className="about-card-icon"><ShieldCheck size={17} /></div><span className="eyebrow">LICENÇAS</span><h3>Créditos de terceiros</h3><p>Os componentes e assets de terceiros mantêm as licenças indicadas por seus autores e distribuidores. Consulte os arquivos de licença incluídos no projeto e nos pacotes.</p></article>
    </div>
    <div className="about-repo"><div><strong>Repositório oficial</strong><span>SlovkMiller / sa-launcher</span></div><a href={REPOSITORY} target="_blank" rel="noreferrer" aria-label="Abrir GitHub"><ExternalLink size={17} /></a></div>
    <p className="about-footnote">A marca Grand Theft Auto e os elementos associados pertencem aos respectivos titulares. Este projeto não é afiliado nem endossado pela Rockstar Games.</p>
  </div>;
}
