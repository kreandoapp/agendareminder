import { useMemo, useState } from 'react'

import { getMonthDays, getWeekDays, startOfDay } from '../utils/date'

function useCalendarNavigation() {
  const [view, setView] = useState('day')

  const [currentDate, setCurrentDate] = useState(startOfDay(new Date()))

  const days = useMemo(() => {
    if (view === 'day') {
      return [currentDate]
    }

    if (view === 'week') {
      return getWeekDays(currentDate)
    }

    return getMonthDays(currentDate)
  }, [view, currentDate])

  const goToday = () => {
    setCurrentDate(startOfDay(new Date()))
  }

  const goPrevious = () => {
    const date = new Date(currentDate)

    if (view === 'day') {
      date.setDate(date.getDate() - 1)
    }

    if (view === 'week') {
      date.setDate(date.getDate() - 7)
    }

    if (view === 'month') {
      date.setMonth(date.getMonth() - 1)
    }

    setCurrentDate(date)
  }

  const goNext = () => {
    const date = new Date(currentDate)

    if (view === 'day') {
      date.setDate(date.getDate() + 1)
    }

    if (view === 'week') {
      date.setDate(date.getDate() + 7)
    }

    if (view === 'month') {
      date.setMonth(date.getMonth() + 1)
    }

    setCurrentDate(date)
  }

  return {
    view,
    setView,
    currentDate,
    days,
    goToday,
    goPrevious,
    goNext,
  }
}

export default useCalendarNavigation
