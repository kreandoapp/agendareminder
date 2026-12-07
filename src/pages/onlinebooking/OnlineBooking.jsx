import { useCallback, useEffect, useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import './OnlineBooking.css'

import { API_URL } from '../../config/api'

// =====================================================
// URL PÚBLICA DE BOOKING
// =====================================================

const PUBLIC_BOOKING_BASE_URL =
  import.meta.env.VITE_PUBLIC_BOOKING_URL || `${window.location.origin}/`

// Construir URL pública del negocio
const getPublicBaseUrl = () => {
  const baseUrl = PUBLIC_BOOKING_BASE_URL.trim()

  return baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
}

// Construir URL pública del negocio
const getPublicUrl = (slug) => {
  if (!slug) return ''

  return `${getPublicBaseUrl()}${slug}`
}

export default function OnlineBooking() {
  const [page, setPage] = useState(null)
  const [slug, setSlug] = useState('')
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [checking, setChecking] = useState(false)
  const [available, setAvailable] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const qrContainerRef = useRef(null)

  // =====================================================
  // API
  // =====================================================

  const getEndpoint = (action, params = {}) => {
    const url = new URL(API_URL)

    url.searchParams.set('action', action)

    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.set(key, value)
    })

    return url.toString()
  }

  const apiRequest = async (action, options = {}, params = {}) => {
    const token = localStorage.getItem('access_token')

    const response = await fetch(getEndpoint(action, params), {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    })

    const responseText = await response.text()

    let data

    try {
      data = JSON.parse(responseText)
    } catch {
      console.error('Respuesta no JSON de la API:', {
        status: response.status,
        url: response.url,
        response: responseText,
      })

      throw new Error(
        `El servidor devolvió una respuesta no válida (HTTP ${response.status}).`
      )
    }

    if (!response.ok || data.success === false) {
      throw new Error(data.message || data.error || `Error HTTP ${response.status}`)
    }

    return data
  }

  const getData = (response) => {
    return response?.data ?? null
  }

  // =====================================================
  // NORMALIZAR PÁGINA
  // =====================================================

  const normalizePage = (data) => {
    if (!data) return null

    const pageData = data.page ?? data

    if (!pageData?.slug) return null

    const apiPublicUrl =
      typeof pageData.public_url === 'string' && /^https?:\/\//i.test(pageData.public_url)
        ? pageData.public_url
        : ''

    return {
      ...pageData,
      public_url: apiPublicUrl || getPublicUrl(pageData.slug),
    }
  }

  // =====================================================
  // CARGAR PÁGINA
  // =====================================================

  const loadBookingPage = useCallback(async () => {
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await apiRequest('booking-page')

      const pageData = normalizePage(getData(response))

      if (pageData) {
        setPage(pageData)
        setSlug(pageData.slug)
        setAvailable(true)
        return
      }

      setPage(null)

      const suggestionResponse = await apiRequest('booking-page-suggestion')

      const suggestion = getData(suggestionResponse)

      if (suggestion?.slug) {
        setSlug(suggestion.slug)
      } else {
        setSlug('')
        setError('No se pudo generar una dirección para tu negocio.')
      }
    } catch (err) {
      console.error('Error cargando reservas online:', err)

      setError(err.message || 'No se pudo cargar la configuración.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadBookingPage()
  }, [loadBookingPage])

  // =====================================================
  // COMPROBAR DISPONIBILIDAD DEL SLUG
  // =====================================================

  useEffect(() => {
    if (page || !slug || slug.length < 3) {
      setAvailable(null)
      setChecking(false)
      return
    }

    let cancelled = false

    const timeout = setTimeout(async () => {
      setChecking(true)

      try {
        const response = await apiRequest('booking-page-check-slug', {}, { slug })

        const result = getData(response)

        if (!cancelled) {
          setAvailable(
            result?.available === true ||
              result?.available === 1 ||
              result?.available === '1'
          )
        }
      } catch (err) {
        console.error('Error comprobando slug:', err)

        if (!cancelled) {
          setAvailable(null)
        }
      } finally {
        if (!cancelled) {
          setChecking(false)
        }
      }
    }, 400)

    return () => {
      cancelled = true
      clearTimeout(timeout)
    }
  }, [slug, page])

  // =====================================================
  // MODIFICAR DIRECCIÓN
  // =====================================================

  const handleSlugChange = (event) => {
    const value = event.target.value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-/, '')

    setSlug(value)
    setAvailable(null)
    setError('')
    setSuccess('')
  }

  // =====================================================
  // CREAR PÁGINA
  // =====================================================

  const handleCreatePage = async () => {
    if (!slug || slug.length < 3) {
      setError('La dirección debe tener al menos 3 caracteres.')
      return
    }

    if (available !== true) {
      setError('Comprobá que la dirección esté disponible.')
      return
    }

    setCreating(true)
    setError('')
    setSuccess('')

    try {
      const response = await apiRequest('booking-page-activate', {
        method: 'POST',
        body: JSON.stringify({ slug }),
      })

      const pageData = normalizePage(getData(response))

      if (!pageData) {
        throw new Error('La API no devolvió los datos de la página creada.')
      }

      setPage(pageData)
      setSlug(pageData.slug)
      setAvailable(true)

      setSuccess('¡Tu página de reservas está creada!')
    } catch (err) {
      console.error('Error creando página:', err)

      setError(err.message || 'No se pudo crear la página.')
    } finally {
      setCreating(false)
    }
  }

  // =====================================================
  // COPIAR ENLACE
  // =====================================================

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl)

      setSuccess('¡Enlace copiado correctamente!')

      setError('')
    } catch {
      setError('No se pudo copiar el enlace.')
    }
  }

  // =====================================================
  // DESCARGAR QR
  // =====================================================

  const handleDownloadQr = () => {
    try {
      const canvas = qrContainerRef.current?.querySelector('canvas')

      if (!canvas) {
        throw new Error('No se pudo generar el código QR.')
      }

      const pngUrl = canvas.toDataURL('image/png')

      const link = document.createElement('a')

      link.href = pngUrl
      link.download = `wilbuk-qr-${page?.slug || slug}.png`

      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      setSuccess('¡Código QR descargado correctamente!')

      setError('')
    } catch (err) {
      console.error('Error descargando QR:', err)

      setError(err.message || 'No se pudo descargar el código QR.')
    }
  }

  // =====================================================
  // URL PÚBLICA ACTUAL
  // =====================================================

  const publicUrl = page?.public_url || getPublicUrl(page?.slug || slug)

  const isActive = Number(page?.is_enabled) === 1

  const pageHeader = (
    <header className="online-booking-header">
      <div className="online-booking-heading">
        <span className="online-booking-eyebrow">CONFIGURACIÓN</span>

        <h1 className="online-booking-title">Reservas online</h1>

        <p className="online-booking-description">
          Permití que tus clientes puedan reservar citas directamente desde internet.
        </p>
      </div>
    </header>
  )

  if (loading) {
    return (
      <div className="online-booking-page">
        {pageHeader}

        <div className="booking-loading" role="status" aria-live="polite">
          <span className="booking-spinner" aria-hidden="true" />
          <span>Cargando configuración...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="online-booking-page">
      {pageHeader}

      {error && (
        <div className="booking-alert booking-alert-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div
          className="booking-alert booking-alert-success"
          role="status"
          aria-live="polite"
        >
          {success}
        </div>
      )}

      {!page ? (
        <section className="booking-setup-container">
          <div className="booking-setup-icon" aria-hidden="true">
            🌐
          </div>

          <span className="booking-setup-eyebrow">
            PRIMER PASO · CONFIGURACIÓN INICIAL
          </span>

          <h2>Creá tu página de reservas</h2>

          <p className="booking-setup-description">
            Tu negocio tendrá una dirección propia donde tus clientes podrán consultar los
            servicios y reservar sus citas.
          </p>

          <div className="booking-url-preview">
            <span className="booking-field-label">TU DIRECCIÓN PÚBLICA</span>

            <div className="booking-url">
              <span>{getPublicBaseUrl()}</span>
              <strong>{slug || 'tu-negocio'}</strong>
            </div>

            <small>Esta será la dirección que compartirás con tus clientes.</small>
          </div>

          <div className="booking-slug-field">
            <label htmlFor="booking-slug">Personalizá tu dirección</label>

            <div className="booking-input-wrapper">
              <span>{getPublicBaseUrl()}</span>

              <input
                id="booking-slug"
                type="text"
                value={slug}
                onChange={handleSlugChange}
                placeholder="tu-negocio"
                maxLength={100}
                autoComplete="off"
                spellCheck="false"
              />
            </div>

            <div className="booking-slug-status" role="status" aria-live="polite">
              {checking && <span>Comprobando disponibilidad...</span>}

              {!checking && available === true && (
                <span className="booking-available">
                  ✓ Esta dirección está disponible
                </span>
              )}

              {!checking && available === false && (
                <span className="booking-unavailable">
                  ✕ Esta dirección no está disponible
                </span>
              )}

              {!checking && available === null && slug.length > 0 && (
                <span>Esperando comprobación de disponibilidad...</span>
              )}
            </div>
          </div>

          <button
            type="button"
            className="booking-button booking-button-primary booking-create-button"
            onClick={handleCreatePage}
            disabled={creating || checking || available !== true}
          >
            {creating ? 'Creando página...' : 'Crear mi página de reservas'}
          </button>
        </section>
      ) : (
        <section className="online-booking-content">
          <article className="booking-active-card">
            <div className="booking-active-header">
              <div>
                <span className="booking-setup-eyebrow">TU PÁGINA DE RESERVAS</span>

                <h2>Tu página está configurada</h2>
              </div>

              <span
                className={`booking-status-badge ${
                  isActive ? 'is-active' : 'is-inactive'
                }`}
              >
                <span className="booking-status-dot" aria-hidden="true" />
                {isActive ? 'Activa' : 'Inactiva'}
              </span>
            </div>

            <p>
              Compartí esta dirección con tus clientes para que puedan reservar online.
            </p>

            <div className="booking-url-preview">
              <span className="booking-field-label">DIRECCIÓN PÚBLICA</span>

              <div className="booking-url">{publicUrl}</div>
            </div>

            <div className="booking-actions">
              <button
                type="button"
                className="booking-button booking-button-primary"
                onClick={handleCopyUrl}
              >
                Copiar enlace
              </button>

              <a
                className="booking-button booking-button-secondary"
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Abrir página
              </a>
            </div>
          </article>

          <article className="booking-active-card booking-qr-card">
            <div className="booking-qr-header">
              <span className="booking-setup-eyebrow">COMPARTÍ TU NEGOCIO</span>

              <h2>Tu código QR</h2>

              <p>
                Tus clientes pueden escanear este código para acceder directamente a tu
                página de reservas.
              </p>
            </div>

            <div className="booking-qr-body">
              <div className="booking-qr-box" ref={qrContainerRef}>
                <QRCodeCanvas value={publicUrl} size={240} level="H" includeMargin />
              </div>

              <div className="booking-qr-info">
                <p className="booking-qr-hint">
                  Escaneá el QR con tu teléfono para probarlo.
                </p>

                <div className="booking-qr-actions">
                  <button
                    type="button"
                    className="booking-button booking-button-primary"
                    onClick={handleDownloadQr}
                  >
                    ↓ Descargar código QR en PNG
                  </button>

                  <button
                    type="button"
                    className="booking-button booking-button-secondary"
                    onClick={handleCopyUrl}
                  >
                    Copiar enlace de reservas
                  </button>
                </div>

                <p className="booking-qr-note">
                  El código QR siempre apunta a la dirección pública de tu negocio.
                </p>
              </div>
            </div>
          </article>
        </section>
      )}
    </div>
  )
}
