import { useI18n } from '../i18n.jsx'

export default function EmptyState({ onReset }) {
  const { t } = useI18n()
  return (
    <div className="empty-state">
      <div className="empty-emoji">🎉</div>
      <p className="empty-title">{t('empty.title')}</p>
      <p className="empty-subtitle">{t('empty.subtitle')}</p>
      <button className="empty-reset" onClick={onReset}>
        {t('empty.reset')}
      </button>
    </div>
  )
}
