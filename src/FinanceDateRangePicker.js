import React, { useState } from 'react';
import './style/FinanceDateRangePicker.css';

const FinanceDateRangePicker = ({ isOpen, onClose, onApply, currentStartDate, currentEndDate }) => {
  const [startDate, setStartDate] = useState(currentStartDate || new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(currentEndDate || new Date().toISOString().split('T')[0]);
  const [selectedRange, setSelectedRange] = useState(null);

  if (!isOpen) return null;

  const applyQuickRange = (days) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - (days - 1));
    
    const startStr = start.toISOString().split('T')[0];
    const endStr = end.toISOString().split('T')[0];
    
    setStartDate(startStr);
    setEndDate(endStr);
    setSelectedRange(days);
  };
  const handleQuickSelectYesterday = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const dateStr = yesterday.toISOString().split('T')[0];
    setStartDate(dateStr);
    setEndDate(dateStr);
    setSelectedRange('yesterday');
    setTimeout(() => {
      onApply(dateStr, dateStr);
    }, 100);
  };

  const handleQuickSelectToday = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    setStartDate(todayStr);
    setEndDate(todayStr);
    setSelectedRange('today');
    setTimeout(() => {
      onApply(todayStr, todayStr);
    }, 100);
  };
  const applyCustomRange = () => {
    if (new Date(startDate) > new Date(endDate)) {
      alert('Дата начала не может быть позже даты конца');
      return;
    }
    setSelectedRange(null);
    onApply(startDate, endDate);
  };

  const handleQuickSelect = (days) => {
    applyQuickRange(days);
    setTimeout(() => {
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - (days - 1));
      const startStr = start.toISOString().split('T')[0];
      const endStr = end.toISOString().split('T')[0];
      onApply(startStr, endStr);
    }, 100);
  };

  const getDatesDisplay = () => {
    if (!startDate || !endDate) return '';
    const start = new Date(startDate).toLocaleDateString('ru-RU');
    const end = new Date(endDate).toLocaleDateString('ru-RU');
    
    if (startDate === endDate) {
      return start;
    }
    return `${start} — ${end}`;
  };

  const getDaysDiff = () => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diff = Math.floor((end - start) / (1000 * 60 * 60 * 24));
    return diff + 1;
  };

  return (
    <div className="date-range-overlay" onClick={onClose}>
      <div className="date-range-modal" onClick={(e) => e.stopPropagation()}>
        <div className="date-range-header">
          <h3>Выбор периода</h3>
          <button className="date-range-close" onClick={onClose}>✕</button>
        </div>

        <div className="date-range-body">
          {/* Quick select buttons */}
          <div className="quick-select-section">
            <h4>Быстрый выбор</h4>
            <div className="quick-buttons">
              <button
              className={`quick-btn ${selectedRange === 'yesterday' ? 'active' : ''}`}
              onClick={() => handleQuickSelectYesterday()}
            >
              Прошлый день
            </button>
            <button
              className={`quick-btn ${selectedRange === 'today' ? 'active' : ''}`}
              onClick={() => handleQuickSelectToday()}
            >
              День
            </button>
            <button
              className={`quick-btn ${selectedRange === 3 ? 'active' : ''}`}
              onClick={() => handleQuickSelect(3)}
            >
              3 дня
            </button>
            <button
              className={`quick-btn ${selectedRange === 7 ? 'active' : ''}`}
              onClick={() => handleQuickSelect(7)}
            >
              Неделя
            </button>
            <button
              className={`quick-btn ${selectedRange === 30 ? 'active' : ''}`}
              onClick={() => handleQuickSelect(30)}
            >
              Месяц
            </button>
          </div>
        </div>

        {/* Custom date range */}
          <div className="custom-range-section">
            <h4>Произвольный период</h4>
            <div className="date-inputs">
              <div className="date-input-group">
                <label>От</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setSelectedRange(null);
                  }}
                  className="date-input"
                />
              </div>
              <div className="date-input-group">
                <label>До</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setSelectedRange(null);
                  }}
                  className="date-input"
                />
              </div>
            </div>
          </div>

          {/* Preview */}
          <div className="date-preview">
            <div className="preview-item">
              <span>Выбранный период:</span>
              <strong>{getDatesDisplay()}</strong>
            </div>
            <div className="preview-item">
              <span>Количество дней:</span>
              <strong>{getDaysDiff()}</strong>
            </div>
          </div>
        </div>

        <div className="date-range-footer">
          <button className="date-btn-cancel" onClick={onClose}>
            Отмена
          </button>
          <button className="date-btn-apply" onClick={applyCustomRange}>
            Применить
          </button>
        </div>
      </div>
    </div>
  );
};

export default FinanceDateRangePicker;
