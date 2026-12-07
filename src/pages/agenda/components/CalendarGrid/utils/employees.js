export function getEmployeeName(employee, fallback = 'Empleado') {
  const firstName = employee?.first_name || ''

  const lastName = employee?.last_name || ''

  return `${firstName} ${lastName}`.trim() || fallback
}

export function getEmployeeInitials(employee) {
  const firstName = employee?.first_name || ''

  const lastName = employee?.last_name || ''

  const first = firstName.trim().charAt(0)

  const last = lastName.trim().charAt(0)

  const initials = `${first}${last}`.toUpperCase()

  return initials || 'EM'
}

export function getAppointmentEmployeeInitials(appointment) {
  const firstName = appointment?.employee_first_name || ''

  const lastName = appointment?.employee_last_name || ''

  const first = firstName.trim().charAt(0)

  const last = lastName.trim().charAt(0)

  const initials = `${first}${last}`.toUpperCase()

  return initials || 'EM'
}
