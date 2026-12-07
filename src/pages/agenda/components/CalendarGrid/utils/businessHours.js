import { timeToMinutes } from './date'

/*
 * JavaScript:
 *
 * Domingo = 0
 * Lunes   = 1
 * ...
 * Sábado  = 6
 *
 * Nuestra DB:
 *
 * Lunes   = 1
 * ...
 * Sábado  = 6
 * Domingo = 7
 */

export function getBusinessDayOfWeek(date) {
  const jsDay = date.getDay()

  return jsDay === 0 ? 7 : jsDay
}

export function getBusinessHoursForDate(date, businessHours) {
  if (!Array.isArray(businessHours)) {
    return null
  }

  const dayOfWeek = getBusinessDayOfWeek(date)

  return businessHours.find((item) => Number(item.day_of_week) === dayOfWeek) || null
}

export function isBusinessClosed(date, businessHours) {
  const hours = getBusinessHoursForDate(date, businessHours)

  /*
   * Si todavía no existe configuración,
   * consideramos el día cerrado para
   * no permitir crear citas accidentalmente.
   */

  if (!hours) {
    return true
  }

  return Number(hours.is_open) !== 1
}

export function isTimeInsideBusinessHours(date, minutes, businessHours) {
  const hours = getBusinessHoursForDate(date, businessHours)

  if (!hours || Number(hours.is_open) !== 1) {
    return false
  }

  if (!hours.open_time || !hours.close_time) {
    return false
  }

  const openMinutes = timeToMinutes(hours.open_time)

  const closeMinutes = timeToMinutes(hours.close_time)

  return minutes >= openMinutes && minutes < closeMinutes
}
