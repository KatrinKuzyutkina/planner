import React, { useState, useEffect, useRef } from 'react';
import { getProjectDetails as apiGetProjectDetails, addTaskToProject, addFinanceToProject, addNoteToProject, updateTask, deleteTask, updateNote, deleteNote, updateFinanceOperation, deleteFinanceOperation } from './api';
import CustomSelect from './CustomSelect';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const ProjectDetails = ({ project, onBack, onUpdate, financeCategories, categories, noteCategories, onNoteAddedToProject }) => {
  const [activeTab, setActiveTab] = useState('tasks');
  const [projectDetails, setProjectDetails] = useState({ tasks: [], notes: [], finances: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [showFinanceForm, setShowFinanceForm] = useState(false);
  const [taskModalPos, setTaskModalPos] = useState(null);
  const addTaskBtnRef = useRef(null);
  
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDate, setNewTaskDate] = useState('');
  const [newTaskStartTime, setNewTaskStartTime] = useState('');
  const [newTaskEndTime, setNewTaskEndTime] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('');
  const [newTaskFinanceType, setNewTaskFinanceType] = useState('');
  const [newTaskFinanceAmount, setNewTaskFinanceAmount] = useState('');
  const [newTaskFinanceCategory, setNewTaskFinanceCategory] = useState('');
  const [taskDateError, setTaskDateError] = useState('');
  
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteCategory, setNewNoteCategory] = useState('');
  
  const [newFinanceType, setNewFinanceType] = useState('income');
  const [newFinanceAmount, setNewFinanceAmount] = useState('');
  const [newFinanceDate, setNewFinanceDate] = useState('');

  useEffect(() => {
    if (showFinanceForm) {
      const today = new Date().toISOString().split('T')[0];
      setNewFinanceDate(today);
    }
  }, [showFinanceForm]);
  const [newFinanceCategory, setNewFinanceCategory] = useState('');
  const [newFinanceComment, setNewFinanceComment] = useState('');
  
  const [editingFinanceId, setEditingFinanceId] = useState(null);
  const [editFinanceData, setEditFinanceData] = useState({});

  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editTaskData, setEditTaskData] = useState({});

  const [showNoteEditForm, setShowNoteEditForm] = useState(false);
  const [editNoteData, setEditNoteData] = useState({});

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

  const formatDisplayDate = (d) => {
    try {
      if (!d) return '';
      const dt = new Date(d);
      if (!isNaN(dt)) return dt.toLocaleDateString('ru-RU');
      return d;
    } catch (e) {
      return d;
    }
  };

  const analytics = (() => {
    const tasksByDate = {};
    projectDetails.tasks.forEach(t => {
      if (t.completed && t.dueDate) {
        tasksByDate[t.dueDate] = (tasksByDate[t.dueDate] || 0) + 1;
      }
    });
    let mostProdDay = null;
    let maxCnt = 0;
    Object.entries(tasksByDate).forEach(([d, c]) => {
      if (c > maxCnt) {
        maxCnt = c;
        mostProdDay = d;
      }
    });

    const expenseByDate = {};
    projectDetails.finances.forEach(f => {
      if ((f.type === 'expense' || (typeof f.amount === 'number' && f.amount < 0)) && f.date) {
        const value = typeof f.amount === 'number' ? Math.abs(f.amount) : 0;
        expenseByDate[f.date] = (expenseByDate[f.date] || 0) + value;
      }
    });
    projectDetails.tasks.forEach(t => {
      if (t.financeType === 'expense' && t.dueDate && t.financeAmount) {
        const value = typeof t.financeAmount === 'number' ? Math.abs(t.financeAmount) : parseFloat(t.financeAmount) || 0;
        expenseByDate[t.dueDate] = (expenseByDate[t.dueDate] || 0) + value;
      }
    });
    let mostExpDay = null;
    let maxExp = 0;
    Object.entries(expenseByDate).forEach(([d, s]) => {
      if (s > maxExp) {
        maxExp = s;
        mostExpDay = d;
      }
    });

    return { mostProdDay, maxCnt, mostExpDay, maxExp };
  })();

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskDate) {
      alert('Пожалуйста, заполните название и дату задачи');
      return;
    }
    
    const today = new Date();
    const selectedDateStart = new Date(`${newTaskDate}T${newTaskStartTime || '00:00'}`);
    const todayStartOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (selectedDateStart < todayStartOfDay) {
      alert('Нельзя указать задачу на прошедшую дату.');
      return;
    }
    
    const selectedDateEnd = new Date(`${newTaskDate}T${newTaskEndTime || '23:59'}`);
    if (newTaskStartTime && newTaskEndTime && selectedDateStart > selectedDateEnd) {
      alert('Время начала должно быть раньше времени окончания.');
      return;
    }
    
    try {
      const newTask = await addTaskToProject(project.id, {
        title: newTaskTitle,
        dueDate: newTaskDate,
        category: newTaskCategory || null,
        startTime: newTaskStartTime,
        endTime: newTaskEndTime,
        financeType: newTaskFinanceType,
        financeAmount: newTaskFinanceAmount ? parseFloat(newTaskFinanceAmount) : 0,
        financeCategory: newTaskFinanceCategory
      });
      
      setProjectDetails(prev => ({
        ...prev,
        tasks: [...prev.tasks, newTask]
      }));
      
      setNewTaskTitle('');
      setNewTaskDate('');
      setNewTaskStartTime('');
      setNewTaskEndTime('');
      setNewTaskCategory('');
      setNewTaskFinanceType('');
      setNewTaskFinanceAmount('');
      setNewTaskFinanceCategory('');
      setTaskDateError('');
      setShowTaskForm(false);
      
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Ошибка при добавлении задачи:', error);
      alert('Ошибка при добавлении задачи');
    }
  };

    const handleStartEditFinance = (op) => {
      setEditingFinanceId(op.id);
      setEditFinanceData({
        id: op.id,
        amount: op.amount,
        date: op.date,
        category: op.category || '',
        comment: op.comment || '',
        type: op.type || 'income'
      });
    };

    const handleSaveFinanceEdit = async () => {
      if (!editFinanceData.amount) {
        alert('Укажите сумму');
        return;
      }
      try {
        const updated = await updateFinanceOperation(editFinanceData.id, {
          amount: parseFloat(editFinanceData.amount),
          date: editFinanceData.date,
          category: editFinanceData.category,
          comment: editFinanceData.comment,
          type: editFinanceData.type
        });
        setProjectDetails(prev => ({
          ...prev,
          finances: prev.finances.map(f => f.id === updated.id ? updated : f)
        }));
        setEditingFinanceId(null);
        setEditFinanceData({});
        if (onUpdate) onUpdate();
      } catch (err) {
        console.error('Ошибка при обновлении операции:', err);
        alert('Ошибка при обновлении операции');
      }
    };

    const handleDeleteFinance = async (id) => {
      if (!window.confirm('Вы уверены, что хотите удалить эту операцию?')) return;
      try {
        await deleteFinanceOperation(id);
        setProjectDetails(prev => ({ ...prev, finances: prev.finances.filter(f => f.id !== id) }));
        if (onUpdate) onUpdate();
      } catch (err) {
        console.error('Ошибка при удалении операции:', err);
        alert('Ошибка при удалении операции');
      }
    };

  const handleSaveTaskEdit = async () => {
    if (!editTaskData.title || !editTaskData.dueDate) {
      alert('Пожалуйста, заполните название и дату задачи');
      return;
    }
    try {
      await updateTask(editTaskData.id, {
        title: editTaskData.title,
        dueDate: editTaskData.dueDate,
        startTime: editTaskData.startTime,
        endTime: editTaskData.endTime,
        category: editTaskData.category,
        completed: editTaskData.completed
      });
      setProjectDetails(prev => ({
        ...prev,
        tasks: prev.tasks.map(t => t.id === editTaskData.id ? editTaskData : t)
      }));
      setEditingTaskId(null);
      setEditTaskData({});
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Ошибка при сохранении задачи:', error);
      alert('Ошибка при сохранении задачи');
    }
  };

  const handleDeleteTaskFromProject = async (taskId) => {
    if (!window.confirm('Вы уверены, что хотите удалить эту задачу?')) {
      return;
    }
    try {
      await deleteTask(taskId);
      setProjectDetails(prev => ({
        ...prev,
        tasks: prev.tasks.filter(t => t.id !== taskId)
      }));
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Ошибка при удалении задачи:', error);
      alert('Ошибка при удалении задачи');
    }
  };

  const handleSaveNoteEdit = async (e) => {
    e.preventDefault();
    if (!editNoteData.text || !editNoteData.text.trim()) {
      alert('Пожалуйста, заполните текст заметки');
      return;
    }
    try {
      await updateNote(editNoteData.id, {
        title: editNoteData.title,
        text: editNoteData.text,
        category: editNoteData.category
      });
      setProjectDetails(prev => ({
        ...prev,
        notes: prev.notes.map(n => n.id === editNoteData.id ? editNoteData : n)
      }));
      setShowNoteEditForm(false);
      setEditNoteData({});
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Ошибка при сохранении заметки:', error);
      alert('Ошибка при сохранении заметки');
    }
  };

  const handleDeleteNoteFromProject = async (noteId) => {
    if (!window.confirm('Вы уверены, что хотите удалить эту заметку?')) {
      return;
    }
    try {
      await deleteNote(noteId);
      setProjectDetails(prev => ({
        ...prev,
        notes: prev.notes.filter(n => n.id !== noteId)
      }));
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Ошибка при удалении заметки:', error);
      alert('Ошибка при удалении заметки');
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
        date: newFinanceDate || new Date().toISOString().split('T')[0],
        comment: newFinanceComment,
        category: newFinanceCategory || 'Другое'
      });
      
      setProjectDetails(prev => ({
        ...prev,
        finances: [...prev.finances, newFinance]
      }));
      
      setNewFinanceType('income');
      setNewFinanceAmount('');
      setNewFinanceDate('');
      setNewFinanceCategory('');
      setNewFinanceComment('');
      setShowFinanceForm(false);
      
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
        title: newNoteTitle,
        text: newNoteText,
        category: newNoteCategory || null
      });
      
      setProjectDetails(prev => ({
        ...prev,
        notes: [...prev.notes, newNote]
      }));
      // propagate added note to global list with project reference
      if (onNoteAddedToProject) {
        onNoteAddedToProject(newNote, project.id);
      }
      setNewNoteTitle('');
      setNewNoteText('');
      setNewNoteCategory('');
      setShowNoteForm(false);
      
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

  useEffect(() => {
    setShowTaskForm(false);
    setShowNoteForm(false);
    setShowNoteEditForm(false);
    setShowFinanceForm(false);
  }, [activeTab]);

  const handleToggleTaskCompletion = async (taskId, currentStatus) => {
    try {
      const { updateTask } = await import('./api');
      const task = projectDetails.tasks.find(t => t.id === taskId);
      await updateTask(taskId, {
        ...task,
        completed: !currentStatus
      });
      setProjectDetails(prev => ({
        ...prev,
        tasks: prev.tasks.map(t => 
          t.id === taskId ? { ...t, completed: !currentStatus } : t
        )
      }));
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Ошибка при обновлении статуса задачи:', error);
      alert('Ошибка при обновлении статуса задачи');
    }
  };

  const handleToggleStatus = async () => {
    const newStatus = project.status === 'active' ? 'completed' : 'active';
    try {
      const { updateProject } = await import('./api');
      await updateProject(project.id, { status: newStatus });
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Ошибка при обновлении статуса проекта:', error);
      alert('Ошибка при обновлении статуса проекта');
    }
  };

  const getFinanceCategoryOptionsByType = (type) => [
    { value: '', label: 'Без категории', normalWeight: true },
    ...(financeCategories || [])
      .filter((cat) => cat && cat.type === type)
      .map((cat) => ({ value: cat.name, label: cat.name }))
  ];

  const totalTasks = projectDetails.tasks.length;
  const completedTasks = projectDetails.tasks.filter(t => t.completed).length;
  const completionPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div style={{
      padding: '20px',
      marginTop: '80px',
      backgroundColor: '#ffffff',
      borderRadius: '10px',
      opacity: project.status === 'completed' ? 0.6 : 1,
      filter: project.status === 'completed' ? 'grayscale(80%)' : 'none',
      transition: 'all 0.3s ease'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={onBack}
            style={{
              padding: '6px 10px',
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
            ←
          </button>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ margin: '0 0 4px 0', color: '#212529' }}>{project.name}</h2>
              {project.status && (
                <button
                  onClick={handleToggleStatus}
                  style={{
                    padding: '4px 10px',
                    backgroundColor: project.status === 'active' ? '#d4edda' : '#e8d7e8',
                    color: project.status === 'active' ? '#155724' : '#666',
                    fontSize: '12px',
                    fontWeight: '500',
                    borderRadius: '12px',
                    textTransform: 'capitalize',
                    border: '1px solid transparent',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.opacity = '0.8';
                    e.target.style.transform = 'scale(1.05)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.opacity = '1';
                    e.target.style.transform = 'scale(1)';
                  }}
                  title="Нажмите, чтобы изменить статус проекта"
                >
                  {project.status === 'active' ? 'Активный' : 'Завершенный'}
                </button>
              )}
            </div>
            {project.description && (
              <p style={{ margin: '0', color: '#666', fontSize: '14px' }}>
                {project.description}
              </p>
            )}
          </div>
        </div>
      </div>


      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '16px',
        marginBottom: '24px'
      }}>
        <div style={{
          padding: '16px',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
          border: '1px solid #d6d8db'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#888', fontSize: '13px', marginBottom: '8px' }}>
            
            <span>Доход</span>
          </div>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#888', fontSize: '13px', marginBottom: '8px' }}>
            
            <span>Расходы</span>
          </div>
          <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#8f5494' }}>
            {formatCurrency(project.totalExpense)}
          </div>
        </div>
        <div style={{
          padding: '16px',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
          border: '1px solid #d6d8db'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#888', fontSize: '13px', marginBottom: '8px' }}>
            
            <span>Прибыль</span>
          </div>
          <div style={{
            fontSize: '20px',
            fontWeight: 'bold',
            color: project.profit >= 0 ? '#27ae60' : '#e74c3c'
          }}>
            {formatCurrency(project.profit)}
          </div>
        </div>
        <div style={{
          padding: '16px',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
          border: '1px solid #d6d8db',
          textAlign: 'center'
        }}>
          <div style={{ color: '#888', fontSize: '13px', marginBottom: '8px' }}>Выполнено</div>
          <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#5a2c63', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }}>
            <span>✔️</span>
            {completionPercent}%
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
             Задачи ({projectDetails.tasks.length})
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
             Заметки ({projectDetails.notes.length})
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
             Финансы ({projectDetails.finances.length})
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            style={{
              padding: '12px 0',
              backgroundColor: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'analytics' ? '3px solid #5a2c63' : 'none',
              color: activeTab === 'analytics' ? '#5a2c63' : '#888',
              fontSize: '15px',
              fontWeight: activeTab === 'analytics' ? '600' : '400',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
             Аналитика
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h4 style={{ margin: 0, color: '#212529', fontSize: '16px', fontWeight: '600' }}>Задачи проекта</h4>
                <button
                  ref={addTaskBtnRef}
                  onClick={() => {
                    if (!showTaskForm && addTaskBtnRef.current) {
                      const rect = addTaskBtnRef.current.getBoundingClientRect();
                      const desiredModalWidth = Math.min(640, Math.floor(window.innerWidth * 0.92));
                      let leftPos = Math.max(24, Math.floor(window.innerWidth * 0.12));
                      setTaskModalPos({
                        top: rect.bottom + window.scrollY + 8,
                        left: leftPos
                      });
                    }
                    if (!showTaskForm) {
                      setNewTaskDate(formatDateISO(new Date()));
                    }
                    setShowTaskForm(!showTaskForm);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#5a2c63',
                    fontSize: '14px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  + Добавить задачу
                </button>
              </div>

              {showTaskForm && (
                <div style={{ marginBottom: '12px' }}>
                  <form onSubmit={handleAddTask} style={{
                    padding: '12px 16px',
                    backgroundColor: '#fdfdfe',
                    borderRadius: '8px',
                    border: '1px solid #d6d8db',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    marginBottom: '12px'
                  }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <input
                          autoFocus
                          type="text"
                          value={newTaskTitle}
                          onChange={(e) => setNewTaskTitle(e.target.value)}
                          placeholder="Название задачи"
                          style={{
                            backgroundColor: '#f8f9fa',
                            border: '1px solid #dee2e6',
                            borderRadius: '8px',
                            padding: '10px',
                            fontSize: '14px',
                            color: '#495057',
                            fontFamily: 'Arial, sans-serif',
                            flex: '0.88 0 140px',
                            minWidth: '90px'
                          }}
                        />

                        <input
                          type="date"
                          value={newTaskDate}
                          onChange={(e) => setNewTaskDate(e.target.value)}
                          style={{
                            backgroundColor: '#f8f9fa',
                            border: '1px solid #dee2e6',
                            borderRadius: '8px',
                            padding: '10px',
                            fontSize: '14px',
                            color: '#495057',
                            fontFamily: 'Arial, sans-serif',
                            width: '140px'
                          }}
                        />

                        <input
                          type="time"
                          value={newTaskStartTime}
                          onChange={(e) => setNewTaskStartTime(e.target.value)}
                          style={{
                            backgroundColor: '#f8f9fa',
                            border: '1px solid #dee2e6',
                            borderRadius: '8px',
                            padding: '10px',
                            fontSize: '14px',
                            color: '#495057',
                            fontFamily: 'Arial, sans-serif',
                            width: '90px'
                          }}
                        />

                        <input
                          type="time"
                          value={newTaskEndTime}
                          onChange={(e) => setNewTaskEndTime(e.target.value)}
                          style={{
                            backgroundColor: '#f8f9fa',
                            border: '1px solid #dee2e6',
                            borderRadius: '8px',
                            padding: '10px',
                            fontSize: '14px',
                            color: '#495057',
                            fontFamily: 'Arial, sans-serif',
                            width: '90px'
                          }}
                        />

                        <div style={{ width: '140px', minWidth: '110px' }}>
                          <CustomSelect
                            value={newTaskCategory}
                            onChange={(value) => setNewTaskCategory(value)}
                            placeholder="Категория"
                            options={[
                              { value: '', label: 'Без категории', normalWeight: true },
                              ...(categories || []).map((cat) => ({ value: cat.name, label: cat.name }))
                            ]}
                          />
                        </div>
                      </div>
                      {taskDateError && <p style={{ color: '#d9534f', fontSize: '13px' }}>{taskDateError}</p>}
                      {/* Финансовая информация скрыта в модальном окне добавления задачи внутри Проекта */}
                      <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', width: '100%' }}>
                        <button
                          type="submit"
                          style={{
                            backgroundColor: '#f8f9fa',
                            border: '1px solid #dee2e6',
                            borderRadius: '8px',
                            padding: '10px',
                            fontSize: '14px',
                            color: '#495057',
                            fontFamily: 'Arial, sans-serif',
                            backgroundColor: 'white',
                            color: '#212529',
                            border: '1px solid #ced4da',
                            cursor: 'pointer',
                            fontWeight: '500',
                            transition: 'all 0.2s ease',
                          }}
                          onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                          onMouseLeave={(e) => e.target.style.backgroundColor = 'white'}
                        >
                          Сохранить
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowTaskForm(false);
                            setNewTaskTitle('');
                            setNewTaskDate('');
                            setNewTaskStartTime('');
                            setNewTaskEndTime('');
                            setNewTaskCategory('');
                            setNewTaskFinanceType('');
                            setNewTaskFinanceAmount('');
                            setNewTaskFinanceCategory('');
                            setTaskDateError('');
                          }}
                          style={{
                            backgroundColor: '#f8f9fa',
                            border: '1px solid #dee2e6',
                            borderRadius: '8px',
                            padding: '10px',
                            fontSize: '14px',
                            color: '#495057',
                            fontFamily: 'Arial, sans-serif',
                            backgroundColor: '#d1b8d9',
                            color: '#5a2c63',
                            border: '1px solid #d1b8d9',
                            cursor: 'pointer',
                            fontWeight: '500',
                            transition: 'all 0.2s ease',
                          }}
                          onMouseEnter={(e) => e.target.style.backgroundColor = '#d9c9de'}
                          onMouseLeave={(e) => e.target.style.backgroundColor = '#e6d6ea'}
                        >
                          Отменить
                        </button>
                      </div>
                  </form>
                </div>
              )}

              <div>
                {projectDetails.tasks.length === 0 ? (
                  <div style={{ color: '#888', padding: '20px', textAlign: 'center' }}>
                    Нет задач в этом проекте
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {projectDetails.tasks.map(task => {
                      const taskCategory = categories?.find(cat => cat.name === task.category);
                      const categoryColor = taskCategory ? taskCategory.color : '#ccc';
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
                      const lightenedColor = lightenColor(categoryColor, 120);
                      const taskStyle = task.category
                        ? {
                            borderColor: categoryColor,
                            backgroundColor: lightenedColor,
                          }
                        : {
                            borderColor: '#ccc',
                            backgroundColor: '#fff',
                          };
                      return (
                      <div
                        key={task.id}
                        className={`proj-task-item ${task.completed ? 'done' : ''}`}
                        style={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center', 
                          gap: '12px',
                          padding: '10px',
                          border: '2px solid',
                          borderRadius: '5px',
                          ...taskStyle
                        }}
                      >
                        {editingTaskId === task.id ? (
                          <div style={{ display: 'flex', gap: '10px', flex: 1, alignItems: 'center' }}>
                            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                              <input
                                type="text"
                                value={editTaskData.title || ''}
                                onChange={(e) => setEditTaskData({ ...editTaskData, title: e.target.value })}
                                placeholder="Название задачи"
                                style={{
                                  padding: '8px',
                                  border: '1px solid #ced4da',
                                  borderRadius: '6px',
                                  fontSize: '14px',
                                  width: '440px'
                                }}
                              />
                              <input
                                type="date"
                                value={editTaskData.dueDate || ''}
                                onChange={(e) => setEditTaskData({ ...editTaskData, dueDate: e.target.value })}
                                style={{
                                  padding: '8px',
                                  border: '1px solid #ced4da',
                                  borderRadius: '6px',
                                  fontSize: '14px',
                                  width: '130px'
                                }}
                              />
                              <input
                                type="time"
                                value={editTaskData.startTime || ''}
                                onChange={(e) => setEditTaskData({ ...editTaskData, startTime: e.target.value })}
                                style={{
                                  padding: '8px',
                                  border: '1px solid #ced4da',
                                  borderRadius: '6px',
                                  fontSize: '14px',
                                  width: '90px'
                                }}
                              />
                              <input
                                type="time"
                                value={editTaskData.endTime || ''}
                                onChange={(e) => setEditTaskData({ ...editTaskData, endTime: e.target.value })}
                                style={{
                                  padding: '8px',
                                  border: '1px solid #ced4da',
                                  borderRadius: '6px',
                                  fontSize: '14px',
                                  width: '90px'
                                }}
                              />
                              <div style={{ width: '140px', minWidth: '110px', textDecoration: 'none' }}>
                                <CustomSelect
                                  value={editTaskData.category || ''}
                                  onChange={(value) => setEditTaskData({ ...editTaskData, category: value })}
                                  placeholder="Категория"
                                  options={[
                                    { value: '', label: 'Без категории', normalWeight: true },
                                    ...(categories || []).map((cat) => ({ value: cat.name, label: cat.name }))
                                  ]}
                                />
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '8px', marginLeft: 'auto' }}>
                              <button
                                onClick={handleSaveTaskEdit}
                                style={{
                                  padding: '6px 10px',
                                  backgroundColor: '#fff',
                                  color: '#212529',
                                  border: '1px solid #ced4da',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  fontSize: '13px',
                                  fontWeight: '500'
                                }}
                              >
                                Сохранить
                              </button>
                              <button
                                onClick={() => setEditingTaskId(null)}
                                style={{
                                  padding: '6px 10px',
                                  backgroundColor: '#e6d6ea',
                                  color: '#5a2c63',
                                  border: '1px solid #ced4da',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  fontSize: '13px'
                                }}
                              >
                                Отмена
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, cursor: 'pointer' }}>
                              <input 
                                type="checkbox" 
                                checked={!!task.completed}
                                onChange={() => handleToggleTaskCompletion(task.id, task.completed)}
                              />
                              <span onClick={() => { setEditingTaskId(task.id); setEditTaskData(task); }} style={{ cursor: 'pointer', flex: 1 }}>{task.title}</span>
                            </label>
                            <button
                              onClick={() => handleDeleteTaskFromProject(task.id)}
                              style={{
                                padding: '6px 10px',
                                backgroundColor: '#e6d6ea',
                                color: '#5a2c63',
                                border: '1px solid #d1b8d9',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '13px',
                                fontWeight: '500',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              Удалить
                            </button>
                          </>
                        )}
                      </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
          {activeTab === 'notes' && (
            <div>
              {/* form displayed above cards when needed */}
              {(showNoteForm || showNoteEditForm) && (
                <div style={{ marginBottom: '16px' }}>
                  <form onSubmit={showNoteEditForm ? handleSaveNoteEdit : handleAddNote} style={{
                    padding: '16px',
                    backgroundColor: '#fdfdfe',
                    borderRadius: '8px',
                    border: '1px solid #d6d8db',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}>
                    <input
                      type="text"
                      value={showNoteEditForm ? editNoteData.title || '' : newNoteTitle}
                      onChange={(e) => showNoteEditForm ? setEditNoteData({ ...editNoteData, title: e.target.value }) : setNewNoteTitle(e.target.value)}
                      placeholder="Название заметки"
                      style={{
                        padding: '10px 14px',
                        border: '1px solid #ced4da',
                        borderRadius: '6px',
                        fontSize: '15px',
                        width: '100%',
                        maxWidth: '900px'
                      }}
                    />
                    <ReactQuill
                      value={showNoteEditForm ? editNoteData.text || '' : newNoteText}
                      onChange={showNoteEditForm ? (value) => setEditNoteData({ ...editNoteData, text: value }) : setNewNoteText}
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
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <div style={{ width: '140px', minWidth: '110px' }}>
                        <CustomSelect
                          value={showNoteEditForm ? editNoteData.category || '' : newNoteCategory}
                          onChange={(value) => showNoteEditForm ? setEditNoteData({ ...editNoteData, category: value }) : setNewNoteCategory(value)}
                          placeholder="Категория"
                          options={[
                            { value: '', label: 'Без категории', normalWeight: true },
                            ...(noteCategories || []).map((cat) => ({ value: cat.name, label: cat.name }))
                          ]}
                        />
                      </div>
                      <div style={{ marginLeft: 'auto', display: 'flex', gap: '12px' }}>
                        <button
                          type="submit"
                          style={{
                            padding: '10px 18px',
                            backgroundColor: '#fff',
                            color: '#212529',
                            border: '1px solid #ced4da',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '14px',
                            fontWeight: '500',
                            whiteSpace: 'nowrap',
                            transition: 'background-color 0.2s ease',
                          }}
                          onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                          onMouseLeave={(e) => e.target.style.backgroundColor = '#fff'}
                        >
                          {showNoteEditForm ? 'Сохранить' : 'Добавить'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowNoteForm(false);
                            setShowNoteEditForm(false);
                            setEditNoteData({});
                          }}
                          style={{
                            padding: '8px 12px',
                            backgroundColor: '#e6d6ea',
                            color: '#5a2c63',
                            border: '1px solid #d1b8d9',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '14px'
                          }}
                        >Отмена</button>
                      </div>
                    </div>
                  </form>
                </div>
              )}

              {/* notes grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                gap: '16px'
              }}>
                {projectDetails.notes.map(note => (
                  <div 
                    key={note.id} 
                    onClick={() => { setShowNoteEditForm(true); setEditNoteData(note); }}
                    style={{
                      padding: '16px',
                      backgroundColor: '#fff',
                      borderRadius: '8px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      minHeight: '120px',
                      border: '1px solid #dee2e6',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.15)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    {note.title && (
                      <div style={{ fontWeight: '600', marginBottom: '6px', color: '#212529' }}>{note.title}</div>
                    )}
                    <div style={{
                      flex: 1,
                      marginBottom: '12px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical'
                    }}
                    dangerouslySetInnerHTML={{ __html: note.text }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ color: '#888', fontSize: '12px' }}>
                        {note.category}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNoteFromProject(note.id);
                        }}
                        style={{
                          padding: '8px 12px',
                          backgroundColor: '#e6d6ea',
                          color: '#5a2c63',
                          border: '1px solid #d1b8d9',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '13px',
                          fontWeight: '400'
                        }}
                      >
                        Удалить
                      </button>
                    </div>
                  </div>
                ))}

                {!showNoteForm && (
                  <div
                    onClick={() => setShowNoteForm(true)}
                    style={{
                      padding: '16px',
                      backgroundColor: 'transparent',
                      borderRadius: '8px',
                      border: '2px dashed #ccc',
                      color: '#888',
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      cursor: 'pointer',
                      minHeight: '120px'
                    }}
                  >
                    + Добавить заметку
                  </div>
                )}
              </div>

            </div>
          )}          {activeTab === 'analytics' && (
            <div>
              {(analytics.mostProdDay || analytics.mostExpDay) ? (
                <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', justifyContent: 'center' }}>
                  {analytics.mostProdDay && (
                    <div style={{
                      padding: '16px',
                      backgroundColor: '#f8f9fa',
                      borderRadius: '8px',
                      border: '1px solid #d6d8db',
                      flex: 1
                    }}>
                      <div style={{ color: '#27ae60', fontSize: '13px', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        📈<span>Самый продуктивный день</span>
                      </div>
                      <div style={{ fontSize: '20px', fontWeight: 'bold' }}>
                        {formatDisplayDate(analytics.mostProdDay)}
                      </div>
                      <div style={{ fontSize: '12px', color: '#6b5878', marginTop: '4px' }}>
                        В этот день было завершено больше всего задач
                      </div>
                    </div>
                  )}
                  {analytics.mostExpDay && (
                    <div style={{
                      padding: '16px',
                      backgroundColor: '#f8f9fa',
                      borderRadius: '8px',
                      border: '1px solid #d6d8db',
                      flex: 1
                    }}>
                      <div style={{ color: '#8f5494', fontSize: '13px', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        📉<span>Самый затратный день</span>
                      </div>
                      <div style={{ fontSize: '20px', fontWeight: 'bold' }}>
                        {formatDisplayDate(analytics.mostExpDay)}
                      </div>
                      <div style={{ fontSize: '12px', color: '#6b5878', marginTop: '4px' }}>
                        В этот день были самые крупные расходы
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ color: '#888', fontSize: '14px' }}>Нет данных для аналитики</div>
              )}

              {/* progress bar */}
              <div style={{ color: '#888', fontSize: '13px', marginBottom: '8px' }}>Прогресс выполнения</div>
              <div style={{background:'#f2eef8', borderRadius:'8px', height:'12px', marginBottom:'12px', overflow:'hidden'}}>
                <div style={{background:'#d9c7f2', height:'100%', width:`${completionPercent}%`, borderRadius:'8px'}}></div>
              </div>
              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', color:'#6b5878', fontSize:'13px'}}>
                <div>Выполнено {completedTasks} из {totalTasks} задач</div>
                <div style={{color:'#8b7aa3', fontWeight:'700'}}>{completionPercent}%</div>
              </div>
            </div>
          )}

          {activeTab === 'finances' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h4 style={{ margin: 0, color: '#212529', fontSize: '16px', fontWeight: '600' }}>Финансы проекта</h4>
                <button
                  onClick={() => setShowFinanceForm(!showFinanceForm)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#5a2c63',
                    fontSize: '14px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  + Добавить операцию
                </button>
              </div>

              {showFinanceForm && (
                <form onSubmit={handleAddFinance} style={{
                  padding: '12px 16px',
                  backgroundColor: '#fdfdfe',
                  borderRadius: '8px',
                  border: '1px solid #d6d8db',
                  display: 'flex',
                  gap: '12px',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  marginBottom: '12px'
                }}>
                  <button
                    type="button"
                    onClick={() => {
                      setNewFinanceType(prev => prev === 'income' ? 'expense' : 'income');
                      setNewFinanceCategory('');
                    }}
                    style={{
                      padding: '10px 20px',
                      border: '1px solid #d1b8d9',
                      borderRadius: '20px',
                      fontSize: '14px',
                      backgroundColor: '#f0e6fa',
                      color: '#5a2c63',
                      cursor: 'pointer',
                      minWidth: '140px',
                      transition: 'background-color 0.2s'
                    }}
                    onMouseEnter={(e) => e.target.style.backgroundColor = '#e6d6ea'}
                    onMouseLeave={(e) => e.target.style.backgroundColor = '#f0e6fa'}
                  >
                    {newFinanceType === 'income' ? 'Доход' : 'Расход'}
                  </button>
                  <input
                    type="number"
                    value={newFinanceAmount}
                    onChange={(e) => setNewFinanceAmount(e.target.value)}
                    placeholder="Сумма"
                    style={{ padding: '8px 10px', border: '1px solid #ced4da', borderRadius: '6px', fontSize: '14px', flex: '0 0 80px' }}
                  />
                  <input
                    type="date"
                    value={newFinanceDate || ''}
                    onChange={(e) => setNewFinanceDate(e.target.value)}
                    style={{ padding: '8px 10px', border: '1px solid #ced4da', borderRadius: '6px', fontSize: '14px' }}
                  />
                  <input
                    type="text"
                    value={newFinanceComment}
                    onChange={(e) => setNewFinanceComment(e.target.value)}
                    placeholder="Комментарий"
                    style={{ padding: '8px 10px', border: '1px solid #ced4da', borderRadius: '6px', fontSize: '14px', flex: '0 0 300px' }}
                  />
                  <div style={{ width: '140px', minWidth: '110px' }}>
                    <CustomSelect
                      value={newFinanceCategory}
                      onChange={(value) => setNewFinanceCategory(value)}
                      placeholder="Категория"
                      options={getFinanceCategoryOptionsByType(newFinanceType)}
                    />
                  </div>
                  <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <button
                      type="submit"
                      style={{ padding: '8px 14px', background: 'none', color: '#5a2c63', border: '1px solid #ced4da', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
                    >Добавить</button>
                    <button type="button" onClick={() => setShowFinanceForm(false)} style={{ padding: '6px 10px', backgroundColor: '#e6d6ea', color: '#5a2c63', border: '1px solid #ced4da', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' }}>Отмена</button>
                  </div>
                </form>
              )}

              <div>
                {projectDetails.finances.length === 0 ? (
                  <div style={{ color: '#888', padding: '20px', textAlign: 'center' }}>
                    Нет финансовых операций
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {projectDetails.finances.map(op => (
                      <div key={op.id} style={{ padding: '0' }}>
                        {editingFinanceId === op.id ? (
                          <div style={{ padding: '12px 16px', backgroundColor: '#fdfdfe', borderRadius: '8px', border: '1px solid #d6d8db', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                            <button
                              type="button"
                              onClick={() => setEditFinanceData(prev => ({ ...prev, type: prev.type === 'income' ? 'expense' : 'income', category: '' }))}
                              style={{
                                padding: '8px 16px',
                                border: '1px solid #d1b8d9',
                                borderRadius: '20px',
                                fontSize: '14px',
                                backgroundColor: '#f0e6fa',
                                color: '#5a2c63',
                                cursor: 'pointer',
                                minWidth: '140px',
                                transition: 'background-color 0.2s'
                              }}
                            >
                              {editFinanceData.type === 'income' ? 'Доход' : 'Расход'}
                            </button>
                            <input
                              type="number"
                              value={editFinanceData.amount}
                              onChange={(e) => setEditFinanceData(prev => ({ ...prev, amount: e.target.value }))}
                              placeholder="Сумма"
                              style={{ padding: '8px 10px', border: '1px solid #ced4da', borderRadius: '6px', fontSize: '14px', flex: '0 0 80px' }}
                            />
                            <input
                              type="date"
                              value={editFinanceData.date || ''}
                              onChange={(e) => setEditFinanceData(prev => ({ ...prev, date: e.target.value }))}
                              style={{ padding: '8px 10px', border: '1px solid #ced4da', borderRadius: '6px', fontSize: '14px' }}
                            />
                            <input
                              type="text"
                              value={editFinanceData.comment}
                              onChange={(e) => setEditFinanceData(prev => ({ ...prev, comment: e.target.value }))}
                              placeholder="Комментарий"
                              style={{ padding: '8px 10px', border: '1px solid #ced4da', borderRadius: '6px', fontSize: '14px', flex: '0 0 280px' }}
                            />
                            <div style={{ width: '140px', minWidth: '110px' }}>
                              <CustomSelect
                                value={editFinanceData.category}
                                onChange={(val) => setEditFinanceData(prev => ({ ...prev, category: val }))}
                                placeholder="Категория"
                                options={getFinanceCategoryOptionsByType(editFinanceData.type || 'income')}
                              />
                            </div>
                            <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px', alignItems: 'center' }}>
                              <button onClick={handleSaveFinanceEdit} style={{ padding: '8px 14px', background: 'none', color: '#5a2c63', border: '1px solid #ced4da', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}>Сохранить</button>
                              <button onClick={() => { setEditingFinanceId(null); setEditFinanceData({}); }} style={{ padding: '6px 10px', backgroundColor: '#e6d6ea', color: '#5a2c63', border: '1px solid #ced4da', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' }}>Отмена</button>
                            </div>
                          </div>
                        ) : (
                          <div
                            style={{ padding: '12px 16px', backgroundColor: '#f8f9fa', border: '1px solid #d6d8db', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}
                            onClick={() => handleStartEditFinance(op)}
                          >
                            <div style={{ color: op.type === 'expense' ? '#8f5494' : '#27ae60', fontWeight: 'bold', minWidth: '90px', textAlign: 'left' }}>
                              {op.type === 'expense' ? '-' : '+'}{formatCurrency ? formatCurrency(Math.abs(op.amount)) : Math.abs(op.amount)}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1, overflow: 'hidden' }}>
                              <div style={{ fontSize: '14px', color: '#4a4a4a', fontWeight: 500, whiteSpace: 'nowrap' }}>{op.date}</div>
                              <div style={{ color: '#888', fontWeight: 400, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{op.category || 'Другое'}</div>
                              {op.comment ? (
                                <div style={{ color: '#6c6c6c', fontSize: '14px', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '220px' }}>{op.comment}</div>
                              ) : null}
                            </div>
                            <div style={{ marginLeft: '12px', display: 'flex', gap: '8px' }}>
                              <button onClick={(e) => { e.stopPropagation(); handleDeleteFinance(op.id); }} style={{ padding: '6px 10px', backgroundColor: '#e6d6ea', border: '1px solid #d1b8d9', color: '#5a2c63', borderRadius: '8px', cursor: 'pointer' }}>Удалить</button>
                            </div>
                          </div>
                        )}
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
