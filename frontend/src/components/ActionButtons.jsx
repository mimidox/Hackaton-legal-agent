import { useI18n } from '../i18n.jsx'

export default function ActionButtons({ onPass, onSuperLike, onLike, disabled }) {
  const { t } = useI18n()
  return (
    <div className="action-buttons">
      <button
        className="action-btn action-nope"
        onClick={onPass}
        disabled={disabled}
        aria-label={t('actions.pass')}
      >
        ✗
      </button>
      <button
        className="action-btn action-super"
        onClick={onSuperLike}
        disabled={disabled}
        aria-label={t('actions.super')}
      >
        ⭐
      </button>
      <button
        className="action-btn action-like"
        onClick={onLike}
        disabled={disabled}
        aria-label={t('actions.like')}
      >
        ♥
      </button>
    </div>
  )
}
