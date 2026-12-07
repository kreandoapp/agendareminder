import { API_URL } from '../../../../config/api'

async function getAuthToken(t) {
  const token = localStorage.getItem('access_token')

  if (!token) {
    throw new Error(t('calendar.errors.invalidSession'))
  }

  return token
}

async function parseApiResponse(response, fallbackMessage) {
  let result

  try {
    result = await response.json()
  } catch {
    throw new Error('La API devolvió una respuesta inválida.')
  }

  if (response.status === 401) {
    throw new Error('Tu sesión expiró. Iniciá sesión nuevamente.')
  }

  if (!response.ok || result?.success === false) {
    throw new Error(result?.message || fallbackMessage)
  }

  return result
}

export async function fetchAppointments(t) {
  const token = await getAuthToken(t)

  const response = await fetch(`${API_URL}?action=appointments`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
  })

  const result = await parseApiResponse(response, t('calendar.errors.loadAppointments'))

  if (Array.isArray(result)) return result
  if (Array.isArray(result?.data)) return result.data
  if (Array.isArray(result?.data?.appointments)) return result.data.appointments
  if (Array.isArray(result?.appointments)) return result.appointments

  return []
}

export async function fetchEmployees(t) {
  const token = await getAuthToken(t)

  const response = await fetch(`${API_URL}?action=employees`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
  })

  const result = await parseApiResponse(response, t('calendar.errors.loadEmployees'))

  return Array.isArray(result?.data) ? result.data : []
}

export async function fetchBusinessHours(t) {
  const token = await getAuthToken(t)

  const response = await fetch(`${API_URL}?action=business-hours`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
  })

  const result = await parseApiResponse(response, t('calendar.errors.loadBusinessHours'))

  return Array.isArray(result?.data) ? result.data : []
}

export async function fetchCustomers(t) {
  const token = await getAuthToken(t)

  const response = await fetch(`${API_URL}?action=customers`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
  })

  const result = await parseApiResponse(response, t('clients.loading.description'))

  console.log('👥 CLIENTES API:', result)

  if (Array.isArray(result)) return result
  if (Array.isArray(result?.data)) return result.data
  if (Array.isArray(result?.data?.customers)) return result.data.customers
  if (Array.isArray(result?.customers)) return result.customers

  return []
}

export async function checkAppointmentUsage() {
  const token = localStorage.getItem('access_token')

  if (!token) {
    throw new Error('Tu sesión no es válida. Iniciá sesión nuevamente.')
  }

  const response = await fetch(`${API_URL}?action=trial-usage`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
  })

  const result = await parseApiResponse(
    response,
    'No se pudo comprobar el límite de citas.'
  )

  const mode = result.mode
  const appointments = result?.usage?.resources?.appointments

  if (
    !['trial', 'paid'].includes(mode) ||
    !appointments ||
    appointments.used === undefined ||
    appointments.limit === undefined
  ) {
    throw new Error('La API no devolvió correctamente el consumo de citas.')
  }

  const used = Number(appointments.used)
  const limit = Number(appointments.limit)

  if (!Number.isFinite(used) || (!Number.isFinite(limit) && limit !== -1)) {
    throw new Error('Los datos del límite de citas no son válidos.')
  }

  return {
    mode,
    used,
    limit,
    reached: limit !== -1 && used >= limit,
  }
}

export async function checkTrialLimits() {
  const token = localStorage.getItem('access_token')

  if (!token) {
    throw new Error('Sesión no válida')
  }

  const response = await fetch(`${API_URL}?action=check-trial-limits`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  })

  const result = await parseApiResponse(
    response,
    'No se pudo comprobar el límite de citas.'
  )

  return result
}

/* =====================================================
   INTERVALO DE LA AGENDA
===================================================== */

export async function fetchAgendaInterval() {
  const token = localStorage.getItem('access_token')

  if (!token) {
    throw new Error('Tu sesión no es válida. Iniciá sesión nuevamente.')
  }

  const response = await fetch(`${API_URL}?action=agenda-interval`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
  })

  const result = await parseApiResponse(
    response,
    'No se pudo cargar el intervalo de la agenda.'
  )

  const interval = Number(result?.data?.interval_minutes ?? result?.interval_minutes)

  if (![15, 30].includes(interval)) {
    throw new Error('La API devolvió un intervalo de agenda no válido.')
  }

  return interval
}

export async function saveAgendaInterval(intervalMinutes) {
  if (![15, 30].includes(intervalMinutes)) {
    throw new Error('El intervalo debe ser de 15 o 30 minutos.')
  }

  const token = localStorage.getItem('access_token')

  if (!token) {
    throw new Error('Tu sesión no es válida. Iniciá sesión nuevamente.')
  }

  const response = await fetch(`${API_URL}?action=agenda-interval`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      interval_minutes: intervalMinutes,
    }),
  })

  const result = await parseApiResponse(
    response,
    'No se pudo guardar el intervalo de la agenda.'
  )

  const savedInterval = Number(
    result?.data?.interval_minutes ?? result?.interval_minutes ?? intervalMinutes
  )

  if (![15, 30].includes(savedInterval)) {
    throw new Error('La API devolvió un intervalo guardado no válido.')
  }

  return savedInterval
}
