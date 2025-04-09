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
          const categoryColor = categories.find((cat) => cat.name === task.category)?.color || '#000';

          // Форматируем время начала и окончания в удобочитаемый формат
          const formatTime = (time) => {
            const [hours, minutes] = time.split(':');
            return `${hours}:${minutes}`;
          };

          const startTimeFormatted = task.startTime ? formatTime(task.startTime) : '';
          const endTimeFormatted = task.endTime ? formatTime(task.endTime) : '';

          return (
            <li
              key={index}
              className={`task-item ${task.completed ? 'completed' : ''}`}
              style={{ borderColor: categoryColor }}
            >
              <div>
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => {
                    const updatedTask = { ...task, completed: !task.completed };
                    onEditTask(index, updatedTask);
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
                <span style={{ marginRight: '10px', color: '#555' }}>{task.dueDate}</span>
                {/* Кнопки "Редактировать" и "Удалить" */}
                <button
                  onClick={() => {
                    const updatedTask = {
                      ...task,
                      title: prompt('Введите новое название:', task.title),
                    };
                    if (updatedTask.title) {
                      onEditTask(index, updatedTask);
                    }
                  }}
                >
                  Редактировать
                </button>
                <button onClick={() => onDeleteTask(index)}>Удалить</button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default TaskList;