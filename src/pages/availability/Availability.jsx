
import { useEffect, useMemo, useState } from 'react'
import './Availability.css'

// ======================================================
// API
// ======================================================

const API_URL =
  import.meta.env.VITE_API_URL ||
  'https://kreandoapp.com/api/index.php'

const apiRequest = async (action, options = {}, params = {}) => {
  const token = localStorage.getItem('access_token')

  if (!token) {
    throw new Error('No se encontró el token de sesión.')
  }

  const url = new URL(API_URL)
  url.searchParams.set('action', action)

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value))
    }
  })

  const response = await fetch(url.toString(), {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body
        ? { 'Content-Type': 'application/json' }
        : {}),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
    cache: 'no-store',
  })

  let result

  try {
    result = await response.json()
  } catch {
    throw new Error('La API devolvió una respuesta inválida.')
  }

  if (response.status === 401) {
    throw new Error('Tu sesión ha expirado. Iniciá sesión nuevamente.')
  }

  if (!response.ok || result?.success !== true) {
    throw new Error(
      result?.message || `Error HTTP ${response.status}`
    )
  }

  return result
}

// ======================================================
// UTILIDADES
// ======================================================

const formatDate = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const getInitialForm = () => ({
  start: '09:00',
  end: '10:00',
  type: 'blocked',
  employee: 'all',
})

const normalizeWindow = (item) => ({
  id: Number(item.id ?? item.window_id),
  date: item.date,
  start: String(item.start_time || '').slice(0, 5),
  end: String(item.end_time || '').slice(0, 5),
  type: item.window_type,
  employee: item.employee_id
    ? String(item.employee_id)
    : 'all',
  isEnabled: Number(item.is_enabled ?? 1) === 1,
})

// ======================================================
// DESCRIPCIONES DE LOS MODOS
// ======================================================

const modeDescriptions = {
  automatic: {
    title: 'Disponibilidad automática',
    description:
      'Wilbuk calcula los horarios disponibles utilizando la jornada laboral, los horarios de los profesionales y las reservas existentes.',
  },
  manual: {
    title: 'Disponibilidad manual',
    description:
      'Solo se ofrecerán los horarios que configures expresamente como disponibles.',
  },
  hybrid: {
    title: 'Disponibilidad híbrida',
    description:
      'Wilbuk calcula los horarios automáticamente y aplica las aperturas especiales y los bloqueos que configures.',
  },
}

// ======================================================
// COMPONENTE
// ======================================================

function Availability({ user }) {
  const [mode, setMode] = useState('automatic')
  const [isEnabled, setIsEnabled] = useState(false)

  const [selectedDate, setSelectedDate] = useState(() =>
    formatDate(new Date())
  )

  const [windows, setWindows] = useState([])
  const [employees, setEmployees] = useState([])

  const [dailyLimitEnabled, setDailyLimitEnabled] = useState(false)
  const [dailyLimit, setDailyLimit] = useState(10)

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(getInitialForm)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [loading, setLoading] = useState(true)
  const [savingMode, setSavingMode] = useState(false)
  const [apiError, setApiError] = useState('')
  const [apiSuccess, setApiSuccess] = useState('')

  // ====================================================
  // DATOS DERIVADOS
  // ====================================================

  const selectedWindows = useMemo(() => {
    return windows
      .filter((item) => item.date === selectedDate)
      .sort((a, b) => a.start.localeCompare(b.start))
  }, [windows, selectedDate])

  const selectedMode = modeDescriptions[mode]

  const getEmployeeName = (employeeId) => {
    if (employeeId === 'all') {
      return 'Todos los profesionales'
    }

    const employee = employees.find(
      (item) => String(item.id) === String(employeeId)
    )

    return (
      employee?.name ||
      employee?.full_name ||
      employee?.first_name ||
      `Profesional ${employeeId}`
    )
  }

  // ====================================================
  // FECHAS
  // ====================================================

  const formatSelectedDate = () => {
    if (!selectedDate) return ''

    return new Date(`${selectedDate}T12:00:00`).toLocaleDateString(
      'es-ES',
      {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }
    )
  }

  const changeDate = (offset) => {
    const date = new Date(`${selectedDate}T12:00:00`)

    date.setDate(date.getDate() + offset)

    setSelectedDate(formatDate(date))
  }

  const goToToday = () => {
    setSelectedDate(formatDate(new Date()))
  }

  // ====================================================
  // CARGAR CONFIGURACIÓN
  // ====================================================

  const loadSettings = async () => {
    const result = await apiRequest('availability-settings')

    const settings = result?.settings || {}

    if (
      ['automatic', 'manual', 'hybrid'].includes(settings.mode)
    ) {
      setMode(settings.mode)
    }

    setIsEnabled(
      settings.is_enabled === true ||
      Number(settings.is_enabled) === 1
    )
  }

  // ====================================================
  // CARGAR EXCEPCIONES
  // ====================================================

  const loadWindows = async (date = selectedDate) => {
    const result = await apiRequest(
      'availability-windows',
      { method: 'GET' },
      { date }
    )

    const data = Array.isArray(result?.windows)
      ? result.windows
      : []

    setWindows((current) => {
      const otherDates = current.filter(
        (item) => item.date !== date
      )

      return [...otherDates, ...data.map(normalizeWindow)]
    })
  }

  // ====================================================
  // CARGAR PROFESIONALES
  // ====================================================

  const loadEmployees = async () => {
    const result = await apiRequest('availability-employees')

    setEmployees(
      Array.isArray(result?.employees)
        ? result.employees
        : []
    )
  }

  // ====================================================
  // CARGA INICIAL
  // ====================================================

  useEffect(() => {
    let cancelled = false

    const loadInitialData = async () => {
      setLoading(true)
      setApiError('')

      try {
        const [settingsResult, windowsResult, employeesResult] =
          await Promise.all([
            apiRequest('availability-settings'),
            apiRequest(
              'availability-windows',
              { method: 'GET' },
              { date: selectedDate }
            ),
            apiRequest('availability-employees'),
          ])

        if (cancelled) return

        const settings = settingsResult?.settings || {}

        if (
          ['automatic', 'manual', 'hybrid'].includes(settings.mode)
        ) {
          setMode(settings.mode)
        }

        setIsEnabled(
          settings.is_enabled === true ||
          Number(settings.is_enabled) === 1
        )

        const savedWindows = Array.isArray(windowsResult?.windows)
          ? windowsResult.windows
          : []

        setWindows(savedWindows.map(normalizeWindow))

        setEmployees(
          Array.isArray(employeesResult?.employees)
            ? employeesResult.employees
            : []
        )
      } catch (error) {
        if (!cancelled) {
          setApiError(error.message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadInitialData()

    return () => {
      cancelled = true
    }
  }, [])

  // ====================================================
  // CAMBIO DE FECHA
  // ====================================================

  useEffect(() => {
    let cancelled = false

    const loadDateWindows = async () => {
      try {
        const result = await apiRequest(
          'availability-windows',
          { method: 'GET' },
          { date: selectedDate }
        )

        if (cancelled) return

        const data = Array.isArray(result?.windows)
          ? result.windows
          : []

        setWindows((current) => {
          const otherDates = current.filter(
            (item) => item.date !== selectedDate
          )

          return [
            ...otherDates,
            ...data.map(normalizeWindow),
          ]
        })
      } catch (error) {
        if (!cancelled) {
          setApiError(error.message)
        }
      }
    }

    loadDateWindows()

    return () => {
      cancelled = true
    }
  }, [selectedDate])

  // ====================================================
  // FORMULARIO
  // ====================================================

  const openNewWindow = () => {
    setEditingId(null)
    setForm(getInitialForm())
    setFormError('')
    setApiError('')
    setApiSuccess('')
    setShowForm(true)
  }

  const editWindow = (item) => {
    setEditingId(item.id)

    setForm({
      start: item.start,
      end: item.end,
      type: item.type,
      employee: item.employee,
    })

    setFormError('')
    setApiError('')
    setApiSuccess('')
    setShowForm(true)
  }

  const closeForm = () => {
    if (saving) return

    setShowForm(false)
    setEditingId(null)
    setFormError('')
  }

  const updateForm = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))

    setFormError('')
  }

  // ====================================================
  // VALIDACIÓN DE SOLAPAMIENTOS
  // ====================================================

  const hasOverlap = () => {
    return windows.some((item) => {
      if (item.date !== selectedDate) return false
      if (item.id === editingId) return false
      if (!item.isEnabled) return false

      const sameEmployee =
        item.employee === 'all' ||
        form.employee === 'all' ||
        item.employee === form.employee

      if (!sameEmployee) return false

      return form.start < item.end && form.end > item.start
    })
  }

  // ====================================================
  // GUARDAR EXCEPCIÓN
  // ====================================================

  const saveWindow = async (event) => {
    event.preventDefault()

    if (saving) return

    setFormError('')
    setApiError('')
    setApiSuccess('')

    if (!selectedDate) {
      setFormError('Selecciona una fecha válida.')
      return
    }

    if (!form.start || !form.end) {
      setFormError(
        'Debes indicar la hora de inicio y finalización.'
      )
      return
    }

    if (form.start >= form.end) {
      setFormError(
        'La hora de finalización debe ser posterior a la hora de inicio.'
      )
      return
    }

    if (hasOverlap()) {
      setFormError(
        'Esta franja se solapa con otra excepción para el mismo profesional.'
      )
      return
    }

    setSaving(true)

    try {
      const body = {
        date: selectedDate,
        start_time: form.start,
        end_time: form.end,
        window_type: form.type,
        employee_id:
          form.employee === 'all'
            ? null
            : Number(form.employee),
      }

      if (editingId !== null) {
        await apiRequest(
          'availability-window',
          {
            method: 'PUT',
            body: JSON.stringify(body),
          },
          { id: editingId }
        )
      } else {
        await apiRequest('availability-window', {
          method: 'POST',
          body: JSON.stringify(body),
        })
      }

      await loadWindows(selectedDate)

      setShowForm(false)
      setEditingId(null)
      setFormError('')

      setApiSuccess(
        editingId !== null
          ? 'Excepción actualizada correctamente.'
          : 'Excepción creada correctamente.'
      )
    } catch (error) {
      setFormError(error.message)
    } finally {
      setSaving(false)
    }
  }

  // ====================================================
  // ELIMINAR EXCEPCIÓN
  // ====================================================

  const deleteWindow = async (id) => {
    const confirmed = window.confirm(
      '¿Quieres eliminar esta regla de disponibilidad?'
    )

    if (!confirmed) return

    setApiError('')
    setApiSuccess('')

    try {
      await apiRequest(
        'availability-window',
        { method: 'DELETE' },
        { id }
      )

      await loadWindows(selectedDate)

      setApiSuccess('Excepción eliminada correctamente.')
    } catch (error) {
      setApiError(error.message)
    }
  }

  // ====================================================
  // LÍMITE DIARIO
  // ====================================================

  const handleDailyLimitChange = (event) => {
    const value = event.target.value

    if (value === '') {
      setDailyLimit('')
      return
    }

    const number = Number(value)

    if (!Number.isFinite(number)) return

    setDailyLimit(Math.min(100, Math.max(1, number)))
  }

  const handleDailyLimitBlur = () => {
    if (!dailyLimit || dailyLimit < 1) {
      setDailyLimit(1)
    }
  }

  // ====================================================
  // CAMBIO DE MODO
  // ====================================================

  const handleModeChange = async (newMode) => {
    if (
      savingMode ||
      loading ||
      !['automatic', 'manual', 'hybrid'].includes(newMode) ||
      newMode === mode
    ) {
      return
    }

    const previousMode = mode

    setSavingMode(true)
    setApiError('')
    setApiSuccess('')

    setMode(newMode)

    try {
      const result = await apiRequest(
        'availability-settings',
        {
          method: 'PUT',
          body: JSON.stringify({
            mode: newMode,
            is_enabled: true,
          }),
        }
      )

      const savedMode = result?.settings?.mode

      if (savedMode !== newMode) {
        throw new Error(
          'El backend no confirmó el modo seleccionado.'
        )
      }

      setMode(savedMode)
      setIsEnabled(true)

      setApiSuccess(
        'Modo de disponibilidad guardado correctamente.'
      )
    } catch (error) {
      setMode(previousMode)
      setApiError(error.message)
    } finally {
      setSavingMode(false)
    }
  }

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <div className="availability-page">

      {/* HEADER */}

      <header className="availability-header">
        <div>
          <h1>Disponibilidad</h1>
          <p>Controla cuándo pueden reservar tus clientes.</p>
        </div>

        <span className="availability-status">
          <span />
          {loading
            ? 'Cargando...'
            : isEnabled
              ? 'Sistema activo'
              : 'Configuración guardada'}
        </span>
      </header>

      {/* ESTADOS DE API */}

      {apiError && (
        <div
          className="availability-form-error"
          role="alert"
        >
          {apiError}
        </div>
      )}

      {apiSuccess && (
        <div
          className="availability-info"
          role="status"
        >
          {apiSuccess}
        </div>
      )}

      {loading && (
        <p>Cargando configuración de disponibilidad...</p>
      )}

      {/* SELECTOR DE MODO */}

      <section className="availability-mode-section">
        <div className="availability-section-heading">
          <div>
            <h2>Modo de disponibilidad</h2>
            <p>
              Elige cómo quieres gestionar los horarios de tu negocio.
            </p>
          </div>
        </div>

        <div className="availability-mode-grid">

          <button
            type="button"
            disabled={savingMode || loading}
            className={`availability-mode-card ${
              mode === 'automatic' ? 'active' : ''
            }`}
            onClick={() => handleModeChange('automatic')}
          >
            <span className="availability-mode-icon">↻</span>
            <strong>Automático</strong>
            <span>
              Wilbuk calcula los huecos libres según los horarios
              y las reservas de tu agenda.
            </span>
            {mode === 'automatic' && (
              <small>Modo seleccionado</small>
            )}
          </button>

          <button
            type="button"
            disabled={savingMode || loading}
            className={`availability-mode-card ${
              mode === 'manual' ? 'active' : ''
            }`}
            onClick={() => handleModeChange('manual')}
          >
            <span className="availability-mode-icon">☷</span>
            <strong>Manual</strong>
            <span>
              Define personalmente los días y las franjas que
              quieres ofrecer.
            </span>
            {mode === 'manual' && (
              <small>Modo seleccionado</small>
            )}
          </button>

          <button
            type="button"
            disabled={savingMode || loading}
            className={`availability-mode-card ${
              mode === 'hybrid' ? 'active' : ''
            }`}
            onClick={() => handleModeChange('hybrid')}
          >
            <span className="availability-mode-icon">⚙</span>
            <strong>Híbrido</strong>
            <span>
              Utiliza el cálculo automático y añade horarios
              especiales o bloqueos.
            </span>
            {mode === 'hybrid' && (
              <small>Modo seleccionado</small>
            )}
          </button>

        </div>

        <div className="availability-info">
          <strong>{selectedMode.title}</strong>
          <p>{selectedMode.description}</p>
        </div>
      </section>

      {/* CALENDARIO Y EXCEPCIONES */}

      <section className="availability-content">

        <div className="availability-content-header">
          <div>
            <h2>Calendario y excepciones</h2>
            <p>
              Consulta y modifica la disponibilidad de cada día.
            </p>
          </div>

          <button
            type="button"
            className="availability-primary-button"
            onClick={openNewWindow}
            disabled={loading}
          >
            + Añadir excepción
          </button>
        </div>

        {/* NAVEGACIÓN DE FECHAS */}

        <div className="availability-calendar-toolbar">
          <div>
            <button
              type="button"
              onClick={() => changeDate(-1)}
              aria-label="Día anterior"
            >
              ‹
            </button>

            <button
              type="button"
              onClick={goToToday}
            >
              Hoy
            </button>

            <button
              type="button"
              onClick={() => changeDate(1)}
              aria-label="Día siguiente"
            >
              ›
            </button>
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={(event) =>
              setSelectedDate(event.target.value)
            }
          />
        </div>

        {/* FECHA SELECCIONADA */}

        <div className="availability-selected-date">
          <div>
            <span>Fecha seleccionada</span>
            <h3>{formatSelectedDate()}</h3>
          </div>

          <span className="availability-date-count">
            {selectedWindows.length}{' '}
            {selectedWindows.length === 1
              ? 'excepción'
              : 'excepciones'}
          </span>
        </div>

        {/* LISTADO DE EXCEPCIONES */}

        <div className="availability-rules">

          {selectedWindows.length === 0 ? (
            <div className="availability-empty">
              <span>◷</span>

              <strong>
                No hay excepciones para este día
              </strong>

              <p>
                {mode === 'automatic'
                  ? 'Wilbuk utilizará la disponibilidad habitual de tu agenda.'
                  : mode === 'manual'
                    ? 'Añade las franjas en las que quieres permitir reservas.'
                    : 'No hay aperturas ni bloqueos especiales para esta fecha.'}
              </p>

              <button
                type="button"
                onClick={openNewWindow}
              >
                Añadir excepción
              </button>
            </div>
          ) : (
            selectedWindows.map((item) => (
              <div
                className="availability-rule"
                key={item.id}
              >

                <div className="availability-rule-time">
                  <strong>{item.start}</strong>
                  <span>hasta</span>
                  <strong>{item.end}</strong>
                </div>

                <div className="availability-rule-details">

                  <span
                    className={`availability-rule-badge ${item.type}`}
                  >
                    {item.type === 'blocked'
                      ? 'Bloqueado'
                      : 'Disponible'}
                  </span>

                  <span>
                    {getEmployeeName(item.employee)}
                  </span>

                  {!item.isEnabled && (
                    <span>Desactivado</span>
                  )}

                </div>

                <div className="availability-rule-actions">

                  <button
                    type="button"
                    onClick={() => editWindow(item)}
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteWindow(item.id)}
                  >
                    Eliminar
                  </button>

                </div>
              </div>
            ))
          )}

        </div>
      </section>

      {/* LÍMITE DIARIO */}

      <section className="availability-limit-section">

        <div>
          <h2>Límite de reservas diarias</h2>
          <p>
            Controla cuántos turnos quieres ofrecer por día,
            aunque existan más huecos disponibles.
          </p>
        </div>

        <label className="availability-switch">
          <input
            type="checkbox"
            checked={dailyLimitEnabled}
            onChange={(event) =>
              setDailyLimitEnabled(event.target.checked)
            }
          />
          <span />
        </label>

        {dailyLimitEnabled && (
          <div className="availability-limit-control">

            <label htmlFor="dailyLimit">
              Máximo de reservas por día
            </label>

            <input
              id="dailyLimit"
              type="number"
              min="1"
              max="100"
              value={dailyLimit}
              onChange={handleDailyLimitChange}
              onBlur={handleDailyLimitBlur}
            />

            <p>
              Se ofrecerán como máximo {dailyLimit || 1}
              {' '}reservas por día.
            </p>

          </div>
        )}

      </section>

      {/* MODAL */}

      {showForm && (
        <div
          className="availability-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm()
            }
          }}
        >

          <form
            className="availability-modal"
            onSubmit={saveWindow}
          >

            <div className="availability-modal-header">
              <div>
                <h2>
                  {editingId !== null
                    ? 'Editar excepción'
                    : 'Añadir excepción'}
                </h2>
                <p>{formatSelectedDate()}</p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>

            <label htmlFor="availability-type">
              Tipo de excepción
            </label>

            <select
              id="availability-type"
              value={form.type}
              onChange={(event) =>
                updateForm('type', event.target.value)
              }
            >
              <option value="blocked">
                Bloquear horario
              </option>

              <option value="available">
                Abrir horario especial
              </option>
            </select>

            <div className="availability-form-row">

              <div>
                <label htmlFor="availability-start">
                  Desde
                </label>

                <input
                  id="availability-start"
                  type="time"
                  value={form.start}
                  onChange={(event) =>
                    updateForm('start', event.target.value)
                  }
                  required
                />
              </div>

              <div>
                <label htmlFor="availability-end">
                  Hasta
                </label>

                <input
                  id="availability-end"
                  type="time"
                  value={form.end}
                  onChange={(event) =>
                    updateForm('end', event.target.value)
                  }
                  required
                />
              </div>

            </div>

            <label htmlFor="availability-employee">
              Profesional
            </label>

            <select
              id="availability-employee"
              value={form.employee}
              onChange={(event) =>
                updateForm('employee', event.target.value)
              }
            >
              <option value="all">
                Todos los profesionales
              </option>

              {employees.map((employee) => (
                <option
                  key={employee.id}
                  value={String(employee.id)}
                >
                  {getEmployeeName(String(employee.id))}
                </option>
              ))}
            </select>

            {formError && (
              <p
                role="alert"
                className="availability-form-error"
              >
                {formError}
              </p>
            )}

            <div className="availability-modal-actions">

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="availability-primary-button"
                disabled={saving}
              >
                {saving
                  ? 'Guardando...'
                  : 'Guardar excepción'}
              </button>

            </div>

          </form>
        </div>
      )}

    </div>
  )
}

export default Availability
