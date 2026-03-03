import React from 'react';
import Calendar from 'react-calendar';
import TaskHistogram from '../../TaskHistogram';

export default function TaskCalendarHistogramPanel({
  calendarDate,
  onCalendarDateChange,
  filteredTasks,
  formatDateISO,
  selectedCategory,
  tasks,
  categories
}) {
  return (
    <div style={{ display: 'flex', gap: '20px', marginTop: '20px', flexWrap: 'wrap' }} className="calendar-histogram-row">
      <div className="calendar-container" style={{ flex: 1, marginTop: '4px' }}>
        <Calendar
          value={calendarDate}
          onChange={onCalendarDateChange}
          tileClassName={({ date, view }) => {
            if (view === 'month' && date.getMonth() !== calendarDate.getMonth()) {
              return 'neighboringMonth';
            }
            return null;
          }}
          tileContent={({ date }) => {
            const dateStr = formatDateISO(date);
            const dayTasks = filteredTasks.filter((task) => formatDateISO(new Date(task.dueDate)) === dateStr);
            return dayTasks.length > 0 ? (
              <div className="calendar-task-count" style={formatDateISO(date) === formatDateISO(calendarDate) ? { color: '#fff' } : {}}>
                +{dayTasks.length}
              </div>
            ) : null;
          }}
        />
      </div>
      <div className="histogram-container" style={{ flex: 1, marginTop: '4px' }}>
        <h4 style={{ margin: '0', color: '#5a2c63', fontSize: '16px', fontWeight: '600', textAlign: 'center' }}>Расписание на день</h4>
        <TaskHistogram
          tasks={
            selectedCategory === 'all'
              ? tasks.filter((task) => formatDateISO(new Date(task.dueDate)) === formatDateISO(calendarDate))
              : filteredTasks.filter((task) => formatDateISO(new Date(task.dueDate)) === formatDateISO(calendarDate))
          }
          categories={categories}
        />
      </div>
    </div>
  );
}
