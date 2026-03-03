import React, { useState } from 'react';
import TaskHistogramModal from './TaskHistogramModal';

const TaskHistogram = ({ tasks, categories }) => {
  const rowHeight = 30; 
  const timeSlots = Array.from({ length: 17 }, (_, i) => 6 + i); // 6-22

  const calculateDuration = (startTime, endTime) => {
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);
    const minutes = (endHour * 60 + endMinute) - (startHour * 60 + startMinute);
    
    if (minutes >= 60) {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return mins > 0 ? `${hours}ч ${mins}мин` : `${hours}ч`;
    }
    return `${minutes}мин`;
  };

  const getTimeSlotStyle = (startHour, startMinute, endHour, endMinute) => {
    const heightPerHour = rowHeight;
    const startPixels = ((startHour - 6) + startMinute / 60) * heightPerHour;
    let endPixels = ((endHour - 6) + endMinute / 60) * heightPerHour;
    if (endMinute === 0) {
      endPixels += heightPerHour;
    }

    return {
      position: 'absolute',
      top: `${startPixels}px`,
      height: `${Math.max(endPixels - startPixels, 2)}px`,
    };
  };

  const [modalTask, setModalTask] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 900);

  React.useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="histogram-container-new">
      <div className="schedule-timeline">
        {/* Шкала времени */}
        {timeSlots.map((hour) => (
          <div key={`time-${hour}`} className="timeline-hour" style={{ height: `${rowHeight}px` }}>
            <div className="time-label">{String(hour).padStart(2, '0')}:00</div>
          </div>
        ))}

        {/* Задачи */}
        <div className="tasks-overlay">
          {tasks.filter(task => task.dueDate && task.startTime && task.endTime).map((task, index) => {
            const category = categories.find((cat) => cat.name === task.category);
            const [startHour, startMinute] = task.startTime.split(':').map(Number);
            const [endHour, endMinute] = task.endTime.split(':').map(Number);
            const duration = calculateDuration(task.startTime, task.endTime);
            
            return (
              <div
                key={index}
                className="schedule-task-bar"
                style={{
                  ...getTimeSlotStyle(startHour, startMinute, endHour, endMinute),
                  borderLeftColor: category?.color || '#ccc',
                }}
                onClick={() => isMobile ? setModalTask(task) : null}
                title={task.title}
              >
                <div className="task-bar-content">
                  <p className="task-bar-title">{task.title}</p>
                  <p className="task-bar-duration">{duration}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <TaskHistogramModal open={!!modalTask} onClose={() => setModalTask(null)} task={modalTask || {}} />
    </div>
  );
};

export default TaskHistogram;
