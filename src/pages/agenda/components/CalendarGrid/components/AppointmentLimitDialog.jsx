const overlayStyle = {
  position: 'fixed',
  inset: 0,
  zIndex: 10000,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 20,
  background: 'rgba(0, 0, 0, 0.68)',
}

const dialogStyle = {
  width: '100%',
  maxWidth: 420,
  padding: 28,
  borderRadius: 18,
  background: '#111b24',
  color: '#f4f7fa',
  border: '1px solid #2b3b49',
  textAlign: 'center',
  boxShadow: '0 24px 70px rgba(0,0,0,0.45)',
}

const paragraphStyle = {
  lineHeight: 1.6,
  color: '#b9c5cf',
}

const actionsStyle = {
  display: 'flex',
  gap: 12,
  marginTop: 24,
}

const secondaryButtonStyle = {
  flex: 1,
  padding: 12,
  borderRadius: 10,
  border: '1px solid #344554',
  background: '#1a2732',
  color: '#fff',
  cursor: 'pointer',
}

const primaryButtonStyle = {
  flex: 1,
  padding: 12,
  borderRadius: 10,
  border: 0,
  background: '#10b981',
  color: '#06251b',
  fontWeight: 700,
  cursor: 'pointer',
}

function AppointmentLimitDialog({ message, onClose }) {
  const isPlanError =
    message.includes('No se pudo comprobar') ||
    message.includes('API') ||
    message.includes('sesión')

  return (
    <div className="appointment-limit-overlay" role="presentation" style={overlayStyle}>
      <div
        className="appointment-limit-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="appointment-limit-title"
        style={dialogStyle}
      >
        <h2 id="appointment-limit-title">
          {isPlanError ? 'No se pudo comprobar el plan' : 'Límite de citas alcanzado'}
        </h2>

        <p style={paragraphStyle}>{message}</p>

        <div style={actionsStyle}>
          <button type="button" onClick={onClose} style={secondaryButtonStyle}>
            Salir
          </button>

          <button
            type="button"
            onClick={() => window.location.assign('/')}
            style={primaryButtonStyle}
          >
            Continuar a inicio
          </button>
        </div>
      </div>
    </div>
  )
}

export default AppointmentLimitDialog
