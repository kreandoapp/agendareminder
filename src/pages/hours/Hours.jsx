import { useEffect, useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import './Hours.css'

import { API_URL } from '../../config/api'
const DEFAULT_OPEN_TIME = '09:00'
const DEFAULT_CLOSE_TIME = '20:00'

const WEEK_DAYS = [
  { value: 1, key: 'monday' },
  { value: 2, key: 'tuesday' },
  { value: 3, key: 'wednesday' },
  { value: 4, key: 'thursday' },
  { value: 5, key: 'friday' },
  { value: 6, key: 'saturday' },
  { value: 7, key: 'sunday' },
]

const createBlock = (open_time = DEFAULT_OPEN_TIME, close_time = DEFAULT_CLOSE_TIME) => ({
  open_time,
  close_time,
})

function normalizeTime(time, fallback = '') {
  return time ? String(time).slice(0, 5) : fallback
}

function createDefaultDays() {
  return WEEK_DAYS.map(({ value }) => ({
    day_of_week: value,
    is_open: true,
    open_time: DEFAULT_OPEN_TIME,
    close_time: DEFAULT_CLOSE_TIME,
    blocks: [createBlock()],
  }))
}

function normalizeDays(data) {
  const source = Array.isArray(data) ? data : []

  return WEEK_DAYS.map(({ value }) => {
    const existing = source.find((item) => Number(item.day_of_week) === value)

    if (!existing) {
      return {
        day_of_week: value,
        is_open: true,
        open_time: DEFAULT_OPEN_TIME,
        close_time: DEFAULT_CLOSE_TIME,
        blocks: [createBlock()],
      }
    }

    const isOpen = Number(existing.is_open) === 1 || existing.is_open === true
    let blocks = Array.isArray(existing.blocks)
      ? existing.blocks.map((block) => ({
          open_time: normalizeTime(block.open_time, DEFAULT_OPEN_TIME),
          close_time: normalizeTime(block.close_time, DEFAULT_CLOSE_TIME),
        }))
      : []

    // Compatibilidad con registros antiguos sin bloques.
    if (isOpen && blocks.length === 0) {
      blocks = [
        createBlock(
          normalizeTime(existing.open_time, DEFAULT_OPEN_TIME),
          normalizeTime(existing.close_time, DEFAULT_CLOSE_TIME)
        ),
      ]
    }

    return {
      day_of_week: value,
      is_open: isOpen,
      open_time: normalizeTime(existing.open_time, DEFAULT_OPEN_TIME),
      close_time: normalizeTime(existing.close_time, DEFAULT_CLOSE_TIME),
      blocks: isOpen ? blocks : [],
    }
  })
}

function preparePayload(days) {
  return {
    days: days.map((day) => {
      const blocks = day.is_open
        ? day.blocks.map((block) => ({
            open_time: normalizeTime(block.open_time),
            close_time: normalizeTime(block.close_time),
          }))
        : []

      return {
        day_of_week: Number(day.day_of_week),
        is_open: Boolean(day.is_open),
        // Campos heredados para mantener compatibilidad con el esquema anterior.
        open_time: blocks[0]?.open_time ?? null,
        close_time: blocks.length ? blocks[blocks.length - 1].close_time : null,
        blocks,
      }
    }),
  }
}

export default function Hours() {
  const { t } = useLanguage()

  const [days, setDays] = useState(createDefaultDays())
  const [applyOpenTime, setApplyOpenTime] = useState(DEFAULT_OPEN_TIME)
  const [applyCloseTime, setApplyCloseTime] = useState(DEFAULT_CLOSE_TIME)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [applyingAll, setApplyingAll] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const getToken = () => localStorage.getItem('access_token')

  const getDayName = (dayOfWeek) => {
    const day = WEEK_DAYS.find((item) => item.value === Number(dayOfWeek))
    return day ? t(`hours.days.${day.key}`) : t('hours.thisDay')
  }

  const isValidTime = (value) =>
    typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)

  const validateDays = (currentDays) => {
    for (const day of currentDays) {
      if (!day.is_open) continue

      if (!Array.isArray(day.blocks) || day.blocks.length === 0) {
        return `${getDayName(day.day_of_week)}: añadí al menos un horario.`
      }

      const sorted = [...day.blocks].sort((a, b) =>
        String(a.open_time).localeCompare(String(b.open_time))
      )

      for (const block of sorted) {
        if (!isValidTime(block.open_time) || !isValidTime(block.close_time)) {
          return `${getDayName(day.day_of_week)}: completá correctamente las horas.`
        }

        if (block.open_time >= block.close_time) {
          return `${getDayName(day.day_of_week)}: la apertura debe ser anterior al cierre.`
        }
      }

      for (let index = 1; index < sorted.length; index += 1) {
        if (sorted[index].open_time < sorted[index - 1].close_time) {
          return `${getDayName(day.day_of_week)}: los horarios no pueden superponerse.`
        }
      }
    }

    return null
  }

  const loadHours = async () => {
    setLoading(true)
    setError('')

    try {
      const token = getToken()
      if (!token) throw new Error(t('hours.errors.sessionExpired'))

      const response = await fetch(`${API_URL}?action=business-hours`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      })
      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.message || t('hours.errors.loadHours'))
      }

      const normalized = normalizeDays(result.data)
      setDays(normalized)

      const firstOpenDay = normalized.find((day) => day.is_open && day.blocks.length)
      if (firstOpenDay) {
        setApplyOpenTime(firstOpenDay.blocks[0].open_time)
        setApplyCloseTime(firstOpenDay.blocks[firstOpenDay.blocks.length - 1].close_time)
      }
    } catch (err) {
      console.error('Error loading business hours:', err)
      setError(err.message || t('hours.errors.loadHours'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadHours()
    // La carga inicial se ejecuta al montar el componente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const updateDay = (dayOfWeek, updater) => {
    setSuccess('')
    setError('')
    setDays((current) =>
      current.map((day) =>
        Number(day.day_of_week) === Number(dayOfWeek) ? updater(day) : day
      )
    )
  }

  const handleBlockChange = (dayOfWeek, blockIndex, field, value) => {
    updateDay(dayOfWeek, (day) => ({
      ...day,
      blocks: day.blocks.map((block, index) =>
        index === blockIndex ? { ...block, [field]: value } : block
      ),
    }))
  }

  const handleAddBlock = (dayOfWeek) => {
    updateDay(dayOfWeek, (day) => {
      const last = day.blocks[day.blocks.length - 1]
      return {
        ...day,
        blocks: [
          ...day.blocks,
          createBlock(last?.close_time || DEFAULT_OPEN_TIME, DEFAULT_CLOSE_TIME),
        ],
      }
    })
  }

  const handleRemoveBlock = (dayOfWeek, blockIndex) => {
    updateDay(dayOfWeek, (day) => ({
      ...day,
      blocks: day.blocks.filter((_, index) => index !== blockIndex),
    }))
  }

  const handleToggleDay = (dayOfWeek) => {
    updateDay(dayOfWeek, (day) => {
      const isOpen = !day.is_open
      return {
        ...day,
        is_open: isOpen,
        blocks: isOpen ? (day.blocks.length ? day.blocks : [createBlock()]) : [],
      }
    })
  }

  const saveDays = async (nextDays, successMessage) => {
    setError('')
    const validationError = validateDays(nextDays)

    if (validationError) {
      setError(validationError)
      return false
    }

    const token = getToken()
    if (!token) {
      setError(t('hours.errors.sessionExpiredSave'))
      return false
    }

    try {
      const payload = preparePayload(nextDays)
      const response = await fetch(`${API_URL}?action=business-hours`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })
      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.message || t('hours.errors.saveHours'))
      }

      setDays(normalizeDays(Array.isArray(result.data) ? result.data : payload.days))
      setSuccess(successMessage || t('hours.success.saved'))
      return true
    } catch (err) {
      console.error('Error saving business hours:', err)
      setError(err.message || t('hours.errors.saveHours'))
      return false
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setSuccess('')
    setError('')
    try {
      await saveDays(days, t('hours.success.saved'))
    } finally {
      setSaving(false)
    }
  }

  const handleApplyToAll = async () => {
    setApplyingAll(true)
    setSuccess('')
    setError('')

    try {
      if (!isValidTime(applyOpenTime) || !isValidTime(applyCloseTime)) {
        setError(t('hours.errors.selectTimes'))
        return
      }

      if (applyOpenTime >= applyCloseTime) {
        setError(t('hours.errors.openBeforeCloseGlobal'))
        return
      }

      const nextDays = WEEK_DAYS.map(({ value }) => ({
        day_of_week: value,
        is_open: true,
        open_time: applyOpenTime,
        close_time: applyCloseTime,
        blocks: [createBlock(applyOpenTime, applyCloseTime)],
      }))

      setDays(nextDays)
      const saved = await saveDays(nextDays, t('hours.success.appliedToAll'))
      if (!saved) await loadHours()
    } finally {
      setApplyingAll(false)
    }
  }

  if (loading) {
    return (
      <div className="hours-page">
        <div className="hours-loading">
          <div className="hours-spinner" />
          <span>{t('hours.loading')}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="hours-page">
      <div className="hours-header">
        <div className="hours-heading">
          <div className="hours-eyebrow">{t('hours.eyebrow')}</div>
          <h1 className="hours-title">
            <span className="hours-title-icon" aria-hidden="true">
              🕐
            </span>
            <span>{t('hours.title')}</span>
          </h1>
          <p className="hours-description">{t('hours.description')}</p>
        </div>

        <button
          type="button"
          className="hours-save-button"
          onClick={handleSave}
          disabled={saving || applyingAll}
        >
          {saving ? t('common.saving') : t('hours.saveButton')}
        </button>
      </div>

      {error && (
        <div className="hours-message hours-message-error" role="alert">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="hours-message hours-message-success" role="status">
          <span>✓</span>
          <span>{success}</span>
        </div>
      )}

      <section className="hours-global-card">
        <div className="hours-global-header">
          <div>
            <h2>{t('hours.applyAll.title')}</h2>
            <p>{t('hours.applyAll.description')}</p>
          </div>
          <span className="hours-global-icon">📅</span>
        </div>

        <div className="hours-global-form">
          <div className="hours-field">
            <label htmlFor="global-open">{t('hours.fields.from')}</label>
            <input
              id="global-open"
              type="time"
              value={applyOpenTime}
              onChange={(event) => setApplyOpenTime(event.target.value)}
              disabled={applyingAll || saving}
            />
          </div>

          <div className="hours-field">
            <label htmlFor="global-close">{t('hours.fields.until')}</label>
            <input
              id="global-close"
              type="time"
              value={applyCloseTime}
              onChange={(event) => setApplyCloseTime(event.target.value)}
              disabled={applyingAll || saving}
            />
          </div>

          <button
            type="button"
            className="hours-apply-button"
            onClick={handleApplyToAll}
            disabled={applyingAll || saving}
          >
            {applyingAll ? t('hours.applyAll.applying') : t('hours.applyAll.button')}
          </button>
        </div>
      </section>

      <section className="hours-days-section">
        <div className="hours-section-header">
          <div>
            <h2>{t('hours.weekly.title')}</h2>
            <p>{t('hours.weekly.description')}</p>
          </div>
        </div>

        <div className="hours-days-list">
          {days.map((day) => {
            const dayInfo = WEEK_DAYS.find(
              (item) => item.value === Number(day.day_of_week)
            )

            return (
              <article
                key={day.day_of_week}
                className={`hours-day-card ${day.is_open ? 'is-open' : 'is-closed'}`}
              >
                <div className="hours-day-top">
                  <div className="hours-day-info">
                    <div className="hours-day-icon">{day.is_open ? '🟢' : '⚪'}</div>
                    <div>
                      <strong>{dayInfo ? t(`hours.days.${dayInfo.key}`) : ''}</strong>
                      <span>
                        {day.is_open ? t('hours.status.open') : t('hours.status.closed')}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`hours-toggle ${day.is_open ? 'active' : ''}`}
                    onClick={() => handleToggleDay(day.day_of_week)}
                    disabled={saving || applyingAll}
                    aria-pressed={day.is_open}
                    aria-label={
                      day.is_open
                        ? t('hours.aria.closeDay', {
                            day: dayInfo ? t(`hours.days.${dayInfo.key}`) : '',
                          })
                        : t('hours.aria.openDay', {
                            day: dayInfo ? t(`hours.days.${dayInfo.key}`) : '',
                          })
                    }
                  >
                    <span />
                  </button>
                </div>

                {day.is_open ? (
                  <div className="hours-day-content">
                    <div className="hours-blocks-list">
                      {day.blocks.map((block, index) => (
                        <div className="hours-time-block" key={index}>
                          <div className="hours-time-block-heading">
                            <span>Horario {index + 1}</span>
                            {day.blocks.length > 1 && (
                              <button
                                type="button"
                                className="hours-block-remove"
                                onClick={() => handleRemoveBlock(day.day_of_week, index)}
                                disabled={saving || applyingAll}
                                aria-label={`Eliminar horario ${index + 1}`}
                                title="Eliminar horario"
                              >
                                ×
                              </button>
                            )}
                          </div>

                          <div className="hours-time-block-fields">
                            <div className="hours-field">
                              <label>{t('hours.fields.from')}</label>
                              <input
                                type="time"
                                value={block.open_time}
                                onChange={(event) =>
                                  handleBlockChange(
                                    day.day_of_week,
                                    index,
                                    'open_time',
                                    event.target.value
                                  )
                                }
                                disabled={saving || applyingAll}
                              />
                            </div>

                            <span className="hours-separator">→</span>

                            <div className="hours-field">
                              <label>{t('hours.fields.until')}</label>
                              <input
                                type="time"
                                value={block.close_time}
                                onChange={(event) =>
                                  handleBlockChange(
                                    day.day_of_week,
                                    index,
                                    'close_time',
                                    event.target.value
                                  )
                                }
                                disabled={saving || applyingAll}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="hours-add-block-button"
                      onClick={() => handleAddBlock(day.day_of_week)}
                      disabled={saving || applyingAll}
                    >
                      <span>+</span> Añadir horario
                    </button>
                  </div>
                ) : (
                  <div className="hours-closed-label">{t('hours.closedBusiness')}</div>
                )}
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
