import { forwardRef } from 'react'
import ppl1 from '../assets/ppl_photos/ppl1.jpg'
import ppl2 from '../assets/ppl_photos/ppl2.jpg'
import ppl3 from '../assets/ppl_photos/ppl3.jpg'

// Fotos disponibles. Si tienes más abogados que fotos, se repiten en ciclo.
const photos = [ppl1, ppl2, ppl3]

const LawyerCard = forwardRef(function LawyerCard(
  { lawyer, isActive, style, overlays, handlers },
  ref
) {
  const photo = photos[(lawyer.id - 1) % photos.length]

  return (
    <div
      ref={ref}
      className={`lawyer-card${isActive ? ' active' : ''}`}
      style={style}
      {...(isActive ? handlers : {})}
    >
      <div className="card-top" style={{ background: lawyer.gradient }}>
        {lawyer.verifiedPublicRegistry && (
          <span
            className="badge-verified"
            title="Verificación estatal: abogado validado contra el Registro Público del Ministerio de Justicia de Bolivia (D.S. N° 100)"
          >
            <span role="img" aria-label="verificación estatal">✅</span> verificación estatal
          </span>
        )}
        <img className="card-avatar-img" src={photo} alt={lawyer.name} />
      </div>

      <div className="card-body">
        <h2 className="card-name">{lawyer.name}</h2>
        <p className="card-specialty">{lawyer.specialty}</p>

        <div className="card-meta">
          <span className="card-price">{lawyer.price}</span>
          <span className="card-rating">⭐ {lawyer.rating} · {lawyer.cases}</span>
        </div>

        <div className="card-tags">
          {lawyer.tags.map((tag) => (
            <span className="tag" key={tag}>{tag}</span>
          ))}
        </div>
      </div>

      <div className="overlay overlay-match" style={{ opacity: overlays?.match ?? 0 }}>
        ✓ MATCH
      </div>
      <div className="overlay overlay-pass" style={{ opacity: overlays?.pass ?? 0 }}>
        ✗ PASAR
      </div>
      <div className="overlay overlay-super" style={{ opacity: overlays?.superLike ?? 0 }}>
        ⭐ SUPER
      </div>
    </div>
  )
})

export default LawyerCard