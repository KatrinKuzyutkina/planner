import React, { useState, useEffect } from 'react';
import { SketchPicker } from 'react-color';
import './ProductivityChart.css';
import { getSettings, updateSettings } from './api';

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

function getMonthDates(offset = 0) {
  const now = new Date();
  const month = now.getMonth() + offset;
  const year = now.getFullYear() + Math.floor(month / 12);
  const realMonth = ((month % 12) + 12) % 12;
  const daysInMonth = new Date(year, realMonth + 1, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, i) => new Date(year, realMonth, i + 1));
}

export default function ProductivityChart({ tasks }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [mode, setMode] = useState('week'); 

  const weekDates = getWeekDates(weekOffset);
  const monthDates = getMonthDates(monthOffset);

  const weekTasksPerDay = weekDates.map((date) => {
    const dateStr = formatYMD(date);
    return tasks.filter(
      (task) =>
        task.completed &&
        task.dueDate &&
        formatYMD(task.dueDate) === dateStr
    ).length;
  });

  const daysInMonth = monthDates.length;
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

  const handlePrev = () => {
    if (mode === 'week') setWeekOffset((prev) => prev - 1);
    else setMonthOffset((prev) => prev - 1);
  };
  const handleNext = () => {
    if (mode === 'week') setWeekOffset((prev) => prev + 1);
    else setMonthOffset((prev) => prev + 1);
  };
  const handleSetWeek = () => { setMode('week'); setWeekOffset(0); };
  const handleSetMonth = () => { setMode('month'); setMonthOffset(0); };

  const weekStart = weekDates[0];
  const weekEnd = weekDates[6];
  const weekRange = `${weekStart.getDate().toString().padStart(2, '0')}.${(weekStart.getMonth()+1).toString().padStart(2, '0')}.${weekStart.getFullYear()} - ${weekEnd.getDate().toString().padStart(2, '0')}.${(weekEnd.getMonth()+1).toString().padStart(2, '0')}.${weekEnd.getFullYear()}`;
  function getMonthName(date) {
  const months = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  return months[date.getMonth()] + ' ' + date.getFullYear();
}
const monthRange = getMonthName(monthDates[0]);

  const [barColor, setBarColor] = useState('#a3c8f7');
  const [tempColor, setTempColor] = useState('#a3c8f7');
  const [showColorPicker, setShowColorPicker] = useState(false);

  // Load barColor from settings on mount
  useEffect(() => {
    async function fetchBarColor() {
      try {
        const settings = await getSettings();
        if (settings && settings.productivityBarColor) {
          setBarColor(settings.productivityBarColor);
          setTempColor(settings.productivityBarColor);
        }
      } catch (e) {
        // ignore
      }
    }
    fetchBarColor();
  }, []);

  return (
    <div className="productivity-chart">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, width: '100%', position: 'relative', }}>
        <button onClick={handlePrev} className="week-nav-btn" style={{marginRight: 0, marginLeft: 24}}>
        <svg width="22" height="22" viewBox="0 0 22 22" style={{display:'block'}}>
          <circle cx="11" cy="11" r="10" fill="#fff" stroke={barColor} strokeWidth="2"/>
          <polyline points="13,7 9,11 13,15" fill="none" stroke={barColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
        <div style={{ textAlign: 'center', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
          <h3 style={{ marginLeft: 50, whiteSpace: 'nowrap' }}>Диаграмма продуктивности</h3>
          <button
            className="palette-btn"
            style={{
              marginLeft: 10,
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: barColor,
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 1px 4px #bbb',
              transition: 'background 0.2s',
              position: 'relative'
            }}
            title="Изменить цвет столбцов"
            onClick={() => { setTempColor(barColor); setShowColorPicker((s) => !s); }}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="9" stroke="#fff" strokeWidth="2"/>
              <rect x="9" y="5" width="2" height="10" rx="1" fill="#fff"/>
              <rect x="5" y="9" width="10" height="2" rx="1" fill="#fff"/>
            </svg>
          </button>
          <button onClick={handleNext} className="week-nav-btn" style={{marginLeft: 32}}>
            <svg width="22" height="22" viewBox="0 0 22 22" style={{display:'block'}}>
              <circle cx="11" cy="11" r="10" fill="#fff" stroke={barColor} strokeWidth="2"/>
              <polyline points="9,7 13,11 9,15" fill="none" stroke={barColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          {showColorPicker && (
            <div style={{ position: 'absolute', top: 40, right: 0, zIndex: 10, background: '#fff', borderRadius: 8, boxShadow: '0 2px 12px #bbb', padding: 12 }}>
              <SketchPicker
                color={tempColor}
                onChange={color => setTempColor(color.hex)}
                presetColors={['#a3c8f7','#7eb6ff','#4d7ea8','#219653','#f7b267','#f76e6e','#b47aea','#888','#222']}
                disableAlpha
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
                <button
                  style={{
                    background: '#ffe8ed',
                    color: '#d63b5a',
                    border: '1px solid #f3b6c6',
                    borderRadius: 6,
                    fontSize: 15,
                    padding: '6px 18px',
                    cursor: 'pointer',
                    fontWeight: 500
                  }}
                  onClick={() => { setShowColorPicker(false); }}
                >
                  Отменить
                </button>
                <button
                  style={{
                    background: '#4d7ea8',
                    color: '#fff',
                    border: '1px solid #4d7ea8',
                    borderRadius: 6,
                    fontSize: 15,
                    padding: '6px 18px',
                    cursor: 'pointer',
                    fontWeight: 500
                  }}
                  onClick={async () => {
                    setShowColorPicker(false);
                    try {
                      const settings = await getSettings();
                      await updateSettings({
                        productivityBarColor: tempColor,
                        backgroundColor: settings.backgroundColor || '#ffffff'
                      });
                      // После успешного сохранения обновляем barColor
                      setBarColor(tempColor);
                      setTempColor(tempColor);
                    } catch (e) {
                      // ignore
                    }
                  }}
                >
                  Сохранить
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
      <div style={{fontSize: 15, fontWeight: 400, color: '#888', marginBottom: 24, marginTop: -14, textAlign: 'center', width: '100%'}}>
        {mode === 'week' ? weekRange : monthRange}
      </div>
      <div style={{ marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
           <button
             className="mode-btn"
             style={{
               background: barColor + (mode === 'week' ? '' : '22'),
               color: mode === 'week' ? '#fff' : '#222',
               border: `1.5px solid ${barColor}`,
               opacity: mode === 'week' ? 1 : 0.7,
               fontWeight: mode === 'week' ? 'bold' : 'normal'
             }}
             onClick={handleSetWeek}>Неделя</button>
           <button
             className="mode-btn"
             style={{
               background: barColor + (mode === 'month' ? '' : '22'),
               color: mode === 'month' ? '#fff' : '#222',
               border: `1.5px solid ${barColor}`,
               opacity: mode === 'month' ? 1 : 0.7,
               fontWeight: mode === 'month' ? 'bold' : 'normal'
             }}
             onClick={handleSetMonth}>Месяц</button>
      </div>
      <div className="chart-bars">
        {mode === 'week'
          ? weekDates.map((date, idx) => (
              <div className="chart-bar" key={idx}>
                <div
                  className="bar"
                  style={{ height: `${getBarHeight(weekTasksPerDay[idx])}px`, background: barColor }}
                  title={`Выполнено задач: ${weekTasksPerDay[idx]}`}
                ></div>
                <div className="bar-label">{getDayLabel(date)}</div>
                <div className="bar-count" style={{ color: barColor }}>{weekTasksPerDay[idx]}</div>
              </div>
            ))
          : monthDates.map((date, idx) => (
              <div className="chart-bar" key={idx}>
                <div
                  className="bar"
                  style={{ height: `${getBarHeight(monthTasksPerDay[idx])}px`, width: '12px', minWidth: '6px', background: barColor }}
                  title={`Выполнено задач: ${monthTasksPerDay[idx]}`}
                ></div>
                <div className="bar-label" style={{ fontSize: 10 }}>{date.getDate()}</div>
                <div className="bar-count" style={{ color: barColor }}>{monthTasksPerDay[idx]}</div>
              </div>
            ))}
      </div>
      <div className="chart-legend">* Высота столбца = количество выполненных задач</div>
    </div>
  );
}
