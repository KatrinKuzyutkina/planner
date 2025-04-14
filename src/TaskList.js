import React from 'react';

const TaskList = ({
  tasks,
  categories,
  selectedCategory,
  onEditTask,
  onDeleteTask,
}) => {
  return (
    <div>
      <h3>{selectedCategory === 'all' ? 'Все задачи' : `Категория: ${selectedCategory}`}</h3>
      <ul className="task-list">
        {tasks.map((task, index) => {
          const categoryColor = categories.find((cat) => cat.id === task.category_id)?.color || '#000';

          // Форматируем время начала и окончания в удобочитаемый формат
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
              style={{ borderColor: categoryColor }}
            >
              <div>
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => {
                    const updatedTask = { ...task, completed: !task.completed };
                    onEditTask(task.id, updatedTask);
                  }}
                />
                <span style={{ color: 'black' }}>
                  {task.completed ? <del>{task.title}</del> : task.title}
                </span>
              </div>
              <div>
                {/* Отображение срока выполнения (время начала и окончания) */}
                {startTimeFormatted && endTimeFormatted && (
                  <span style={{ marginRight: '10px', color: '#555' }}>
                    {startTimeFormatted} - {endTimeFormatted}
                  </span>
                )}
                {/* Отображение даты срока */}
                <span style={{ marginRight: '10px', color: '#555' }}>{task.due_date}</span>
                {/* Кнопки "Редактировать" и "Удалить" */}
                <button
                  onClick={() => {
                    const newTitle = prompt('Введите новое название:', task.title);
                    if (newTitle) {
                      onEditTask(task.id, { ...task, title: newTitle });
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