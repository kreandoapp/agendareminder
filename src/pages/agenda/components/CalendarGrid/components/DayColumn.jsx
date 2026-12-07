import AppointmentCard from './AppointmentCard'
import { DAY_START_MINUTES } from '../constants'
import { getAppointmentsForDate } from '../utils/appointments'
import { isBusinessClosed, isTimeInsideBusinessHours } from '../utils/businessHours'

function DayColumn({
  day,
  slots,
  appointments,
  businessHours,
  onDateTimeClick,
  onAppointmentClick,
  t,
}) {
  const closed = isBusinessClosed(day, businessHours)

  const dayAppointments = getAppointmentsForDate(appointments, day)

  return (
    <div className={closed ? 'day-column business-closed-column' : 'day-column'}>
      {slots.map((minutes) => {
        const available =
          !closed && isTimeInsideBusinessHours(day, minutes, businessHours)

        return (
          <button
            type="button"
            key={minutes}
            className={available ? 'time-cell' : 'time-cell business-closed-cell'}
            disabled={!available}
            onClick={() => {
              if (!available) {
                return
              }

              onDateTimeClick(day, minutes)
            }}
          />
        )
      })}

      {closed && (
        <div className="business-closed-overlay">
          <span className="business-closed-lock">🔒</span>

          <strong>{t('calendar.closed.title')}</strong>
        </div>
      )}

      {dayAppointments.map((appointment) => (
        <AppointmentCard
          key={appointment.id}
          appointment={appointment}
          startMinutes={DAY_START_MINUTES}
          onAppointmentClick={onAppointmentClick}
          t={t}
        />
      ))}
    </div>
  )
}

export default DayColumn
