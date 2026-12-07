import { DEFAULT_EMPLOYEE_COLOR } from '../constants'
import { getEmployeeInitials, getEmployeeName } from '../utils/employees'

function EmployeeHeader({ employee, t }) {
  const name = getEmployeeName(employee, t('calendar.employee'))

  const initials = getEmployeeInitials(employee)

  const color = employee.color || DEFAULT_EMPLOYEE_COLOR

  const startTime = employee.start_time
    ? String(employee.start_time).slice(0, 5)
    : '--:--'

  const endTime = employee.end_time ? String(employee.end_time).slice(0, 5) : '--:--'

  return (
    <div className="employee-column-header">
      <div
        className="employee-column-avatar"
        style={{
          background: color,
          boxShadow: `0 0 0 4px ${color}22`,
        }}
      >
        {initials}
      </div>

      <div className="employee-column-info">
        <strong>{name}</strong>

        <span>
          {startTime}
          {' – '}
          {endTime}
        </span>
      </div>

      <span className="employee-column-status">{t('calendar.active')}</span>
    </div>
  )
}

export default EmployeeHeader
