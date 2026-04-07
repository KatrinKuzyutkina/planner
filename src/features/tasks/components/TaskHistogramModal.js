import React from "react";
import '../../../style/calendar-overrides.css';

function formatTime(time) {
  if (!time) return '';
  // Оставляем только часы и минуты
  return time.split(':').slice(0,2).join(':');
}

const TaskHistogramModal = ({ open, onClose, task }) => {
  if (!open) return null;
  return (
    <div className="histogram-modal-overlay" onClick={onClose}>
      <div className="histogram-modal" onClick={e => e.stopPropagation()}>
        <div className="histogram-modal-text">{task.title}</div>
        {task.startTime && task.endTime && (
          <div className="histogram-modal-time">
            Срок: {formatTime(task.startTime)} - {formatTime(task.endTime)}
          </div>
        )}

        <button className="histogram-modal-close" onClick={onClose}>Закрыть</button>
      </div>
    </div>
  );
};

export default TaskHistogramModal;
