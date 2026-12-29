import { Globe2, Languages, Minimize2, RefreshCw, RotateCcw, SlidersHorizontal, TerminalSquare } from 'lucide-react';
import type { AppState, Translate } from '../types';

interface Props { state: AppState; t: Translate; onSettings: (update: Partial<AppState['settings']>) => void; onConfirmReset: () => void; onCheckUpdates: () => void; checkingUpdates: boolean; }
export default function SettingsPage({ state, t, onSettings, onConfirmReset, onCheckUpdates, checkingUpdates }: Props) {
  return <div className="settings-page page-enter">
    <div className="page-intro-row"><div><span className="eyebrow">SA LAUNCHER / PREFERENCES</span><h2>{t('settingsTitle')}</h2><p>{t('settingsSubtitle')}</p></div><button className="button button-quiet reset-button" onClick={onConfirmReset}><RotateCcw size={15} />{t('resetSettings')}</button></div>
    <div className="settings-columns">
      <div className="settings-main">
        <section className="settings-section"><div className="settings-section-head"><div className="section-icon"><Minimize2 size={17} /></div><div><span className="eyebrow">{t('launchBehavior')}</span><p>Comportamento do aplicativo</p></div></div>
          <div className="setting-row"><div className="setting-label"><strong>{t('minimizeOnLaunch')}</strong><p>{t('minimizeDescription')}</p></div><button role="switch" aria-checked={state.settings.minimizeOnLaunch} className={`toggle ${state.settings.minimizeOnLaunch ? 'on' : ''}`} onClick={() => onSettings({ minimizeOnLaunch: !state.settings.minimizeOnLaunch })}><span /></button></div>
          <div className="setting-row args-row"><div className="setting-label"><strong>{t('launchArgs')}</strong><p>{t('argsDescription')}</p></div><div className="args-input-wrap"><TerminalSquare size={15} /><input value={state.settings.launchArgs} onChange={(e) => onSettings({ launchArgs: e.target.value })} placeholder={t('argsPlaceholder')} spellCheck={false} /></div></div>
        </section>
        <section className="settings-section language-section"><div className="settings-section-head"><div className="section-icon"><Languages size={17} /></div><div><span className="eyebrow">{t('language')}</span><p>Idioma dos rótulos do aplicativo</p></div></div>
          <div className="language-options"><button className={`language-choice ${state.settings.language === 'pt-BR' ? 'selected' : ''}`} onClick={() => onSettings({ language: 'pt-BR' })}><span className="language-code">PT</span><span><strong>{t('languagePt')}</strong><small>Idioma do sistema</small></span>{state.settings.language === 'pt-BR' && <span className="language-selected">✓</span>}</button><button className={`language-choice ${state.settings.language === 'en' ? 'selected' : ''}`} onClick={() => onSettings({ language: 'en' })}><span className="language-code">EN</span><span><strong>{t('languageEn')}</strong><small>Application language</small></span>{state.settings.language === 'en' && <span className="language-selected">✓</span>}</button></div>
        </section>
        <section className="settings-section"><div className="settings-section-head"><div className="section-icon"><RefreshCw size={17} /></div><div><span className="eyebrow">{t('updatesTitle')}</span><p>{t('automaticUpdatesDescription')}</p></div></div>
          <div className="setting-row"><div className="setting-label"><strong>{t('checkUpdates')}</strong><p>{t('manualUpdateDescription')}</p></div><button className="button button-primary" disabled={checkingUpdates} onClick={onCheckUpdates}><RefreshCw size={14} className={checkingUpdates ? 'spinning' : ''} />{checkingUpdates ? t('checkingUpdates') : t('checkUpdates')}</button></div>
        </section>
      </div>
      <aside className="settings-aside"><div className="settings-aside-top"><div className="settings-aside-icon"><SlidersHorizontal size={19} /></div><span className="eyebrow">SA LAUNCHER</span></div><h3>{t('settingsTitle')}</h3><p>{t('resetDescription')}</p><div className="settings-aside-rule" /><div className="local-data"><Globe2 size={15} /><span>DADOS LOCAIS</span><b>●</b></div><small>Suas preferências ficam neste dispositivo.</small><button className="reset-text" onClick={onConfirmReset}><RotateCcw size={14} />{t('resetSettings')}</button></aside>
    </div>
    <div className="settings-footer"><span>CONFIGURAÇÕES DO SA LAUNCHER</span><span>ALTERAÇÕES SALVAS AUTOMATICAMENTE</span></div>
  </div>;
}
