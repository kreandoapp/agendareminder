import { getAppointmentsForDate } from '../utils/appointments'
import { isBusinessClosed } from '../utils/businessHours'
import { isToday, toDateKey } from '../utils/date'

function MonthGrid({
  days,
  appointments,
  businessHours,
  onDateClick,
  onAppointmentClick,
  t,
}) {
  const weekdays = [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday',
  ]

  return (
    <div className="month-grid">
      {weekdays.map((day) => (
        <div key={day} className="month-weekday">
          {t(`calendar.weekdays.${day}`)}
        </div>
      ))}

      {days.map((day) => {
        const closed = isBusinessClosed(day, businessHours)

        const dayAppointments = getAppointmentsForDate(appointments, day)

        return (
          <button
            type="button"
            key={toDateKey(day)}
            className={[
              'month-cell',
              isToday(day) ? 'today' : '',
              closed ? 'business-closed-month' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => {
              if (closed) {
                return
              }

              onDateClick(day)
            }}
            disabled={closed}
          >
            <span className="month-day-number">{day.getDate()}</span>

            {closed && (
              <span className="month-closed-label">🔒 {t('calendar.closed.short')}</span>
            )}

            {dayAppointments.map((appointment) => (
              <span
                key={appointment.id}
                className="month-appointment"
                onClick={(event) => {
                  event.stopPropagation()

                  onAppointmentClick(appointment)
                }}
              >
                {appointment.customer_name ||
                  appointment.full_name ||
                  appointment.customer?.full_name ||
                  t('calendar.customer')}
              </span>
            ))}
          </button>
        )
      })}
    </div>
  )
}

export default MonthGrid
