import { useEffect, useMemo, useState } from 'react'

import './CalendarGrid.css'
import AppointmentDialog from '../AppointmentDialog'
import NoCustomersDialog from '../NoCustomersDialog'

import { useLanguage } from '../../../../context/LanguageContext'
import {
  checkAppointmentUsage,
  fetchAppointments,
  fetchBusinessHours,
  fetchCustomers,
  fetchEmployees,
  fetchAgendaInterval,
  saveAgendaInterval,
} from './api'
import AppointmentLimitDialog from './components/AppointmentLimitDialog'
import CalendarHeader from './components/CalendarHeader'
import CalendarLoading from './components/CalendarLoading'
import EmployeeDayGrid from './components/EmployeeDayGrid'
import EmployeeFilter from './components/EmployeeFilter'
import MonthGrid from './components/MonthGrid'
import TimeGrid from './components/TimeGrid'
import { isBusinessClosed, isTimeInsideBusinessHours } from './utils/businessHours'
import { getMonthDays, getWeekDays, minutesToTime, startOfDay } from './utils/date'

function CalendarGrid({
  appointments = [],
  onAppointmentClick = () => {},
  onAppointmentCreated = null,
  onNavigateToClients = null,
}) {
  const { t, language = 'es' } = useLanguage()

  const [localAppointments, setLocalAppointments] = useState(appointments)

  const [employees, setEmployees] = useState([])

  const [businessHours, setBusinessHours] = useState([])

  /*
   * null = Todos
   * number = empleado concreto
   */

  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null)

  /* =====================================================
     📱 MOBILE
  ===================================================== */

  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 600px)').matches
  )

  const [view, setView] = useState('day')

  const [currentDate, setCurrentDate] = useState(startOfDay(new Date()))

  const [dialogOpen, setDialogOpen] = useState(false)

  const [dialogDate, setDialogDate] = useState(null)

  const [dialogTime, setDialogTime] = useState(null)

  const [dialogEmployeeId, setDialogEmployeeId] = useState(null)

  const [refreshing, setRefreshing] = useState(false)

  const [employeesLoading, setEmployeesLoading] = useState(true)

  const [businessHoursLoading, setBusinessHoursLoading] = useState(true)

  const [customersLoading, setCustomersLoading] = useState(true)

  const [customers, setCustomers] = useState([])

  const [noCustomersDialogOpen, setNoCustomersDialogOpen] = useState(false)

  const [appointmentLimitMessage, setAppointmentLimitMessage] = useState('')

  // Intervalo configurable de la agenda: 15 o 30 minutos.
  const [intervalMinutes, setIntervalMinutes] = useState(30)
  const [intervalSettingsOpen, setIntervalSettingsOpen] = useState(false)
  const [selectedInterval, setSelectedInterval] = useState(30)
  const [intervalSaving, setIntervalSaving] = useState(false)
  const [intervalError, setIntervalError] = useState('')

  /* =====================================================
     📱 DETECTAR MOBILE
  ===================================================== */

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 600px)')

    const handleChange = (event) => {
      setIsMobile(event.matches)
    }

    setIsMobile(mediaQuery.matches)

    mediaQuery.addEventListener('change', handleChange)

    return () => {
      mediaQuery.removeEventListener('change', handleChange)
    }
  }, [])

  /* =====================================================
     CARGAR INTERVALO DE LA AGENDA
  ===================================================== */

  useEffect(() => {
    let cancelled = false

    const loadAgendaInterval = async () => {
      try {
        const interval = await fetchAgendaInterval()

        if (!cancelled) {
          setIntervalMinutes(interval)
          setSelectedInterval(interval)
        }
      } catch (error) {
        console.error('❌ ERROR CARGANDO INTERVALO DE AGENDA:', error)
      }
    }

    loadAgendaInterval()

    return () => {
      cancelled = true
    }
  }, [])

  const handleOpenIntervalSettings = () => {
    setSelectedInterval(intervalMinutes)
    setIntervalError('')
    setIntervalSettingsOpen(true)
  }

  const handleSaveInterval = async () => {
    if (![15, 30].includes(selectedInterval)) {
      setIntervalError('Seleccioná un intervalo válido.')
      return
    }

    try {
      setIntervalSaving(true)
      setIntervalError('')

      const savedInterval = await saveAgendaInterval(selectedInterval)
      setIntervalMinutes(savedInterval)
      setSelectedInterval(savedInterval)
      setIntervalSettingsOpen(false)
    } catch (error) {
      console.error('❌ ERROR GUARDANDO INTERVALO DE AGENDA:', error)
      setIntervalError(error?.message || 'No se pudo guardar el intervalo.')
    } finally {
      setIntervalSaving(false)
    }
  }

  /* =====================================================
     SINCRONIZAR CITAS
  ===================================================== */

  useEffect(() => {
    setLocalAppointments(appointments)
  }, [appointments])

  /* =====================================================
     CARGAR EMPLEADOS
  ===================================================== */

  useEffect(() => {
    let cancelled = false

    const loadEmployees = async () => {
      try {
        setEmployeesLoading(true)

        const data = await fetchEmployees(t)

        if (cancelled) {
          return
        }

        const activeEmployees = data.filter(
          (employee) => Number(employee.is_active) === 1
        )

        setEmployees(activeEmployees)
      } catch (error) {
        if (cancelled) {
          return
        }

        console.error('❌ ERROR CARGANDO EMPLEADOS:', error)

        setEmployees([])
      } finally {
        if (!cancelled) {
          setEmployeesLoading(false)
        }
      }
    }

    loadEmployees()

    return () => {
      cancelled = true
    }
  }, [t])

  /* =====================================================
     🕐 CARGAR HORARIOS
  ===================================================== */

  useEffect(() => {
    let cancelled = false

    const loadBusinessHours = async () => {
      try {
        setBusinessHoursLoading(true)

        const data = await fetchBusinessHours(t)

        if (cancelled) {
          return
        }

        console.log('🕐 HORARIOS DEL NEGOCIO:', data)

        setBusinessHours(data)
      } catch (error) {
        if (cancelled) {
          return
        }

        console.error('❌ ERROR CARGANDO HORARIOS:', error)

        setBusinessHours([])
      } finally {
        if (!cancelled) {
          setBusinessHoursLoading(false)
        }
      }
    }

    loadBusinessHours()

    return () => {
      cancelled = true
    }
  }, [t])

  /* =====================================================
     👥 CARGAR CLIENTES
  ===================================================== */

  useEffect(() => {
    let cancelled = false

    const loadCustomers = async () => {
      try {
        setCustomersLoading(true)

        const data = await fetchCustomers(t)

        if (cancelled) {
          return
        }

        setCustomers(Array.isArray(data) ? data : [])
      } catch (error) {
        if (cancelled) {
          return
        }

        console.error('❌ ERROR CARGANDO CLIENTES:', error)

        setCustomers([])
      } finally {
        if (!cancelled) {
          setCustomersLoading(false)
        }
      }
    }

    loadCustomers()

    return () => {
      cancelled = true
    }
  }, [t])

  /* =====================================================
     VALIDAR EMPLEADO
  ===================================================== */

  useEffect(() => {
    if (employees.length <= 1) {
      setSelectedEmployeeId(null)

      return
    }

    if (
      selectedEmployeeId !== null &&
      !employees.some((employee) => Number(employee.id) === Number(selectedEmployeeId))
    ) {
      setSelectedEmployeeId(null)
    }
  }, [employees, selectedEmployeeId])

  /* =====================================================
     📱 MOBILE → UN EMPLEADO
  ===================================================== */

  useEffect(() => {
    if (!isMobile || employees.length <= 1) {
      return
    }

    if (selectedEmployeeId === null) {
      setSelectedEmployeeId(Number(employees[0].id))
    }
  }, [isMobile, employees, selectedEmployeeId])

  /* =====================================================
     EMPLEADOS VISIBLES
  ===================================================== */

  const visibleEmployees = useMemo(() => {
    if (selectedEmployeeId === null) {
      return employees
    }

    return employees.filter(
      (employee) => Number(employee.id) === Number(selectedEmployeeId)
    )
  }, [employees, selectedEmployeeId])

  /* =====================================================
     CITAS FILTRADAS
  ===================================================== */

  const filteredAppointments = useMemo(() => {
    if (selectedEmployeeId === null) {
      return localAppointments
    }

    return localAppointments.filter(
      (appointment) => Number(appointment.employee_id) === Number(selectedEmployeeId)
    )
  }, [localAppointments, selectedEmployeeId])

  /* =====================================================
     ACTUALIZAR CITAS
  ===================================================== */

  const refreshAppointments = async () => {
    setRefreshing(true)

    try {
      const freshAppointments = await fetchAppointments(t)

      setLocalAppointments(freshAppointments)
    } catch (error) {
      console.error('❌ ERROR ACTUALIZANDO AGENDA:', error)
    } finally {
      setRefreshing(false)
    }
  }

  /* =====================================================
     DÍAS
  ===================================================== */

  const days = useMemo(() => {
    if (view === 'day') {
      return [currentDate]
    }

    if (view === 'week') {
      return getWeekDays(currentDate)
    }

    return getMonthDays(currentDate)
  }, [view, currentDate])

  /* =====================================================
     HOY
  ===================================================== */

  const handleToday = () => {
    setCurrentDate(startOfDay(new Date()))
  }

  /* =====================================================
     ANTERIOR
  ===================================================== */

  const handlePrevious = () => {
    const date = new Date(currentDate)

    if (view === 'day') {
      date.setDate(date.getDate() - 1)
    }

    if (view === 'week') {
      date.setDate(date.getDate() - 7)
    }

    if (view === 'month') {
      date.setMonth(date.getMonth() - 1)
    }

    setCurrentDate(date)
  }

  /* =====================================================
     SIGUIENTE
  ===================================================== */

  const handleNext = () => {
    const date = new Date(currentDate)

    if (view === 'day') {
      date.setDate(date.getDate() + 1)
    }

    if (view === 'week') {
      date.setDate(date.getDate() + 7)
    }

    if (view === 'month') {
      date.setMonth(date.getMonth() + 1)
    }

    setCurrentDate(date)
  }

  /* =====================================================
     CLICK FECHA
  ===================================================== */

  const handleDateClick = (date) => {
    /*
     * En Mes no permitimos entrar
     * a un día cerrado para crear citas.
     */

    if (isBusinessClosed(date, businessHours)) {
      return
    }

    /*
     * El click de fecha no crea directamente
     * una cita. Conservamos el comportamiento
     * actual.
     */

    console.log('📅 FECHA SELECCIONADA:', date)
  }

  /* =====================================================
     CLICK HORA
  ===================================================== */

  const handleDateTimeClick = async (date, minutes, employeeId = null) => {
    /* =====================================================
       🔒 COMPROBAR LÍMITE DEL PLAN
    ===================================================== */

    try {
      const usage = await checkAppointmentUsage()

      if (usage.reached) {
        setDialogOpen(false)
        setDialogDate(null)
        setDialogTime(null)
        setDialogEmployeeId(null)
        setAppointmentLimitMessage(
          `Alcanzaste el límite de citas de tu plan (${usage.used}/${usage.limit}). Para crear más citas, revisá tu plan.`
        )
        return
      }
    } catch (error) {
      console.error('❌ ERROR COMPROBANDO LÍMITE DE CITAS:', error)
      setDialogOpen(false)
      setDialogDate(null)
      setDialogTime(null)
      setDialogEmployeeId(null)
      setAppointmentLimitMessage(
        error?.message || 'No se pudo comprobar el límite de citas.'
      )
      return
    }

    /* =====================================================
       🔒 NEGOCIO CERRADO
    ===================================================== */

    if (isBusinessClosed(date, businessHours)) {
      return
    }

    /* =====================================================
       🔒 FUERA DEL HORARIO
    ===================================================== */

    if (!isTimeInsideBusinessHours(date, minutes, businessHours)) {
      return
    }

    /* =====================================================
       👥 VALIDAR CLIENTES

       IMPORTANTE:
       consultamos la API justo antes de abrir
       AppointmentDialog.
    ===================================================== */

    let currentCustomers = []

    try {
      currentCustomers = await fetchCustomers(t)
    } catch (error) {
      console.error('❌ ERROR VALIDANDO CLIENTES:', error)

      setDialogOpen(false)

      setDialogDate(null)

      setDialogTime(null)

      setDialogEmployeeId(null)

      return
    }

    /* =====================================================
       🚫 NO HAY CLIENTES
    ===================================================== */

    if (!Array.isArray(currentCustomers) || currentCustomers.length === 0) {
      console.log('🚫 NO HAY CLIENTES → NO ABRIR APPOINTMENT DIALOG')

      setDialogOpen(false)

      setDialogDate(null)

      setDialogTime(null)

      setDialogEmployeeId(null)

      setNoCustomersDialogOpen(true)

      return
    }

    /* =====================================================
       ✅ HAY CLIENTES
    ===================================================== */

    console.log('✅ CLIENTES DISPONIBLES:', currentCustomers.length)

    setCustomers(currentCustomers)

    const selectedTime = minutesToTime(minutes)

    setDialogDate(date)

    setDialogTime(selectedTime)

    setDialogEmployeeId(employeeId)

    setNoCustomersDialogOpen(false)

    setDialogOpen(true)
  }

  /* =====================================================
     CITA CREADA
  ===================================================== */

  const handleAppointmentCreated = async () => {
    await refreshAppointments()

    setDialogOpen(false)

    setDialogDate(null)

    setDialogTime(null)

    setDialogEmployeeId(null)

    if (onAppointmentCreated) {
      await onAppointmentCreated()
    }
  }

  /* =====================================================
     CERRAR DIALOG
  ===================================================== */

  const handleCloseDialog = () => {
    setDialogOpen(false)

    setDialogDate(null)

    setDialogTime(null)

    setDialogEmployeeId(null)
  }

  /* =====================================================
     LOADING
  ===================================================== */

  if (employeesLoading || businessHoursLoading || customersLoading) {
    return <CalendarLoading t={t} />
  }

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="calendar">
      <CalendarHeader
        view={view}
        onChangeView={setView}
        currentDate={currentDate}
        language={language}
        onPrevious={handlePrevious}
        onToday={handleToday}
        onNext={handleNext}
        onOpenSettings={handleOpenIntervalSettings}
        t={t}
      />

      {!employeesLoading && employees.length > 1 && (
        <EmployeeFilter
          employees={employees}
          selectedEmployeeId={selectedEmployeeId}
          onSelectEmployee={setSelectedEmployeeId}
          t={t}
        />
      )}

      {view === 'month' ? (
        <MonthGrid
          days={days}
          appointments={filteredAppointments}
          businessHours={businessHours}
          intervalMinutes={intervalMinutes}
          onDateClick={handleDateClick}
          onAppointmentClick={onAppointmentClick}
          t={t}
        />
      ) : view === 'day' ? (
        <EmployeeDayGrid
          day={currentDate}
          employees={visibleEmployees}
          appointments={filteredAppointments}
          businessHours={businessHours}
          intervalMinutes={intervalMinutes}
          onDateTimeClick={handleDateTimeClick}
          onAppointmentClick={onAppointmentClick}
          t={t}
        />
      ) : (
        <TimeGrid
          days={days}
          appointments={filteredAppointments}
          businessHours={businessHours}
          intervalMinutes={intervalMinutes}
          onDateTimeClick={handleDateTimeClick}
          onAppointmentClick={onAppointmentClick}
          language={language}
          t={t}
        />
      )}

      {intervalSettingsOpen && (
        <div
          className="agenda-interval-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !intervalSaving) {
              setIntervalSettingsOpen(false)
            }
          }}
        >
          <section
            className="agenda-interval-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="agenda-interval-title"
          >
            <div className="agenda-interval-modal-header">
              <div>
                <h2 id="agenda-interval-title">Intervalo de la agenda</h2>
                <p>Elegí cada cuánto se pueden iniciar las citas.</p>
              </div>
              <button
                type="button"
                className="agenda-interval-close"
                onClick={() => setIntervalSettingsOpen(false)}
                disabled={intervalSaving}
                aria-label="Cerrar configuración"
              >
                ×
              </button>
            </div>

            <div className="agenda-interval-options">
              {[15, 30].map((interval) => (
                <button
                  key={interval}
                  type="button"
                  className={`agenda-interval-option ${selectedInterval === interval ? 'active' : ''}`}
                  onClick={() => setSelectedInterval(interval)}
                  disabled={intervalSaving}
                  aria-pressed={selectedInterval === interval}
                >
                  <strong>{interval} minutos</strong>
                  <span>
                    {interval === 15
                      ? 'Más disponibilidad para reservar'
                      : 'Horarios cada media hora'}
                  </span>
                </button>
              ))}
            </div>

            {intervalError && (
              <p className="agenda-interval-error" role="alert">
                {intervalError}
              </p>
            )}

            <div className="agenda-interval-modal-actions">
              <button
                type="button"
                className="agenda-interval-cancel"
                onClick={() => setIntervalSettingsOpen(false)}
                disabled={intervalSaving}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="agenda-interval-save"
                onClick={handleSaveInterval}
                disabled={intervalSaving || selectedInterval === intervalMinutes}
              >
                {intervalSaving ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </section>
        </div>
      )}

      {refreshing && (
        <div className="calendar-refresh-indicator">🔄 {t('calendar.refreshing')}</div>
      )}

      {appointmentLimitMessage && (
        <AppointmentLimitDialog
          message={appointmentLimitMessage}
          onClose={() => setAppointmentLimitMessage('')}
        />
      )}

      <NoCustomersDialog
        open={noCustomersDialogOpen}
        onClose={() => setNoCustomersDialogOpen(false)}
        onGoToCustomers={() => {
          setNoCustomersDialogOpen(false)

          if (onNavigateToClients) {
            onNavigateToClients()
          }
        }}
      />

      <AppointmentDialog
        open={dialogOpen && customers.length > 0}
        date={dialogDate}
        time={dialogTime}
        initialEmployeeId={dialogEmployeeId}
        onClose={handleCloseDialog}
        onCreated={handleAppointmentCreated}
      />
    </div>
  )
}

export default CalendarGrid
