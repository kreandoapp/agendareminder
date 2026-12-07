import { useEffect, useState } from 'react'

import './TrialBanner.css'

import { API_URL } from '../../config/api'

const USAGE_ITEMS = [
  { key: 'appointments', label: 'Citas', icon: '▦' },

  { key: 'customers', label: 'Clientes', icon: '♟' },

  { key: 'employees', label: 'Empleados', icon: '♙' },

  { key: 'services', label: 'Servicios', icon: '✂' },

  { key: 'whatsapp', label: 'WhatsApp', icon: '◉' },

  { key: 'custom_templates', label: 'Plantillas', icon: '▤' },
]

function getRemainingDays(data) {
  const value = Number(data?.days_remaining)

  if (
    data?.days_remaining !== undefined &&
    data?.days_remaining !== null &&
    Number.isFinite(value)
  ) {
    return Math.max(0, Math.ceil(value))
  }

  const endDate = data?.trial?.end_trial

  if (!endDate) return null

  const end = new Date(String(endDate).replace(' ', 'T'))

  if (Number.isNaN(end.getTime())) return null

  return Math.max(
    0,

    Math.ceil((end.getTime() - Date.now()) / 86400000)
  )
}

function getDuration(data) {
  const value = Number(data?.settings?.duration_days)

  if (Number.isFinite(value) && value > 0) {
    return value
  }

  const startDate = data?.trial?.start_trial

  const endDate = data?.trial?.end_trial

  if (!startDate || !endDate) return null

  const start = new Date(String(startDate).replace(' ', 'T'))

  const end = new Date(String(endDate).replace(' ', 'T'))

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return null
  }

  return Math.ceil((end.getTime() - start.getTime()) / 86400000)
}

function isTrialActive(data) {
  const status = data?.trial?.status ?? data?.status

  return (
    data?.trial_active === true ||
    data?.trial_active === 1 ||
    data?.trial_active === '1' ||
    status === 'trialing' ||
    status === 'active'
  )
}

function getResourceValue(resource, field) {
  if (resource === null || resource === undefined) {
    return null
  }

  if (typeof resource === 'number' || typeof resource === 'string') {
    return field === 'used' && Number.isFinite(Number(resource)) ? Number(resource) : null
  }

  const aliases = {
    used: ['used', 'usage', 'consumed', 'current', 'count'],

    limit: ['limit', 'max', 'maximum', 'allowed'],
  }

  for (const key of aliases[field] ?? []) {
    const value = resource[key]

    if (value !== undefined && value !== null && Number.isFinite(Number(value))) {
      return Number(value)
    }
  }

  return null
}

function getResourceUsage(usage, item) {
  const resource = usage?.[item.key]

  const usedAliases = [`${item.key}\_used`, `${item.key}\_usage`]

  const limitAliases = [`${item.key}\_limit`, `${item.key}\_max`]

  let used = getResourceValue(resource, 'used')

  let limit = getResourceValue(resource, 'limit')

  if (used === null) {
    for (const key of usedAliases) {
      if (
        usage?.[key] !== undefined &&
        usage?.[key] !== null &&
        Number.isFinite(Number(usage[key]))
      ) {
        used = Number(usage[key])

        break
      }
    }
  }

  if (limit === null) {
    for (const key of limitAliases) {
      if (
        usage?.[key] !== undefined &&
        usage?.[key] !== null &&
        Number.isFinite(Number(usage[key]))
      ) {
        limit = Number(usage[key])

        break
      }
    }
  }

  return {
    used: used === null ? 0 : Math.max(0, used),

    limit,
  }
}

function formatNumber(value) {
  return new Intl.NumberFormat('es-ES').format(value)
}

export default function TrialBanner({ onChoosePlan }) {
  const [trialData, setTrialData] = useState(null)

  const [usageData, setUsageData] = useState(null)
  const [usageMode, setUsageMode] = useState(null)

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const [usageError, setUsageError] = useState('')

  useEffect(() => {
    let mounted = true

    async function fetchEndpoint(action, token) {
      const response = await fetch(
        `${API_URL}?action=${action}`,

        {
          method: 'GET',

          headers: {
            Authorization: `Bearer ${token}`,

            Accept: 'application/json',
          },

          cache: 'no-store',
        }
      )

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.message || `No se pudo consultar ${action}.`)
      }

      return result
    }

    async function loadData() {
      try {
        const token = localStorage.getItem('access_token')

        if (!token) {
          throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.')
        }

        // trial-usage es la fuente de verdad para saber la modalidad.
        const usageResult = await fetchEndpoint('trial-usage', token)

        if (!mounted) return

        const mode = usageResult.mode

        setUsageMode(mode)
        setUsageData(usageResult.usage?.resources ?? {})
        setUsageError('')
        setError('')

        // Si el negocio tiene un plan pagado, no mostramos el banner trial.
        if (mode === 'paid') {
          setTrialData(null)
          return
        }

        if (mode !== 'trial') {
          setTrialData(null)
          setUsageError('No se pudo determinar la modalidad de tu cuenta.')
          return
        }

        // Solo necesitamos los datos de fechas cuando realmente está en trial.
        const trialResult = await fetchEndpoint('trial-status', token)

        if (mounted) {
          setTrialData(trialResult)
          setError('')
        }
      } catch (fetchError) {
        console.error('Error al consultar el estado y consumo:', fetchError)

        if (mounted) {
          setTrialData(null)
          setUsageData(null)
          setUsageMode(null)
          setError(fetchError.message || 'Error de conexión con Wilbuk.')
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    loadData()

    const refreshInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadData()
      }
    }, 30000)

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadData()
      }
    }

    window.addEventListener('focus', handleVisibilityChange)

    document.addEventListener(
      'visibilitychange',

      handleVisibilityChange
    )

    return () => {
      mounted = false

      window.clearInterval(refreshInterval)

      window.removeEventListener(
        'focus',

        handleVisibilityChange
      )

      document.removeEventListener(
        'visibilitychange',

        handleVisibilityChange
      )
    }
  }, [])

  if (loading) {
    return (
      <section className="trial-banner-state">
        <span className="trial-banner-spinner" />

        <span>Consultando prueba gratuita...</span>
      </section>
    )
  }

  if (error) {
    return (
      <section className="trial-banner-state">
        <strong>No pudimos consultar tu prueba</strong>

        <span>{error}</span>
      </section>
    )
  }

  if (usageMode !== 'trial' || !trialData || !isTrialActive(trialData)) {
    return null
  }

  const days = getRemainingDays(trialData)

  const duration = getDuration(trialData)

  const appointmentUsage = getResourceUsage(
    usageData,

    USAGE_ITEMS[0]
  )

  const appointmentsLimitReached =
    appointmentUsage.limit !== null &&
    appointmentUsage.limit > 0 &&
    appointmentUsage.used >= appointmentUsage.limit

  const elapsedDays =
    duration !== null && days !== null
      ? Math.min(
          duration,

          Math.max(0, duration - days)
        )
      : null

  const elapsedPercentage =
    duration && elapsedDays !== null ? Math.min(100, (elapsedDays / duration) * 100) : 0

  return (
    <section className="trial-dashboard">
      {/* Banner principal */}

      <div
        className={`trial-alert ${appointmentsLimitReached ? 'is-limit-reached' : ''}`}
      >
        <div className="trial-alert-content">
          <div className="trial-alert-copy">
            <span className="trial-alert-badge">
              <span className="trial-alert-badge-icon">✦</span>
              PRUEBA GRATUITA
            </span>

            <h2>
              {appointmentsLimitReached ? (
                <>
                  Has alcanzado el límite <span>de citas</span>
                </>
              ) : (
                <>Tu prueba gratuita está activa</>
              )}
            </h2>

            <p>
              {appointmentsLimitReached
                ? `Has utilizado ${formatNumber(appointmentUsage.used)} de ${formatNumber(
                    appointmentUsage.limit
                  )} citas disponibles durante tu prueba gratuita.`
                : 'Gestiona tu negocio y automatiza tus citas con Wilbuk.'}
            </p>
          </div>

          <div className="trial-alert-status">
            <div
              className="trial-alert-icon"

              aria-hidden="true"
            >
              {appointmentsLimitReached ? '▣×' : '▣'}
            </div>

            <div className="trial-alert-percent">
              <strong>
                {appointmentsLimitReached
                  ? '100%'
                  : `${
                      days !== null && duration
                        ? Math.round((elapsedDays / duration) * 100)
                        : 0
                    }%`}
              </strong>

              <span>
                {appointmentsLimitReached
                  ? 'Límite de citas alcanzado'
                  : days === null
                    ? 'Prueba gratuita'
                    : `${days} ${days === 1 ? 'día restante' : 'días restantes'}`}
              </span>
            </div>
          </div>
        </div>

        <div className="trial-alert-progress">
          <div className="trial-alert-track">
            <div
              className="trial-alert-fill"

              style={{
                width: `${appointmentsLimitReached ? 100 : elapsedPercentage}%`,
              }}
            />
          </div>

          <span>
            {appointmentsLimitReached ? (
              <>
                <strong>{formatNumber(appointmentUsage.used)}</strong> de{' '}
                {formatNumber(appointmentUsage.limit)} citas utilizadas
              </>
            ) : duration !== null && elapsedDays !== null ? (
              `${elapsedDays} de ${duration} días utilizados`
            ) : (
              'Prueba gratuita'
            )}
          </span>
        </div>
      </div>

      {/* Consumo del negocio */}

      <section className="trial-usage-panel">
        <div className="trial-usage-heading">
          <div className="trial-usage-heading-title">
            <span className="trial-usage-heading-icon">▥</span>

            <h3>
              Uso de tu negocio <span>(Durante la prueba gratuita)</span>
            </h3>
          </div>

          {duration !== null && elapsedDays !== null && (
            <div className="trial-days-chip">
              <span aria-hidden="true">▣</span>
              {elapsedDays} de {duration} días utilizados
            </div>
          )}
        </div>

        {usageError ? (
          <p className="trial-usage-message is-error">{usageError}</p>
        ) : usageData === null ? (
          <p className="trial-usage-message">Consultando consumo...</p>
        ) : (
          <div className="trial-usage-grid">
            {USAGE_ITEMS.map((item) => {
              const { used, limit } = getResourceUsage(usageData, item)

              const hasLimit = limit !== null && limit > 0

              const percentage = hasLimit
                ? Math.min(
                    100,

                    (used / limit) * 100
                  )
                : 0

              const reached = hasLimit && used >= limit

              return (
                <article
                  className={`trial-usage-card ${reached ? 'is-limit-reached' : ''}`}

                  key={item.key}
                >
                  <div
                    className="trial-usage-card-icon"

                    aria-hidden="true"
                  >
                    {item.icon}
                  </div>

                  <div className="trial-usage-card-content">
                    <span className="trial-usage-label">{item.label}</span>

                    <div className="trial-usage-values">
                      <strong>
                        {formatNumber(used)}

                        {limit !== null ? ` / ${formatNumber(limit)}` : ''}
                      </strong>

                      {hasLimit && <span>{Math.round(percentage)}%</span>}
                    </div>

                    {hasLimit && (
                      <div className="trial-usage-track">
                        <div
                          className="trial-usage-fill"

                          style={{
                            width: `${percentage}%`,
                          }}
                        />
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* Botón para abrir el diálogo de planes */}

      {appointmentsLimitReached && (
        <button
          type="button"

          className="trial-choose-plan"

          onClick={onChoosePlan}
        >
          <span
            className="trial-choose-plan-crown"

            aria-hidden="true"
          >
            ♛
          </span>

          <span className="trial-choose-plan-copy">
            <strong>Elige tu plan para seguir usando Wilbuk</strong>

            <span>Desbloquea más citas, clientes y funcionalidades para tu negocio.</span>
          </span>

          <span
            className="trial-choose-plan-arrow"

            aria-hidden="true"
          >
            →
          </span>
        </button>
      )}
    </section>
  )
}
