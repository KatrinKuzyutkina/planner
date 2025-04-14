import React from 'react';

const TaskHistogram = ({ tasks, categories }) => {
  const timeSlots = Array.from({ length: 17 }, (_, i) => 6 + i); // Временные слоты с 6:00 до 22:00

  const getTimeSlotStyle = (startHour, startMinute, endHour, endMinute) => {
    const totalHeight = 340; // Общая высота гистограммы
    const hoursInDay = 16; // Часы от 6:00 до 22:00
    const heightPerHour = totalHeight / hoursInDay; // Высота одного часа

    // Преобразование времени в пиксели
    const startPixels = ((startHour - 4) * heightPerHour) + ((startMinute / 60) * heightPerHour);
    const endPixels = ((endHour - 4) * heightPerHour) + ((endMinute / 60) * heightPerHour);

    return {
      position: 'absolute',
      top: `${startPixels}px`,
      height: `${Math.max(endPixels - startPixels, 1)}px`, // Минимальная высота 1px
      width: '50px', // Установка фиксированной ширины столбца
      marginLeft: '50px', // Отступ между столбцами
    };
  };

  return (
    <div className="histogram-container" style={{ position: 'relative', height: '340px' }}>
      {/* Шкала времени */}
      {timeSlots.map((hour) => (
        <div key={hour} style={{ height: '20px', borderBottom: '1px solid #ddd', padding: '2px' }}>
          {`${hour}:00`}
        </div>
      ))}
      {/* Задачи */}
      {tasks.map((task, index) => {
        // Проверяем, есть ли у задачи время начала и окончания
        if (!task.startTime || !task.endTime) {
          return null; // Если времени нет, не рендерим эту задачу
        }

        const category = categories.find((cat) => cat.name === task.category);
        const [startHour, startMinute] = task.startTime.split(':').map(Number);
        const [endHour, endMinute] = task.endTime.split(':').map(Number);
        
        return (
          <div
            key={index}
            style={{
              ...getTimeSlotStyle(startHour, startMinute, endHour, endMinute),
              backgroundColor: category?.color || '#ccc',
              color: 'white',
              marginTop: '6px',
              padding: '10px',
              borderRadius: '4px',
              zIndex: 1,
            }}
          >
            {task.title}
          </div>
        );
      })}
    </div>
  );
};

export default TaskHistogram;