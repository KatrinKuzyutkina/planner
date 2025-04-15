import React, { useState } from 'react';

const TaskList = ({
  tasks,
  categories,
  selectedCategory,
  onEditTask, // Функция для редактирования задачи
  onDeleteTask, // Функция для удаления задачи
}) => {
<<<<<<< HEAD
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
  
    // Проверяем, что дата не является прошедшей
    const today = new Date();
    const selectedDateStart = new Date(`${editData.dueDate}T${editData.startTime || '00:00'}`);
    const todayStartOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  
    if (selectedDateStart < todayStartOfDay) {
      alert('Нельзя указать задачу на прошедшую дату.');
      return; // Прерываем выполнение, если дата недействительна
    }
  
    // Проверяем, что время начала не позже времени окончания
    const selectedDateEnd = new Date(`${editData.dueDate}T${editData.endTime || '23:59'}`);
    if (selectedDateStart > selectedDateEnd) {
      alert('Время начала должно быть раньше времени окончания.');
      return; // Прерываем выполнение, если время недействительно
    }
  
    const updatedTask = {
      ...tasks[editIndex],
      ...editData,
      id: tasks[editIndex].id,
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
=======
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
>>>>>>> 9a02766f97ed06b50c1f1d94512931c7c724058f
  return (
    <div>
      <h3>{selectedCategory === 'all' ? 'Все задачи' : `Категория: ${selectedCategory}`}</h3>
      <ul className="task-list">
<<<<<<< HEAD
        {tasks.map((task, index) => {
          const categoryColor = categories.find((cat) => cat.name === task.category)?.color || '#000';
          const startTimeFormatted = task.startTime ? formatTime(task.startTime) : '';
          const endTimeFormatted = task.endTime ? formatTime(task.endTime) : '';

=======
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
>>>>>>> 9a02766f97ed06b50c1f1d94512931c7c724058f
          return (
            <li
              key={task.id}
              className={`task-item ${task.completed ? 'completed' : ''}`}
<<<<<<< HEAD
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
                  value={
                    editData.dueDate
                      ? new Date(editData.dueDate).toLocaleDateString('sv-SE')
                      : ''
                  }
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
                  <p style={{ marginBottom: '5px', color: '#555' }}>
                    {task.dueDate && (
                      <span style={{ marginRight: '10px' }}>
                        Дата: {new Date(task.dueDate).toLocaleDateString('ru-RU')}
                      </span>
                    )}
                    {task.startTime && (
                      <span style={{ marginRight: '10px' }}>
                        С: {task.startTime.slice(0, 5)}
                      </span>
                    )}
                    {task.endTime && (
                      <span>
                        До: {task.endTime.slice(0, 5)}
                      </span>
                    )}
                  </p>
                    <button onClick={() => openEditDialog(index, task)}>Редактировать</button>
                    <button onClick={() => onDeleteTask(index)}>Удалить</button>
                  </div>
                </div>
              )}
=======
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
>>>>>>> 9a02766f97ed06b50c1f1d94512931c7c724058f
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default TaskList;