import { useI18n } from '../i18n.jsx'

// Insignia de verificación del abogado en el Registro Público de la Abogacía (simulado).
// El texto del tooltip está en src/locales (clave verified.tooltip).
export default function VerifiedBadge({ className = 'badge-verified' }) {
  const { t } = useI18n()
  return (
    <span className={className} title={t('verified.tooltip')}>
      <span aria-hidden="true">✅</span> {t('verified.label')}
    </span>
  )
}
