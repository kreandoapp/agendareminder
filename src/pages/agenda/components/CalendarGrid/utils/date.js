export function startOfDay(date) {
  const d = new Date(date)

  d.setHours(0, 0, 0, 0)

  return d
}

export function getLocale(language) {
  const locales = {
    es: 'es-ES',
    en: 'en-US',
    fr: 'fr-FR',
    it: 'it-IT',
    pt: 'pt-PT',
  }

  return locales[language] || 'es-ES'
}

export function formatDateTitle(date, language) {
  return date.toLocaleDateString(getLocale(language), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function formatDayName(date, language) {
  return date
    .toLocaleDateString(getLocale(language), {
      weekday: 'short',
    })
    .replace('.', '')
}

export function minutesToTime(minutes) {
  const hours = Math.floor(minutes / 60)

  const mins = minutes % 60

  return `${String(hours).padStart(2, '0')}:` + `${String(mins).padStart(2, '0')}`
}

export function timeToMinutes(time) {
  if (!time) {
    return 0
  }

  const parts = String(time).slice(0, 5).split(':')

  const hours = Number(parts[0] || 0)

  const minutes = Number(parts[1] || 0)

  return hours * 60 + minutes
}

export function isToday(date) {
  const today = startOfDay(new Date())

  const current = startOfDay(date)

  return today.getTime() === current.getTime()
}

export function getWeekDays(date) {
  const current = startOfDay(date)

  const day = current.getDay()

  const mondayOffset = day === 0 ? -6 : 1 - day

  current.setDate(current.getDate() + mondayOffset)

  return Array.from({ length: 7 }, (_, index) => {
    const d = new Date(current)

    d.setDate(current.getDate() + index)

    return d
  })
}

export function getMonthDays(date) {
  const year = date.getFullYear()

  const month = date.getMonth()

  const firstDay = new Date(year, month, 1)

  const lastDay = new Date(year, month + 1, 0)

  const firstWeekDay = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1

  const days = []

  for (let i = 0; i < firstWeekDay; i++) {
    const d = new Date(firstDay)

    d.setDate(firstDay.getDate() - (firstWeekDay - i))

    days.push(d)
  }

  for (let i = 1; i <= lastDay.getDate(); i++) {
    days.push(new Date(year, month, i))
  }

  while (days.length % 7 !== 0) {
    const d = new Date(days[days.length - 1])

    d.setDate(d.getDate() + 1)

    days.push(d)
  }

  return days
}

export function toDateKey(date) {
  const year = date.getFullYear()

  const month = String(date.getMonth() + 1).padStart(2, '0')

  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}
