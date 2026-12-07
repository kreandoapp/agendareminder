import { useEffect, useMemo, useState } from 'react'

function useEmployeeSelection(employees) {
  /*
   * null = Todos
   * number = empleado concreto
   */

  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null)

  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 600px)').matches
  )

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

  useEffect(() => {
    if (!isMobile || employees.length <= 1) {
      return
    }

    if (selectedEmployeeId === null) {
      setSelectedEmployeeId(Number(employees[0].id))
    }
  }, [isMobile, employees, selectedEmployeeId])

  const visibleEmployees = useMemo(() => {
    if (selectedEmployeeId === null) {
      return employees
    }

    return employees.filter(
      (employee) => Number(employee.id) === Number(selectedEmployeeId)
    )
  }, [employees, selectedEmployeeId])

  return {
    selectedEmployeeId,
    setSelectedEmployeeId,
    visibleEmployees,
  }
}

export default useEmployeeSelection
