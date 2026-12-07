
import DayColumn from './DayColumn'
import {
  DAY_END_MINUTES,
  DAY_START_MINUTES,
  SLOT_DURATION_MINUTES,
} from '../constants'
import { isBusinessClosed } from '../utils/businessHours'
import { formatDayName, isToday, minutesToTime } from '../utils/date'

function TimeGrid({
  days,
  appointments,
  businessHours,
  intervalMinutes = SLOT_DURATION_MINUTES,
  onDateTimeClick,
  onAppointmentClick,
  language,
  t,
}) {
  const slots = []

  const normalizedInterval = [15, 30].includes(Number(intervalMinutes))
    ? Number(intervalMinutes)
    : SLOT_DURATION_MINUTES

  const slotHeight = normalizedInterval === 15 ? 28 : 56

  for (
    let minutes = DAY_START_MINUTES;
    minutes < DAY_END_MINUTES;
    minutes += normalizedInterval
  ) {
    slots.push(minutes)
  }

  return (
    <div
      className="time-grid"
      style={{
        '--day-count': days.length,
        '--slot-height': `${slotHeight}px`,
      }}
    >
      <div className="time-grid-header">
        <div className="time-axis-header" />

        {days.map((day) => {
          const closed = isBusinessClosed(day, businessHours)

          return (
            <div
              key={day.toISOString()}
              className={[
                'day-header',
                isToday(day) ? 'today' : '',
                closed ? 'business-closed-header' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <span className="day-header-name">
                {formatDayName(day, language)}
              </span>

              <span className="day-header-number">{day.getDate()}</span>

              {closed && (
                <span className="business-closed-label">
                  {t('calendar.closed.short')}
                </span>
              )}
            </div>
          )
        })}
      </div>

      <div className="time-grid-body">
        <div className="time-axis">
          {slots.map((minutes) => (
            <div key={minutes} className="time-label">
              {minutesToTime(minutes)}
            </div>
          ))}
        </div>

        {days.map((day) => (
          <DayColumn
            key={day.toISOString()}
            day={day}
            slots={slots}
            appointments={appointments}
            businessHours={businessHours}
            onDateTimeClick={onDateTimeClick}
            onAppointmentClick={onAppointmentClick}
            t={t}
          />
        ))}
      </div>
    </div>
  )
}

export default TimeGrid
