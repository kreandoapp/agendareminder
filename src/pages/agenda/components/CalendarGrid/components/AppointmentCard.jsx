import {
  DEFAULT_EMPLOYEE_COLOR,
  MIN_APPOINTMENT_HEIGHT,
  PIXELS_PER_30_MINUTES,
  SLOT_DURATION_MINUTES,
} from '../constants'
import { timeToMinutes } from '../utils/date'
import { getAppointmentEmployeeInitials } from '../utils/employees'

function AppointmentCard({
  appointment,
  startMinutes,
  fallbackColor = DEFAULT_EMPLOYEE_COLOR,
  onAppointmentClick,
  t,
}) {
  const appointmentMinutes = timeToMinutes(appointment.appointment_time)

  const serviceDuration = Number(appointment.service_duration) || SLOT_DURATION_MINUTES

  const top =
    ((appointmentMinutes - startMinutes) / SLOT_DURATION_MINUTES) * PIXELS_PER_30_MINUTES

  const height = (serviceDuration / SLOT_DURATION_MINUTES) * PIXELS_PER_30_MINUTES - 6

  const employeeColor =
    appointment.employee_color || fallbackColor || DEFAULT_EMPLOYEE_COLOR

  const initials = getAppointmentEmployeeInitials(appointment)

  return (
    <button
      type="button"
      className="appointment-card"
      style={{
        top: `${top + 3}px`,

        height: `${Math.max(height, MIN_APPOINTMENT_HEIGHT)}px`,
      }}
      onClick={(event) => {
        event.stopPropagation()

        onAppointmentClick(appointment)
      }}
    >
      <div className="appointment-employee">
        <span
          className="appointment-employee-avatar"
          style={{
            backgroundColor: employeeColor,
          }}
        >
          {initials}
        </span>

        <strong>
          {appointment.customer_name ||
            appointment.full_name ||
            appointment.customer?.full_name ||
            t('calendar.customer')}
        </strong>
      </div>

      <span>{appointment.appointment_time?.slice(0, 5)}</span>
    </button>
  )
}

export default AppointmentCard
