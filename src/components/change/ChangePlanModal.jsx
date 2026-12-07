import './ChangePlanModal.css'

const PLANS = [
  {
    id: 1,
    slug: 'basic',
    name: 'Basic',
    price: 15,
    icon: '♛',
    description: 'Para empezar a automatizar tu agenda.',
    features: [
      '1 negocio',
      'Recordatorios automáticos',
      'Reseñas de Google',
      'Soporte por email',
    ],
  },
  {
    id: 2,
    slug: 'pro',
    name: 'Pro',
    price: 25,
    icon: 'ϟ',
    description: 'Más herramientas para hacer crecer tu negocio.',
    features: [
      'Hasta 5 negocios',
      'Más capacidad para tu negocio',
      'Más clientes y servicios',
      'Automatizaciones incluidas',
      'Soporte prioritario',
    ],
    popular: true,
  },
  {
    id: 3,
    slug: 'business',
    name: 'Business',
    price: 40,
    icon: '♟',
    description: 'Todas las herramientas para equipos en crecimiento.',
    features: [
      'Negocios ilimitados',
      'Mayor capacidad',
      'Funciones avanzadas',
      'Automatizaciones incluidas',
      'Prioridad en soporte',
      'Soporte 24/7',
    ],
  },
]

function normalizePlanName(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
}

export default function ChangePlanModal({
  isOpen,
  onClose,
  currentPlan,
  onSelectPlan,
  loading = false,
  error = '',
}) {
  if (!isOpen) {
    return null
  }

  // A trial may exist without an actual Stripe subscription.
  // Only mark a plan as current when the API identifies it reliably.
  const currentPlanId = String(currentPlan?.plan_id ?? '')
  const currentPlanSlug = normalizePlanName(
    currentPlan?.plan_slug ??
      currentPlan?.slug ??
      currentPlan?.plan_name ??
      currentPlan?.name ??
      currentPlan?.plan
  )

  const hasStripeSubscription = Boolean(currentPlan?.stripe_subscription_id)

  const isCurrentPlan = (plan) => {
    if (!currentPlan) return false

    // If there is no Stripe subscription, do not block initial checkout
    // merely because the trial record contains a plan name or plan ID.
    if (!hasStripeSubscription) return false

    return currentPlanId === String(plan.id) || currentPlanSlug === plan.slug
  }

  const handleSelectPlan = (plan) => {
    if (loading || isCurrentPlan(plan)) {
      return
    }

    // Send a stable plan slug expected by the PHP API.
    onSelectPlan?.({
      ...plan,
      slug: plan.slug,
    })
  }

  return (
    <div
      className="change-plan-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onClose?.()
        }
      }}
    >
      <section
        className="change-plan-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-plan-title"
      >
        <button
          className="change-plan-close"
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Cerrar ventana"
        >
          ×
        </button>

        <header className="change-plan-header">
          <div className="change-plan-header-icon" aria-hidden="true">
            ↗
          </div>

          <div>
            <h2 id="change-plan-title">Elegí tu plan</h2>
            <p>Elegí el plan que mejor se adapta a tu negocio.</p>
          </div>
        </header>

        <div className="change-plan-grid">
          {PLANS.map((plan) => {
            const selected = isCurrentPlan(plan)

            return (
              <article
                key={plan.id}
                className={[
                  'change-plan-card',
                  selected ? 'current' : '',
                  plan.popular ? 'popular' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {selected && (
                  <span className="change-plan-badge current-badge">PLAN ACTUAL</span>
                )}

                {!selected && plan.popular && (
                  <span className="change-plan-badge popular-badge">MÁS POPULAR</span>
                )}

                <div className="change-plan-card-title">
                  <span className="change-plan-icon" aria-hidden="true">
                    {plan.icon}
                  </span>
                  <h3>{plan.name}</h3>
                </div>

                <p className="change-plan-description">{plan.description}</p>

                <div className="change-plan-price">
                  {plan.price} €<span>/mes</span>
                </div>

                <ul className="change-plan-features">
                  {plan.features.map((feature) => (
                    <li key={feature}>
                      <span aria-hidden="true">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <button
                  className={['change-plan-select', selected ? 'is-current' : '']
                    .filter(Boolean)
                    .join(' ')}
                  type="button"
                  disabled={selected || loading}
                  onClick={() => handleSelectPlan(plan)}
                >
                  {selected
                    ? 'Plan actual ✓'
                    : loading
                      ? 'Procesando...'
                      : `Elegir ${plan.name} →`}
                </button>
              </article>
            )
          })}
        </div>

        {error && (
          <div className="change-plan-error" role="alert">
            {error}
          </div>
        )}

        <footer className="change-plan-footer">
          <span className="change-plan-info-icon" aria-hidden="true">
            i
          </span>
          <p>
            Si todavía estás en la prueba gratuita, al elegir un plan continuarás al
            proceso de contratación. Si ya tienes una suscripción de pago, se procesará el
            cambio según las condiciones de tu suscripción actual.
          </p>
        </footer>
      </section>
    </div>
  )
}
