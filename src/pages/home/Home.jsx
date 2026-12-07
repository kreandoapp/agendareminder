import { useCallback, useEffect, useRef, useState } from 'react'

import './Home.css'
import './Home-plan-cta.css'

import SubscriptionCard from '../../components/subscription/SubscriptionCard'

import CancelSubscriptionModal from '../../components/cancel/CancelSubscriptionModal'

import ChangePlanModal from '../../components/change/ChangePlanModal'

import TrialBanner from '../../components/trial/TrialBanner'

import { API_URL } from '../../config/api'
export default function Home({ user }) {
  const [subscription, setSubscription] = useState(null)

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const [usage, setUsage] = useState(null)

  const [usageLoading, setUsageLoading] = useState(false)

  const [usageError, setUsageError] = useState('')

  const [usagePeriodLabel, setUsagePeriodLabel] = useState('')

  const [showCancelModal, setShowCancelModal] = useState(false)

  const [cancelLoading, setCancelLoading] = useState(false)

  const [cancelError, setCancelError] = useState('')

  const [showChangePlanModal, setShowChangePlanModal] = useState(false)

  const [changePlanLoading, setChangePlanLoading] = useState(false)

  const [changePlanError, setChangePlanError] = useState('')

  const [notification, setNotification] = useState(null)

  const notificationTimeoutRef = useRef(null)

  const token = () => localStorage.getItem('access_token')

  const showNotification = useCallback((type, title, message) => {
    if (notificationTimeoutRef.current) {
      clearTimeout(notificationTimeoutRef.current)
    }

    setNotification({ type, title, message })

    if (type !== 'loading') {
      notificationTimeoutRef.current = setTimeout(() => {
        setNotification(null)
      }, 5000)
    }
  }, [])

  const dismissNotification = () => {
    if (notificationTimeoutRef.current) {
      clearTimeout(notificationTimeoutRef.current)
    }

    setNotification(null)
  }

  useEffect(() => {
    return () => {
      if (notificationTimeoutRef.current) {
        clearTimeout(notificationTimeoutRef.current)
      }
    }
  }, [])

  // =====================================================

  // CARGAR SUSCRIPCIÓN REAL

  // =====================================================

  const loadSubscription = useCallback(async () => {
    const accessToken = token()

    if (!accessToken) {
      throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.')
    }

    const response = await fetch(
      `${API_URL}?action=subscription`,

      {
        method: 'GET',

        headers: {
          Authorization: `Bearer ${accessToken}`,

          Accept: 'application/json',
        },

        cache: 'no-store',
      }
    )

    const data = await response.json()

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'No se pudo consultar la suscripción.')
    }

    const updatedSubscription = data.subscription ?? null

    setSubscription(updatedSubscription)

    return updatedSubscription
  }, [])

  // =====================================================

  // CARGAR CONSUMO REAL DE LA SUSCRIPCIÓN DE PAGO

  // =====================================================

  const loadSubscriptionUsage = useCallback(async (currentSubscription) => {
    const accessToken = token()

    if (!accessToken) {
      setUsage(null)

      setUsageError('Tu sesión ha expirado. Inicia sesión nuevamente.')

      setUsagePeriodLabel('')

      return null
    }

    const status = String(currentSubscription?.status || '').toLowerCase()

    // Este endpoint es exclusivamente para consumo de pago.

    // El consumo del trial debe consultarse por separado.

    if (!['active', 'canceled'].includes(status)) {
      setUsage(null)

      setUsagePeriodLabel('')

      if (status === 'trialing') {
        setUsageError('El consumo de tu prueba gratuita se consulta por separado.')
      } else {
        setUsageError(
          'El consumo de pago no está disponible para el estado actual de tu suscripción.'
        )
      }

      setUsageLoading(false)

      return null
    }

    setUsageLoading(true)

    setUsageError('')

    try {
      const response = await fetch(
        `${API_URL}?action=subscription-usage`,

        {
          method: 'GET',

          headers: {
            Authorization: `Bearer ${accessToken}`,

            Accept: 'application/json',
          },

          cache: 'no-store',
        }
      )

      const data = await response.json()

      if (!response.ok || !data.success) {
        if (data.code === 'USAGE_NOT_INITIALIZED') {
          setUsage(null)

          setUsageError('Todavía no existe un registro de consumo para esta suscripción.')

          setUsagePeriodLabel('')

          return null
        }

        throw new Error(data.message || 'No se pudo consultar el consumo real del plan.')
      }

      const resources = data.usage?.resources

      if (!resources || typeof resources !== 'object') {
        throw new Error('La API no devolvió los recursos de consumo.')
      }

      // Conservamos exactamente la estructura del backend:

      // resources.appointments.used

      // resources.appointments.limit

      //

      // No generamos cifras ni límites ficticios.

      // SubscriptionCard espera claves planas, no objetos anidados.

      // Todos los valores proceden exclusivamente de la API.

      const normalizedUsage = {
        appointments_used: resources.appointments?.used ?? null,

        max_appointments: resources.appointments?.limit ?? null,

        customers_used: resources.customers?.used ?? null,

        max_customers: resources.customers?.limit ?? null,

        employees_used: resources.employees?.used ?? null,

        max_employees: resources.employees?.limit ?? null,

        services_used: resources.services?.used ?? null,

        max_services: resources.services?.limit ?? null,

        whatsapp_used: resources.whatsapp?.used ?? null,

        max_whatsapp_messages: resources.whatsapp?.limit ?? null,

        custom_templates_used: resources.custom_templates?.used ?? null,

        max_custom_templates: resources.custom_templates?.limit ?? null,
      }

      setUsage(normalizedUsage)

      const formatDate = (value) => {
        if (!value) return null

        const normalizedValue = String(value).replace(' ', 'T')

        const date = new Date(normalizedValue)

        if (Number.isNaN(date.getTime())) {
          return null
        }

        return new Intl.DateTimeFormat('es-ES', {
          day: 'numeric',

          month: 'short',

          year: 'numeric',
        }).format(date)
      }

      const periodStart = formatDate(data.usage?.period_start)

      const periodEnd = formatDate(data.usage?.period_end)

      if (periodStart && periodEnd) {
        setUsagePeriodLabel(`Período: ${periodStart} – ${periodEnd}`)
      } else if (periodEnd) {
        setUsagePeriodLabel(`Período hasta ${periodEnd}`)
      } else {
        setUsagePeriodLabel('Consumo del período actual')
      }

      return normalizedUsage
    } catch (err) {
      setUsage(null)

      setUsagePeriodLabel('')

      setUsageError(err.message || 'No se pudo consultar el consumo real del plan.')

      return null
    } finally {
      setUsageLoading(false)
    }
  }, [])

  // =====================================================

  // CARGA INICIAL

  // =====================================================

  const refreshSubscriptionData = useCallback(async () => {
    const currentSubscription = await loadSubscription()

    if (currentSubscription) {
      await loadSubscriptionUsage(currentSubscription)
    } else {
      setUsage(null)

      setUsageError('')

      setUsagePeriodLabel('')

      setUsageLoading(false)
    }

    return currentSubscription
  }, [loadSubscription, loadSubscriptionUsage])

  useEffect(() => {
    let mounted = true

    const initialLoad = async () => {
      try {
        const currentSubscription = await loadSubscription()

        if (!mounted) return

        setError('')

        if (currentSubscription) {
          await loadSubscriptionUsage(currentSubscription)
        } else {
          setUsage(null)

          setUsageError('')

          setUsagePeriodLabel('')
        }
      } catch (err) {
        if (mounted) {
          setError(err.message || 'Error al conectar con Wilbuk.')
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    initialLoad()

    return () => {
      mounted = false
    }
  }, [loadSubscription, loadSubscriptionUsage])

  // =====================================================

  // ABRIR MODALES

  // =====================================================

  const handleChangePlan = () => {
    setChangePlanError('')

    setShowChangePlanModal(true)
  }

  const handleCancelSubscription = () => {
    setCancelError('')

    setShowCancelModal(true)
  }

  // =====================================================

  // CAMBIAR PLAN

  // =====================================================

  const handleSelectPlan = async (selectedPlan) => {
    if (!selectedPlan || changePlanLoading) return

    const accessToken = token()

    if (!accessToken) {
      setChangePlanError('Tu sesión ha expirado. Inicia sesión nuevamente.')

      return
    }

    const planSlug = String(selectedPlan.slug || selectedPlan.name || '')
      .trim()

      .toLowerCase()

    if (!['basic', 'pro', 'business'].includes(planSlug)) {
      setChangePlanError('El plan seleccionado no es válido.')

      return
    }

    setChangePlanLoading(true)

    setChangePlanError('')

    try {
      const hasStripeSubscription = Boolean(subscription?.stripe_subscription_id)

      // Si todavía no hay una suscripción de Stripe,

      // iniciar el Checkout.

      if (!hasStripeSubscription) {
        showNotification(
          'loading',

          'Preparando tu suscripción',

          'Te estamos redirigiendo al pago seguro de Stripe.'
        )

        const response = await fetch(
          `${API_URL}?action=stripe-checkout`,

          {
            method: 'POST',

            headers: {
              Authorization: `Bearer ${accessToken}`,

              'Content-Type': 'application/json',

              Accept: 'application/json',
            },

            body: JSON.stringify({ plan: planSlug }),
          }
        )

        const data = await response.json()

        if (!response.ok || !data.success || !data.checkout_url) {
          throw new Error(
            data.message || data.detail || 'No se pudo iniciar el proceso de pago.'
          )
        }

        window.location.assign(data.checkout_url)

        return
      }

      const currentPlanId = String(subscription?.plan_id ?? '')

      const selectedPlanId = String(selectedPlan.id ?? '')

      const currentPlanName = String(
        subscription?.plan_name || subscription?.name || subscription?.plan || ''
      )
        .trim()

        .toLowerCase()

      if (
        (currentPlanId && selectedPlanId && currentPlanId === selectedPlanId) ||
        currentPlanName === planSlug
      ) {
        throw new Error('Ya tienes contratado este plan. Selecciona otro.')
      }

      showNotification(
        'loading',

        'Actualizando tu suscripción',

        'Estamos procesando el cambio de plan.'
      )

      const response = await fetch(
        `${API_URL}?action=stripe-change-plan`,

        {
          method: 'POST',

          headers: {
            Authorization: `Bearer ${accessToken}`,

            'Content-Type': 'application/json',

            Accept: 'application/json',
          },

          body: JSON.stringify({ plan: planSlug }),
        }
      )

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || data.detail || 'No se pudo cambiar el plan.')
      }

      // Mostrar un pequeño estado de carga mientras confirmamos el cambio.
      showNotification(
        'loading',
        'Actualizando tu plan',
        'Estamos verificando que el nuevo plan y sus límites estén actualizados.'
      )

      const normalizePlan = (value) =>
        String(value ?? '')
          .trim()
          .toLowerCase()
          .replace(/^plan\s+/, '')
          .replace(/[\s_-]+/g, '')

      let updatedSubscription = null
      let planUpdated = false

      // El webhook puede tardar unos segundos en actualizar la base de datos.
      // Consultamos la API varias veces y no mostramos éxito antes de confirmarlo.
      for (let attempt = 0; attempt < 6; attempt += 1) {
        updatedSubscription = await loadSubscription()

        const serverPlan = normalizePlan(
          updatedSubscription?.plan_slug ||
            updatedSubscription?.slug ||
            updatedSubscription?.plan_name ||
            updatedSubscription?.name ||
            updatedSubscription?.plan
        )

        if (serverPlan === normalizePlan(planSlug)) {
          planUpdated = true
          break
        }

        if (attempt < 5) {
          await new Promise((resolve) => setTimeout(resolve, 1500))
        }
      }

      if (!planUpdated) {
        throw new Error(
          'Stripe recibió la solicitud, pero la API todavía no confirma el nuevo plan. Esperá unos segundos y vuelve a actualizar los datos.'
        )
      }

      // Una vez confirmado el plan, volvemos a cargar sus límites y consumo.
      await loadSubscriptionUsage(updatedSubscription)

      setShowChangePlanModal(false)
      setChangePlanError('')
      dismissNotification()

      showNotification(
        'success',
        'Plan actualizado',
        `Tu plan cambió correctamente a ${selectedPlan.name || planSlug}. Ya estamos mostrando los datos devueltos por el servidor.`
      )
    } catch (err) {
      setChangePlanError(err.message || 'Ha ocurrido un error al procesar el plan.')

      dismissNotification()

      showNotification(
        'error',

        'No se pudo completar la operación',

        err.message || 'Comprueba tu suscripción e inténtalo nuevamente.'
      )
    } finally {
      setChangePlanLoading(false)
    }
  }

  // =====================================================

  // CANCELAR SUSCRIPCIÓN

  // =====================================================

  const handleConfirmCancelSubscription = async () => {
    const accessToken = token()

    if (!accessToken) {
      setCancelError('Tu sesión ha expirado. Vuelve a iniciar sesión.')

      return
    }

    try {
      setCancelLoading(true)

      setCancelError('')

      const response = await fetch(
        `${API_URL}?action=stripe-cancel`,

        {
          method: 'POST',

          headers: {
            Authorization: `Bearer ${accessToken}`,

            Accept: 'application/json',

            'Content-Type': 'application/json',
          },
        }
      )

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'No se pudo cancelar la suscripción.')
      }

      // Stripe programa la cancelación al final del período.

      // Volvemos a consultar la información real del backend.

      await refreshSubscriptionData()

      setShowCancelModal(false)

      showNotification(
        'success',

        'Cancelación programada',

        'Tu suscripción seguirá activa hasta que finalice el período contratado.'
      )
    } catch (err) {
      setCancelError(err.message || 'Ha ocurrido un error al cancelar la suscripción.')
    } finally {
      setCancelLoading(false)
    }
  }

  // =====================================================

  // DATOS DE PRESENTACIÓN

  // =====================================================

  const displayName = user?.name || user?.full_name || user?.first_name || 'bienvenido'

  const periodEnd =
    subscription?.current_period_end ||
    subscription?.period_end ||
    subscription?.current_period_end_date

  // =====================================================

  // RENDER

  // =====================================================

  return (
    <div className="home-page">
      <header className="home-header home-header-with-action">
        <div className="home-header-content">
          <span className="home-eyebrow">INICIO</span>

          <h1>Hola, {displayName} 👋</h1>

          <p>Aquí tienes un resumen de tu negocio.</p>
        </div>

        <button
          type="button"

          className="home-choose-plan-button"

          onClick={handleChangePlan}

          disabled={loading}
        >
          <span aria-hidden="true">♛</span>
          Elegir un plan
        </button>
      </header>

      {loading ? (
        <section className="subscription-card">
          <div className="subscription-message">
            <div className="home-loader" />

            <p>Cargando información de tu suscripción...</p>
          </div>
        </section>
      ) : error ? (
        <section className="subscription-card">
          <div className="subscription-message subscription-error">
            <strong>No se pudo cargar la suscripción</strong>

            <p>{error}</p>

            <button
              type="button"

              className="subscription-retry-button"

              onClick={async () => {
                try {
                  setLoading(true)

                  setError('')

                  await refreshSubscriptionData()
                } catch (err) {
                  setError(err.message || 'No se pudo cargar la suscripción.')
                } finally {
                  setLoading(false)
                }
              }}
            >
              Reintentar
            </button>
          </div>
        </section>
      ) : !subscription ? (
        <>
          <TrialBanner onChoosePlan={handleChangePlan} />

          <section className="home-plan-promo">
            <div className="home-plan-promo-content">
              <span className="home-plan-promo-icon" aria-hidden="true">
                ♛
              </span>

              <div>
                <h2>¿Necesitas más para tu negocio?</h2>

                <p>
                  Elige un plan y continúa gestionando tus citas, clientes y servicios con
                  Wilbuk.
                </p>
              </div>
            </div>

            <button
              type="button"

              className="home-plan-promo-button"

              onClick={handleChangePlan}
            >
              Ver planes
              <span aria-hidden="true">→</span>
            </button>
          </section>
        </>
      ) : (
        <>
          <SubscriptionCard
            subscription={subscription}

            onChangePlan={handleChangePlan}

            onCancelSubscription={handleCancelSubscription}

            usage={usage}

            usagePeriodLabel={usagePeriodLabel}

            usageLoading={usageLoading}

            usageError={usageError}
          />

          <div className="subscription-refresh">
            <button
              type="button"

              className="subscription-retry-button"

              disabled={usageLoading}

              onClick={async () => {
                try {
                  await refreshSubscriptionData()
                } catch (err) {
                  setUsageError(err.message || 'No se pudieron actualizar los datos.')
                }
              }}
            >
              {usageLoading
                ? 'Actualizando consumo...'
                : 'Actualizar datos de suscripción'}
            </button>
          </div>
        </>
      )}

      <ChangePlanModal
        isOpen={showChangePlanModal}

        onClose={() => {
          if (!changePlanLoading) {
            setShowChangePlanModal(false)

            setChangePlanError('')
          }
        }}

        currentPlan={subscription}

        onSelectPlan={handleSelectPlan}

        loading={changePlanLoading}

        error={changePlanError}
      />

      <CancelSubscriptionModal
        isOpen={showCancelModal}

        onClose={() => {
          if (!cancelLoading) {
            setShowCancelModal(false)

            setCancelError('')
          }
        }}

        onConfirm={handleConfirmCancelSubscription}

        periodEnd={periodEnd}

        loading={cancelLoading}

        error={cancelError}
      />

      {notification && (
        <div
          className={`home-toast home-toast-${notification.type}`}

          role={notification.type === 'error' ? 'alert' : 'status'}

          aria-live="polite"
        >
          {notification.type === 'loading' ? (
            <span className="home-toast-spinner" />
          ) : (
            <span className="home-toast-icon">
              {notification.type === 'success' ? '✓' : '!'}
            </span>
          )}

          <div className="home-toast-content">
            <strong>{notification.title}</strong>

            <p>{notification.message}</p>
          </div>

          {notification.type !== 'loading' && (
            <button
              type="button"

              className="home-toast-close"

              onClick={dismissNotification}

              aria-label="Cerrar notificación"
            >
              ×
            </button>
          )}
        </div>
      )}
    </div>
  )
}
