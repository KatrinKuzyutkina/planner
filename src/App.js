import React, { useState, useEffect, useRef } from 'react';
import './style/App.css';
import './style/calendar-overrides.css';
import Sidebar from './Sidebar';
import TaskList from './TaskList';
import Calendar from 'react-calendar';
import { SketchPicker } from 'react-color';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import TaskHistogram from './TaskHistogram';
import ProductivityChartSection from './ProductivityChartSection';
import FinanceSection from './FinanceSection';
import ProjectsSection from './ProjectsSection';
import CustomSelect from './CustomSelect';
import './style/Notes.css';
import './style/Finance.css';

import {
  getTasks, addTask as apiAddTask, updateTask as apiUpdateTask, deleteTask as apiDeleteTask,
  getCategories, addCategory as apiAddCategory, deleteCategory as apiDeleteCategory,
  getNoteCategories, addNoteCategory as apiAddNoteCategory, deleteNoteCategory as apiDeleteNoteCategory,
  getNotes, addNote as apiAddNote, updateNote as apiUpdateNote, deleteNote as apiDeleteNote,
  getSettings, updateSettings,
  login as apiLogin, register as apiRegister, getMe as apiGetMe, logout as apiLogout,
  updateUser as apiUpdateUser, getTelegramLink as apiGetTelegramLink,
  getFinanceCategories as apiGetFinanceCategories,
  addFinanceCategory as apiAddFinanceCategory,
  updateFinanceCategory as apiUpdateFinanceCategory,
  deleteFinanceCategory as apiDeleteFinanceCategory,
  getFinanceOperations as apiGetFinanceOperations,
  addFinanceOperation as apiAddFinanceOperation,
  updateFinanceOperation as apiUpdateFinanceOperation,
  deleteFinanceOperation as apiDeleteFinanceOperation,
  // projects
  getProjects, addProject as apiAddProject, deleteProject as apiDeleteProject,
  getProjectDetails, addTaskToProject, addFinanceToProject, addNoteToProject
} from './api';

function App() {
  const [editCalendarTaskIndex, setEditCalendarTaskIndex] = useState(null);
  const [editCalendarTaskData, setEditCalendarTaskData] = useState({});

  const [isFormVisible, setIsFormVisible] = useState(false);
  const [isDueDateTouched, setIsDueDateTouched] = useState(false);

  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);
  const [notesProjectMap, setNotesProjectMap] = useState({}); // noteId -> projectId mapping
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [newTask, setNewTask] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [newStartTime, setNewStartTime] = useState('');
  const [newEndTime, setNewEndTime] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newFinanceType, setNewFinanceType] = useState('');
  const [newFinanceAmount, setNewFinanceAmount] = useState('');
  const [newFinanceCategory, setNewFinanceCategory] = useState('');
  const [categories, setCategories] = useState([]);
  const [financeCategories, setFinanceCategories] = useState([]);
  const [noteCategories, setNoteCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(() => localStorage.getItem('selectedCategory') || 'all');
  const [selectedNoteCategory, setSelectedNoteCategory] = useState(() => {
    const val = localStorage.getItem('selectedNoteCategory');
    if (val === null || val === '' || val === 'null') return null;
    return val;
  });
  const [appBackgroundColor, setAppBackgroundColor] = useState('#ffffff');
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [tempBgColor, setTempBgColor] = useState(appBackgroundColor);
  const [tempProdColor, setTempProdColor] = useState('#4caf50');
  const [showSettings, setShowSettings] = useState(false);
  const [operations, setOperations] = useState([]);
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [showTelegramModal, setShowTelegramModal] = useState(false);
  const [telegramCode, setTelegramCode] = useState('');
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedDateTasks, setSelectedDateTasks] = useState([]);

  const formatDateISO = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const todayFormatted = formatDateISO(today);
  const tomorrowFormatted = formatDateISO(tomorrow);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const [editIndex, setEditIndex] = useState(null); 
  const [editData, setEditData] = useState({});  
  const [filterStatus, setFilterStatus] = useState('all'); 
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const filterDropdownRef = useRef(null);

  const openEditDialog = (index, task) => {
    setEditIndex(index);
    setEditData({
      id: task.id, 
      title: task.title,
      dueDate: task.dueDate,
      startTime: task.startTime,
      endTime: task.endTime,
    });
  };

  const fetchAllData = async () => {
    try {
      const [tasksData, categoriesData, noteCategoriesData, notesData, settingsData, financeCatsData, financeOpsData, projectsData] = await Promise.all([
        getTasks(),
        getCategories(),
        getNoteCategories(),
        getNotes(),
        getSettings(),
        apiGetFinanceCategories(),
        apiGetFinanceOperations(),
        getProjects()
      ]);
      setTasks(tasksData);
      setCategories(categoriesData);
      setNoteCategories(noteCategoriesData);
      // apply saved project associations
      const adjustedNotes = (notesData || []).map(n => ({
        ...n,
        projectId: notesProjectMap[n.id] || n.projectId || n.project_id || (n.project && (n.project.id || n.project.projectId || n.project.project_id))
      }));
      setNotes(adjustedNotes);
      setFinanceCategories(financeCatsData);
      setProjects(projectsData || []);
      setOperations((financeOpsData || []).map(o => ({ ...o, amount: (o && o.type === 'expense') ? -Math.abs(Number(o.amount)) : Math.abs(Number(o.amount)) })));
      // Важно: если у пользователя нет сохранённого цвета, сбрасываем в белый по умолчанию
      setAppBackgroundColor(settingsData.backgroundColor || '#ffffff');
      setTempBgColor(settingsData.backgroundColor || '#ffffff');
      setTempProdColor(settingsData.productivityBarColor || '#4caf50');
    } catch (error) {
      console.error('Ошибка при загрузке данных:', error);
    }
  };

  useEffect(() => {
    // Сброс выбора при старте
    setSelectedCategory('all');
    setSelectedNoteCategory(null);
    setSelectedProjectId(null);
    localStorage.setItem('selectedCategory', 'all');
    localStorage.setItem('selectedNoteCategory', 'null');

    // Проверяем, авторизован ли пользователь по токену
    (async () => {
      try {
        const me = await apiGetMe();
        setCurrentUser(me);
        await fetchAllData();
      } catch (_) {
        setCurrentUser(null);
      }
    })();
  }, []);

  const handleAuthSubmit = async (e) => {
    if (e) e.preventDefault();
    setAuthError('');
    try {
      if (authMode === 'register' && (!authPassword || authPassword.length < 8)) {
        setAuthError('Пароль должен быть не менее 8 символов');
        return;
      }
      if (authMode === 'login') {
        const { user } = await apiLogin(authUsername, authPassword);
        setCurrentUser(user);
      } else {
        const { user } = await apiRegister(authUsername, authPassword);
        setCurrentUser(user);
      }
      // Сбрасываем фон перед загрузкой настроек нового пользователя,
      // чтобы не отображался цвет предыдущего аккаунта
      setAppBackgroundColor('#ffffff');
      setAuthUsername('');
      setAuthPassword('');
      await fetchAllData();
    } catch (err) {
      setAuthError(err?.message || ('Не удалось выполнить ' + (authMode === 'login' ? 'вход' : 'регистрацию')));
    }
  };

  const handleLogout = async () => {
    apiLogout();
    setCurrentUser(null);
    setTasks([]);
    setNotes([]);
    setProjects([]);
    setSelectedProjectId(null);
    // Сбрасываем фон в белый для следующего входа
    setAppBackgroundColor('#ffffff');
  };

  useEffect(() => {
    const formattedDate = formatDateISO(calendarDate);
    const tasksForDate = getTasksByDate()[formattedDate] || [];
    setSelectedDateTasks(tasksForDate);
  }, [tasks, calendarDate, selectedCategory]);

  const addTask = async () => {
    if (newTask.trim() === '' || newDueDate === '') {
      return 'empty';
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selectedDate = new Date(newDueDate);
    selectedDate.setHours(0, 0, 0, 0);
    if (selectedDate < today) {
      return 'past_date';
    }
    if (newStartTime && newEndTime && newStartTime > newEndTime) {
      return 'time_order';
    }
    try {
      let categoryForTask = '';
      if (selectedCategory === 'no-category') {
        categoryForTask = '';
      } else if (newCategory !== '') {
        categoryForTask = newCategory;
      } else if (selectedCategory !== 'all') {
        categoryForTask = selectedCategory;
      }

      let startTimeToSave = newStartTime === '00:00' ? '' : newStartTime;
      let endTimeToSave = newEndTime === '00:00' ? '' : newEndTime;
      await apiAddTask({
        title: newTask,
        dueDate: newDueDate,
        startTime: startTimeToSave,
        endTime: endTimeToSave,
        category: categoryForTask,
        financeType: newFinanceType,
        financeAmount: newFinanceAmount ? parseFloat(newFinanceAmount) : null,
        financeCategory: newFinanceCategory
      });
      await fetchAllData();
      setNewTask('');
      setNewDueDate('');
      setNewStartTime('');
      setNewEndTime('');
      setNewCategory('');
      setNewFinanceType('');
      setNewFinanceAmount('');
      setNewFinanceCategory('');
      return true;
    } catch (error) {
      alert('Ошибка при добавлении задачи.');
      return false;
    }
  };

  const deleteTask = async (id) => {
    try {
      const res = await apiDeleteTask(id);
      await fetchAllData();
      setTasks(prev => prev.filter(task => task.id !== id));
    } catch (error) {
      console.error('Ошибка при удалении задачи:', error);
      alert('Ошибка при удалении задачи.');
    }
  };

  const addCategory = async (category) => {
    try {
      await apiAddCategory(category);
      await fetchAllData();
    } catch (error) {
      alert('Ошибка при добавлении категории.');
    }
  };

  // проекты
  const addProject = async (project) => {
    try {
      const newProj = await apiAddProject(project);
      await fetchAllData();
      return newProj;
    } catch (error) {
      console.error('Ошибка при создании проекта:', error);
      alert('Ошибка при создании проекта');
      throw error;
    }
  };

  const deleteProject = async (id) => {
    try {
      await apiDeleteProject(id);
      await fetchAllData();
      setSelectedProjectId(prev => (prev === id ? null : prev));
    } catch (error) {
      console.error('Ошибка при удалении проекта:', error);
      alert('Ошибка при удалении проекта.');
    }
  };

  const addFinanceCategory = async (category) => {
    try {
      const newCat = await apiAddFinanceCategory({ name: category.name, color: category.color, type: category.type || 'expense' });
      setFinanceCategories(prev => [...prev, newCat]);
    } catch (error) {
      console.error('Ошибка при добавлении категории финансов:', error);
      alert('Ошибка при добавлении категории финансов.');
    }
  };

  const updateFinanceCategory = async (cat) => {
    try {
      await apiUpdateFinanceCategory(cat.id, { name: cat.name, color: cat.color, type: cat.type });
      setFinanceCategories(prev => prev.map(c => c.id === cat.id ? { ...c, ...cat } : c));
    } catch (error) {
      console.error('Ошибка при обновлении категории финансов:', error);
      alert('Ошибка при обновлении категории финансов.');
    }
  };

  const deleteFinanceCategory = async (id) => {
    try {
      await apiDeleteFinanceCategory(id);
      setFinanceCategories(prev => prev.filter(c => c.id !== id));
    } catch (error) {
      console.error('Ошибка при удалении категории финансов:', error);
      alert('Ошибка при удалении категории финансов.');
    }
  };

  const updateOperation = async (op) => {
    try {
      await apiUpdateFinanceOperation(op.id, { 
        amount: Math.abs(op.amount), 
        type: op.amount > 0 ? 'income' : 'expense', 
        date: op.date, 
        comment: op.comment,
        category: op.category
      });
      setOperations(prev => prev.map(o => o.id === op.id ? { ...o, ...op, amount: (op && op.type === 'expense') ? -Math.abs(Number(op.amount)) : Math.abs(Number(op.amount)) } : o));
    } catch (error) {
      console.error('Ошибка при обновлении операции:', error);
      alert('Ошибка при обновлении операции.');
    }
  };

  const deleteOperation = async (id) => {
    try {
      await apiDeleteFinanceOperation(id);
      setOperations(prev => prev.filter(o => o.id !== id));
    } catch (error) {
      console.error('Ошибка при удалении операции:', error);
      alert('Ошибка при удалении операции.');
    }
  };

  const deleteCategory = async (id) => {
    try {
      const deletedCat = categories.find(cat => cat.id === id || cat.name === id);
      
      if (deletedCat && selectedCategory === deletedCat.name) {
        setSelectedCategory('all');
        setSelectedNoteCategory(null);
      }
      await apiDeleteCategory(id);
      await fetchAllData();
    } catch (error) {
      alert('Ошибка при удалении категории.');
    }
  };

  const addNoteCategory = async (category) => {
    try {
      await apiAddNoteCategory(category);
      await fetchAllData();
    } catch (error) {
      alert('Ошибка при добавлении категории заметок.');
    }
  };

  const handleDeleteNoteCategory = async (id) => {
    await apiDeleteNoteCategory(id);
    if (selectedNoteCategory && noteCategories.find(cat => cat.id === id && cat.name === selectedNoteCategory)) {
      setSelectedNoteCategory('all');
    }
    await fetchAllData();
  };

  const deleteNote = async (id) => {
    try {
      await apiDeleteNote(id);
      await fetchAllData();
    } catch (error) {
      alert('Ошибка при удалении заметки.');
    }
  };
  const editNote = async (id, newTitle, newText, category) => {
    try {
      await apiUpdateNote(id, { title: newTitle, text: newText, category }); 
      await fetchAllData(); 
    } catch (error) {
      alert('Ошибка при редактировании заметки.');
    }
  };

  const editTask = async (taskId, updatedTask) => {
    try {
      const formattedTask = {
        ...updatedTask,
        dueDate: formatDateISO(new Date(updatedTask.dueDate)),
        startTime: updatedTask.startTime || null,
        endTime: updatedTask.endTime || null,
      };
      
      await apiUpdateTask(taskId, formattedTask);
      await fetchAllData();
    } catch (error) {
      alert('Ошибка при редактировании задачи.');
    }
  };

  const saveBgColor = async () => {
    try {
      const settings = await getSettings();
      await updateSettings({
        backgroundColor: tempBgColor,
        productivityBarColor: settings.productivityBarColor
      });
      setAppBackgroundColor(tempBgColor);
      setShowBgPicker(false);
    } catch (error) {
      alert('Ошибка при сохранении цвета фона.');
    }
  };

  const saveSettings = async () => {
    try {
      // Update username/password via API
      const payload = {};
      if (editUsername && editUsername !== currentUser?.username) payload.username = editUsername;
      if (editPassword) payload.password = editPassword;
      if (Object.keys(payload).length > 0) {
        await apiUpdateUser(payload);
        const me = await apiGetMe();
        setCurrentUser(me);
      }
      setEditPassword('');
      setShowSettings(false);
    } catch (error) {
      alert(error?.message || 'Ошибка при сохранении настроек.');
    }
  };

  const connectTelegram = async () => {
    // Генерируем 6-значный код
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setTelegramCode(code);
    setShowTelegramModal(true);
  };


  const addNote = async (noteTitle, noteText, category) => {
    try {
      await apiAddNote({ title: noteTitle, text: noteText, category });
      await fetchAllData();
    } catch (error) {
      alert('Ошибка при добавлении заметки.');
    }
  };

  // called when a note is created inside a project
  const noteAddedToProject = (note, projectId) => {
    const n = { ...note, projectId };
    setNotes(prev => [...prev, n]);
    setNotesProjectMap(prev => ({ ...prev, [note.id]: projectId }));
  };

  const filteredTasks =
    selectedCategory === 'all'
      ? tasks
      : selectedCategory === 'no-category'
      ? tasks.filter((task) => !task.category)
      : selectedCategory === 'today'
      ? tasks.filter((task) => task.dueDate === todayFormatted)
      : selectedCategory === 'tomorrow'
      ? tasks.filter((task) => task.dueDate === tomorrowFormatted)
      : tasks.filter((task) => task.category === selectedCategory && task.category);

    const getTasksByDate = () => {
      const tasksByDate = {};
      
      tasks.forEach((task) => {
        const formattedDueDate = formatDateToYMD(new Date(task.dueDate));
        if (!tasksByDate[formattedDueDate]) {
          tasksByDate[formattedDueDate] = [];
        }
        tasksByDate[formattedDueDate].push(task);
      });

      return tasksByDate;
    };

  function formatDateToYMD(date) {
    if (!date) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  const openEditCalendarDialog = (index, task) => {
    setEditCalendarTaskIndex(index);
    setEditCalendarTaskData({
      title: task.title,
      dueDate: task.dueDate,
      startTime: task.startTime,
      endTime: task.endTime,
    });
  };
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 900);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 900);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleClickOutsideFilter = (e) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(e.target)) {
        setIsFilterDropdownOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutsideFilter);
    return () => document.removeEventListener('click', handleClickOutsideFilter);
  }, []);

  const handleCalendarDateChange = (date) => {
    setCalendarDate(date);
    const formattedDate = formatDateISO(date);
    const tasksForDate = getTasksByDate()[formattedDate] || [];
    setSelectedDateTasks(tasksForDate);
    setNewDueDate(formattedDate);
  };

  const getFilteredTasks = () => {
    if (filterStatus === 'completed') return tasks.filter(t => t.completed);
    if (filterStatus === 'incomplete') return tasks.filter(t => !t.completed);
    return tasks;
  };

  const tasksForHistogram = tasks.filter(task => task.dueDate && task.startTime && task.endTime);

  const navigateToTask = (identifier) => {
    if (!identifier) return;
    let found = null;
    if (typeof identifier === 'number' || (/^\d+$/.test(String(identifier)))) {
      const idNum = Number(identifier);
      found = tasks.find(t => Number(t.id) === idNum);
    }
    if (!found && typeof identifier === 'string') {
      const m = identifier.match(/#(\d+)/);
      if (m) {
        const idNum = Number(m[1]);
        found = tasks.find(t => Number(t.id) === idNum);
      }
    }
    if (!found && typeof identifier === 'string') {
      found = tasks.find(t => t.title && identifier.includes(t.title));
      if (!found) found = tasks.find(t => t.title && t.title.includes(identifier));
    }
    if (found) {
      setSelectedNoteCategory(null);
      setSelectedCategory(found.category || 'all');
      try { setCalendarDate(new Date(found.dueDate)); } catch (e) {}
      setTimeout(() => {
        const el = document.getElementById(`task-${found.id}`);
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 350);
    }
  };

  const navigateToProject = (id) => {
    if (!id) return;
    // switch to projects view and show selected project
    setSelectedNoteCategory(null);
    setSelectedCategory('projects');
    setSelectedProjectId(id);
  };

  if (!currentUser) {
    return (
      <div className="App" style={{ backgroundColor: '#ffffff', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <form onSubmit={handleAuthSubmit} style={{ background: '#fff', padding: 24, borderRadius: 12, boxShadow: '0 6px 24px rgba(0,0,0,0.08)', width: 360 }}>
          <h2 style={{ marginTop: 0, marginBottom: 16 }}>{authMode === 'login' ? 'Вход' : 'Регистрация'}</h2>
          <input
            type="text"
            placeholder="Логин"
            value={authUsername}
            onChange={(e) => setAuthUsername(e.target.value)}
            style={{ width: '100%', padding: 10, marginBottom: 10, borderRadius: 8, border: '1px solid #ccc' }}
          />
          <input
            type="password"
            placeholder="Пароль"
            value={authPassword}
            onChange={(e) => setAuthPassword(e.target.value)}
            style={{ width: '100%', padding: 10, marginBottom: 10, borderRadius: 8, border: '1px solid #ccc' }}
          />
          {authError && <div style={{ color: '#c00', marginBottom: 10 }}>{authError}</div>}
          <button type="submit" style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #aaa', background: '#c7c3dc', fontWeight: 'bold' }}>
            {authMode === 'login' ? 'Войти' : 'Зарегистрироваться'}
          </button>
          <div style={{ marginTop: 12, textAlign: 'center' }}>
            <button type="button" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')} style={{ background: 'transparent', border: 'none', color: '#5a2c63', cursor: 'pointer' }}>
              {authMode === 'login' ? 'Нет аккаунта? Регистрация' : 'Уже есть аккаунт? Войти'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="App" style={{ backgroundColor: showBgPicker ? tempBgColor : appBackgroundColor }}>
      <div className="container">
        <div style={{ position: 'absolute', top: 20, right: 20, display: 'flex', gap: 8, zIndex: 2002 }}>
          <button onClick={() => { setEditUsername(currentUser?.username || ''); setEditPassword(''); setShowSettings(true); }} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ccc', background: '#e6d6ea', color: '#5a2c63', cursor: 'pointer' }} title="Настройки">👤 {currentUser?.username}</button>
          <button onClick={handleLogout} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ccc', background: '#e6d6ea', color: '#5a2c63', cursor: 'pointer' }}>Выйти</button>
        </div>

        <div style={{ position: 'absolute', top: 60, right: 20, zIndex: 2001 }}>
          <button className="bg-color-picker" onClick={() => setShowBgPicker(!showBgPicker)} style={{ minWidth: 'auto', padding: '6px 32px', background: '#e6d6ea', color: '#5a2c63' }}>
            Изменить фон
          </button>
        </div>

        {showSettings && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3000 }}>
            <div style={{ width: 420, maxWidth: '90%', background: '#fff', borderRadius: 10, padding: 18, boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
              <h3 style={{ marginTop: 0 }}>Настройки</h3>
              <div style={{ marginBottom: 8 }}>Текущий пользователь: <strong>{currentUser?.username}</strong></div>
              <div style={{ marginBottom: 10, marginTop: 28 }}>
                <label style={{ display: 'block', marginBottom: 6 }}>Никнейм</label>
                <input value={editUsername} onChange={(e) => setEditUsername(e.target.value)} placeholder="Новый никнейм" style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #ccc' }} />
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', marginBottom: 6 }}>Новый пароль</label>
                <input value={editPassword} onChange={(e) => setEditPassword(e.target.value)} type="password" placeholder="Оставьте пустым, если не менять" style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #ccc' }} />
              </div>
              <div style={{ marginBottom: 14 }}>
                <button onClick={connectTelegram} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: 'none', background: '#846eaf', color: '#fff', cursor: 'pointer', fontWeight: '500' }}>Подключиться к Telegram</button>
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button onClick={() => setShowSettings(false)} style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #ccc', background: '#f5f5f5', cursor: 'pointer' }}>Отменить</button>
                <button onClick={saveSettings} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#c7c3dc', color: '#5a2c63', cursor: 'pointer', fontWeight: '500' }}>Сохранить</button>
              </div>
            </div>
          </div>
        )}

        {showTelegramModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3001 }}>
            <div style={{ width: 420, maxWidth: '90%', background: '#fff', borderRadius: 10, padding: 24, boxShadow: '0 10px 30px rgba(0,0,0,0.2)', textAlign: 'center' }}>
              <h3 style={{ marginTop: 0, marginBottom: 20 }}>Подключение к Telegram</h3>
              <div style={{ marginBottom: 20 }}>
                <p style={{ fontSize: 14, color: '#666', marginBottom: 8 }}>Ваш код подключения:</p>
                <div style={{ fontSize: 48, fontWeight: 'bold', color: '#5a2c63', fontFamily: 'monospace', letterSpacing: 8, marginBottom: 20 }}>
                  {telegramCode}
                </div>
              </div>
              <div style={{ marginBottom: 20, padding: 12, background: '#f5f5f5', borderRadius: 8 }}>
                <p style={{ fontSize: 12, color: '#999', marginTop: 0 }}>Перейдите по ссылке и введите код:</p>
                <a href="https://t.me/FlowTasker_bot" target="_blank" rel="noopener noreferrer" style={{ fontSize: 16, color: '#0088cc', textDecoration: 'none', fontWeight: '500' }}>
                  https://t.me/FlowTasker_bot
                </a>
              </div>
              <button onClick={() => setShowTelegramModal(false)} style={{ width: '100%', padding: '12px', borderRadius: 8, border: 'none', background: '#c7c3dc', color: '#5a2c63', cursor: 'pointer', fontWeight: '500', fontSize: 16 }}>
                Готово
              </button>
            </div>
          </div>
        )}
        {/* Отступ сверху, чтобы избежать наложения элементов */}
        <div style={{ height: 60 }} />
        <button
          className="hamburger-menu"
          onClick={toggleSidebar}
          aria-label="Открыть меню"
          style={{
            display: typeof window !== 'undefined' && window.innerWidth <= 900 ? 'block' : 'none',
            position: 'absolute',
            top: 20,
            left: 10,
            background: 'transparent',
            border: 'none',
            zIndex: 2001,
            width: 40,
            height: 40,
            cursor: 'pointer',
          }}
        >
          <span style={{ display: 'block', width: 30, height: 4, background: '#333', margin: '6px 0', borderRadius: 2 }}></span>
          <span style={{ display: 'block', width: 30, height: 4, background: '#333', margin: '6px 0', borderRadius: 2 }}></span>
          <span style={{ display: 'block', width: 30, height: 4, background: '#333', margin: '6px 0', borderRadius: 2 }}></span>
        </button>
        <div className={`sidebar-responsive${isSidebarOpen ? ' open' : ''}`}>
          <Sidebar
            categories={categories}
            selectedCategory={selectedCategory}
            selectedNoteCategory={selectedNoteCategory}
            onCategoryClick={(cat) => {
              setSelectedCategory(cat);
              setSelectedNoteCategory(null);
              if (cat !== 'projects') {
                setSelectedProjectId(null);
              }
              setIsSidebarOpen(false);
            }}
            onAddCategory={addCategory}
            onDeleteCategory={deleteCategory}
            noteCategories={noteCategories}
            onNoteCategoryClick={(cat) => {
              setSelectedNoteCategory(cat);
              setSelectedCategory(null);
              setIsSidebarOpen(false);
            }}
            onAddNoteCategory={addNoteCategory}
            onDeleteNoteCategory={handleDeleteNoteCategory}
          />
        </div>
        
        <div className="content">
          {showBgPicker && (
            <div className="color-picker-right">
              <SketchPicker color={tempBgColor} onChangeComplete={(color) => setTempBgColor(color.hex)} />
              <div className="picker-buttons">
                <button className="save-button" onClick={saveBgColor}>Сохранить</button>
                <button className="cancel-button" onClick={() => {
                  setTempBgColor(appBackgroundColor);
                  setShowBgPicker(false);
                }}>Отмена</button>
              </div>
            </div>
          )}
          {/* --- Диаграмма продуктивности --- */}
          {selectedCategory === 'productivity' && (
            <ProductivityChartSection tasks={tasks} />
          )}

          {/* --- Финансы --- */}
          {selectedCategory === 'finances' && (
            <FinanceSection
              tasks={tasks}
              financeCategories={financeCategories}
              onNavigateToTask={navigateToTask}
              onNavigateToProject={navigateToProject}
              onAddFinanceCategory={addFinanceCategory}
              operations={operations}
              onAddOperation={async (op) => {
                  try {
                    const newOp = await apiAddFinanceOperation({
                      amount: Math.abs(op.amount),
                      type: op.amount > 0 ? 'income' : 'expense',
                      date: op.date,
                      comment: op.comment || '',
                      category: op.category || 'Другое'
                    });
                    setOperations(prev => [...prev, { ...newOp, id: newOp.id, amount: (newOp && newOp.type === 'expense') ? -Math.abs(Number(newOp.amount)) : Math.abs(Number(newOp.amount)) }]);
                  } catch (error) {
                    console.error('Ошибка при добавлении операции:', error);
                    alert('Ошибка при добавлении операции.');
                  }
                }}
              onUpdateFinanceCategory={updateFinanceCategory}
              onDeleteFinanceCategory={deleteFinanceCategory}
              onUpdateOperation={updateOperation}
              onDeleteOperation={deleteOperation}
            />
          )}

          {/* --- Проекты --- */}
          {selectedCategory === 'projects' && (
            <ProjectsSection
              projects={projects}
              onCreateProject={addProject}
              onDeleteProject={deleteProject}
              onSelectProject={(id) => setSelectedProjectId(id)}
              selectedProjectId={selectedProjectId}
              categories={categories}
              financeCategories={financeCategories}
              noteCategories={noteCategories}
              onProjectsUpdate={fetchAllData}
            />
          )}

          {/* --- Если выбраны задачи --- */}
          {selectedNoteCategory === null && selectedCategory !== 'productivity' && selectedCategory !== 'finances' && selectedCategory !== 'projects' && (
            <>
              <TaskForm
                newTask={newTask}
                newDueDate={newDueDate}
                newStartTime={newStartTime}
                newEndTime={newEndTime}
                newCategory={newCategory}
                newFinanceType={newFinanceType}
                newFinanceAmount={newFinanceAmount}
                newFinanceCategory={newFinanceCategory}
                categories={categories}
                financeCategories={financeCategories}
                onAddTask={addTask}
                onChangeTask={(e) => setNewTask(e.target.value)}
                onChangeDueDate={(e) => {
                  setNewDueDate(e.target.value);
                  setIsDueDateTouched(true);
                }}
                onChangeStartTime={(e) => setNewStartTime(e.target.value)}
                onChangeEndTime={(e) => setNewEndTime(e.target.value)}
                onChangeCategory={(e) => setNewCategory(e.target.value)}
                onChangeFinanceType={(e) => setNewFinanceType(e.target.value)}
                onChangeFinanceAmount={(e) => setNewFinanceAmount(e.target.value)}
                onChangeFinanceCategory={(e) => setNewFinanceCategory(e.target.value)}
                selectedCategory={selectedCategory}
                calendarDate={calendarDate}
                formatDateISO={formatDateISO}
                isDueDateTouched={isDueDateTouched}
                setIsDueDateTouched={setIsDueDateTouched}
                isFormVisible={isFormVisible}
                setIsFormVisible={setIsFormVisible}
              />
              <div style={{ display: 'flex', gap: '20px', marginTop: '20px', flexWrap: 'wrap' }} className="calendar-histogram-row">
                <div className="calendar-container" style={{ flex: 1 }}>
                  <Calendar
                    value={calendarDate}
                    onChange={handleCalendarDateChange}
                    tileClassName={({ date, view }) => {
                      if (view === 'month' && date.getMonth() !== calendarDate.getMonth()) {
                        return 'neighboringMonth';
                      }
                      return null;
                    }}
                    tileContent={({ date }) => {
                      const dateStr = formatDateISO(date);
                      const dayTasks = filteredTasks.filter(task => formatDateISO(new Date(task.dueDate)) === dateStr);
                      return dayTasks.length > 0 ? (
                        <div className="calendar-task-count" style={formatDateISO(date) === formatDateISO(calendarDate) ? { color: '#fff' } : {}}>
                          +{dayTasks.length}
                        </div>
                      ) : null;
                    }}
                  />
                </div>
                <div className="histogram-container" style={{ flex: 1 }}>
                  <h4 style={{ margin: '0', color: '#5a2c63', fontSize: '16px', fontWeight: '600', textAlign: 'center' }}>Расписание на день</h4>
                  <TaskHistogram
                    tasks={
                      selectedCategory === 'all'
                        ? tasks.filter(task => formatDateISO(new Date(task.dueDate)) === formatDateISO(calendarDate))
                        : filteredTasks.filter(task => formatDateISO(new Date(task.dueDate)) === formatDateISO(calendarDate))
                    }
                    categories={categories}
                  />
                </div>
              </div>
              <div className="selected-date-tasks" style={{ marginTop: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                  <h4 style={{ margin: 0 }}>Задачи на {formatDateISO(calendarDate)}</h4>
                  <div className="note-category-select-wrapper" style={{ width: '220px' }} ref={filterDropdownRef}>
                    <div className="custom-select-container" style={{ width: '100%' }}>
                      <button
                        type="button"
                        className="custom-select-button"
                        onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
                        aria-haspopup="listbox"
                        aria-expanded={isFilterDropdownOpen}
                        style={{ justifyContent: 'space-between' }}
                      >
                        <span>{filterStatus === 'all' ? 'Все задачи' : filterStatus === 'completed' ? 'Только выполненные' : 'Только невыполненные'}</span>
                        <svg className={`custom-select-arrow ${isFilterDropdownOpen ? 'open' : ''}`} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                      </button>
                      {isFilterDropdownOpen && (
                        <div className="custom-select-dropdown" role="listbox">
                          <button type="button" className="custom-select-option" onClick={() => { setFilterStatus('all'); setIsFilterDropdownOpen(false); }}>Все задачи</button>
                          <button type="button" className="custom-select-option" onClick={() => { setFilterStatus('completed'); setIsFilterDropdownOpen(false); }}>Только выполненные</button>
                          <button type="button" className="custom-select-option" onClick={() => { setFilterStatus('incomplete'); setIsFilterDropdownOpen(false); }}>Только невыполненные</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {(() => {
                  const allTasksForDate = tasks.filter(task => formatDateISO(new Date(task.dueDate)) === formatDateISO(calendarDate));
                  const categoryTasksForDate = filteredTasks.filter(task => formatDateISO(new Date(task.dueDate)) === formatDateISO(calendarDate));
                  if (allTasksForDate.length === 0) {
                    return <div style={{color: '#888', marginTop: 8}}>Нет задач на выбранную дату</div>;
                  }
                  if (categoryTasksForDate.length === 0) {
                    return <div style={{color: '#888', marginTop: 8}}>Нет задач из этой категории на выбранную дату</div>;
                  }
                  return (
                    <TaskList
                      tasks={
                        getFilteredTasks()
                          .filter((task) => formatDateToYMD(new Date(task.dueDate)) === formatDateToYMD(calendarDate))
                          .filter((task) =>
                            selectedCategory === 'all'
                              ? true
                              : selectedCategory === 'no-category'
                              ? !task.category
                              : task.category === selectedCategory
                          )
                      }
                      categories={categories}
                      financeCategories={financeCategories}
                      selectedCategory={selectedCategory}
                      onEditTask={editTask}
                      onDeleteTask={deleteTask}
                      projects={projects}
                      onOpenProject={(id) => { setSelectedProjectId(id); setSelectedCategory('projects'); }}
                      filterStatus={filterStatus}
                    />
                  );
                })()}

              </div>
              
            </>
          )}
          {selectedNoteCategory !== null && (
            <>
              <NotesForm
                onAddNote={addNote}
                noteCategories={noteCategories}
                selectedNoteCategory={selectedNoteCategory}
                onNoteCategoryChange={setSelectedNoteCategory}
              />
              <NotesList
                notes={(selectedNoteCategory === 'all'
                  ? notes
                  : selectedNoteCategory === 'no-category'
                    ? notes.filter(note => !note.category)
                    : notes.filter(note => note.category === selectedNoteCategory))
                  .map((note) => {
                    const projectIdRaw =
                      note.projectId ??
                      note.project_id ??
                      (note.project && (note.project.id || note.project.projectId || note.project.project_id)) ??
                      notesProjectMap[note.id] ??
                      null;
                    const projectId = projectIdRaw == null ? null : Number(projectIdRaw);
                    const linkedProject = Number.isFinite(projectId)
                      ? (projects || []).find((p) => Number(p.id) === projectId)
                      : null;
                    const projectName =
                      note.projectName ||
                      note.project_name ||
                      (note.project && (note.project.name || note.project.title)) ||
                      (linkedProject && (linkedProject.name || linkedProject.title)) ||
                      null;
                    return {
                      ...note,
                      projectId: Number.isFinite(projectId) ? projectId : null,
                      projectName
                    };
                  })}
                onEditNote={editNote}
                onDeleteNote={deleteNote}
                noteCategories={noteCategories}
                selectedNoteCategory={selectedNoteCategory}
                projects={projects}
                onOpenProject={navigateToProject}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const TaskForm = ({
  newTask,
  newDueDate,
  newStartTime,
  newEndTime,
  newCategory,
  newFinanceType,
  newFinanceAmount,
  newFinanceCategory,
  categories,
  financeCategories,
  onAddTask,
  onChangeTask,
  onChangeDueDate,
  onChangeStartTime,
  onChangeEndTime,
  onChangeCategory,
  onChangeFinanceType,
  onChangeFinanceAmount,
  onChangeFinanceCategory,
  selectedCategory,
  calendarDate,
  formatDateISO,
  isDueDateTouched,
  setIsDueDateTouched,
  isFormVisible,
  setIsFormVisible,
}) => {
  const [dateError, setDateError] = useState('');
  const [modalPos, setModalPos] = useState(null);

  useEffect(() => {
    if (isFormVisible && (!newDueDate || !isDueDateTouched)) {
      onChangeDueDate({ target: { value: formatDateISO(calendarDate) } });
    }
  }, [isFormVisible, calendarDate, newDueDate, isDueDateTouched]);

  const handleAddButtonClick = (e) => {
    try {
      const rect = e.currentTarget.getBoundingClientRect();
      const modalWidth = 640;
      const leftRaw = rect.left - 20;
      const left = Math.max(8, Math.min(leftRaw, (window.innerWidth || document.documentElement.clientWidth) - modalWidth - 8));
      const top = rect.bottom + 6;
      setModalPos({ top, left });
    } catch (err) {
      setModalPos(null);
    }
    setIsFormVisible(true);
    setDateError('');
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    const result = await onAddTask();
    if (result === 'empty') {
      setDateError('Пожалуйста, укажите название задачи и её дату.');
      return;
    }
    if (result === 'past_date') {
      setDateError('Нельзя добавить задачу на прошедшую дату.');
      return;
    }
    if (result === 'time_order') {
      setDateError('Время начала не может быть позже времени окончания.');
      return;
    }
    if (result !== false) {
      setIsFormVisible(false);
      setDateError('');
    }
  };

  const handleCancel = () => {
    setIsFormVisible(false);
    onChangeTask({ target: { value: '' } });
    onChangeDueDate({ target: { value: '' } });
    onChangeStartTime({ target: { value: '' } });
    onChangeEndTime({ target: { value: '' } });
    onChangeCategory({ target: { value: '' } });
    onChangeFinanceType({ target: { value: '' } });
    onChangeFinanceAmount({ target: { value: '' } });
    onChangeFinanceCategory({ target: { value: '' } });
    setDateError('');
    setIsDueDateTouched(false);
  };

  const pastelStyle = {
    backgroundColor: '#f8f9fa',
    border: '1px solid #dee2e6',
    borderRadius: '8px',
    padding: '10px',
    fontSize: '14px',
    color: '#495057',
    fontFamily: 'Arial, sans-serif',
  };

  return (
    <div className="task-form" style={{ marginTop: '10px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start' }}>
        <button
          type="button"
          onClick={(e) => handleAddButtonClick(e)}
          className="add-button"
          style={{
            padding: '10px 18px',
            border: '1px solid #d1b8d9',
            borderRadius: '12px',
            cursor: 'pointer',
            backgroundColor: '#e6d6ea',
            color: '#5a2c63',
            fontSize: '16px',
            fontWeight: '500',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => e.target.style.backgroundColor = '#d9c9de'}
          onMouseLeave={(e) => e.target.style.backgroundColor = '#e6d6ea'}
        >
          <span style={{ fontSize: '18px', fontWeight: 'bold' }}>+</span>
          Добавить
        </button>

        {isFormVisible && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 4000 }}>
            <div style={{ position: 'absolute', top: modalPos ? (modalPos.top + 'px') : '50%', left: modalPos ? (modalPos.left + 'px') : '50%', width: '640px', maxWidth: '92%', padding: 6, transform: modalPos ? 'none' : 'translate(-50%, -50%)' }}>
              <form
                onSubmit={handleSave}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  padding: '18px',
                  backgroundColor: '#fdfdfe',
                  border: '1px solid #d6d8db',
                  borderRadius: '12px',
                  boxShadow: '0 10px 40px rgba(0, 0, 0, 0.12)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0 }}>Новая задача</h3>
                </div>
                <input
                  autoFocus
                  type="text"
                  value={newTask}
                  onChange={onChangeTask}
                  placeholder="Введите название задачи"
                  style={{ ...pastelStyle, width: '565px' }}
                />
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={onChangeDueDate}
                    style={{ ...pastelStyle, width: '220px' }}
                  />
                  <input
                    type="time"
                    value={newStartTime}
                    onChange={onChangeStartTime}
                    style={{ ...pastelStyle, width: '140px' }}
                  />
                  <input
                    type="time"
                    value={newEndTime}
                    onChange={onChangeEndTime}
                    style={{ ...pastelStyle, width: '140px' }}
                  />
                </div>
                {dateError && <p style={{ color: '#d9534f', fontSize: '13px' }}>{dateError}</p>}
                {(selectedCategory === 'all' || selectedCategory === 'today' || selectedCategory === 'tomorrow') && (
                  <div style={{ width: '100%' }}>
                    <CustomSelect
                      value={newCategory}
                      onChange={(value) => onChangeCategory({ target: { value } })}
                      placeholder="Выберите категорию (необязательно)"
                      options={[
                        { value: '', label: 'Без категории', normalWeight: true },
                        ...categories.map((cat) => ({ value: cat.name, label: cat.name }))
                      ]}
                    />
                  </div>
                )}
                <div style={{ borderTop: '1px solid #dee2e6', paddingTop: '12px', marginTop: '12px' }}>
                  <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#495057' }}>Финансовая информация (необязательно)</h4>
                  {/* Первая строка: кнопки выбора типа */}
                  <div style={{ display: 'flex', gap: '8px', width: '100%', maxWidth: '560px', marginBottom: 8 }}>
                    <button
                      type="button"
                      className={`op-type modal-compact ${!newFinanceType ? 'active' : ''}`}
                      onClick={() => {
                        onChangeFinanceType({ target: { value: '' } });
                        onChangeFinanceAmount({ target: { value: '' } });
                        onChangeFinanceCategory({ target: { value: '' } });
                      }}
                      style={{ flex: '1 1 auto' }}
                    >
                      Не выбрано
                    </button>
                    <button
                      type="button"
                      className={`op-type modal-compact ${newFinanceType === 'income' ? 'active' : ''}`}
                      onClick={() => onChangeFinanceType({ target: { value: 'income' } })}
                      style={{ flex: '1 1 auto' }}
                    >
                      Доходы
                    </button>
                    <button
                      type="button"
                      className={`op-type modal-compact ${newFinanceType === 'expense' ? 'active' : ''}`}
                      onClick={() => onChangeFinanceType({ target: { value: 'expense' } })}
                      style={{ flex: '1 1 auto' }}
                    >
                      Расходы
                    </button>
                  </div>

                  {/* Вторая строка: сумма и категория (появляются при выборе доход/расход) */}
                  {newFinanceType ? (
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', width: '100%', marginTop: 4 }}>
                      <input
                        type="number"
                        value={newFinanceAmount}
                        onChange={onChangeFinanceAmount}
                        placeholder="Сумма"
                        min="0"
                        step="0.01"
                        style={{ ...pastelStyle, width: '160px' }}
                      />
                      <div style={{ width: '100%', maxWidth: '420px' }}>
                        <CustomSelect
                          value={newFinanceCategory}
                          onChange={(value) => onChangeFinanceCategory({ target: { value } })}
                          placeholder="Выберите категорию"
                          options={[
                            { value: '', label: 'Другое', normalWeight: true },
                            ...financeCategories
                              .filter(cat => cat.type === newFinanceType)
                              .map(cat => ({ value: cat.name, label: cat.name }))
                          ]}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', width: '100%' }}>
                  <button
                    type="submit"
                    className="save-button"
                    style={{
                      ...pastelStyle,
                      backgroundColor: 'white',
                      color: '#212529',
                      border: '1px solid #ced4da',
                    }}
                  >
                    Сохранить
                  </button>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="cancel-button"
                    style={{
                      ...pastelStyle,
                      backgroundColor: '#e6d6ea',
                      color: '#5a2c63',
                      border: '1px solid #d1b8d9',
                    }}
                  >
                    Отменить
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const NotesForm = ({ onAddNote, noteCategories, selectedNoteCategory, onNoteCategoryChange }) => {
  const [noteTitle, setNoteTitle] = useState('');
  const [noteText, setNoteText] = useState('');
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');

  const toggleForm = () => {
    setIsFormVisible(!isFormVisible);
    setNoteTitle('');
    setNoteText('');
    setSelectedCategory('');
  };

  const addNote = async () => {
    if (noteText.trim() === '' && noteTitle.trim() === '') return;
    let categoryToSave = selectedCategory;
    if (selectedNoteCategory === 'no-category') {
      categoryToSave = '';
    } else if (selectedNoteCategory && selectedNoteCategory !== 'all') {
      categoryToSave = selectedNoteCategory;
    }
    await onAddNote(noteTitle, noteText, categoryToSave || '');
    toggleForm();
  };


  const cancelNote = () => {
    toggleForm();
  };

  const pastelStyle = {
    backgroundColor: '#f8f9fa',
    border: '1px solid #dee2e6',
    borderRadius: '8px',
    padding: '10px',
    fontSize: '14px',
    color: '#495057',
    fontFamily: 'Arial, sans-serif',
  };

  return (
    <div className="notes-form" style={{ marginTop: '10px' }}>
      <button
        className="add-note-button"
        onClick={toggleForm}
        style={{
          padding: '10px 18px',
          border: '1px solid #d1b8d9',
          borderRadius: '12px',
          cursor: 'pointer',
          backgroundColor: '#e6d6ea',
          color: '#5a2c63',
          fontSize: '16px',
          fontWeight: '500',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          transition: 'all 0.2s ease',
        }}
        onMouseEnter={(e) => e.target.style.backgroundColor = '#d9c9de'}
        onMouseLeave={(e) => e.target.style.backgroundColor = '#e6d6ea'}
      >
        <span style={{ fontSize: '18px', fontWeight: 'bold' }}>+</span>
        Добавить
      </button>
      {isFormVisible && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addNote();
          }}
          style={{
            marginTop: '32px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            padding: '16px',
            backgroundColor: '#fdfdfe',
            border: '1px solid #d6d8db',
            borderRadius: '10px',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
            width: '100%',
            maxWidth: '1200px',
          }}
        >
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Название заметки"
            style={{
              padding: '8px 12px',
              border: '1px solid #ced4da',
              borderRadius: '6px',
              fontSize: '14px',
              width: '98%'
            }}
          />
          <ReactQuill
            value={noteText}
            onChange={setNoteText}
            placeholder="Введите текст заметки"
            modules={{
              toolbar: [
                ['bold', 'italic', 'underline', 'strike'],
                ['blockquote', 'code-block'],
                [{ list: 'ordered' }, { list: 'bullet' }],
                ['clean']
              ]
            }}
            style={{ backgroundColor: '#fff', minHeight: '150px' }}
          />
          {(selectedNoteCategory === null || selectedNoteCategory === 'all') ? (
            noteCategories.length > 0 ? (
              <div style={{ width: '100%' }}>
                <CustomSelect
                  value={selectedCategory}
                  onChange={(value) => setSelectedCategory(value)}
                  placeholder="Выберите категорию"
                  options={[
                    { value: '', label: 'Без категории', normalWeight: true },
                    ...noteCategories.map((cat) => ({ value: cat.name, label: cat.name }))
                  ]}
                />
              </div>
            ) : (
              <div style={{ color: '#888', fontSize: '14px', margin: '8px 0' }}>Нет доступных категорий</div>
            )
          ) : null}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end', 
              marginTop: '-50px', 
            }}
          >
            <button
              type="submit"
              disabled={!noteText.trim()}
              style={{
                ...pastelStyle,
                backgroundColor: 'white',
                color: '#212529',
                border: '1px solid #ced4da',
                cursor: 'pointer',
                marginRight: '10px',
              }}
            >
              Сохранить
            </button>
            <button
              type="button"
              onClick={cancelNote}
              style={{
                ...pastelStyle,
                backgroundColor: '#e6d6ea',
                color: '#5a2c63',
                border: '1px solid #d1b8d9',
                cursor: 'pointer',
              }}
            >
              Отменить
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
const NotesList = ({ notes, onEditNote, onDeleteNote, noteCategories, selectedNoteCategory, projects, onOpenProject }) => {
  const [editingNoteId, setEditingNoteId] = useState(null); 
  const [editedTitle, setEditedTitle] = useState(''); 
  const [editedText, setEditedText] = useState(''); 

  const startEditing = (note) => {
    setEditingNoteId(note.id);
    setEditedTitle(note.title || '');
    setEditedText(note.text);
  };

  const saveEdit = async (id) => {
    if (editedText.trim() === '') return; 
  
    const currentNote = notes.find((note) => note.id === id);
    if (!currentNote) return;
  
    await onEditNote(id, editedTitle, editedText, currentNote.category); 
    setEditingNoteId(null); 
  };

  return (
    <div className="notes-list">
      {selectedNoteCategory === 'all' ? (
        <h3 style={{ marginTop: '0px' }}>Все заметки</h3>
      ) : (
        <h3 style={{ marginTop: '0px' }}>Категория: {selectedNoteCategory}</h3>
      )}

      {notes.map((note) => (
        <div
          key={note.id}
          className="note-item"
          onClick={() => {
            if (editingNoteId !== note.id) startEditing(note);
          }}
          style={{
            borderColor: getNoteCategoryColor(note.category, noteCategories),
            marginBottom: '10px',
            marginTop: '-5px',
            cursor: editingNoteId === note.id ? 'default' : 'pointer',
          }}
        >
          {editingNoteId === note.id ? (
            <div>
              <input
                type="text"
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                placeholder="Название заметки"
                style={{
                  padding: '6px 10px',
                  border: '1px solid #ced4da',
                  borderRadius: '4px',
                  fontSize: '14px',
                  width: '100%',
                  maxWidth: '1225px',
                  marginBottom: '8px'
                }}
              />
              <ReactQuill
                value={editedText}
                onChange={setEditedText}
                modules={{
                  toolbar: [
                    ['bold', 'italic', 'underline', 'strike'],
                    ['blockquote', 'code-block'],
                    [{ list: 'ordered' }, { list: 'bullet' }],
                    ['clean']
                  ]
                }}
                style={{ backgroundColor: '#fff', marginBottom: '10px', minHeight: '150px' }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  onClick={() => saveEdit(note.id)}
                  style={{
                    backgroundColor: 'white',
                    color: '#212529',
                    border: '1px solid #ced4da',
                    padding: '6px 12px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    transition: 'background-color 0.3s',
                    marginTop: '10px',
                  }}
                >
                  Сохранить
                </button>
                <button
                  onClick={() => { setEditingNoteId(null); setEditedTitle(''); setEditedText(''); }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '4px',
                    marginRight: '5px',
                    marginTop: '10px',
                    backgroundColor: '#e6d6ea',
                    color: '#5a2c63',
                    border: '1px solid #d1b8d9',
                  }}
                >
                  Отменить
                </button>
              </div>
            </div>
          ) : (
            <div>
              {note.title && (
              <h4 style={{ margin: '0 0 8px 0', color: '#212529' }}>{note.title}</h4>
            )}
              {(() => {
                const pidRaw = note.projectId ?? note.project_id ?? null;
                const pid = pidRaw == null ? null : Number(pidRaw);
                const projectName = note.projectName || note.project_name || null;
                const projectLabel = projectName || (Number.isFinite(pid) ? `#${pid}` : null);

                if (!projectLabel) return null;

                return (
                  <div style={{ marginTop: '0px', marginBottom: '8px' }}>
                    {Number.isFinite(pid) ? (
                      <button
                        key={`proj-top-${note.id}`}
                        title={`Открыть проект ${projectLabel}`}
                        onClick={(e) => { e.stopPropagation(); onOpenProject && onOpenProject(pid); }}
                        style={{
                          position: 'static',
                          background: 'none',
                          border: 'none',
                          color: '#5a2c63',
                          cursor: 'pointer',
                          padding: 0,
                          fontSize: '12px',
                          fontWeight: 600
                        }}
                      >
                        {`Проект: ${projectLabel}`}
                      </button>
                    ) : (
                      <div style={{ color: '#5a2c63', fontSize: '12px', fontWeight: 600 }}>
                        {`Проект: ${projectLabel}`}
                      </div>
                    )}
                  </div>
                );
              })()}
              <div
                style={{
                  wordBreak: 'break-word',
                  marginBottom: '10px',
                  lineHeight: '1.6',
                }}
                dangerouslySetInnerHTML={{ __html: note.text }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteNote(note.id); }}
                    style={{
                      backgroundColor: '#e6d6ea',
                      color: '#5a2c63',
                      border: '1px solid #d1b8d9',
                      padding: '6px 12px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}
                  >
                    Удалить
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const getNoteCategoryColor = (categoryName, categories) => {
  const category = categories.find((cat) => cat.name === categoryName);
  return category ? category.color : '#ccc'; 
};

export default App;
