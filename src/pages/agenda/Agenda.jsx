import { useCallback, useEffect, useMemo, useState } from 'react'

import './Agenda.css'

import { useLanguage } from '../../context/LanguageContext'
import { API_URL } from '../../config/api'

import CalendarGrid from './components/CalendarGrid/index.jsx'
import AppointmentPanel from './components/AppointmentPanel/index.jsx'
import AppointmentDialog from './components/AppointmentDialog/index.jsx'

function Agenda({ navigate = () => {} }) {
  const { t } = useLanguage()
  const [appointments, setAppointments] = useState([])
  const [businessHours, setBusinessHours] = useState([])
  const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [editAppointment, setEditAppointment] = useState(null)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [appointmentUsage, setAppointmentUsage] = useState(null)
  const [usageMode, setUsageMode] = useState(null)
  const [usageLoading, setUsageLoading] = useState(true)

  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem('access_token')
    return token ? { Authorization: `Bearer ${token}`, Accept: 'application/json' } : null
  }, [])

  const loadAppointments = useCallback(
    async ({ silent = false } = {}) => {
      const headers = getAuthHeaders()
      if (!headers) {
        setError(t('agenda.errors.invalidSession'))
        setLoading(false)
        return []
      }

      const businessId = Number(localStorage.getItem('business_id'))
      if (!Number.isInteger(businessId) || businessId <= 0) {
        setError(t('agenda.errors.invalidBusinessId'))
        setLoading(false)
        return []
      }

      try {
        if (silent) setRefreshing(true)
        else setLoading(true)
        setError('')

        const response = await fetch(`${API_URL}?action=appointments`, {
          method: 'GET',
          headers,
          cache: 'no-store',
        })
        const result = await response.json()

        if (response.status === 401) {
          setError(t('agenda.errors.sessionExpired'))
          return []
        }
        if (!response.ok || !result.success) {
          throw new Error(result.message || t('agenda.errors.loadAppointments'))
        }

        const data = result.data || []
        const freshAppointments = Array.isArray(data)
          ? data
          : Array.isArray(data.appointments)
            ? data.appointments
            : []
        const filteredAppointments = freshAppointments.filter(
          (appointment) => Number(appointment.business_id) === businessId
        )
        setAppointments(filteredAppointments)
        return filteredAppointments
      } catch (err) {
        console.error('ERROR CARGANDO CITAS:', err)
        setError(err.message || t('agenda.errors.loadAppointments'))
        return []
      } finally {
        if (silent) setRefreshing(false)
        else setLoading(false)
      }
    },
    [getAuthHeaders, t]
  )

  const loadAppointmentUsage = useCallback(async () => {
    const headers = getAuthHeaders()

    if (!headers) {
      setAppointmentUsage(null)
      setUsageMode(null)
      setUsageLoading(false)
      return
    }

    try {
      setUsageLoading(true)

      const response = await fetch(`${API_URL}?action=trial-usage`, {
        method: 'GET',
        headers,
        cache: 'no-store',
      })
      const result = await response.json()

      if (!response.ok || !result.success) {
        setAppointmentUsage(null)
        setUsageMode(null)

        if (result.code === 'TRIAL_NOT_ACTIVE') {
          console.warn('El trial no está activo:', result.trial_status)
          return
        }

        throw new Error(result.message || 'No se pudo cargar el uso de citas')
      }

      const mode = result.mode
      const resource = result?.usage?.resources?.appointments

      if (!['trial', 'paid'].includes(mode) || !resource) {
        console.warn('Respuesta de consumo no válida:', result)
        setAppointmentUsage(null)
        setUsageMode(null)
        return
      }

      setUsageMode(mode)
      setAppointmentUsage({
        used: Number(resource.used) || 0,
        limit:
          resource.limit === -1
            ? -1
            : resource.limit == null
              ? null
              : Number(resource.limit),
      })
    } catch (err) {
      console.error('ERROR CARGANDO USO DE CITAS:', err)
      setAppointmentUsage(null)
      setUsageMode(null)
    } finally {
      setUsageLoading(false)
    }
  }, [getAuthHeaders])

  const loadBusinessHours = useCallback(async () => {
    const headers = getAuthHeaders()
    if (!headers) return

    try {
      const response = await fetch(`${API_URL}?action=business-hours`, {
        method: 'GET',
        headers,
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.message || t('agenda.errors.loadBusinessHours'))
      }
      setBusinessHours(Array.isArray(result.data) ? result.data : [])
    } catch (err) {
      console.error('ERROR CARGANDO HORARIOS:', err)
      setBusinessHours([])
    }
  }, [getAuthHeaders, t])

  useEffect(() => {
    loadAppointments()
    loadBusinessHours()
    loadAppointmentUsage()
  }, [loadAppointments, loadBusinessHours, loadAppointmentUsage])

  const handleAppointmentCreated = useCallback(async () => {
    console.log('NUEVA CITA CREADA: actualizando agenda y consumo')
    await Promise.all([loadAppointments({ silent: true }), loadAppointmentUsage()])
  }, [loadAppointments, loadAppointmentUsage])

  const handleEditAppointment = (appointment) => {
    setSelectedAppointment(null)
    setEditAppointment(appointment)
    setEditDialogOpen(true)
  }

  const handleCloseEditDialog = () => {
    setEditDialogOpen(false)
    setEditAppointment(null)
  }

  const handleAppointmentUpdated = async () => {
    await loadAppointments({ silent: true })
    handleCloseEditDialog()
  }

  const usagePercent = useMemo(() => {
    if (
      !appointmentUsage ||
      appointmentUsage.limit === -1 ||
      appointmentUsage.limit === null ||
      appointmentUsage.limit <= 0
    ) {
      return 0
    }

    return Math.min(
      100,
      Math.round((appointmentUsage.used / appointmentUsage.limit) * 100)
    )
  }, [appointmentUsage])

  const remaining =
    appointmentUsage && appointmentUsage.limit !== -1 && appointmentUsage.limit !== null
      ? Math.max(0, appointmentUsage.limit - appointmentUsage.used)
      : null

  const limitReached =
    appointmentUsage &&
    appointmentUsage.limit !== -1 &&
    appointmentUsage.limit !== null &&
    appointmentUsage.used >= appointmentUsage.limit

  return (
    <div className="agenda-page">
      <header className="agenda-header">
        <div className="agenda-header-content">
          <div className="agenda-eyebrow">{t('agenda.eyebrow')}</div>
          <h1 className="agenda-title">
            <span className="agenda-title-icon" aria-hidden="true">
              📅
            </span>
            <span>{t('agenda.title')}</span>
          </h1>
          <p className="agenda-description">{t('agenda.description')}</p>
        </div>
      </header>

      <section
        className={`agenda-usage-card ${limitReached ? 'is-limit-reached' : ''}`}
        aria-label="Uso de citas del plan"
      >
        <div className="agenda-usage-icon" aria-hidden="true">
          ▦
        </div>
        <div className="agenda-usage-main">
          <div className="agenda-usage-topline">
            <div>
              <div className="agenda-usage-label">
                {usageMode === 'trial' ? 'Uso de tu prueba gratuita' : 'Uso de tu plan'}
              </div>
              <h2 className="agenda-usage-title">Citas creadas</h2>
            </div>
            {usageLoading ? (
              <span className="agenda-usage-loading">Actualizando...</span>
            ) : appointmentUsage ? (
              <div className="agenda-usage-count">
                <strong>{appointmentUsage.used}</strong>
                <span>
                  {appointmentUsage.limit === -1
                    ? 'Ilimitado'
                    : `/ ${appointmentUsage.limit}`}
                </span>
              </div>
            ) : (
              <span className="agenda-usage-loading">Uso no disponible</span>
            )}
          </div>

          {appointmentUsage &&
            appointmentUsage.limit !== -1 &&
            appointmentUsage.limit !== null && (
              <>
                <div
                  className="agenda-usage-track"
                  role="progressbar"
                  aria-valuenow={usagePercent}
                  aria-valuemin="0"
                  aria-valuemax="100"
                  aria-label="Porcentaje de citas utilizadas"
                >
                  <div
                    className="agenda-usage-progress"
                    style={{ width: `${usagePercent}%` }}
                  />
                </div>
                <div className="agenda-usage-bottomline">
                  <span className={limitReached ? 'is-warning' : ''}>
                    {limitReached
                      ? 'Has alcanzado el límite de citas de tu plan.'
                      : `Te quedan ${remaining} citas disponibles.`}
                  </span>
                  <strong>{usagePercent}% utilizado</strong>
                </div>
              </>
            )}

          {appointmentUsage?.limit === -1 && (
            <div className="agenda-usage-bottomline">
              <span>Tu plan permite crear citas sin límite.</span>
              <strong>Ilimitado</strong>
            </div>
          )}
        </div>
      </section>

      <section
        className="agenda-calendar-container"
        aria-label={t('agenda.calendarLabel')}
      >
        {loading && (
          <div className="agenda-loading">
            <div className="agenda-spinner" aria-hidden="true" />
            <span>{t('agenda.loading')}</span>
          </div>
        )}

        {!loading && error && (
          <div className="agenda-error">
            <div className="agenda-error-icon" aria-hidden="true">
              ⚠️
            </div>
            <div className="agenda-error-title">{t('agenda.errorTitle')}</div>
            <div className="agenda-error-message">{error}</div>
            <button
              type="button"
              onClick={() => {
                loadAppointments()
                loadBusinessHours()
                loadAppointmentUsage()
              }}
            >
              {t('agenda.retry')}
            </button>
          </div>
        )}

        {!loading && !error && (
          <div className="agenda-grid-wrapper">
            <CalendarGrid
              appointments={appointments}
              businessHours={businessHours}
              onAppointmentClick={setSelectedAppointment}
              onAppointmentCreated={handleAppointmentCreated}
              onNavigateToClients={() => navigate('clients')}
            />
            {refreshing && (
              <div className="agenda-refresh-indicator">
                <span aria-hidden="true">↻</span>
                {t('agenda.refreshing')}
              </div>
            )}
          </div>
        )}
      </section>

      {selectedAppointment && (
        <AppointmentPanel
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          onUpdated={async () => {
            await Promise.all([
              loadAppointments({ silent: true }),
              loadAppointmentUsage(),
            ])
            setSelectedAppointment(null)
          }}
          onEdit={handleEditAppointment}
        />
      )}

      {editAppointment && (
        <AppointmentDialog
          open={editDialogOpen}
          mode="edit"
          appointment={editAppointment}
          onClose={handleCloseEditDialog}
          onUpdated={handleAppointmentUpdated}
        />
      )}
    </div>
  )
}

export default Agenda
