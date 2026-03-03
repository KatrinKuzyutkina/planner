import React, { useState, useEffect, useRef } from 'react';
import { getProjectDetails as apiGetProjectDetails, addTaskToProject, addFinanceToProject, addNoteToProject, updateTask, deleteTask, updateNote, deleteNote, updateFinanceOperation, deleteFinanceOperation } from './api';
import ProjectDetailsContent from './components/project/ProjectDetailsContent';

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

      <ProjectDetailsContent
        isLoading={isLoading}
        activeTab={activeTab}
        projectDetails={projectDetails}
        addTaskBtnRef={addTaskBtnRef}
        showTaskForm={showTaskForm}
        setTaskModalPos={setTaskModalPos}
        formatDateISO={formatDateISO}
        setShowTaskForm={setShowTaskForm}
        newTaskTitle={newTaskTitle}
        setNewTaskTitle={setNewTaskTitle}
        newTaskDate={newTaskDate}
        setNewTaskDate={setNewTaskDate}
        newTaskStartTime={newTaskStartTime}
        setNewTaskStartTime={setNewTaskStartTime}
        newTaskEndTime={newTaskEndTime}
        setNewTaskEndTime={setNewTaskEndTime}
        newTaskCategory={newTaskCategory}
        setNewTaskCategory={setNewTaskCategory}
        categories={categories}
        taskDateError={taskDateError}
        handleAddTask={handleAddTask}
        setNewTaskFinanceType={setNewTaskFinanceType}
        setNewTaskFinanceAmount={setNewTaskFinanceAmount}
        setNewTaskFinanceCategory={setNewTaskFinanceCategory}
        setTaskDateError={setTaskDateError}
        editingTaskId={editingTaskId}
        editTaskData={editTaskData}
        setEditTaskData={setEditTaskData}
        handleSaveTaskEdit={handleSaveTaskEdit}
        setEditingTaskId={setEditingTaskId}
        handleToggleTaskCompletion={handleToggleTaskCompletion}
        handleDeleteTaskFromProject={handleDeleteTaskFromProject}
        showNoteForm={showNoteForm}
        showNoteEditForm={showNoteEditForm}
        handleSaveNoteEdit={handleSaveNoteEdit}
        handleAddNote={handleAddNote}
        editNoteData={editNoteData}
        setEditNoteData={setEditNoteData}
        newNoteTitle={newNoteTitle}
        setNewNoteTitle={setNewNoteTitle}
        newNoteText={newNoteText}
        setNewNoteText={setNewNoteText}
        setNewNoteCategory={setNewNoteCategory}
        newNoteCategory={newNoteCategory}
        noteCategories={noteCategories}
        setShowNoteForm={setShowNoteForm}
        setShowNoteEditForm={setShowNoteEditForm}
        handleDeleteNoteFromProject={handleDeleteNoteFromProject}
        analytics={analytics}
        formatDisplayDate={formatDisplayDate}
        completionPercent={completionPercent}
        completedTasks={completedTasks}
        totalTasks={totalTasks}
        showFinanceForm={showFinanceForm}
        setShowFinanceForm={setShowFinanceForm}
        handleAddFinance={handleAddFinance}
        newFinanceType={newFinanceType}
        setNewFinanceType={setNewFinanceType}
        newFinanceCategory={newFinanceCategory}
        setNewFinanceCategory={setNewFinanceCategory}
        newFinanceAmount={newFinanceAmount}
        setNewFinanceAmount={setNewFinanceAmount}
        newFinanceDate={newFinanceDate}
        setNewFinanceDate={setNewFinanceDate}
        newFinanceComment={newFinanceComment}
        setNewFinanceComment={setNewFinanceComment}
        getFinanceCategoryOptionsByType={getFinanceCategoryOptionsByType}
        editingFinanceId={editingFinanceId}
        setEditingFinanceId={setEditingFinanceId}
        editFinanceData={editFinanceData}
        setEditFinanceData={setEditFinanceData}
        handleSaveFinanceEdit={handleSaveFinanceEdit}
        handleStartEditFinance={handleStartEditFinance}
        formatCurrency={formatCurrency}
        handleDeleteFinance={handleDeleteFinance}
      />
    </div>
  );
};

export default ProjectDetails;

