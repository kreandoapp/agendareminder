
import { SLOT_DURATION_MINUTES } from '../constants'
import { getBusinessHoursForDate } from '../utils/businessHours'
import { minutesToTime, timeToMinutes } from '../utils/date'
import EmployeeDayColumn from './EmployeeDayColumn'
import EmployeeHeader from './EmployeeHeader'

function EmployeeDayGrid({
  day,
  employees,
  appointments,
  businessHours,
  intervalMinutes = SLOT_DURATION_MINUTES,
  onDateTimeClick,
  onAppointmentClick,
  t,
}) {
  const slots = []

  const dayHours = getBusinessHoursForDate(day, businessHours)

  const normalizedInterval = [15, 30].includes(Number(intervalMinutes))
    ? Number(intervalMinutes)
    : SLOT_DURATION_MINUTES

  const slotHeight = normalizedInterval === 15 ? 28 : 56

  if (
    dayHours &&
    Number(dayHours.is_open) === 1 &&
    dayHours.open_time &&
    dayHours.close_time
  ) {
    const openingMinutes = timeToMinutes(dayHours.open_time)
    const closingMinutes = timeToMinutes(dayHours.close_time)

    for (
      let minutes = openingMinutes;
      minutes < closingMinutes;
      minutes += normalizedInterval
    ) {
      slots.push(minutes)
    }
  }

  if (employees.length === 0) {
    return (
      <div className="employee-day-grid empty">
        <div className="employee-day-empty">
          👥
          <strong>{t('calendar.empty.noEmployees')}</strong>
          <span>{t('calendar.empty.addEmployee')}</span>
        </div>
      </div>
    )
  }

  /* =====================================================
     NEGOCIO CERRADO
  ===================================================== */

  if (slots.length === 0) {
    return (
      <div className="employee-day-grid empty">
        <div className="employee-day-empty">
          <span className="business-closed-lock">🔒</span>

          <strong>{t('calendar.closed.title')}</strong>

          <span>{t('calendar.closed.description')}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="employee-day-grid">
      <div
        className="employee-day-header"
        style={{
          '--employee-count': employees.length,
        }}
      >
        <div className="employee-time-header" />

        {employees.map((employee) => (
          <EmployeeHeader key={employee.id} employee={employee} t={t} />
        ))}
      </div>

      <div
        className="employee-day-body"
        style={{
          '--employee-count': employees.length,
          '--slot-height': `${slotHeight}px`,
        }}
      >
        <div className="employee-time-axis">
          {slots.map((minutes) => (
            <div key={minutes} className="employee-time-label">
              {minutesToTime(minutes)}
            </div>
          ))}
        </div>

        {employees.map((employee) => (
          <EmployeeDayColumn
            key={employee.id}
            day={day}
            employee={employee}
            slots={slots}
            appointments={appointments}
            businessStartMinutes={timeToMinutes(dayHours.open_time)}
            onDateTimeClick={onDateTimeClick}
            onAppointmentClick={onAppointmentClick}
            t={t}
          />
        ))}
      </div>
    </div>
  )
}

export default EmployeeDayGrid
