import { useEffect, useState } from 'react'
import './AppointmentPanel.css'

import { API_URL } from '../../../../config/api'
function AppointmentPanel({ appointment, onClose, onUpdated, onEdit }) {
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  const customerName =
    appointment.customer_name ||
    appointment.full_name ||
    appointment.customer_full_name ||
    'Cliente'

  const date = appointment.appointment_date || ''
  const time = String(appointment.appointment_time || '').slice(0, 5)

  useEffect(() => {
    if (!confirmDeleteOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !deleting) {
        setConfirmDeleteOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [confirmDeleteOpen, deleting])

  const handleDelete = async () => {
    const appointmentId = appointment.id || appointment.appointment_id

    if (!appointmentId) {
      setDeleteError('No se encontró el ID de la cita.')
      setConfirmDeleteOpen(false)
      return
    }

    const token = localStorage.getItem('access_token')

    if (!token) {
      setDeleteError('Sesión no válida.')
      setConfirmDeleteOpen(false)
      return
    }

    try {
      setDeleting(true)
      setDeleteError('')

      const response = await fetch(`${API_URL}?action=appointment&id=${appointmentId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      })

      const result = await response.json()

      if (response.status === 401) {
        throw new Error('Tu sesión ha expirado.')
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'No se pudo eliminar la cita.')
      }

      if (typeof onUpdated === 'function') {
        await onUpdated()
      }

      setConfirmDeleteOpen(false)
      onClose()
    } catch (err) {
      console.error('ERROR ELIMINANDO CITA:', err)
      setDeleteError(err.message || 'No se pudo eliminar la cita.')
      setConfirmDeleteOpen(false)
    } finally {
      setDeleting(false)
    }
  }

  const handleEdit = () => {
    if (typeof onEdit !== 'function') {
      console.error('onEdit no está definido.')
      return
    }

    onEdit(appointment)
  }

  return (
    <div className="appointment-panel-overlay">
      <aside className="appointment-panel">
        <div className="appointment-panel-header">
          <div>
            <span className="appointment-panel-label">CITA</span>
            <h2>{customerName}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="appointment-panel-close"
            aria-label="Cerrar panel"
          >
            ×
          </button>
        </div>

        <div className="appointment-panel-body">
          <div className="appointment-detail">
            <span>Fecha</span>
            <strong>{date}</strong>
          </div>

          <div className="appointment-detail">
            <span>Hora</span>
            <strong>{time}</strong>
          </div>

          <div className="appointment-detail">
            <span>Estado</span>
            <strong className="appointment-status">
              {appointment.status || 'scheduled'}
            </strong>
          </div>

          {appointment.notes && (
            <div className="appointment-notes">
              <span>Notas</span>
              <p>{appointment.notes}</p>
            </div>
          )}

          {deleteError && (
            <div className="appointment-delete-error" role="alert">
              {deleteError}
            </div>
          )}
        </div>

        <div className="appointment-panel-footer">
          <button
            type="button"
            className="appointment-delete-button"
            onClick={() => {
              setDeleteError('')
              setConfirmDeleteOpen(true)
            }}
            disabled={deleting}
            title="Eliminar cita"
            aria-label="Eliminar cita"
          >
            <svg
              className="appointment-delete-icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M9 3h6" />
              <path d="M4 6h16" />
              <path d="M8 6l1 15h6l1-15" />
              <path d="M10 10v7" />
              <path d="M14 10v7" />
            </svg>
          </button>

          <button
            type="button"
            className="appointment-secondary-button"
            onClick={handleEdit}
            disabled={deleting}
          >
            Editar
          </button>

          <button
            type="button"
            className="appointment-primary-button"
            disabled={deleting}
          >
            Reprogramar
          </button>
        </div>
      </aside>

      {confirmDeleteOpen && (
        <div
          className="appointment-confirm-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              setConfirmDeleteOpen(false)
            }
          }}
        >
          <section
            className="appointment-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="appointment-confirm-title"
            aria-describedby="appointment-confirm-description"
          >
            <div className="appointment-confirm-icon">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 7h16" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
                <path d="M6 7l1 14h10l1-14" />
                <path d="M9 7V4h6v3" />
              </svg>
            </div>

            <span className="appointment-confirm-eyebrow">CONFIRMAR ELIMINACIÓN</span>

            <h3 id="appointment-confirm-title">¿Eliminar esta cita?</h3>

            <p id="appointment-confirm-description">
              Estás a punto de eliminar la cita de <strong>{customerName}</strong>. Esta
              acción no se puede deshacer.
            </p>

            <div className="appointment-confirm-summary">
              <span className="appointment-confirm-summary-label">CITA SELECCIONADA</span>
              <strong>{customerName}</strong>
              <span>
                {date}
                {time ? ` · ${time}` : ''}
              </span>
            </div>

            <div className="appointment-confirm-actions">
              <button
                type="button"
                className="appointment-confirm-cancel"
                onClick={() => setConfirmDeleteOpen(false)}
                disabled={deleting}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="appointment-confirm-delete"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <span className="appointment-confirm-spinner" />
                    Eliminando...
                  </>
                ) : (
                  'Eliminar cita'
                )}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export default AppointmentPanel
