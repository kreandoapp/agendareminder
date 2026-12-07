import { toDateKey } from './date'

export function getAppointmentsForDate(appointments, date) {
  const dateKey = toDateKey(date)

  return appointments.filter((appointment) => {
    if (!appointment.appointment_date) {
      return false
    }

    return String(appointment.appointment_date).slice(0, 10) === dateKey
  })
}

export function getAppointmentsForEmployeeAndDate(appointments, employeeId, date) {
  return getAppointmentsForDate(appointments, date).filter(
    (appointment) => Number(appointment.employee_id) === Number(employeeId)
  )
}
