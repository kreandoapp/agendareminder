import AppointmentCard from './AppointmentCard'
import { getAppointmentsForEmployeeAndDate } from '../utils/appointments'

function EmployeeDayColumn({
  day,
  employee,
  slots,
  appointments,
  businessStartMinutes,
  onDateTimeClick,
  onAppointmentClick,
  t,
}) {
  const dayAppointments = getAppointmentsForEmployeeAndDate(
    appointments,
    employee.id,
    day
  )

  return (
    <div className="employee-day-column" data-employee-id={employee.id}>
      {slots.map((minutes) => (
        <button
          type="button"
          key={minutes}
          className="employee-time-cell"
          onClick={() => onDateTimeClick(day, minutes, employee.id)}
        />
      ))}

      {dayAppointments.map((appointment) => (
        <AppointmentCard
          key={appointment.id}
          appointment={appointment}
          startMinutes={businessStartMinutes}
          fallbackColor={employee.color}
          onAppointmentClick={onAppointmentClick}
          t={t}
        />
      ))}
    </div>
  )
}

export default EmployeeDayColumn
