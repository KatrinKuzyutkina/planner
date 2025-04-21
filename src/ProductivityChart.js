import React, { useState } from 'react';
import './ProductivityChart.css';

function getWeekDates(offset = 0) {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - ((now.getDay() + 6) % 7) + offset * 7);
  startOfWeek.setHours(0, 0, 0, 0);
  const week = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    week.push(d);
  }
  return week;
}

function formatYMD(date) {
  const d = new Date(date);
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function getDayLabel(date) {
  const labels = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  return labels[date.getDay()];
}

export default function ProductivityChart({ tasks }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [mode, setMode] = useState('week'); 

  const weekDates = getWeekDates(weekOffset);
  const weekTasksPerDay = weekDates.map((date) => {
    const dateStr = formatYMD(date);
    return tasks.filter(
      (task) =>
        task.completed &&
        task.dueDate &&
        formatYMD(task.dueDate) === dateStr
    ).length;
  });

  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const monthDates = Array.from({ length: daysInMonth }, (_, i) => new Date(currentYear, currentMonth, i + 1));
  const monthTasksPerDay = monthDates.map((date) => {
    const dateStr = formatYMD(date);
    return tasks.filter(
      (task) =>
        task.completed &&
        task.dueDate &&
        formatYMD(task.dueDate) === dateStr
    ).length;
  });

  const maxBarHeight = 240;
  let maxTasks;
  if (mode === 'week') {
    const allMonthTasks = monthTasksPerDay;
    maxTasks = Math.max(...allMonthTasks, 1);
  } else {
    maxTasks = Math.max(...monthTasksPerDay, 1);
  }
  const getBarHeight = (count) => (count === 0 ? 2 : Math.round((count / maxTasks) * maxBarHeight));

  const handlePrevWeek = () => setWeekOffset((prev) => prev - 1);
  const handleNextWeek = () => setWeekOffset((prev) => prev + 1);
  const handleSetWeek = () => setMode('week');
  const handleSetMonth = () => setMode('month');

  const weekStart = weekDates[0];
  const weekEnd = weekDates[6];
  const weekRange = `${weekStart.getDate().toString().padStart(2, '0')}.${(weekStart.getMonth()+1).toString().padStart(2, '0')}.${weekStart.getFullYear()} - ${weekEnd.getDate().toString().padStart(2, '0')}.${(weekEnd.getMonth()+1).toString().padStart(2, '0')}.${weekEnd.getFullYear()}`;
  const monthRange = `${monthDates[0].getDate().toString().padStart(2, '0')}.${(monthDates[0].getMonth()+1).toString().padStart(2, '0')}.${monthDates[0].getFullYear()} - ${monthDates[daysInMonth-1].getDate().toString().padStart(2, '0')}.${(monthDates[daysInMonth-1].getMonth()+1).toString().padStart(2, '0')}.${monthDates[daysInMonth-1].getFullYear()}`;

  return (
    <div className="productivity-chart">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, width: '100%' }}>
        <button onClick={handlePrevWeek} className="week-nav-btn" disabled={mode === 'month'}>«</button>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <h3 style={{ margin: 0, whiteSpace: 'nowrap' }}>Диаграмма продуктивности</h3>
          <div style={{ fontSize: 14, fontWeight: 400, marginTop: 2 }}>
            {mode === 'week' ? weekRange : monthRange}
          </div>
        </div>
        <button onClick={handleNextWeek} className="week-nav-btn" disabled={mode === 'month'}>»</button>
      </div>
      <div style={{ marginBottom: 20 }}>
        <button className={mode === 'week' ? 'mode-btn active' : 'mode-btn'} onClick={handleSetWeek}>Неделя</button>
        <button className={mode === 'month' ? 'mode-btn active' : 'mode-btn'} onClick={handleSetMonth}>Месяц</button>
      </div>
      <div className="chart-bars">
        {mode === 'week'
          ? weekDates.map((date, idx) => (
              <div className="chart-bar" key={idx}>
                <div
                  className="bar"
                  style={{ height: `${getBarHeight(weekTasksPerDay[idx])}px` }}
                  title={`Выполнено задач: ${weekTasksPerDay[idx]}`}
                ></div>
                <div className="bar-label">{getDayLabel(date)}</div>
                <div className="bar-count">{weekTasksPerDay[idx]}</div>
              </div>
            ))
          : monthDates.map((date, idx) => (
              <div className="chart-bar" key={idx}>
                <div
                  className="bar"
                  style={{ height: `${getBarHeight(monthTasksPerDay[idx])}px`, width: '12px', minWidth: '6px' }}
                  title={`Выполнено задач: ${monthTasksPerDay[idx]}`}
                ></div>
                <div className="bar-label" style={{ fontSize: 10 }}>{date.getDate()}</div>
                <div className="bar-count">{monthTasksPerDay[idx]}</div>
              </div>
            ))}
      </div>
      <div className="chart-legend">* Высота столбца = количество выполненных задач</div>
    </div>
  );
}
