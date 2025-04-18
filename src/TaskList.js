import React, { useState } from 'react';

// Гарантирует корректное преобразование даты в YYYY-MM-DD
function formatDateToYMD(date) {
  if (!date) return '';
  if (date instanceof Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  if (typeof date === 'string' && date.includes('T')) {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  // Если уже YYYY-MM-DD
  return date;
}


const TaskList = ({
  tasks,
  categories,
  selectedCategory,
  onEditTask, 
  onDeleteTask,
}) => {
  const [editIndex, setEditIndex] = useState(null); 
  const [editData, setEditData] = useState({}); 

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

  const formatTime = (time) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':');
    return `${hours}:${minutes}`;
  };

  const openEditDialog = (index, task) => {
    setEditIndex(index);
    setEditData({
      id: task.id,
      title: task.title,
      dueDate: task.dueDate,
      startTime: task.startTime,
      endTime: task.endTime,
      category: task.category,     
      completed: task.completed,  
    });
  };
  

  const saveEdit = async () => {
    if (!editData.title || !editData.dueDate) {
      alert('Пожалуйста, укажите название задачи и её срок.');
      return;
    }
  
    const today = new Date();
    const selectedDateStart = new Date(`${editData.dueDate}T${editData.startTime || '00:00'}`);
    const todayStartOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  
    if (selectedDateStart < todayStartOfDay) {
      alert('Нельзя указать задачу на прошедшую дату.');
      return;
    }
  
    const selectedDateEnd = new Date(`${editData.dueDate}T${editData.endTime || '23:59'}`);
    if (selectedDateStart > selectedDateEnd) {
      alert('Время начала должно быть раньше времени окончания.');
      return;
    }
  
    const updatedTask = {
      ...editData,
      id: editData.id,
    };
  
    try {
      await onEditTask(updatedTask.id, updatedTask);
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
          const categoryColor = categories.find((cat) => cat.name === task.category)?.color;
          const startTimeFormatted = task.startTime ? formatTime(task.startTime) : '';
          const endTimeFormatted = task.endTime ? formatTime(task.endTime) : '';

          const style = task.category && categoryColor
            ? {
                borderColor: categoryColor,
                backgroundColor: lightenColor(categoryColor, 120),
              }
            : {
                borderColor: '#ccc',
                backgroundColor: '#fff',
              };

          return (
            <li
              key={index}
              className={`task-item ${task.completed ? 'completed' : ''}`}
              style={style}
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
                      <span className="custom-checkbox-wrapper">
                        <input
                          type="checkbox"
                          checked={!!task.completed}
                          onChange={() => {
                            onEditTask(task.id, {
                            id: task.id,
                            title: task.title || '',
                            dueDate: formatDateToYMD(task.dueDate),
                            startTime: task.startTime || null,
                            endTime: task.endTime || null,
                            category: task.category || null,
                            completed: !task.completed
                          });
                          }}
                          className="custom-checkbox"
                          id={`checkbox-${task.id}`}
                        />
                        <label htmlFor={`checkbox-${task.id}`} className="custom-checkbox-label"></label>
                      </span>
                      <span style={{ color: task.completed ? '#aaa' : 'black', textDecoration: task.completed ? 'line-through' : 'none' }}>
                        {task.title}
                      </span>
                  </div>
                  <div>
                    {task.dueDate && (
                      <>
                        <p style={{ marginBottom: '5px', color: '#555' }}>
                          <span style={{ marginRight: '10px' }}>
                            Дата: {new Date(task.dueDate).toLocaleDateString('ru-RU')}
                          </span>
                          {/* Проверяем, есть ли хотя бы одно время */}
                          {(!task.startTime || task.startTime === '00:00') && (!task.endTime || task.endTime === '00:00') ? (
                            <span>—</span>
                          ) : (
                            <>
                              {task.startTime && task.startTime !== '00:00' && (
                                <span style={{ marginRight: '10px' }}>
                                  С: {task.startTime.slice(0, 5)}
                                </span>
                              )}
                              {task.endTime && task.endTime !== '00:00' && (
                                <span>
                                  До: {task.endTime.slice(0, 5)}
                                </span>
                              )}
                            </>
                          )}
                        </p>
                        <button onClick={() => openEditDialog(index, task)}>Редактировать</button>
                        <button onClick={() => onDeleteTask(task.id)}>Удалить</button>
                      </>
                    )}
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
