import './ServicesLimitDialog.css'

function ServicesLimitDialog({ isOpen, used = 0, limit = 0, onClose, onChoosePlan }) {
  if (!isOpen) return null

  const percentage = limit > 0 ? Math.min((used / limit) * 100, 100) : 100

  return (
    <div className="services-limit-overlay" onClick={onClose}>
      <div
        className="services-limit-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="services-limit-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="services-limit-close"
          onClick={onClose}
          aria-label="Cerrar"
        >
          ×
        </button>

        <div className="services-limit-icon">
          <span>!</span>
        </div>

        <span className="services-limit-eyebrow">LÍMITE DE USO ALCANZADO</span>

        <h2 id="services-limit-title">Has agotado tu prueba gratuita</h2>

        <p className="services-limit-description">
          Has utilizado todos los servicios disponibles en tu prueba gratuita. Para seguir
          creando servicios y utilizando Wilbuk, selecciona uno de nuestros planes.
        </p>

        <div className="services-limit-usage">
          <div className="services-limit-usage-header">
            <span>Consumo de servicios</span>

            <strong>
              {used} / {limit}
            </strong>
          </div>

          <div
            className="services-limit-progress-track"
            role="progressbar"
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Consumo de servicios"
          >
            <div
              className="services-limit-progress-fill"
              style={{ width: `${percentage}%` }}
            />
          </div>

          <span className="services-limit-usage-caption">
            Has utilizado el 100 % del límite disponible.
          </span>
        </div>

        <div className="services-limit-benefit">
          <span className="services-limit-benefit-icon">✓</span>

          <span>Elige un plan y continúa gestionando tu negocio sin interrupciones.</span>
        </div>

        <div className="services-limit-actions">
          <button type="button" className="services-limit-primary" onClick={onChoosePlan}>
            Elegir un plan
            <span>→</span>
          </button>

          <button type="button" className="services-limit-secondary" onClick={onClose}>
            Cerrar
          </button>
        </div>

        <p className="services-limit-footer">Gracias por confiar en Wilbuk.</p>
      </div>
    </div>
  )
}

export default ServicesLimitDialog
