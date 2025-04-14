import React, { useState } from 'react';

const TaskList = ({
  tasks,
  categories,
  selectedCategory,
  onEditTask, // Функция для редактирования задачи
  onDeleteTask, // Функция для удаления задачи
}) => {
  const [editIndex, setEditIndex] = useState(null); // Индекс редактируемой задачи
  const [editData, setEditData] = useState({}); // Временные данные для редактирования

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

  const openEditDialog = (index, task) => {
    setEditIndex(index);
    setEditData({
      id: task.id, // ← добавь это!
      title: task.title,
      dueDate: task.dueDate,
      startTime: task.startTime,
      endTime: task.endTime,
      category: task.category,     // желательно сохранить и категорию
      completed: task.completed,   // и статус выполнено
    });
  };
  

  const saveEdit = async () => {
    if (!editData.title || !editData.dueDate) {
      alert('Пожалуйста, укажите название задачи и её срок.');
      return;
    }
    
    const updatedTask = {
      ...tasks[editIndex],
      ...editData,
      id: tasks[editIndex].id // <- можно не писать, уже есть в editData, если ты добавил в openEditDialog    
    };
    
    try {
      // Вызываем функцию для редактирования задачи (передаем индекс и обновленные данные)
      await onEditTask(editIndex, updatedTask);
      
      // Закрываем диалог редактирования
      setEditIndex(null);
      
    } catch (error) {
      console.error('Ошибка при редактировании задачи:', error);
      alert('Не удалось сохранить изменения. Попробуйте еще раз.');
    }
  };

  return (
    <div>
      <h3>{selectedCategory === 'all' ? 'Все задачи' : `Категория: ${selectedCategory}`}</h3>
      <ul className="task-list">
        {tasks.map((task, index) => {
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
              {/* Если задача редактируется */}
              {editIndex === index ? (
                <div>
                  <input
                    type="text"
                    value={editData.title || ''}
                    onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                  />
                  <input
                    type="date"
                    value={editData.dueDate || ''}
                    onChange={(e) => setEditData({ ...editData, dueDate: e.target.value })}
                  />
                  <input
                    type="time"
                    value={editData.startTime || ''}
                    onChange={(e) => setEditData({ ...editData, startTime: e.target.value })}
                  />
                  <input
                    type="time"
                    value={editData.endTime || ''}
                    onChange={(e) => setEditData({ ...editData, endTime: e.target.value })}
                  />

                  <div>
                    <button onClick={saveEdit}>Сохранить</button>
                    <button onClick={() => setEditIndex(null)}>Отмена</button>
                  </div>
                </div>
              ) : (
                <div>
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
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default TaskList;