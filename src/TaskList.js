import React, { useState } from 'react';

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
  return date;
}

const TaskList = ({
  tasks,
  categories,
  financeCategories,
  selectedCategory,
  onEditTask,
  onDeleteTask,
  projects,
  onOpenProject,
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
      financeType: task.financeType || '',
      financeAmount: task.financeAmount || '',
      financeCategory: task.financeCategory || '',
    });
  };

  const handleTaskItemClick = (event, index, task) => {
    // Clicking checkbox area should only toggle completion, not open edit mode.
    if (event.target.closest('.custom-checkbox-wrapper')) return;
    openEditDialog(index, task);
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
    const updatedTask = { ...editData };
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
        {[...tasks]
          .sort((a, b) => {
            const aHasDue = !!a.dueDate;
            const bHasDue = !!b.dueDate;
            if (aHasDue && !bHasDue) return -1;
            if (!aHasDue && bHasDue) return 1;
            if (!aHasDue && !bHasDue) return 0;
            const dateA = new Date(a.dueDate + (a.startTime ? 'T' + a.startTime : 'T00:00'));
            const dateB = new Date(b.dueDate + (b.startTime ? 'T' + b.startTime : 'T00:00'));
            return dateA - dateB;
          })
          .map((task, index) => {
          const category = categories.find((cat) => cat.name === task.category);
          const categoryColor = category ? category.color : '#ccc'; 
          const lightenedColor = lightenColor(categoryColor, 120); 

          const style = task.category
            ? {
                borderColor: categoryColor,
                backgroundColor: lightenedColor,
              }
            : {
                borderColor: '#ccc',
                backgroundColor: '#fff',
              };

          return (
            <li
              id={`task-${task.id}`}
              key={index}
              className={`task-item ${task.completed ? 'completed' : ''}`}
              style={style}
            >
              {editIndex === index ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', flex: 1, minWidth: '0' }}>
                    <input
                      type="text"
                      value={editData.title || ''}
                      onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                      placeholder="Название задачи"
                      style={{
                        padding: '8px',
                        border: '1px solid #ccc',
                        borderRadius: '4px',
                        flex: 1,
                        minWidth: '400px',
                      }}
                    />
                    <input
                      type="date"
                      value={
                        editData.dueDate
                          ? new Date(editData.dueDate).toLocaleDateString('sv-SE')
                          : ''
                      }
                      onChange={(e) => setEditData({ ...editData, dueDate: e.target.value })}
                      style={{
                        padding: '8px',
                        border: '1px solid #ccc',
                        borderRadius: '4px',
                        width: '120px',
                      }}
                    />
                    <input
                      type="time"
                      value={editData.startTime || ''}
                      onChange={(e) => setEditData({ ...editData, startTime: e.target.value })}
                      style={{
                        padding: '8px',
                        border: '1px solid #ccc',
                        borderRadius: '4px',
                        width: '80px',
                      }}
                    />
                    <input
                      type="time"
                      value={editData.endTime || ''}
                      onChange={(e) => setEditData({ ...editData, endTime: e.target.value })}
                      style={{
                        padding: '8px',
                        border: '1px solid #ccc',
                        borderRadius: '4px',
                        width: '80px',
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', minWidth: '180px', marginLeft: 'auto' }}>
                    <button
                      onClick={saveEdit}
                      style={{
                        padding: '6px 12px',
                        border: '1px solid #ced4da',
                        borderRadius: '5px',
                        backgroundColor: 'white',
                        color: '#212529',
                        cursor: 'pointer',
                        fontSize: '14px',
                        marginLeft: '240px'
                      }}
                    >
                      Сохранить
                    </button>
                    <button
                      onClick={() => setEditIndex(null)}
                      style={{
                        padding: '6px 12px',
                        border: '1px solid #d1b8d9',
                        borderRadius: '5px',
                        backgroundColor: '#e6d6ea',
                        color: '#5a2c63',
                        cursor: 'pointer',
                        fontSize: '14px',
                      }}
                    >
                      Отменить
                    </button>
                  </div>
                </div>
              ) : (
                <div className="task-item-content" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '15px', cursor: 'pointer' }} onClick={(e) => handleTaskItemClick(e, index, task)}>
                  {/* Левая часть: чекбокс и информация */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                    <span className="custom-checkbox-wrapper" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={!!task.completed}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => {
                          onEditTask(task.id, { ...task, completed: !task.completed });
                        }}
                        className="custom-checkbox"
                        id={`checkbox-${task.id}`}
                      />
                      <label
                        htmlFor={`checkbox-${task.id}`}
                        className="custom-checkbox-label"
                        onClick={(e) => e.stopPropagation()}
                      ></label>
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, minWidth: 0 }}>
                      <span className={task.completed ? 'task-title completed' : 'task-title'} style={{ margin: 0 }}>{task.title}</span>
                      <div style={{ display: 'flex', gap: '8px', fontSize: '12px', color: '#666', alignItems: 'center', flexWrap: 'wrap' }}>
                        {(() => {
                          const items = [];

                          // If task is linked to a project, show project name first (left-most)
                          // support various shapes: projectId camelCase, project_id from server, or embedded project object
                          const pid = task.projectId || task.project_id || (task.project && (task.project.id || task.project.projectId || task.project.project_id));
                          const proj = pid && projects ? projects.find(p => p.id === pid) : null;
                          if (proj) {
                            items.push(
                              <button
                                key="proj"
                                title={`Открыть проект ${proj.name}`}
                                onClick={(e) => { e.stopPropagation(); onOpenProject && onOpenProject(pid); }}
                                style={{
                                  appearance: 'none',
                                  background: 'none',
                                  border: 'none',
                                  color: '#5a2c63',
                                  cursor: 'pointer',
                                  margin: 0,
                                  padding: 0,
                                  fontSize: '12px',
                                  textAlign: 'left',
                                  fontWeight: 600
                                }}
                              >
                                {`Проект: ${proj.name}`}
                              </button>
                            );
                          }

                          const start = (task.startTime || '').slice(0, 5);
                          if (start && start !== '00:00') {
                            if (items.length > 0) items.push(<span key="sep_time">•</span>);
                            items.push(<span key="time">{start}</span>);
                          }

                          if (task.category) {
                            if (items.length > 0) items.push(<span key="sep1">•</span>);
                            items.push(<span key="cat">{task.category}</span>);
                          }
                          if (task.financeType && task.financeAmount) {
                            if (items.length > 0) items.push(<span key="sep2">•</span>);
                            const icon = task.financeType === 'income' ? '📈' : '📉';
                            const color = task.financeType === 'income' ? '#28a745' : '#dc3545';
                            items.push(<span key="finance" style={{ color, fontWeight: '500' }}>{icon} {task.financeAmount} ({task.financeCategory || 'Другое'})</span>);
                          }
                          return items.length > 0 ? items : null;
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* Правая часть: только кнопка Удалить */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    <button
                      onClick={(e) => { e.stopPropagation(); onDeleteTask(task.id); }}
                      style={{
                        padding: '6px 12px',
                        border: '1px solid #d1b8d9',
                        borderRadius: '5px',
                        backgroundColor: '#e6d6ea',
                        color: '#5a2c63',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontWeight: '500',
                      }}
                    >
                      Удалить
                    </button>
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
