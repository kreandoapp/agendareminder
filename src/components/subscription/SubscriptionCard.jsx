import './SubscriptionCard.css'

const STATUS_LABELS = {
  active: 'Activa',
  trialing: 'En período de prueba',
  past_due: 'Pago pendiente',
  unpaid: 'Pago pendiente',
  canceled: 'Cancelada',
  incomplete: 'Pendiente de activación',
  incomplete_expired: 'Expirada',
  paused: 'Pausada',
}

const RESOURCES = [
  {
    key: 'appointments',
    label: 'Citas',
    icon: '▦',
    usedKey: 'appointments_used',
    limitKey: 'max_appointments',
  },
  {
    key: 'customers',
    label: 'Clientes',
    icon: '♙',
    usedKey: 'customers_used',
    limitKey: 'max_customers',
  },
  {
    key: 'employees',
    label: 'Empleados',
    icon: '♟',
    usedKey: 'employees_used',
    limitKey: 'max_employees',
  },
  {
    key: 'services',
    label: 'Servicios',
    icon: '✂',
    usedKey: 'services_used',
    limitKey: 'max_services',
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    icon: '◉',
    usedKey: 'whatsapp_used',
    limitKey: 'max_whatsapp_messages',
  },
  {
    key: 'custom_templates',
    label: 'Plantillas',
    icon: '▧',
    usedKey: 'custom_templates_used',
    limitKey: 'max_custom_templates',
  },
]

function formatDate(value) {
  if (!value) return 'No disponible'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'No disponible'
  }

  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function formatNumber(value) {
  return Number(value).toLocaleString('es-ES')
}

function readNumber(value) {
  if (
    value === null ||
    value === undefined ||
    value === '' ||
    !Number.isFinite(Number(value))
  ) {
    return null
  }

  return Number(value)
}

function getResourceValues(resource, usage, subscription) {
  // Admite la respuesta de la API:
  // usage.resources.appointments = { used, limit }
  const nested = usage?.resources?.[resource.key]

  // También admite el formato plano usado anteriormente.
  const usedValue =
    nested?.used ?? usage?.[resource.usedKey] ?? usage?.[`${resource.key}_used`]

  const limitValue =
    nested?.limit ?? usage?.[resource.limitKey] ?? subscription?.[resource.limitKey]

  const used = readNumber(usedValue)
  const rawLimit = readNumber(limitValue)

  // En la configuración de Wilbuk, -1 significa ilimitado.
  const unlimited = rawLimit === -1
  const limit = unlimited ? null : rawLimit

  const hasLimit = limit !== null && limit >= 0

  const exhausted = used !== null && hasLimit && used >= limit

  const percentage =
    used !== null && hasLimit
      ? limit > 0
        ? Math.min((used / limit) * 100, 100)
        : 100
      : 0

  const nearLimit =
    !exhausted && used !== null && hasLimit && limit > 0 && percentage >= 90

  return {
    ...resource,
    used: used !== null && used >= 0 ? used : null,
    limit,
    hasLimit,
    unlimited,
    exhausted,
    nearLimit,
    percentage,
  }
}

function UsageSummary({
  usage,
  subscription,
  periodLabel,
  usageLoading,
  usageError,
  onChangePlan,
}) {
  if (usageLoading) {
    return (
      <section className="usage-card" aria-busy="true">
        <div className="usage-header">
          <div className="usage-heading">
            <span className="usage-heading-icon" aria-hidden="true">
              ▮
            </span>
            <h2>Uso de tu plan</h2>
          </div>
        </div>

        <p className="subscription-message">Cargando el consumo de tu negocio...</p>
      </section>
    )
  }

  if (usageError) {
    return (
      <section className="usage-card">
        <div className="usage-header">
          <div className="usage-heading">
            <span className="usage-heading-icon" aria-hidden="true">
              ▮
            </span>
            <h2>Uso de tu plan</h2>
          </div>
        </div>

        <p className="subscription-error">{usageError}</p>
      </section>
    )
  }

  if (!usage || typeof usage !== 'object') {
    return (
      <section className="usage-card">
        <div className="usage-header">
          <div className="usage-heading">
            <span className="usage-heading-icon" aria-hidden="true">
              ▮
            </span>
            <h2>Uso de tu plan</h2>
          </div>
        </div>

        <p className="subscription-message">
          El consumo real todavía no está disponible.
        </p>
      </section>
    )
  }

  const resources = RESOURCES.map((resource) =>
    getResourceValues(resource, usage, subscription)
  )

  const exhaustedResources = resources.filter((resource) => resource.exhausted)

  const planName =
    subscription?.plan_name ||
    subscription?.name ||
    subscription?.plan ||
    'tu plan actual'

  return (
    <section
      className={`usage-card ${exhaustedResources.length ? 'usage-card-has-limit' : ''}`}
    >
      <header className="usage-header">
        <div className="usage-heading">
          <span className="usage-heading-icon" aria-hidden="true">
            ▮
          </span>

          <div>
            <h2>Uso de tu plan</h2>
            <p className="usage-subtitle">Controlá el consumo de tu negocio</p>
          </div>
        </div>

        <div className="usage-period">
          <span aria-hidden="true">▦</span>
          <span>{periodLabel || 'Período actual'}</span>
        </div>
      </header>

      {exhaustedResources.length > 0 && (
        <div className="usage-limit-alert" role="alert">
          <div className="usage-limit-alert-icon" aria-hidden="true">
            !
          </div>

          <div className="usage-limit-alert-content">
            <span className="usage-alert-eyebrow">LÍMITE ALCANZADO</span>

            <h3>Es momento de ampliar tu plan</h3>

            <p>
              {exhaustedResources.map((resource) => resource.label).join(', ')}{' '}
              {exhaustedResources.length === 1
                ? 'ha alcanzado el límite de'
                : 'han alcanzado los límites de'}{' '}
              {planName}. Cambiá de plan para disponer de más capacidad.
            </p>
          </div>

          <button
            type="button"
            className="usage-upgrade-button"
            onClick={onChangePlan}
            disabled={!onChangePlan}
          >
            Cambiar de plan
            <span aria-hidden="true">↗</span>
          </button>
        </div>
      )}

      <div className="usage-resources">
        {resources.map((resource) => (
          <article
            key={resource.key}
            className={[
              'usage-resource',
              resource.exhausted ? 'usage-resource-exhausted' : '',
              resource.nearLimit ? 'usage-resource-near-limit' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <div className="usage-resource-heading">
              <span
                className={`usage-resource-icon usage-icon-${resource.key}`}
                aria-hidden="true"
              >
                {resource.icon}
              </span>

              <span className="usage-resource-label">{resource.label}</span>

              {resource.exhausted && (
                <span
                  className="usage-resource-alert-dot"
                  aria-label="Límite alcanzado"
                />
              )}
            </div>

            <div className="usage-resource-numbers">
              <strong>
                {resource.used !== null ? formatNumber(resource.used) : '—'}
              </strong>

              <span>
                {' / '}
                {resource.unlimited
                  ? '∞'
                  : resource.hasLimit
                    ? formatNumber(resource.limit)
                    : 'Límite no disponible'}
              </span>

              {resource.hasLimit && (
                <span className="usage-resource-percentage">
                  {Math.round(resource.percentage)}%
                </span>
              )}
            </div>

            {resource.exhausted && (
              <span className="usage-resource-status">Límite alcanzado</span>
            )}

            {resource.nearLimit && (
              <span className="usage-resource-status">Estás cerca del límite</span>
            )}

            <div
              className="usage-progress"
              role="progressbar"
              aria-label={`Uso de ${resource.label}`}
              aria-valuemin={0}
              aria-valuemax={
                resource.hasLimit && resource.limit > 0 ? resource.limit : 100
              }
              aria-valuenow={resource.used ?? 0}
            >
              <span
                className={[
                  'usage-progress-fill',
                  resource.exhausted ? 'usage-progress-full' : '',
                  resource.nearLimit ? 'usage-progress-warning' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{ width: `${resource.percentage}%` }}
              />
            </div>
          </article>
        ))}
      </div>

      <footer className="usage-footer">
        <span className="usage-footer-icon" aria-hidden="true">
          ⓘ
        </span>
        <p>
          El consumo corresponde a los datos registrados para tu suscripción y período
          actual.
        </p>
      </footer>
    </section>
  )
}

export default function SubscriptionCard({
  subscription,
  onChangePlan,
  onCancelSubscription,
  usage,
  usagePeriodLabel,
  usageLoading = false,
  usageError = '',
}) {
  const planName =
    subscription?.plan_name ||
    subscription?.name ||
    subscription?.plan ||
    'Plan contratado'

  const price = subscription?.price ?? subscription?.amount ?? subscription?.price_monthly

  const status = String(subscription?.status || 'unknown').toLowerCase()

  const cancellationScheduled = [true, 1, '1'].includes(
    subscription?.cancel_at_period_end
  )

  const periodEnd =
    subscription?.current_period_end ||
    subscription?.period_end ||
    subscription?.current_period_end_date

  const canManageSubscription = ['active', 'trialing'].includes(status)

  return (
    <>
      <section className="subscription-card">
        <div className="subscription-top">
          <div className="subscription-main">
            <div className="subscription-icon" aria-hidden="true">
              ♛
            </div>

            <div className="subscription-information">
              <span className="subscription-eyebrow">TU SUSCRIPCIÓN</span>

              <h2>{planName}</h2>

              <p>Gestioná tu plan y consultá el estado de tu suscripción.</p>
            </div>
          </div>

          <div className="subscription-details">
            <span
              className={`subscription-status status-${
                cancellationScheduled ? 'scheduled' : status
              }`}
            >
              <span className="status-dot" />
              {cancellationScheduled
                ? 'Cancelación programada'
                : STATUS_LABELS[status] || 'Estado no disponible'}
            </span>

            <strong className="subscription-price">
              {price !== null && price !== undefined && Number.isFinite(Number(price))
                ? `${Number(price).toLocaleString('es-ES')} €/mes`
                : 'Precio no disponible'}
            </strong>

            <div className="renewal-information">
              <span className="renewal-label">
                <span className="renewal-icon" aria-hidden="true">
                  ▦
                </span>
                {cancellationScheduled ? 'Fin de tu suscripción' : 'Próxima renovación'}
              </span>

              <span className="renewal-date">{formatDate(periodEnd)}</span>
            </div>
          </div>
        </div>

        <div className="subscription-features">
          <div className="subscription-feature">
            <span className="feature-icon" aria-hidden="true">
              ▦
            </span>
            <span>Gestión de tu negocio</span>
          </div>

          <div className="subscription-feature">
            <span className="feature-icon" aria-hidden="true">
              ◉
            </span>
            <span>Recordatorios automáticos</span>
          </div>

          <div className="subscription-feature">
            <span className="feature-icon" aria-hidden="true">
              ☆
            </span>
            <span>Reseñas de Google</span>
          </div>

          <div className="subscription-feature">
            <span className="feature-icon" aria-hidden="true">
              ✉
            </span>
            <span>Soporte por email</span>
          </div>
        </div>

        {cancellationScheduled && (
          <div className="subscription-cancellation-notice">
            <span className="cancellation-notice-icon" aria-hidden="true">
              ✓
            </span>

            <div>
              <strong>Cancelación programada</strong>
              <p>
                Tu suscripción seguirá activa hasta el{' '}
                <strong>{formatDate(periodEnd)}</strong>, según las condiciones de tu
                período contratado.
              </p>
            </div>
          </div>
        )}

        {canManageSubscription && (
          <div className="subscription-actions">
            <button
              type="button"
              className="subscription-action change-plan-button"
              onClick={onChangePlan}
            >
              <span className="action-icon" aria-hidden="true">
                ↗
              </span>

              <span className="action-content">
                <strong>Cambiar de plan</strong>
                <span>Consultá las opciones disponibles</span>
              </span>

              <span className="action-arrow" aria-hidden="true">
                ›
              </span>
            </button>

            {!cancellationScheduled && (
              <button
                type="button"
                className="subscription-action cancel-plan-button"
                onClick={onCancelSubscription}
              >
                <span className="action-icon" aria-hidden="true">
                  ×
                </span>

                <span className="action-content">
                  <strong>Cancelar suscripción</strong>
                  <span>Gestioná la finalización de tu plan</span>
                </span>

                <span className="action-arrow" aria-hidden="true">
                  ›
                </span>
              </button>
            )}
          </div>
        )}
      </section>

      <UsageSummary
        usage={usage}
        subscription={subscription}
        periodLabel={usagePeriodLabel}
        usageLoading={usageLoading}
        usageError={usageError}
        onChangePlan={onChangePlan}
      />
    </>
  )
}
