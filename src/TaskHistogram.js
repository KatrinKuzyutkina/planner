import React, { useState } from 'react';
import TaskHistogramModal from './TaskHistogramModal';

const TaskHistogram = ({ tasks, categories }) => {
  const rowHeight = 30; 
  const timeSlots = Array.from({ length: 17 }, (_, i) => 6 + i);

  const getTimeSlotStyle = (startHour, startMinute, endHour, endMinute) => {
    const totalHeight = rowHeight * 16; 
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
      width: '200px',
    };
  };

  const [modalTask, setModalTask] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 900);

  React.useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const getShortTitle = (title) => {
    if (title.length > 3) {
      return title.slice(0, 2) + '..';
    }
    return title;
  };

  return (
    <div className="histogram-container" style={{ position: 'relative', height: '480px' }}>
      {/* Шкала времени */}
      {timeSlots.map((hour) => (
        <div key={hour} style={{ height: `${rowHeight}px`, borderBottom: '1px solid #ddd', padding: '0' }}>
          {`${hour}:00`}
        </div>
      ))}
      {/* Задачи */}
      {tasks.filter(task => task.dueDate && task.startTime && task.endTime).map((task, index) => {
        const category = categories.find((cat) => cat.name === task.category);
        const [startHour, startMinute] = task.startTime.split(':').map(Number);
        const [endHour, endMinute] = task.endTime.split(':').map(Number);
        
        return (
          <div
            key={index}
            className="histogram-task-bar"
            style={{
              ...getTimeSlotStyle(startHour, startMinute, endHour, endMinute),
              backgroundColor: category?.color || '#ccc',
              color: 'white',
              padding: '10px',
              borderRadius: '4px',
              zIndex: 1,
              overflow: 'hidden',
              whiteSpace: 'normal',
              wordBreak: 'break-word', 
              border: `2px solid ${category?.color || '#888'}`,
              boxSizing: 'border-box',
              cursor: isMobile ? 'pointer' : 'default',
            }}
            onClick={isMobile ? () => setModalTask(task) : undefined}
            title={!isMobile ? task.title : ''}
          >
            {isMobile ? getShortTitle(task.title) : task.title}
          </div>
        );
      })}
      <TaskHistogramModal open={!!modalTask} onClose={() => setModalTask(null)} task={modalTask || {}} />
    </div>
  );
};

export default TaskHistogram;