import { useState } from 'react'
import { useI18n } from '../i18n.jsx'
import { verifyInRegistry } from '../data/sraRegistry.js'
import { lawyerLanguages, specialties, specialtyFromKeys } from '../data/lawyers.js'
import { removeRegisteredLawyer, saveRegisteredLawyer } from '../data/lawyerStore.js'
import { formatBs } from '../utils/format.js'
import Avatar from './Avatar.jsx'
import VerifiedBadge from './VerifiedBadge.jsx'

const PRICE_MIN = 50
const PRICE_MAX = 2000

// claves: se muestran con t(`modality.${m}`)
const modalities = ['online', 'presencial', 'ambas']
const titles = ['dra.', 'dr.', 'abg.']

const steps = ['panel.steps.0', 'panel.steps.1', 'panel.steps.2']

function emptyProfile() {
  return {
    title: 'dra.',
    specialtyKeys: [],
    description: '',
    price: '',
    languages: ['es'],
    modality: 'online',
    firstFree: false,
  }
}

function profileFromLawyer(lawyer) {
  const title = titles.find((t) => lawyer.name.startsWith(`${t} `)) ?? 'abg.'
  return {
    title,
    specialtyKeys: lawyer.specialtyKeys,
    description: lawyer.description ?? '',
    price: String(lawyer.priceAmount),
    languages: lawyer.languages,
    modality: lawyer.modality,
    firstFree: Boolean(lawyer.firstFree),
  }
}

function toggle(list, value) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}

export default function LawyerPanel({
  lawyers,
  registeredLawyers,
  onRegisteredChange,
  onClose,
  onGoToExplore,
}) {
  const { t, locale } = useI18n()
  const [step, setStep] = useState(0)
  const [matricula, setMatricula] = useState('')
  const [ci, setCi] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [verifyError, setVerifyError] = useState('')
  const [registro, setRegistro] = useState(null)
  const [existing, setExisting] = useState(null)
  const [profile, setProfile] = useState(emptyProfile)
  const [profileError, setProfileError] = useState('')
  const [published, setPublished] = useState(null)

  async function handleVerify(event) {
    event.preventDefault()
    setVerifyError('')
    if (!matricula.trim() || !ci.trim()) {
      setVerifyError(t('panel.error.missingIds'))
      return
    }

    setVerifying(true)
    const result = await verifyInRegistry({ matricula, ci })
    setVerifying(false)

    if (!result.ok) {
      setVerifyError(t(`registry.${result.motivo}`))
      return
    }

    const record = result.registro
    const seeded = lawyers.find((l) => l.matricula === record.matricula && !l.isNew)
    if (seeded) {
      setVerifyError(t('panel.error.alreadyPublished'))
      return
    }

    const mine = registeredLawyers.find((l) => l.matricula === record.matricula) ?? null
    setRegistro(record)
    setExisting(mine)
    setProfile(mine ? profileFromLawyer(mine) : emptyProfile())
    setStep(1)
  }

  function handleProfile(event) {
    event.preventDefault()
    setProfileError('')
    const price = Number(profile.price)

    if (profile.specialtyKeys.length === 0) {
      setProfileError(t('panel.error.specialty'))
      return
    }
    if (profile.description.trim().length < 20) {
      setProfileError(t('panel.error.description'))
      return
    }
    if (!Number.isFinite(price) || price < PRICE_MIN || price > PRICE_MAX) {
      setProfileError(t('panel.error.price', { min: formatBs(PRICE_MIN, locale), max: formatBs(PRICE_MAX, locale) }))
      return
    }
    if (profile.languages.length === 0) {
      setProfileError(t('panel.error.languages'))
      return
    }
    setStep(2)
  }

  function buildLawyerData() {
    return {
      matricula: registro.matricula,
      name: `${profile.title} ${registro.nombre}`,
      specialtyKeys: specialties.map((s) => s.key).filter((k) => profile.specialtyKeys.includes(k)),
      description: profile.description.trim(),
      priceAmount: Math.round(Number(profile.price)),
      languages: lawyerLanguages.filter((lang) => profile.languages.includes(lang)),
      modality: profile.modality,
      firstFree: profile.firstFree,
      departamento: registro.departamento,
    }
  }

  function handlePublish() {
    const { lawyers: next, lawyer } = saveRegisteredLawyer(buildLawyerData(), registeredLawyers)
    onRegisteredChange(next, lawyer.id)
    setPublished(lawyer)
    setExisting(lawyer)
  }

  function handleUnpublish(lawyer) {
    const next = removeRegisteredLawyer(lawyer.id, registeredLawyers)
    onRegisteredChange(next)
    if (existing?.id === lawyer.id) {
      setExisting(null)
      setPublished(null)
      setStep(0)
      setRegistro(null)
      setMatricula('')
      setCi('')
    }
  }

  const preview = registro && step === 2 ? { ...buildLawyerData(), id: 0, gradient: existing?.gradient ?? 'linear-gradient(135deg, var(--blue), var(--pink))' } : null

  return (
    <section className="lawyer-panel">
      <button className="lawyer-back-button" type="button" onClick={onClose}>
        {t('common.backToProfile')}
      </button>

      <div className="appointment-heading">
        <span className="appointment-step">{t('panel.step')}</span>
        <h2>{t('panel.title')}</h2>
        <p>{t('panel.intro')}</p>
      </div>

      <ol className="panel-steps">
        {steps.map((label, i) => (
          <li
            key={label}
            className={`panel-step${i === step ? ' panel-step-active' : ''}${i < step || published ? ' panel-step-done' : ''}`}
          >
            <span>{i + 1}</span> {t(label)}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <form className="appointment-form" onSubmit={handleVerify}>
          <h3>{t('panel.step1.title')}</h3>
          <label>
            {t('panel.matricula')}
            <input
              value={matricula}
              onChange={(e) => setMatricula(e.target.value)}
              placeholder="RPA-LP-00000"
              autoComplete="off"
            />
          </label>
          <label>
            {t('panel.ci')}
            <input
              value={ci}
              onChange={(e) => setCi(e.target.value)}
              inputMode="numeric"
              placeholder="1234567"
              autoComplete="off"
            />
          </label>
          <p className="panel-hint">
            {t('panel.hint')}
          </p>
          {verifyError && <p className="appointment-error" role="alert">✗ {verifyError}</p>}
          <button className="appointment-primary-button" type="submit" disabled={verifying}>
            {verifying ? t('lawyerProfile.checking') : t('panel.verify')}
          </button>
        </form>
      )}

      {step === 1 && registro && (
        <form className="appointment-form" onSubmit={handleProfile}>
          <h3>{t('panel.step2.title')}</h3>
          <p className="panel-verified">
            {t('panel.verified', { matricula: registro.matricula, department: registro.departamento, since: registro.desde })}
          </p>

          <div className="panel-name-row">
            <label>
              {t('panel.titleLabel')}
              <select
                value={profile.title}
                onChange={(e) => setProfile({ ...profile, title: e.target.value })}
              >
                {titles.map((title) => <option key={title} value={title}>{title}</option>)}
              </select>
            </label>
            <label className="panel-name">
              {t('panel.nameFromRegistry')}
              <input value={registro.nombre} readOnly />
            </label>
          </div>

          <fieldset className="panel-fieldset">
            <legend>{t('panel.specialties')}</legend>
            <div className="filter-chips">
              {specialties.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  className={`filter-chip${profile.specialtyKeys.includes(s.key) ? ' filter-chip-active' : ''}`}
                  aria-pressed={profile.specialtyKeys.includes(s.key)}
                  onClick={() => setProfile({ ...profile, specialtyKeys: toggle(profile.specialtyKeys, s.key) })}
                >
                  {t(`specialty.${s.key}`)}
                </button>
              ))}
            </div>
          </fieldset>

          <label>
            {t('panel.description')}
            <textarea
              rows={3}
              value={profile.description}
              onChange={(e) => setProfile({ ...profile, description: e.target.value })}
              placeholder={t('panel.descriptionPlaceholder')}
            />
          </label>

          <label>
            {t('panel.price')}
            <input
              type="number"
              min={PRICE_MIN}
              max={PRICE_MAX}
              step={10}
              value={profile.price}
              onChange={(e) => setProfile({ ...profile, price: e.target.value })}
              placeholder="300"
            />
          </label>

          <fieldset className="panel-fieldset">
            <legend>{t('panel.languages')}</legend>
            <div className="filter-chips">
              {lawyerLanguages.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  className={`filter-chip${profile.languages.includes(lang) ? ' filter-chip-active' : ''}`}
                  aria-pressed={profile.languages.includes(lang)}
                  onClick={() => setProfile({ ...profile, languages: toggle(profile.languages, lang) })}
                >
                  {t(`language.${lang}`)}
                </button>
              ))}
            </div>
          </fieldset>

          <label>
            {t('panel.modality')}
            <select
              value={profile.modality}
              onChange={(e) => setProfile({ ...profile, modality: e.target.value })}
            >
              {modalities.map((m) => <option key={m} value={m}>{t(`modality.${m}`)}</option>)}
            </select>
          </label>

          <label className="filter-check">
            <input
              type="checkbox"
              checked={profile.firstFree}
              onChange={(e) => setProfile({ ...profile, firstFree: e.target.checked })}
            />
            {t('tag.firstFree')}
          </label>

          {profileError && <p className="appointment-error" role="alert">{profileError}</p>}
          <div className="panel-actions">
            <button type="button" className="lawyer-recheck-button" onClick={() => setStep(0)}>
              {t('panel.backStep')}
            </button>
            <button className="appointment-primary-button" type="submit">
              {t('panel.reviewContinue')}
            </button>
          </div>
        </form>
      )}

      {step === 2 && preview && (
        <div className="appointment-form">
          <h3>{t('panel.step3.title')}</h3>
          {published ? (
            <p className="panel-verified" role="status">
              {t('panel.publishedNotice')}
            </p>
          ) : (
            <p>{t('panel.previewIntro')}</p>
          )}

          <div className="panel-preview">
            <Avatar lawyer={preview} size={56} />
            <div>
              <strong>{preview.name}</strong> <span className="tag-new">{t('card.new')}</span>
              <p>{specialtyFromKeys(preview.specialtyKeys, t)}</p>
              <p>
                <strong>{t('card.perSession', { price: formatBs(preview.priceAmount, locale) })}</strong> · {t(`modality.${preview.modality}`)}
                {preview.firstFree ? ` · ${t('lawyers.firstFreeShort')}` : ''}
              </p>
              <p>{preview.languages.map((lang) => t(`language.${lang}`)).join(', ')}</p>
              <VerifiedBadge className="lawyer-verified" />
            </div>
          </div>

          {published ? (
            <div className="panel-actions">
              <button type="button" className="lawyer-recheck-button" onClick={() => handleUnpublish(published)}>
                {t('panel.unpublish')}
              </button>
              <button type="button" className="appointment-primary-button" onClick={onGoToExplore}>
                {t('panel.seeInExplore')}
              </button>
            </div>
          ) : (
            <div className="panel-actions">
              <button type="button" className="lawyer-recheck-button" onClick={() => setStep(1)}>
                {t('panel.edit')}
              </button>
              <button type="button" className="appointment-primary-button" onClick={handlePublish}>
                {existing ? t('panel.saveChanges') : t('panel.publish')}
              </button>
            </div>
          )}
        </div>
      )}

      {registeredLawyers.length > 0 && (
        <div className="appointment-form">
          <h3>{t('panel.publishedList')}</h3>
          {registeredLawyers.map((lawyer) => (
            <div className="panel-published-row" key={lawyer.id}>
              <Avatar lawyer={lawyer} size={36} />
              <div>
                <strong>{lawyer.name}</strong>
                <span>{lawyer.matricula} · {formatBs(lawyer.priceAmount, locale)}</span>
              </div>
              <button type="button" className="filter-clear" onClick={() => handleUnpublish(lawyer)}>
                {t('panel.unpublish')}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
