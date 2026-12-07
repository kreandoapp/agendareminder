import './CheckingSession.css'

export default function CheckingSession() {
  return (
    <main className="session-loading">
      <section className="session-loading__card">
        <div className="session-loading__logo">
          <span>W</span>
        </div>

        <p className="session-loading__brand">WILBUK</p>

        <h1>Preparando tu espacio de trabajo</h1>

        <p className="session-loading__description">
          Estamos verificando tu sesión de forma segura.
        </p>

        <div
          className="session-loading__spinner"
          role="status"
          aria-label="Comprobando sesión"
        />

        <div className="session-loading__security">
          <span>✓</span>
          <p>Verificando tu acceso y tu suscripción</p>
        </div>
      </section>

      <footer>TU AGENDA, SIEMPRE A MANO</footer>
    </main>
  )
}
