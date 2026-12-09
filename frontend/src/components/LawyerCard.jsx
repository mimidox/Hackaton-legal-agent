import { forwardRef } from 'react'
import Avatar from './Avatar.jsx'
import VerifiedBadge from './VerifiedBadge.jsx'
import { lawyerSpecialty, lawyerTags } from '../data/lawyers.js'
import { useI18n } from '../i18n.jsx'
import { formatBs } from '../utils/format.js'

const LawyerCard = forwardRef(function LawyerCard(
  { lawyer, isActive, style, overlays, handlers },
  ref
) {
  const { t, locale } = useI18n()
  return (
    <div
      ref={ref}
      className={`lawyer-card${isActive ? ' active' : ''}`}
      style={style}
      {...(isActive ? handlers : {})}
    >
      <div className="card-top" style={{ background: lawyer.gradient }}>
        {lawyer.matricula && <VerifiedBadge />}
        {lawyer.isNew && <span className="tag-new card-new">{t('card.new')}</span>}
        <Avatar lawyer={lawyer} size={104} className="card-avatar-img" />
      </div>

      <div className="card-body">
        <h2 className="card-name">{lawyer.name}</h2>
        <p className="card-specialty">{lawyerSpecialty(lawyer, t)}</p>

        <div className="card-meta">
          <span className="card-price">{t('card.perSession', { price: formatBs(lawyer.priceAmount, locale) })}</span>
          <span className="card-rating">
            {lawyer.rating > 0 ? t('card.rating', { rating: lawyer.rating, cases: lawyer.casesCount }) : t('card.newProfile')}
          </span>
        </div>

        <div className="card-tags">
          {lawyerTags(lawyer).map((tag) => (
            <span className="tag" key={tag}>{t(tag)}</span>
          ))}
        </div>
      </div>

      <div className="overlay overlay-match" style={{ opacity: overlays?.match ?? 0 }}>
        {t('card.overlay.match')}
      </div>
      <div className="overlay overlay-pass" style={{ opacity: overlays?.pass ?? 0 }}>
        {t('card.overlay.pass')}
      </div>
      <div className="overlay overlay-super" style={{ opacity: overlays?.superLike ?? 0 }}>
        {t('card.overlay.super')}
      </div>
    </div>
  )
})

export default LawyerCard
