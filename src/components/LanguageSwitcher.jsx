import { LANGS } from '../data/catalog'
import { useApp } from '../context/AppContext'

export default function LanguageSwitcher({ compact = false }) {
  const { lang, setLang, t } = useApp()
  return (
    <label className="inline-flex items-center gap-2 text-sm">
      {!compact && <span className="sr-only">{t('language')}</span>}
      <select
        aria-label={t('language')}
        className="touch-target rounded-full border border-paddy/20 bg-white/90 px-3 py-1.5 text-sm dark:border-white/15 dark:bg-stone-900"
        value={lang}
        onChange={(e) => setLang(e.target.value)}
      >
        {LANGS.map((l) => (
          <option key={l.id} value={l.id}>
            {l.native}
          </option>
        ))}
      </select>
    </label>
  )
}
