import React, { useState, useEffect } from 'react';
import { getProjectDetails as apiGetProjectDetails, addTaskToProject, addFinanceToProject, addNoteToProject } from './api';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const ProjectDetails = ({ project, onBack, onUpdate, financeCategories, categories, noteCategories }) => {
  const [activeTab, setActiveTab] = useState('tasks');
  const [projectDetails, setProjectDetails] = useState({ tasks: [], notes: [], finances: [] });
  const [isLoading, setIsLoading] = useState(true);
  
  // Task form
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDate, setNewTaskDate] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('');
  
  // Note form
  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteCategory, setNewNoteCategory] = useState('');
  
  // Finance form
  const [newFinanceType, setNewFinanceType] = useState('income');
  const [newFinanceAmount, setNewFinanceAmount] = useState('');
  const [newFinanceCategory, setNewFinanceCategory] = useState('');
  const [newFinanceComment, setNewFinanceComment] = useState('');

  useEffect(() => {
    loadProjectDetails();
  }, [project.id]);

  const loadProjectDetails = async () => {
    try {
      setIsLoading(true);
      const details = await apiGetProjectDetails(project.id);
      setProjectDetails(details);
    } catch (error) {
      console.error('Ошибка при загрузке деталей проекта:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskDate) {
      alert('Пожалуйста, заполните название и дату задачи');
      return;
    }
    try {
      const newTask = await addTaskToProject(project.id, {
        title: newTaskTitle,
        dueDate: newTaskDate,
        category: newTaskCategory || null,
        startTime: '',
        endTime: ''
      });
      
      setProjectDetails(prev => ({
        ...prev,
        tasks: [...prev.tasks, newTask]
      }));
      
      setNewTaskTitle('');
      setNewTaskDate('');
      setNewTaskCategory('');
      
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Ошибка при добавлении задачи:', error);
      alert('Ошибка при добавлении задачи');
    }
  };

  const handleAddFinance = async (e) => {
    e.preventDefault();
    if (!newFinanceAmount || parseFloat(newFinanceAmount) <= 0) {
      alert('Пожалуйста, введите корректную сумму');
      return;
    }
    try {
      const newFinance = await addFinanceToProject(project.id, {
        type: newFinanceType,
        amount: parseFloat(newFinanceAmount),
        date: new Date().toISOString().split('T')[0],
        comment: newFinanceComment,
        category: newFinanceCategory || 'Другое'
      });
      
      setProjectDetails(prev => ({
        ...prev,
        finances: [...prev.finances, newFinance]
      }));
      
      setNewFinanceType('income');
      setNewFinanceAmount('');
      setNewFinanceCategory('');
      setNewFinanceComment('');
      
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Ошибка при добавлении финансой операции:', error);
      alert('Ошибка при добавлении финансой операции');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNoteText.trim()) {
      alert('Пожалуйста, введите текст заметки');
      return;
    }
    try {
      const newNote = await addNoteToProject(project.id, {
        text: newNoteText,
        category: newNoteCategory || null
      });
      
      setProjectDetails(prev => ({
        ...prev,
        notes: [...prev.notes, newNote]
      }));
      
      setNewNoteText('');
      setNewNoteCategory('');
      
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Ошибка при добавлении заметки:', error);
      alert('Ошибка при добавлении заметки');
    }
  };

  const formatDateISO = (date) => {
    if (!date) return '';
    if (typeof date === 'string') return date;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  return (
    <div style={{ padding: '20px', backgroundColor: '#ffffff', borderRadius: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h2 style={{ margin: '0 0 8px 0', color: '#212529' }}>{project.name}</h2>
          {project.description && (
            <p style={{ margin: '0', color: '#666', fontSize: '14px' }}>
              {project.description}
            </p>
          )}
        </div>
        <button
          onClick={onBack}
          style={{
            padding: '10px 18px',
            backgroundColor: '#e6d6ea',
            color: '#5a2c63',
            border: '1px solid #d1b8d9',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => e.target.style.backgroundColor = '#d9c9de'}
          onMouseLeave={(e) => e.target.style.backgroundColor = '#e6d6ea'}
        >
          ← Вернуться
        </button>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '16px',
        marginBottom: '24px'
      }}>
        <div style={{
          padding: '16px',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
          border: '1px solid #d6d8db'
        }}>
          <div style={{ color: '#888', fontSize: '13px', marginBottom: '8px' }}>Доход</div>
          <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#27ae60' }}>
            {formatCurrency(project.totalIncome)}
          </div>
        </div>
        <div style={{
          padding: '16px',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
          border: '1px solid #d6d8db'
        }}>
          <div style={{ color: '#888', fontSize: '13px', marginBottom: '8px' }}>Расходы</div>
          <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#e74c3c' }}>
            {formatCurrency(project.totalExpense)}
          </div>
        </div>
        <div style={{
          padding: '16px',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
          border: '1px solid #d6d8db'
        }}>
          <div style={{ color: '#888', fontSize: '13px', marginBottom: '8px' }}>Прибыль</div>
          <div style={{
            fontSize: '20px',
            fontWeight: 'bold',
            color: project.profit >= 0 ? '#27ae60' : '#e74c3c'
          }}>
            {formatCurrency(project.profit)}
          </div>
        </div>
      </div>

      <div style={{ borderBottom: '1px solid #d6d8db', marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '24px' }}>
          <button
            onClick={() => setActiveTab('tasks')}
            style={{
              padding: '12px 0',
              backgroundColor: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'tasks' ? '3px solid #5a2c63' : 'none',
              color: activeTab === 'tasks' ? '#5a2c63' : '#888',
              fontSize: '15px',
              fontWeight: activeTab === 'tasks' ? '600' : '400',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            📋 Задачи ({projectDetails.tasks.length})
          </button>
          <button
            onClick={() => setActiveTab('notes')}
            style={{
              padding: '12px 0',
              backgroundColor: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'notes' ? '3px solid #5a2c63' : 'none',
              color: activeTab === 'notes' ? '#5a2c63' : '#888',
              fontSize: '15px',
              fontWeight: activeTab === 'notes' ? '600' : '400',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            📝 Заметки ({projectDetails.notes.length})
          </button>
          <button
            onClick={() => setActiveTab('finances')}
            style={{
              padding: '12px 0',
              backgroundColor: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'finances' ? '3px solid #5a2c63' : 'none',
              color: activeTab === 'finances' ? '#5a2c63' : '#888',
              fontSize: '15px',
              fontWeight: activeTab === 'finances' ? '600' : '400',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            💰 Финансы ({projectDetails.finances.length})
          </button>
        </div>
      </div>

      {isLoading ? (
        <div style={{ textAlign: 'center', color: '#888', padding: '40px' }}>
          Загрузка...
        </div>
      ) : (
        <div>
          {/* Задачи */}
          {activeTab === 'tasks' && (
            <div>
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ margin: '0 0 12px 0', color: '#212529', fontSize: '16px', fontWeight: '600' }}>
                  Добавить новую задачу
                </h4>
                <form onSubmit={handleAddTask} style={{
                  padding: '16px',
                  backgroundColor: '#fdfdfe',
                  borderRadius: '8px',
                  border: '1px solid #d6d8db',
                  display: 'flex',
                  gap: '12px',
                  flexWrap: 'wrap'
                }}>
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Название задачи"
                    style={{
                      flex: '1 1 200px',
                      padding: '10px 12px',
                      border: '1px solid #ced4da',
                      borderRadius: '6px',
                      fontSize: '14px',
                    }}
                  />
                  <input
                    type="date"
                    value={newTaskDate}
                    onChange={(e) => setNewTaskDate(e.target.value)}
                    style={{
                      flex: '0 1 150px',
                      padding: '10px 12px',
                      border: '1px solid #ced4da',
                      borderRadius: '6px',
                      fontSize: '14px',
                    }}
                  />
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value)}
                    style={{
                      flex: '0 1 150px',
                      padding: '10px 12px',
                      border: '1px solid #ced4da',
                      borderRadius: '6px',
                      fontSize: '14px',
                    }}
                  >
                    <option value="">Без категории</option>
                    {categories && categories.map(cat => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    style={{
                      padding: '10px 18px',
                      backgroundColor: '#e6d6ea',
                      color: '#5a2c63',
                      border: '1px solid #d1b8d9',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '500',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => e.target.style.backgroundColor = '#d9c9de'}
                    onMouseLeave={(e) => e.target.style.backgroundColor = '#e6d6ea'}
                  >
                    + Добавить задачу
                  </button>
                </form>
              </div>

              <div>
                {projectDetails.tasks.length === 0 ? (
                  <div style={{ color: '#888', padding: '20px', textAlign: 'center' }}>
                    Нет задач в этом проекте
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {projectDetails.tasks.map(task => (
                      <div
                        key={task.id}
                        style={{
                          padding: '12px 16px',
                          backgroundColor: '#f8f9fa',
                          border: '1px solid #d6d8db',
                          borderRadius: '6px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div>
                          <div style={{ color: '#212529', fontWeight: '500' }}>
                            {task.title}
                          </div>
                          <div style={{ color: '#888', fontSize: '13px', marginTop: '4px' }}>
                            Дата: {task.dueDate} {task.category && `• Категория: ${task.category}`}
                          </div>
                        </div>
                        <div style={{ color: task.completed ? '#27ae60' : '#e74c3c', fontWeight: '500' }}>
                          {task.completed ? '✓ Выполнена' : '○ Не выполнена'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Заметки */}
          {activeTab === 'notes' && (
            <div>
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ margin: '0 0 12px 0', color: '#212529', fontSize: '16px', fontWeight: '600' }}>
                  Добавить новую заметку
                </h4>
                <form onSubmit={handleAddNote} style={{
                  padding: '16px',
                  backgroundColor: '#fdfdfe',
                  borderRadius: '8px',
                  border: '1px solid #d6d8db',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  <ReactQuill
                    value={newNoteText}
                    onChange={setNewNoteText}
                    placeholder="Введите текст заметки"
                    modules={{
                      toolbar: [
                        ['bold', 'italic', 'underline', 'strike'],
                        ['blockquote', 'code-block'],
                        [{ list: 'ordered' }, { list: 'bullet' }],
                        ['clean']
                      ]
                    }}
                    style={{ backgroundColor: '#fff', minHeight: '150px', marginBottom: '12px' }}
                  />
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <select
                      value={newNoteCategory}
                      onChange={(e) => setNewNoteCategory(e.target.value)}
                      style={{
                        flex: '0 1 200px',
                        padding: '10px 12px',
                        border: '1px solid #ced4da',
                        borderRadius: '6px',
                        fontSize: '14px',
                      }}
                    >
                      <option value="">Без категории</option>
                      {noteCategories && noteCategories.map(cat => (
                        <option key={cat.id} value={cat.name}>{cat.name}</option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      style={{
                        padding: '10px 18px',
                        backgroundColor: '#e6d6ea',
                        color: '#5a2c63',
                        border: '1px solid #d1b8d9',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '500',
                        whiteSpace: 'nowrap',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => e.target.style.backgroundColor = '#d9c9de'}
                      onMouseLeave={(e) => e.target.style.backgroundColor = '#e6d6ea'}
                    >
                      + Добавить заметку
                    </button>
                  </div>
                </form>
              </div>

              <div>
                {projectDetails.notes.length === 0 ? (
                  <div style={{ color: '#888', padding: '20px', textAlign: 'center' }}>
                    Нет заметок в этом проекте
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {projectDetails.notes.map(note => (
                      <div
                        key={note.id}
                        style={{
                          padding: '12px 16px',
                          backgroundColor: '#f8f9fa',
                          border: '1px solid #d6d8db',
                          borderRadius: '6px'
                        }}
                      >
                        <div
                          style={{
                            color: '#212529',
                            marginBottom: '8px',
                            lineHeight: '1.6',
                            wordBreak: 'break-word'
                          }}
                          dangerouslySetInnerHTML={{ __html: note.text }}
                        />
                        <div style={{ color: '#888', fontSize: '13px' }}>
                          {note.category && `Категория: ${note.category} • `}
                          Создана: {new Date(note.createdAt).toLocaleDateString('ru-RU')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Финансы */}
          {activeTab === 'finances' && (
            <div>
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ margin: '0 0 12px 0', color: '#212529', fontSize: '16px', fontWeight: '600' }}>
                  Добавить финансовую операцию
                </h4>
                <form onSubmit={handleAddFinance} style={{
                  padding: '16px',
                  backgroundColor: '#fdfdfe',
                  borderRadius: '8px',
                  border: '1px solid #d6d8db',
                  display: 'flex',
                  gap: '12px',
                  flexWrap: 'wrap'
                }}>
                  <select
                    value={newFinanceType}
                    onChange={(e) => setNewFinanceType(e.target.value)}
                    style={{
                      flex: '0 1 120px',
                      padding: '10px 12px',
                      border: '1px solid #ced4da',
                      borderRadius: '6px',
                      fontSize: '14px',
                    }}
                  >
                    <option value="income">Доход</option>
                    <option value="expense">Расход</option>
                  </select>
                  <input
                    type="number"
                    value={newFinanceAmount}
                    onChange={(e) => setNewFinanceAmount(e.target.value)}
                    placeholder="Сумма"
                    step="0.01"
                    style={{
                      flex: '0 1 120px',
                      padding: '10px 12px',
                      border: '1px solid #ced4da',
                      borderRadius: '6px',
                      fontSize: '14px',
                    }}
                  />
                  <select
                    value={newFinanceCategory}
                    onChange={(e) => setNewFinanceCategory(e.target.value)}
                    style={{
                      flex: '0 1 150px',
                      padding: '10px 12px',
                      border: '1px solid #ced4da',
                      borderRadius: '6px',
                      fontSize: '14px',
                    }}
                  >
                    <option value="">Другое</option>
                    {financeCategories && financeCategories.filter(cat => cat.type === newFinanceType).map(cat => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newFinanceComment}
                    onChange={(e) => setNewFinanceComment(e.target.value)}
                    placeholder="Комментарий (опционально)"
                    style={{
                      flex: '1 1 150px',
                      padding: '10px 12px',
                      border: '1px solid #ced4da',
                      borderRadius: '6px',
                      fontSize: '14px',
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      padding: '10px 18px',
                      backgroundColor: '#e6d6ea',
                      color: '#5a2c63',
                      border: '1px solid #d1b8d9',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '500',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => e.target.style.backgroundColor = '#d9c9de'}
                    onMouseLeave={(e) => e.target.style.backgroundColor = '#e6d6ea'}
                  >
                    + Добавить операцию
                  </button>
                </form>
              </div>

              <div>
                {projectDetails.finances.length === 0 ? (
                  <div style={{ color: '#888', padding: '20px', textAlign: 'center' }}>
                    Нет финансовых операций в этом проекте
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {projectDetails.finances.map(finance => (
                      <div
                        key={finance.id}
                        style={{
                          padding: '12px 16px',
                          backgroundColor: '#f8f9fa',
                          border: `1px solid ${finance.type === 'income' ? '#d4edda' : '#f8d7da'}`,
                          borderRadius: '6px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div>
                          <div style={{ color: '#212529', fontWeight: '500' }}>
                            {finance.comment || 'Финансовая операция'}
                          </div>
                          <div style={{ color: '#888', fontSize: '13px', marginTop: '4px' }}>
                            Дата: {finance.date}
                          </div>
                        </div>
                        <div style={{
                          color: finance.type === 'income' ? '#27ae60' : '#e74c3c',
                          fontWeight: 'bold',
                          fontSize: '16px'
                        }}>
                          {finance.type === 'income' ? '+' : '-'}{formatCurrency(Math.abs(finance.amount))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProjectDetails;
