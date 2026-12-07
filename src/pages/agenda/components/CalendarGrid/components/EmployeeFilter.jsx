import { useEffect, useRef, useState } from 'react'

import { DEFAULT_EMPLOYEE_COLOR } from '../constants'
import { getEmployeeInitials, getEmployeeName } from '../utils/employees'

function EmployeeFilter({ employees, selectedEmployeeId, onSelectEmployee, t }) {
  const [open, setOpen] = useState(false)

  const filterRef = useRef(null)

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!filterRef.current?.contains(event.target)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)

      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const selectedEmployee = employees.find(
    (employee) => Number(employee.id) === Number(selectedEmployeeId)
  )

  const selectedEmployeeName = getEmployeeName(selectedEmployee, t('calendar.employee'))

  const employeeColor = selectedEmployee?.color || DEFAULT_EMPLOYEE_COLOR

  const selectEmployee = (employeeId) => {
    onSelectEmployee(employeeId)

    setOpen(false)
  }

  return (
    <div className="calendar-employee-filter" ref={filterRef}>
      <span className="calendar-employee-filter-label">
        <span className="calendar-employee-filter-label-icon" aria-hidden="true">
          👤
        </span>

        <span>{t('calendar.employees')}</span>
      </span>

      <div className="calendar-employee-picker">
        <button
          type="button"
          className={`calendar-employee-picker-trigger ${open ? 'open' : ''}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((previous) => !previous)}
        >
          <span className="calendar-employee-picker-current">
            {selectedEmployeeId === null ? (
              <span className="calendar-employee-picker-avatar all">👥</span>
            ) : (
              <span
                className="calendar-employee-picker-avatar"
                style={{
                  background: employeeColor,
                }}
              >
                {getEmployeeInitials(selectedEmployee)}
              </span>
            )}

            <span className="calendar-employee-picker-text">
              <strong>
                {selectedEmployeeId === null
                  ? t('calendar.allEmployees')
                  : selectedEmployeeName}
              </strong>

              <small>
                {selectedEmployeeId === null
                  ? t('calendar.employeesCount').replace(
                      '{count}',
                      String(employees.length)
                    )
                  : t('calendar.selectedEmployee')}
              </small>
            </span>
          </span>

          <span className="calendar-employee-picker-chevron" aria-hidden="true">
            ⌄
          </span>
        </button>

        {open && (
          <div
            className="calendar-employee-picker-menu"
            role="listbox"
            aria-label={t('calendar.selectEmployee')}
          >
            <div className="calendar-employee-picker-heading">
              <span>{t('calendar.employeesHeading')}</span>

              <span>{employees.length}</span>
            </div>

            <button
              type="button"
              role="option"
              aria-selected={selectedEmployeeId === null}
              className={`calendar-employee-option ${
                selectedEmployeeId === null ? 'selected' : ''
              }`}
              onClick={() => selectEmployee(null)}
            >
              <span className="calendar-employee-option-avatar all">👥</span>

              <span className="calendar-employee-option-info">
                <strong>{t('calendar.allEmployees')}</strong>

                <small>
                  {t('calendar.employeesCount').replace(
                    '{count}',
                    String(employees.length)
                  )}
                </small>
              </span>

              <span className="calendar-employee-option-check">
                {selectedEmployeeId === null ? '✓' : ''}
              </span>
            </button>

            <div className="calendar-employee-options-divider" />

            {employees.map((employee) => {
              const selected = Number(selectedEmployeeId) === Number(employee.id)

              const color = employee.color || DEFAULT_EMPLOYEE_COLOR

              return (
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  key={employee.id}
                  className={`calendar-employee-option ${selected ? 'selected' : ''}`}
                  onClick={() => selectEmployee(Number(employee.id))}
                >
                  <span
                    className="calendar-employee-option-avatar"
                    style={{
                      background: color,
                      boxShadow: `0 0 0 3px ${color}22`,
                    }}
                  >
                    {getEmployeeInitials(employee)}
                  </span>

                  <span className="calendar-employee-option-info">
                    <strong>{getEmployeeName(employee, t('calendar.employee'))}</strong>

                    <small>
                      {employee.start_time
                        ? String(employee.start_time).slice(0, 5)
                        : '--:--'}
                      {' – '}
                      {employee.end_time
                        ? String(employee.end_time).slice(0, 5)
                        : '--:--'}
                    </small>
                  </span>

                  <span className="calendar-employee-option-check">
                    {selected ? '✓' : ''}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default EmployeeFilter
