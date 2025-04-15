import React from 'react';

const TaskList = ({
  tasks,
  categories,
  selectedCategory,
  onEditTask,
  onDeleteTask,
}) => {
  // Функция для осветления цвета (HEX)
  function lighten(hex, percent) {
    if (!hex) return '#fff';
    let num = parseInt(hex.replace('#', ''), 16);
    let r = (num >> 16) + Math.round(255 * percent);
    let g = ((num >> 8) & 0x00FF) + Math.round(255 * percent);
    let b = (num & 0x0000FF) + Math.round(255 * percent);
    r = r > 255 ? 255 : r;
    g = g > 255 ? 255 : g;
    b = b > 255 ? 255 : b;
    return `#${(r << 16 | g << 8 | b).toString(16).padStart(6, '0')}`;
  }
  return (
    <div>
      <h3>{selectedCategory === 'all' ? 'Все задачи' : `Категория: ${selectedCategory}`}</h3>
      <ul className="task-list">
        {tasks.map((task) => {
          const categoryColor = categories.find((cat) => cat.id === task.category_id)?.color || '#000';
          const lightColor = lighten(categoryColor, 0.7);
          const formatTime = (time) => {
            if (!time) return '';
            const [hours, minutes] = time.split(':');
            return `${hours}:${minutes}`;
          };
          const startTimeFormatted = task.start_time ? formatTime(task.start_time) : '';
          const endTimeFormatted = task.end_time ? formatTime(task.end_time) : '';
          return (
            <li
              key={task.id}
              className={`task-item ${task.completed ? 'completed' : ''}`}
              style={{ borderColor: categoryColor, backgroundColor: lightColor }}
            >
              <div>
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => {
                    // Передаем ВСЮ задачу с измененным completed
                    onEditTask(task.id, { ...task, completed: !task.completed });
                  }}
                />
                <span style={{ color: 'black' }}>
                  {task.completed ? <del>{task.title}</del> : task.title}
                </span>
              </div>
              <div>
                {startTimeFormatted && endTimeFormatted && (
                  <span style={{ marginRight: '10px', color: '#555' }}>
                    {startTimeFormatted} - {endTimeFormatted}
                  </span>
                )}
                <span style={{ marginRight: '10px', color: '#555' }}>{task.due_date}</span>
                <button
                  onClick={() => {
                    const newTitle = prompt('Введите новое название:', task.title);
                    const newDueDate = prompt('Введите новую дату (YYYY-MM-DD):', task.due_date);
                    const newStartTime = prompt('Введите новое время начала (HH:MM):', task.start_time || '');
                    const newEndTime = prompt('Введите новое время окончания (HH:MM):', task.end_time || '');
                    if (newTitle && newDueDate && newStartTime && newEndTime) {
                      onEditTask(task.id, { ...task, title: newTitle, due_date: newDueDate, start_time: newStartTime, end_time: newEndTime });
                    }
                  }}
                >
                  Редактировать
                </button>
                <button onClick={() => onDeleteTask(task.id)}>Удалить</button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default TaskList;