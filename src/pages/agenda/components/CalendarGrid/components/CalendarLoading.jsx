function CalendarLoading({ t }) {
  return (
    <div className="calendar-loading">
      <div className="calendar-loading-icon">📅</div>

      <h2>{t('calendar.loading.title')}</h2>

      <p>{t('calendar.loading.text')}</p>

      <div className="calendar-loading-bar">
        <div className="calendar-loading-progress" />
      </div>

      <span>{t('calendar.loading.preparing')}</span>
    </div>
  )
}

export default CalendarLoading
