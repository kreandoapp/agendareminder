import { useEffect, useState } from 'react'

import {
  fetchAppointments,
  fetchBusinessHours,
  fetchCustomers,
  fetchEmployees,
} from '../api'

function useCalendarData(appointments, t) {
  const [localAppointments, setLocalAppointments] = useState(appointments)

  const [employees, setEmployees] = useState([])

  const [businessHours, setBusinessHours] = useState([])

  const [customers, setCustomers] = useState([])

  const [employeesLoading, setEmployeesLoading] = useState(true)

  const [businessHoursLoading, setBusinessHoursLoading] = useState(true)

  const [customersLoading, setCustomersLoading] = useState(true)

  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    setLocalAppointments(appointments)
  }, [appointments])

  useEffect(() => {
    let cancelled = false

    const loadEmployees = async () => {
      try {
        setEmployeesLoading(true)

        const data = await fetchEmployees(t)

        if (cancelled) {
          return
        }

        const activeEmployees = data.filter(
          (employee) => Number(employee.is_active) === 1
        )

        setEmployees(activeEmployees)
      } catch (error) {
        if (cancelled) {
          return
        }

        console.error('❌ ERROR CARGANDO EMPLEADOS:', error)

        setEmployees([])
      } finally {
        if (!cancelled) {
          setEmployeesLoading(false)
        }
      }
    }

    loadEmployees()

    return () => {
      cancelled = true
    }
  }, [t])

  useEffect(() => {
    let cancelled = false

    const loadBusinessHours = async () => {
      try {
        setBusinessHoursLoading(true)

        const data = await fetchBusinessHours(t)

        if (cancelled) {
          return
        }

        console.log('🕐 HORARIOS DEL NEGOCIO:', data)

        setBusinessHours(data)
      } catch (error) {
        if (cancelled) {
          return
        }

        console.error('❌ ERROR CARGANDO HORARIOS:', error)

        setBusinessHours([])
      } finally {
        if (!cancelled) {
          setBusinessHoursLoading(false)
        }
      }
    }

    loadBusinessHours()

    return () => {
      cancelled = true
    }
  }, [t])

  useEffect(() => {
    let cancelled = false

    const loadCustomers = async () => {
      try {
        setCustomersLoading(true)

        const data = await fetchCustomers(t)

        if (cancelled) {
          return
        }

        setCustomers(Array.isArray(data) ? data : [])
      } catch (error) {
        if (cancelled) {
          return
        }

        console.error('❌ ERROR CARGANDO CLIENTES:', error)

        setCustomers([])
      } finally {
        if (!cancelled) {
          setCustomersLoading(false)
        }
      }
    }

    loadCustomers()

    return () => {
      cancelled = true
    }
  }, [t])

  const refreshAppointments = async () => {
    setRefreshing(true)

    try {
      const freshAppointments = await fetchAppointments(t)

      setLocalAppointments(freshAppointments)
    } catch (error) {
      console.error('❌ ERROR ACTUALIZANDO AGENDA:', error)
    } finally {
      setRefreshing(false)
    }
  }

  return {
    localAppointments,
    employees,
    businessHours,
    customers,
    setCustomers,
    loading: employeesLoading || businessHoursLoading || customersLoading,
    refreshing,
    refreshAppointments,
  }
}

export default useCalendarData
