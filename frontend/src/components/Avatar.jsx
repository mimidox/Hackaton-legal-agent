import { initials } from '../utils/format.js'

// Círculo con las iniciales del abogado sobre su degradado.
// Reemplaza a las fotos: evita usar imágenes de personas reales.
export default function Avatar({ lawyer, size = 48, className = '' }) {
  return (
    <div
      className={`avatar${className ? ` ${className}` : ''}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.38),
        background: lawyer.gradient,
      }}
      role="img"
      aria-label={lawyer.name}
    >
      {initials(lawyer.name)}
    </div>
  )
}
