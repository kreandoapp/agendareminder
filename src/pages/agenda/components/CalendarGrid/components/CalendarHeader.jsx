
import { formatDateTitle } from '../utils/date'

function CalendarHeader({
  view,
  onChangeView,
  currentDate,
  language,
  onPrevious,
  onToday,
  onNext,
  onOpenSettings,
  t,
}) {
  return (
    <div className="calendar-header">
      <div className="calendar-navigation">
        <button
          type="button"
          className="calendar-nav-button"
          onClick={onPrevious}
          aria-label={t('calendar.previous')}
        >
          ‹
        </button>

        <button
          type="button"
          className="calendar-today-button"
          onClick={onToday}
        >
          {t('calendar.today')}
        </button>

        <button
          type="button"
          className="calendar-nav-button"
          onClick={onNext}
          aria-label={t('calendar.next')}
        >
          ›
        </button>
      </div>

      <div className="calendar-current-title">
        {formatDateTitle(currentDate, language)}
      </div>

      <div className="calendar-view-switcher">
        <button
          type="button"
          className={view === 'day' ? 'active' : ''}
          onClick={() => onChangeView('day')}
        >
          {t('calendar.day')}
        </button>

        <button
          type="button"
          className={view === 'week' ? 'active' : ''}
          onClick={() => onChangeView('week')}
        >
          {t('calendar.week')}
        </button>

        <button
          type="button"
          className={view === 'month' ? 'active' : ''}
          onClick={() => onChangeView('month')}
        >
          {t('calendar.month')}
        </button>

        <button
          type="button"
          className="calendar-settings-button"
          onClick={onOpenSettings}
          aria-label="Configurar intervalo de agenda"
          title="Configurar intervalo de agenda"
        >
          ⚙️
        </button>
      </div>
    </div>
  )
}

export default CalendarHeader
