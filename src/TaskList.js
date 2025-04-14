import React, { useState } from 'react';

const TaskList = ({
  tasks,
  categories,
  selectedCategory,
  onEditTask,
  onDeleteTask,
}) => {
  const [editIndex, setEditIndex] = useState(null); // Индекс задачи для редактирования
  const [editData, setEditData] = useState({}); // Данные для редактирования

  // Функция для осветления HEX-цвета
  const lightenColor = (hex, amount) => {
    hex = hex.replace('#', '');
    let r = parseInt(hex.substring(0, 2), 16);
    let g = parseInt(hex.substring(2, 4), 16);
    let b = parseInt(hex.substring(4, 6), 16);
    r = Math.min(255, r + amount);
    g = Math.min(255, g + amount);
    b = Math.min(255, b + amount);
    const toHex = (value) => value.toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  };

  // Функция для форматирования времени
  const formatTime = (time) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':');
    return `${hours}:${minutes}`;
  };

  // Открытие окна редактирования
  const openEditDialog = (index, task) => {
    setEditIndex(index);
    setEditData({
      title: task.title,
      dueDate: task.dueDate,
      startTime: task.startTime,
      endTime: task.endTime,
    });
  };

  // Сохранение изменений
  const saveEdit = () => {
    if (!editData.title || !editData.dueDate) {
      alert('Пожалуйста, укажите название задачи и её срок.');
      return;
    }
    const updatedTask = { ...tasks[editIndex], ...editData };
    onEditTask(editIndex, updatedTask);
    setEditIndex(null);
  };

  return (
    <div>
      <h3>{selectedCategory === 'all' ? 'Все задачи' : `Категория: ${selectedCategory}`}</h3>
      <ul className="task-list">
        {tasks.map((task, index) => {
          // Объявляем переменные для форматирования данных
          const categoryColor = categories.find((cat) => cat.name === task.category)?.color || '#000';
          const startTimeFormatted = task.startTime ? formatTime(task.startTime) : '';
          const endTimeFormatted = task.endTime ? formatTime(task.endTime) : '';

          return (
            <li
              key={index}
              className={`task-item ${task.completed ? 'completed' : ''}`}
              style={{
                borderColor: categoryColor,
                backgroundColor: lightenColor(categoryColor, 120),
              }}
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
                {startTimeFormatted && endTimeFormatted && (
                  <span style={{ marginRight: '10px', color: '#555' }}>
                    {startTimeFormatted} - {endTimeFormatted}
                  </span>
                )}
                <span style={{ marginRight: '10px', color: '#555' }}>{task.dueDate}</span>
                <button onClick={() => openEditDialog(index, task)}>Редактировать</button>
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