import { useCallback, useEffect, useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { useLanguage } from '../../context/LanguageContext'
import whatsappLogo from '../../assets/whatsapp-logo.png'
import './WhatsAppStatus.css'

import { API_URL } from '../../config/api'
const QR_DURATION = 20
const POLL_INTERVAL = 1500
const CONNECT_COOLDOWN = 10000
const REQUEST_TIMEOUT = 6000

function getBusinessId() {
  const value = localStorage.getItem('business_id')
  const id = Number(value)

  return Number.isInteger(id) && id > 0 ? id : null
}

export default function WhatsAppStatus({
  whatsappConnected,
  whatsappPhone,
  onDisconnect,
  onWhatsAppConnected,
}) {
  const { t } = useLanguage()

  const [showDisconnectAlert, setShowDisconnectAlert] = useState(false)
  const [configuring, setConfiguring] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState('idle')
  const [qr, setQr] = useState(null)
  const [seconds, setSeconds] = useState(QR_DURATION)
  const [error, setError] = useState('')
  const [phone, setPhone] = useState('')
  const [requesting, setRequesting] = useState(false)

  const pollRef = useRef(null)
  const qrTimerRef = useRef(null)
  const qrStartedAtRef = useRef(null)
  const currentQrRef = useRef(null)
  const requestRunningRef = useRef(false)
  const pollRunningRef = useRef(false)
  const mountedRef = useRef(true)
  const notifiedRef = useRef(false)
  const lastConnectAtRef = useRef(0)

  const connected = whatsappConnected || connectionStatus === 'connected'
  const displayedPhone = whatsappPhone || phone

  // --------------------------------------------------
  // API REQUEST
  // --------------------------------------------------

  const request = useCallback(async (url, options = {}) => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT)

    try {
      const token = localStorage.getItem('access_token')

      const response = await fetch(url, {
        ...options,
        headers: {
          Accept: 'application/json',
          ...(options.headers || {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        signal: controller.signal,
        cache: 'no-store',
      })

      const text = await response.text()
      let result = {}

      try {
        result = JSON.parse(text)
      } catch {
        throw new Error('El servidor devolvió una respuesta inválida.')
      }

      if (response.status === 401) {
        throw new Error('Tu sesión ha expirado. Volvé a iniciar sesión.')
      }

      if (!response.ok) {
        throw new Error(
          result?.message || result?.error || 'No se pudo conectar con el servidor.'
        )
      }

      return result
    } finally {
      clearTimeout(timeout)
    }
  }, [])

  // --------------------------------------------------
  // CHECK WHATSAPP STATUS
  // --------------------------------------------------

  const checkStatus = useCallback(async () => {
    const businessId = getBusinessId()

    if (!businessId) {
      throw new Error('No se encontró el identificador del negocio.')
    }

    return request(
      `${API_URL}?action=whatsapp-status&business_id=${encodeURIComponent(businessId)}`,
      { method: 'GET' }
    )
  }, [request])

  // --------------------------------------------------
  // CONNECT WHATSAPP
  // --------------------------------------------------

  const connectWhatsApp = useCallback(async () => {
    const businessId = getBusinessId()

    if (!businessId) {
      throw new Error('No se encontró el identificador del negocio.')
    }

    if (requestRunningRef.current) return null

    requestRunningRef.current = true
    lastConnectAtRef.current = Date.now()

    if (mountedRef.current) {
      setRequesting(true)
    }

    try {
      const result = await request(`${API_URL}?action=whatsapp-connect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          business_id: businessId,
        }),
      })

      if (!mountedRef.current) return result

      if (result?.connected === true) {
        await handleConnected(result)
        return result
      }

      if (result?.qr) {
        processQr(result.qr)
      } else {
        setConnectionStatus('connecting')
      }

      return result
    } catch (err) {
      if (mountedRef.current) {
        setError(
          err.name === 'AbortError'
            ? 'El servidor tardó demasiado en responder.'
            : err.message
        )
        setConnectionStatus('error')
      }

      return null
    } finally {
      requestRunningRef.current = false

      if (mountedRef.current) {
        setRequesting(false)
      }
    }
  }, [request])

  // --------------------------------------------------
  // QR HANDLING
  // --------------------------------------------------

  const processQr = useCallback((value) => {
    if (!value || !mountedRef.current) return

    // No reiniciamos el contador si el servidor devuelve
    // exactamente el mismo QR durante el polling.
    if (currentQrRef.current === value) return

    currentQrRef.current = value
    qrStartedAtRef.current = Date.now()

    setQr(value)
    setSeconds(QR_DURATION)
    setError('')
    setConnectionStatus('qr')
  }, [])

  const clearQr = useCallback(() => {
    currentQrRef.current = null
    qrStartedAtRef.current = null

    if (qrTimerRef.current) {
      clearInterval(qrTimerRef.current)
      qrTimerRef.current = null
    }

    setQr(null)
    setSeconds(QR_DURATION)
  }, [])

  // --------------------------------------------------
  // CONNECTED
  // --------------------------------------------------

  const handleConnected = useCallback(
    async (result) => {
      if (notifiedRef.current || !mountedRef.current) return

      notifiedRef.current = true

      clearQr()

      setPhone(result?.phone || result?.whatsapp_phone || '')

      setError('')
      setConnectionStatus('connected')
      setConfiguring(false)

      if (pollRef.current) {
        clearInterval(pollRef.current)
        pollRef.current = null
      }

      if (typeof onWhatsAppConnected === 'function') {
        await onWhatsAppConnected(result)
      }
    },
    [clearQr, onWhatsAppConnected]
  )

  // --------------------------------------------------
  // POLLING
  // --------------------------------------------------

  const pollStatus = useCallback(async () => {
    if (!mountedRef.current || pollRunningRef.current || notifiedRef.current) {
      return
    }

    pollRunningRef.current = true

    try {
      const result = await checkStatus()

      if (!mountedRef.current) return

      if (result?.connected === true) {
        await handleConnected(result)
        return
      }

      if (result?.qr) {
        processQr(result.qr)
        return
      }

      if (result?.connecting === true) {
        setConnectionStatus('connecting')
      } else if (!currentQrRef.current) {
        setConnectionStatus('preparing')
      }

      // Igual que el flujo original: si no hay QR ni conexión,
      // volvemos a solicitar conexión respetando el cooldown.
      const cooldownPassed = Date.now() - lastConnectAtRef.current >= CONNECT_COOLDOWN

      if (
        configuring &&
        !currentQrRef.current &&
        !requestRunningRef.current &&
        cooldownPassed
      ) {
        await connectWhatsApp()
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(err.message)
        setConnectionStatus('error')
      }
    } finally {
      pollRunningRef.current = false
    }
  }, [checkStatus, handleConnected, processQr, configuring, connectWhatsApp])

  const startPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current)
    }

    pollRef.current = setInterval(() => {
      void pollStatus()
    }, POLL_INTERVAL)
  }, [pollStatus])

  // --------------------------------------------------
  // QR COUNTDOWN - 20 SECONDS
  // --------------------------------------------------

  useEffect(() => {
    if (!qr || connectionStatus !== 'qr') return

    if (qrTimerRef.current) {
      clearInterval(qrTimerRef.current)
    }

    qrTimerRef.current = setInterval(() => {
      if (!qrStartedAtRef.current) return

      const elapsed = Math.floor((Date.now() - qrStartedAtRef.current) / 1000)

      const remaining = Math.max(0, QR_DURATION - elapsed)

      setSeconds(remaining)

      if (remaining <= 0) {
        clearInterval(qrTimerRef.current)
        qrTimerRef.current = null

        // El QR anterior deja de mostrarse.
        currentQrRef.current = null
        qrStartedAtRef.current = null

        setQr(null)
        setSeconds(QR_DURATION)
        setConnectionStatus('preparing')

        // Pedimos un nuevo QR al servidor.
        // Si todavía está preparando la sesión, el polling
        // volverá a intentarlo respetando el cooldown.
        void connectWhatsApp()
      }
    }, 250)

    return () => {
      if (qrTimerRef.current) {
        clearInterval(qrTimerRef.current)
        qrTimerRef.current = null
      }
    }
  }, [qr, connectionStatus, connectWhatsApp])

  // --------------------------------------------------
  // START CONFIGURATION
  // --------------------------------------------------

  const handleConfigure = async () => {
    if (requestRunningRef.current) return

    notifiedRef.current = false
    lastConnectAtRef.current = 0

    setConfiguring(true)
    setQr(null)
    setError('')
    setSeconds(QR_DURATION)
    setConnectionStatus('preparing')

    try {
      // Primero comprobamos si ya existe una sesión recuperable.
      const status = await checkStatus()

      if (!mountedRef.current) return

      if (status?.connected === true) {
        await handleConnected(status)
        return
      }

      if (status?.qr) {
        processQr(status.qr)
      } else if (status?.connecting === true) {
        setConnectionStatus('connecting')
      } else {
        await connectWhatsApp()
      }

      if (mountedRef.current && !notifiedRef.current) {
        startPolling()
      }
    } catch (err) {
      setError(err.message)
      setConnectionStatus('error')
    }
  }

  // --------------------------------------------------
  // RETRY
  // --------------------------------------------------

  const handleRetry = async () => {
    setError('')
    setConnectionStatus('preparing')
    lastConnectAtRef.current = 0

    await connectWhatsApp()

    if (mountedRef.current && !notifiedRef.current) {
      startPolling()
    }
  }

  // --------------------------------------------------
  // CLOSE CONNECTOR
  // --------------------------------------------------

  const handleCloseConnector = () => {
    setConfiguring(false)
    clearQr()
    setError('')
    setConnectionStatus('idle')

    if (pollRef.current) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }

  // --------------------------------------------------
  // DISCONNECT
  // --------------------------------------------------

  const handleConfirmDisconnect = async () => {
    setShowDisconnectAlert(false)

    if (typeof onDisconnect === 'function') {
      await onDisconnect()
    }
  }

  // --------------------------------------------------
  // CLEANUP
  // --------------------------------------------------

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false

      if (pollRef.current) clearInterval(pollRef.current)
      if (qrTimerRef.current) clearInterval(qrTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (whatsappConnected) {
      setConfiguring(false)
      clearQr()

      if (pollRef.current) {
        clearInterval(pollRef.current)
        pollRef.current = null
      }
    }
  }, [whatsappConnected, clearQr])

  const progress = Math.max(0, Math.min(100, (seconds / QR_DURATION) * 100))

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="whatsapp-status-page">
      <header className="whatsapp-status-header">
        <div>
          <div className="whatsapp-status-eyebrow">CONEXIONES</div>

          <h1 className="whatsapp-status-title">
            <img src={whatsappLogo} alt="" />
            WhatsApp
          </h1>

          <p className="whatsapp-status-description">
            Gestioná la conexión de WhatsApp y tus automatizaciones.
          </p>
        </div>

        <div className={`wa-header-status ${connected ? 'connected' : ''}`}>
          <span />
          {connected ? 'Conectado' : 'No conectado'}
        </div>
      </header>

      <section className={`wa-connection-card ${connected ? 'is-connected' : ''}`}>
        <div className="wa-card-content">
          {!configuring ? (
            <>
              <div className="wa-card-label">
                {connected ? 'CUENTA VINCULADA' : 'CONFIGURACIÓN DE CUENTA'}
              </div>

              <h2>
                {connected
                  ? 'Tu WhatsApp está conectado'
                  : 'Conectá tu cuenta de WhatsApp'}
              </h2>

              <p className="wa-card-description">
                {connected
                  ? 'Tu cuenta está lista para enviar recordatorios y mensajes automáticos.'
                  : 'Vinculá tu número para activar los recordatorios y las comunicaciones automáticas de Wilbuk.'}
              </p>

              {connected ? (
                <>
                  <div className="wa-account-card">
                    <div className="wa-account-icon">
                      <img src={whatsappLogo} alt="" />
                    </div>

                    <div className="wa-account-info">
                      <span>Número conectado</span>
                      <strong>
                        {displayedPhone ? `+${displayedPhone}` : 'Cuenta vinculada'}
                      </strong>
                    </div>

                    <span className="wa-account-check">✓</span>
                  </div>

                  <button
                    type="button"
                    className="wa-disconnect-button"
                    onClick={() => setShowDisconnectAlert(true)}
                  >
                    Desconectar cuenta
                  </button>
                </>
              ) : (
                <>
                  <div className="wa-benefits">
                    <div>
                      <span>✓</span> Recordatorios automáticos
                    </div>
                    <div>
                      <span>✓</span> Confirmaciones de citas
                    </div>
                    <div>
                      <span>✓</span> Mensajes a tus clientes
                    </div>
                  </div>

                  <button
                    type="button"
                    className="wa-connect-button"
                    onClick={handleConfigure}
                    disabled={requesting}
                  >
                    <img src={whatsappLogo} alt="" />
                    {requesting ? 'Conectando...' : 'Configurar WhatsApp'}
                    <span>→</span>
                  </button>

                  <p className="wa-secure-note">
                    La conexión se realiza mediante WhatsApp Web.
                  </p>
                </>
              )}
            </>
          ) : (
            <div className="wa-qr-section">
              <div className="wa-qr-heading">
                <div>
                  <div className="wa-card-label">VINCULACIÓN SEGURA</div>

                  <h2>Escaneá el código QR</h2>

                  <p>Abrí WhatsApp en tu teléfono y vinculá este dispositivo.</p>
                </div>

                <button
                  type="button"
                  className="wa-close-button"
                  onClick={handleCloseConnector}
                  aria-label="Cerrar"
                >
                  ×
                </button>
              </div>

              <div className="wa-qr-layout">
                <div className="wa-qr-box">
                  {qr && connectionStatus === 'qr' ? (
                    <>
                      <div className="wa-qr-image">
                        <QRCodeCanvas value={qr} size={240} level="M" includeMargin />
                      </div>

                      <div className="wa-qr-timer">
                        <span>El código se renueva en</span>
                        <strong>{seconds}s</strong>

                        <div className="wa-qr-progress">
                          <div style={{ width: `${progress}%` }} />
                        </div>
                      </div>

                      <div className="wa-qr-live">
                        <span />
                        Código QR activo
                      </div>
                    </>
                  ) : (
                    <div className="wa-qr-loading">
                      {connectionStatus === 'error' ? (
                        <div className="wa-error-symbol">!</div>
                      ) : (
                        <div className="wa-spinner" />
                      )}

                      <strong>
                        {connectionStatus === 'error'
                          ? 'No se pudo conectar'
                          : connectionStatus === 'connecting'
                            ? 'Conectando con WhatsApp'
                            : 'Generando nuevo código'}
                      </strong>

                      <span>
                        {connectionStatus === 'error'
                          ? 'Revisá la conexión e intentá nuevamente.'
                          : 'Estamos esperando el código QR del servidor.'}
                      </span>

                      {connectionStatus === 'error' && (
                        <button
                          type="button"
                          className="wa-retry-button"
                          onClick={handleRetry}
                        >
                          Volver a intentar
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="wa-qr-instructions">
                  <h3>Cómo vincular tu cuenta</h3>

                  <div className="wa-instruction">
                    <span>1</span>
                    <div>
                      <strong>Abrí WhatsApp</strong>
                      <p>Entrá en WhatsApp desde tu teléfono.</p>
                    </div>
                  </div>

                  <div className="wa-instruction">
                    <span>2</span>
                    <div>
                      <strong>Dispositivos vinculados</strong>
                      <p>Seleccioná dispositivos vinculados.</p>
                    </div>
                  </div>

                  <div className="wa-instruction">
                    <span>3</span>
                    <div>
                      <strong>Vincular dispositivo</strong>
                      <p>Escaneá el código QR que aparece en Wilbuk.</p>
                    </div>
                  </div>

                  {error && connectionStatus !== 'error' && (
                    <div className="wa-error-message">{error}</div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="wa-card-decoration">
          <img src={whatsappLogo} alt="" />
          <span className="wa-decoration-ring ring-one" />
          <span className="wa-decoration-ring ring-two" />
        </div>
      </section>

      <section className="wa-information">
        <div className="wa-information-icon">i</div>

        <div>
          <strong>Tu conexión, bajo tu control</strong>
          <p>
            Podés conectar o desconectar tu cuenta en cualquier momento. Si desconectás
            WhatsApp, se pausarán los mensajes automáticos.
          </p>
        </div>
      </section>

      {showDisconnectAlert && (
        <div
          className="whatsapp-alert-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowDisconnectAlert(false)
            }
          }}
        >
          <div className="whatsapp-alert" role="dialog" aria-modal="true">
            <button
              type="button"
              className="whatsapp-alert-close"
              onClick={() => setShowDisconnectAlert(false)}
              aria-label="Cerrar"
            >
              ×
            </button>

            <div className="whatsapp-alert-icon">
              <img src={whatsappLogo} alt="" />
            </div>

            <h2>{t('whatsappStatus.disconnectDialog.title')}</h2>

            <p>{t('whatsappStatus.disconnectDialog.description')}</p>

            {displayedPhone && (
              <div className="whatsapp-alert-phone">
                <span>📱</span>
                <strong>+{displayedPhone}</strong>
              </div>
            )}

            <div className="whatsapp-alert-actions">
              <button
                type="button"
                className="whatsapp-alert-cancel"
                onClick={() => setShowDisconnectAlert(false)}
              >
                {t('common.cancel')}
              </button>

              <button
                type="button"
                className="whatsapp-alert-confirm"
                onClick={handleConfirmDisconnect}
              >
                {t('whatsappStatus.disconnectDialog.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
