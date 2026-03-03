import React, { useState, useEffect, useRef } from 'react';
import './style/App.css';
import './style/calendar-overrides.css';
import Sidebar from './Sidebar';
import TaskList from './TaskList';
import Calendar from 'react-calendar';
import { SketchPicker } from 'react-color';
import TaskHistogram from './TaskHistogram';
import ProductivityChartSection from './ProductivityChartSection';
import FinanceSection from './FinanceSection';
import FinanceDateRangePicker from './FinanceDateRangePicker';
import ProjectsSection from './ProjectsSection';
import TaskForm from './components/TaskForm';
import NotesForm from './components/NotesForm';
import NotesList from './components/NotesList';
import AiAssistantChat from './components/AiAssistantChat';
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
  const [selectedCategory, setSelectedCategory] = useState(() => localStorage.getItem('selectedCategory') || 'home');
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
  const [showAssistantChat, setShowAssistantChat] = useState(false);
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
      // Р’Р°Р¶РЅРѕ: РµСЃР»Рё Сѓ РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ РЅРµС‚ СЃРѕС…СЂР°РЅС‘РЅРЅРѕРіРѕ С†РІРµС‚Р°, СЃР±СЂР°СЃС‹РІР°РµРј РІ Р±РµР»С‹Р№ РїРѕ СѓРјРѕР»С‡Р°РЅРёСЋ
      setAppBackgroundColor(settingsData.backgroundColor || '#ffffff');
      setTempBgColor(settingsData.backgroundColor || '#ffffff');
      setTempProdColor(settingsData.productivityBarColor || '#4caf50');
    } catch (error) {
      console.error('РћС€РёР±РєР° РїСЂРё Р·Р°РіСЂСѓР·РєРµ РґР°РЅРЅС‹С…:', error);
    }
  };

  useEffect(() => {
    // РЎР±СЂРѕСЃ РІС‹Р±РѕСЂР° РїСЂРё СЃС‚Р°СЂС‚Рµ
    setSelectedCategory('home');
    setSelectedNoteCategory(null);
    setSelectedProjectId(null);
    localStorage.setItem('selectedCategory', 'home');
    localStorage.setItem('selectedNoteCategory', 'null');

    // РџСЂРѕРІРµСЂСЏРµРј, Р°РІС‚РѕСЂРёР·РѕРІР°РЅ Р»Рё РїРѕР»СЊР·РѕРІР°С‚РµР»СЊ РїРѕ С‚РѕРєРµРЅСѓ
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
        setAuthError('РџР°СЂРѕР»СЊ РґРѕР»Р¶РµРЅ Р±С‹С‚СЊ РЅРµ РјРµРЅРµРµ 8 СЃРёРјРІРѕР»РѕРІ');
        return;
      }
      if (authMode === 'login') {
        const { user } = await apiLogin(authUsername, authPassword);
        setCurrentUser(user);
      } else {
        const { user } = await apiRegister(authUsername, authPassword);
        setCurrentUser(user);
      }
      // РЎР±СЂР°СЃС‹РІР°РµРј С„РѕРЅ РїРµСЂРµРґ Р·Р°РіСЂСѓР·РєРѕР№ РЅР°СЃС‚СЂРѕРµРє РЅРѕРІРѕРіРѕ РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ,
      // С‡С‚РѕР±С‹ РЅРµ РѕС‚РѕР±СЂР°Р¶Р°Р»СЃСЏ С†РІРµС‚ РїСЂРµРґС‹РґСѓС‰РµРіРѕ Р°РєРєР°СѓРЅС‚Р°
      setAppBackgroundColor('#ffffff');
      setAuthUsername('');
      setAuthPassword('');
      await fetchAllData();
    } catch (err) {
      setAuthError(err?.message || ('РќРµ СѓРґР°Р»РѕСЃСЊ РІС‹РїРѕР»РЅРёС‚СЊ ' + (authMode === 'login' ? 'РІС…РѕРґ' : 'СЂРµРіРёСЃС‚СЂР°С†РёСЋ')));
    }
  };

  const handleLogout = async () => {
    apiLogout();
    setCurrentUser(null);
    setTasks([]);
    setNotes([]);
    setProjects([]);
    setSelectedProjectId(null);
    // РЎР±СЂР°СЃС‹РІР°РµРј С„РѕРЅ РІ Р±РµР»С‹Р№ РґР»СЏ СЃР»РµРґСѓСЋС‰РµРіРѕ РІС…РѕРґР°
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
      alert('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё Р·Р°РґР°С‡Рё.');
      return false;
    }
  };

  const deleteTask = async (id) => {
    try {
      const res = await apiDeleteTask(id);
      await fetchAllData();
      setTasks(prev => prev.filter(task => task.id !== id));
    } catch (error) {
      console.error('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё Р·Р°РґР°С‡Рё:', error);
      alert('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё Р·Р°РґР°С‡Рё.');
    }
  };

  const addCategory = async (category) => {
    try {
      await apiAddCategory(category);
      await fetchAllData();
    } catch (error) {
      alert('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё.');
    }
  };

  // РїСЂРѕРµРєС‚С‹
  const addProject = async (project) => {
    try {
      const newProj = await apiAddProject(project);
      await fetchAllData();
      return newProj;
    } catch (error) {
      console.error('РћС€РёР±РєР° РїСЂРё СЃРѕР·РґР°РЅРёРё РїСЂРѕРµРєС‚Р°:', error);
      alert('РћС€РёР±РєР° РїСЂРё СЃРѕР·РґР°РЅРёРё РїСЂРѕРµРєС‚Р°');
      throw error;
    }
  };

  const deleteProject = async (id) => {
    try {
      await apiDeleteProject(id);
      await fetchAllData();
      setSelectedProjectId(prev => (prev === id ? null : prev));
    } catch (error) {
      console.error('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё РїСЂРѕРµРєС‚Р°:', error);
      alert('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё РїСЂРѕРµРєС‚Р°.');
    }
  };

  const addFinanceCategory = async (category) => {
    try {
      const newCat = await apiAddFinanceCategory({ name: category.name, color: category.color, type: category.type || 'expense' });
      setFinanceCategories(prev => [...prev, newCat]);
    } catch (error) {
      console.error('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё С„РёРЅР°РЅСЃРѕРІ:', error);
      alert('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё С„РёРЅР°РЅСЃРѕРІ.');
    }
  };

  const updateFinanceCategory = async (cat) => {
    try {
      await apiUpdateFinanceCategory(cat.id, { name: cat.name, color: cat.color, type: cat.type });
      setFinanceCategories(prev => prev.map(c => c.id === cat.id ? { ...c, ...cat } : c));
    } catch (error) {
      console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё С„РёРЅР°РЅСЃРѕРІ:', error);
      alert('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё С„РёРЅР°РЅСЃРѕРІ.');
    }
  };

  const deleteFinanceCategory = async (id) => {
    try {
      await apiDeleteFinanceCategory(id);
      setFinanceCategories(prev => prev.filter(c => c.id !== id));
    } catch (error) {
      console.error('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё С„РёРЅР°РЅСЃРѕРІ:', error);
      alert('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё С„РёРЅР°РЅСЃРѕРІ.');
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
      console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё РѕРїРµСЂР°С†РёРё:', error);
      alert('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё РѕРїРµСЂР°С†РёРё.');
    }
  };

  const deleteOperation = async (id) => {
    try {
      await apiDeleteFinanceOperation(id);
      setOperations(prev => prev.filter(o => o.id !== id));
    } catch (error) {
      console.error('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё РѕРїРµСЂР°С†РёРё:', error);
      alert('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё РѕРїРµСЂР°С†РёРё.');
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
      alert('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё.');
    }
  };

  const addNoteCategory = async (category) => {
    try {
      await apiAddNoteCategory(category);
      await fetchAllData();
    } catch (error) {
      alert('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё Р·Р°РјРµС‚РѕРє.');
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
      alert('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё Р·Р°РјРµС‚РєРё.');
    }
  };
  const editNote = async (id, newTitle, newText, category) => {
    try {
      await apiUpdateNote(id, { title: newTitle, text: newText, category }); 
      await fetchAllData(); 
    } catch (error) {
      alert('РћС€РёР±РєР° РїСЂРё СЂРµРґР°РєС‚РёСЂРѕРІР°РЅРёРё Р·Р°РјРµС‚РєРё.');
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
      alert('РћС€РёР±РєР° РїСЂРё СЂРµРґР°РєС‚РёСЂРѕРІР°РЅРёРё Р·Р°РґР°С‡Рё.');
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
      alert('РћС€РёР±РєР° РїСЂРё СЃРѕС…СЂР°РЅРµРЅРёРё С†РІРµС‚Р° С„РѕРЅР°.');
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
      alert(error?.message || 'РћС€РёР±РєР° РїСЂРё СЃРѕС…СЂР°РЅРµРЅРёРё РЅР°СЃС‚СЂРѕРµРє.');
    }
  };

  const connectTelegram = async () => {
    // Р“РµРЅРµСЂРёСЂСѓРµРј 6-Р·РЅР°С‡РЅС‹Р№ РєРѕРґ
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setTelegramCode(code);
    setShowTelegramModal(true);
  };


  const addNote = async (noteTitle, noteText, category) => {
    try {
      await apiAddNote({ title: noteTitle, text: noteText, category });
      await fetchAllData();
    } catch (error) {
      alert('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё Р·Р°РјРµС‚РєРё.');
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

  const activeProjectId = selectedProjectId !== null && !isNaN(Number(selectedProjectId))
    ? Number(selectedProjectId)
    : null;
  const activeProject = activeProjectId !== null
    ? (projects || []).find((project) => Number(project.id) === activeProjectId) || null
    : null;
  const assistantContext = {
    selectedProject: activeProject
      ? {
          id: activeProject.id,
          name: activeProject.name,
          description: activeProject.description || '',
          status: activeProject.status || 'active',
          totalIncome: activeProject.totalIncome || 0,
          totalExpense: activeProject.totalExpense || 0,
          profit: activeProject.profit || 0
        }
      : null
  };
  const [showHomeDateRangePicker, setShowHomeDateRangePicker] = useState(false);
  const [homeDateRangeStart, setHomeDateRangeStart] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  });
  const [homeDateRangeEnd, setHomeDateRangeEnd] = useState(() => new Date().toISOString().split('T')[0]);
  const isInSelectedHomePeriod = (value) => {
    if (!value) return false;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return false;
    const startDate = new Date(homeDateRangeStart);
    const endDate = new Date(homeDateRangeEnd);
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);
    return date >= startDate && date <= endDate;
  };

  const completedTasksCount = (tasks || [])
    .filter((task) => !!task.completed)
    .filter((task) => isInSelectedHomePeriod(task?.dueDate))
    .length;

  const activeProjectsCount = (projects || [])
    .filter((project) => project?.status !== 'completed')
    .length;

  const totalIncomeAmount = (operations || [])
    .filter((op) => isInSelectedHomePeriod(op?.date))
    .filter((op) => Number(op.amount) > 0)
    .reduce((sum, op) => sum + Number(op.amount), 0);

  const totalExpenseAmount = Math.abs((operations || [])
    .filter((op) => isInSelectedHomePeriod(op?.date))
    .filter((op) => Number(op.amount) < 0)
    .reduce((sum, op) => sum + Number(op.amount), 0));
  const totalProfitAmount = totalIncomeAmount - totalExpenseAmount;
  const formatRub = (value) => `${Math.round(value).toLocaleString('ru-RU')} \u20BD`;
  const stripHtml = (html) => String(html || '')
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const completedTasksInRange = (tasks || [])
    .filter((task) => !!task.completed)
    .filter((task) => isInSelectedHomePeriod(task?.dueDate));
  const weekdayLabels = ['\u041f\u043d', '\u0412\u0442', '\u0421\u0440', '\u0427\u0442', '\u041f\u0442', '\u0421\u0431', '\u0412\u0441'];
  const weekdayFullLabels = [
    '\u043f\u043e\u043d\u0435\u0434\u0435\u043b\u044c\u043d\u0438\u043a',
    '\u0432\u0442\u043e\u0440\u043d\u0438\u043a',
    '\u0441\u0440\u0435\u0434\u0430',
    '\u0447\u0435\u0442\u0432\u0435\u0440\u0433',
    '\u043f\u044f\u0442\u043d\u0438\u0446\u0430',
    '\u0441\u0443\u0431\u0431\u043e\u0442\u0430',
    '\u0432\u043e\u0441\u043a\u0440\u0435\u0441\u0435\u043d\u044c\u0435'
  ];
  const weekdayCounts = completedTasksInRange.reduce((acc, task) => {
    const date = new Date(task?.dueDate);
    if (Number.isNaN(date.getTime())) return acc;
    const index = (date.getDay() + 6) % 7;
    acc[index] += 1;
    return acc;
  }, [0, 0, 0, 0, 0, 0, 0]);
  const maxWeekdayCount = Math.max(...weekdayCounts, 0);
  const mostProductiveDayIndex = weekdayCounts.findIndex((count) => count === maxWeekdayCount);
  const mostProductiveDayLabel = maxWeekdayCount > 0 && mostProductiveDayIndex >= 0
    ? weekdayFullLabels[mostProductiveDayIndex]
    : '-';
  const averagePerDayCount = Math.round(
    weekdayCounts.reduce((sum, value) => sum + value, 0) / weekdayCounts.length
  );
  const latestNotes = [...(notes || [])]
    .sort((a, b) => {
      const aTime = new Date(a?.updatedAt || a?.createdAt || 0).getTime();
      const bTime = new Date(b?.updatedAt || b?.createdAt || 0).getTime();
      if (!Number.isNaN(aTime) && !Number.isNaN(bTime) && aTime !== bTime) return bTime - aTime;
      return Number(b?.id || 0) - Number(a?.id || 0);
    })
    .slice(0, 3);
  const expenseOperationsInRange = (operations || [])
    .filter((op) => isInSelectedHomePeriod(op?.date))
    .filter((op) => Number(op?.amount) < 0);
  const totalExpensesInRange = expenseOperationsInRange
    .reduce((sum, op) => sum + Math.abs(Number(op?.amount) || 0), 0);
  const expenseCategoryTotals = expenseOperationsInRange.reduce((acc, op) => {
    const key = op?.category || '\u0414\u0440\u0443\u0433\u043e\u0435';
    const value = Math.abs(Number(op?.amount) || 0);
    acc[key] = (acc[key] || 0) + value;
    return acc;
  }, {});
  const expenseCategoryStats = Object.keys(expenseCategoryTotals)
    .map((name) => {
      const category = (financeCategories || []).find((c) => c?.name === name);
      const value = expenseCategoryTotals[name];
      return {
        name,
        value,
        percent: totalExpensesInRange > 0 ? Math.round((value / totalExpensesInRange) * 100) : 0,
        color: category?.color || '#d9c7f2'
      };
    })
    .sort((a, b) => b.value - a.value);
  const donutGradient = (() => {
    if (expenseCategoryStats.length === 0) return '#f1edf7';
    let current = 0;
    const stops = expenseCategoryStats.map((item) => {
      const start = current;
      const end = Math.min(100, current + (item.value / totalExpensesInRange) * 100);
      current = end;
      return `${item.color} ${start}% ${end}%`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  })();
  const topExpenseCategory = expenseCategoryStats[0] || null;
  const topExpenseCategoryShare = totalExpensesInRange > 0 && topExpenseCategory
    ? Math.round((topExpenseCategory.value / totalExpensesInRange) * 100)
    : 0;
  const expenseByDay = expenseOperationsInRange.reduce((acc, op) => {
    const key = String(op?.date || '').slice(0, 10);
    if (!key) return acc;
    acc[key] = (acc[key] || 0) + Math.abs(Number(op?.amount) || 0);
    return acc;
  }, {});
  const topExpenseDayEntry = Object.entries(expenseByDay).sort((a, b) => b[1] - a[1])[0] || null;
  const topExpenseDayLabel = topExpenseDayEntry
    ? new Date(topExpenseDayEntry[0]).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
    : '-';
  const topExpenseDayAmount = topExpenseDayEntry ? topExpenseDayEntry[1] : 0;
  const activeProjectsForHome = (projects || [])
    .filter((project) => project?.status !== 'completed')
    .slice()
    .sort((a, b) => Number(b?.id || 0) - Number(a?.id || 0))
    .slice(0, 3)
    .map((project) => {
      const total = Number(project?.totalTasks || project?.taskCount || 0);
      const done = Number(project?.completedTasks || 0);
      const progress = total > 0 ? Math.round((done / total) * 100) : 0;
      const computedProfit = Number(project?.totalIncome || 0) - Number(project?.totalExpense || 0);
      const profit = Number.isFinite(Number(project?.profit)) ? Number(project?.profit) : computedProfit;
      return { ...project, progress, profit };
    });
  const getHomeDateRangeDisplay = () => {
    const start = new Date(homeDateRangeStart);
    const end = new Date(homeDateRangeEnd);
    const isSameDay = homeDateRangeStart === homeDateRangeEnd;
    if (isSameDay) {
      return start.toLocaleDateString('ru-RU');
    }
    return `${start.toLocaleDateString('ru-RU')} - ${end.toLocaleDateString('ru-RU')}`;
  };
  const handleHomeDateRangeApply = (startDate, endDate) => {
    setHomeDateRangeStart(startDate);
    setHomeDateRangeEnd(endDate);
    setShowHomeDateRangePicker(false);
  };

  if (!currentUser) {
    return (
      <div className="App" style={{ backgroundColor: '#ffffff', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <form onSubmit={handleAuthSubmit} style={{ background: '#fff', padding: 24, borderRadius: 12, boxShadow: '0 6px 24px rgba(0,0,0,0.08)', width: 360 }}>
          <h2 style={{ marginTop: 0, marginBottom: 16 }}>{authMode === 'login' ? 'Р’С…РѕРґ' : 'Р РµРіРёСЃС‚СЂР°С†РёСЏ'}</h2>
          <input
            type="text"
            placeholder="Р›РѕРіРёРЅ"
            value={authUsername}
            onChange={(e) => setAuthUsername(e.target.value)}
            style={{ width: '100%', padding: 10, marginBottom: 10, borderRadius: 8, border: '1px solid #ccc' }}
          />
          <input
            type="password"
            placeholder="РџР°СЂРѕР»СЊ"
            value={authPassword}
            onChange={(e) => setAuthPassword(e.target.value)}
            style={{ width: '100%', padding: 10, marginBottom: 10, borderRadius: 8, border: '1px solid #ccc' }}
          />
          {authError && <div style={{ color: '#c00', marginBottom: 10 }}>{authError}</div>}
          <button type="submit" style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #aaa', background: '#c7c3dc', fontWeight: 'bold' }}>
            {authMode === 'login' ? 'Р’РѕР№С‚Рё' : 'Р—Р°СЂРµРіРёСЃС‚СЂРёСЂРѕРІР°С‚СЊСЃСЏ'}
          </button>
          <div style={{ marginTop: 12, textAlign: 'center' }}>
            <button type="button" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')} style={{ background: 'transparent', border: 'none', color: '#5a2c63', cursor: 'pointer' }}>
              {authMode === 'login' ? 'РќРµС‚ Р°РєРєР°СѓРЅС‚Р°? Р РµРіРёСЃС‚СЂР°С†РёСЏ' : 'РЈР¶Рµ РµСЃС‚СЊ Р°РєРєР°СѓРЅС‚? Р’РѕР№С‚Рё'}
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
          <button
            onClick={() => setShowAssistantChat(true)}
            style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #c8d4f2', background: '#edf2ff', color: '#2f4fb6', cursor: 'pointer', fontWeight: 600 }}
          > AI помощник
          </button>
          <button onClick={() => { setEditUsername(currentUser?.username || ''); setEditPassword(''); setShowSettings(true); }} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ccc', background: '#e6d6ea', color: '#5a2c63', cursor: 'pointer' }} title="Настройки">👤 {currentUser?.username}</button>
          <button onClick={handleLogout} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ccc', background: '#e6d6ea', color: '#5a2c63', cursor: 'pointer' }}>Выйти</button>
        </div>

        <AiAssistantChat
          isOpen={showAssistantChat}
          onClose={() => setShowAssistantChat(false)}
          context={assistantContext}
          projectId={activeProjectId}
        />

        <div style={{ position: 'absolute', top: 60, right: 20, zIndex: 2001 }}>
          <button
            className="bg-color-picker"
            onClick={() => setShowBgPicker(!showBgPicker)}
            style={{ minWidth: 'auto', padding: '6px 32px', background: '#e6d6ea', color: '#5a2c63' }}
          >
            Изменить фон
          </button>
        </div>

        {showSettings && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3000 }}>
            <div style={{ width: 420, maxWidth: '90%', background: '#fff', borderRadius: 10, padding: 18, boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
              <h3 style={{ marginTop: 0 }}>РќР°СЃС‚СЂРѕР№РєРё</h3>
              <div style={{ marginBottom: 8 }}>РўРµРєСѓС‰РёР№ РїРѕР»СЊР·РѕРІР°С‚РµР»СЊ: <strong>{currentUser?.username}</strong></div>
              <div style={{ marginBottom: 10, marginTop: 28 }}>
                <label style={{ display: 'block', marginBottom: 6 }}>РќРёРєРЅРµР№Рј</label>
                <input value={editUsername} onChange={(e) => setEditUsername(e.target.value)} placeholder="РќРѕРІС‹Р№ РЅРёРєРЅРµР№Рј" style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #ccc' }} />
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', marginBottom: 6 }}>РќРѕРІС‹Р№ РїР°СЂРѕР»СЊ</label>
                <input value={editPassword} onChange={(e) => setEditPassword(e.target.value)} type="password" placeholder="РћСЃС‚Р°РІСЊС‚Рµ РїСѓСЃС‚С‹Рј, РµСЃР»Рё РЅРµ РјРµРЅСЏС‚СЊ" style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #ccc' }} />
              </div>
              <div style={{ marginBottom: 14 }}>
                <button onClick={connectTelegram} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: 'none', background: '#846eaf', color: '#fff', cursor: 'pointer', fontWeight: '500' }}>РџРѕРґРєР»СЋС‡РёС‚СЊСЃСЏ Рє Telegram</button>
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button onClick={() => setShowSettings(false)} style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #ccc', background: '#f5f5f5', cursor: 'pointer' }}>РћС‚РјРµРЅРёС‚СЊ</button>
                <button onClick={saveSettings} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#c7c3dc', color: '#5a2c63', cursor: 'pointer', fontWeight: '500' }}>РЎРѕС…СЂР°РЅРёС‚СЊ</button>
              </div>
            </div>
          </div>
        )}

        {showTelegramModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3001 }}>
            <div style={{ width: 420, maxWidth: '90%', background: '#fff', borderRadius: 10, padding: 24, boxShadow: '0 10px 30px rgba(0,0,0,0.2)', textAlign: 'center' }}>
              <h3 style={{ marginTop: 0, marginBottom: 20 }}>РџРѕРґРєР»СЋС‡РµРЅРёРµ Рє Telegram</h3>
              <div style={{ marginBottom: 20 }}>
                <p style={{ fontSize: 14, color: '#666', marginBottom: 8 }}>Р’Р°С€ РєРѕРґ РїРѕРґРєР»СЋС‡РµРЅРёСЏ:</p>
                <div style={{ fontSize: 48, fontWeight: 'bold', color: '#5a2c63', fontFamily: 'monospace', letterSpacing: 8, marginBottom: 20 }}>
                  {telegramCode}
                </div>
              </div>
              <div style={{ marginBottom: 20, padding: 12, background: '#f5f5f5', borderRadius: 8 }}>
                <p style={{ fontSize: 12, color: '#999', marginTop: 0 }}>РџРµСЂРµР№РґРёС‚Рµ РїРѕ СЃСЃС‹Р»РєРµ Рё РІРІРµРґРёС‚Рµ РєРѕРґ:</p>
                <a href="https://t.me/FlowTasker_bot" target="_blank" rel="noopener noreferrer" style={{ fontSize: 16, color: '#0088cc', textDecoration: 'none', fontWeight: '500' }}>
                  https://t.me/FlowTasker_bot
                </a>
              </div>
              <button onClick={() => setShowTelegramModal(false)} style={{ width: '100%', padding: '12px', borderRadius: 8, border: 'none', background: '#c7c3dc', color: '#5a2c63', cursor: 'pointer', fontWeight: '500', fontSize: 16 }}>
                Р“РѕС‚РѕРІРѕ
              </button>
            </div>
          </div>
        )}
        {/* РћС‚СЃС‚СѓРї СЃРІРµСЂС…Сѓ, С‡С‚РѕР±С‹ РёР·Р±РµР¶Р°С‚СЊ РЅР°Р»РѕР¶РµРЅРёСЏ СЌР»РµРјРµРЅС‚РѕРІ */}
        <div style={{ height: 60 }} />
        <button
          className="hamburger-menu"
          onClick={toggleSidebar}
          aria-label="РћС‚РєСЂС‹С‚СЊ РјРµРЅСЋ"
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
                <button className="save-button" onClick={saveBgColor}>РЎРѕС…СЂР°РЅРёС‚СЊ</button>
                <button className="cancel-button" onClick={() => {
                  setTempBgColor(appBackgroundColor);
                  setShowBgPicker(false);
                }}>РћС‚РјРµРЅР°</button>
              </div>
            </div>
          )}
          {selectedCategory === 'home' && (
            <div style={{ marginTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '30px', marginTop: '2px' }}>
                <button
                  onClick={() => setShowHomeDateRangePicker(true)}
                  style={{
                    border: '1px solid #c9b2da',
                    borderRadius: '10px',
                    padding: '8px 14px',
                    color: '#5a2c63',
                    fontWeight: '500',
                    background: '#dfd2eb',
                    fontSize: '14px',
                    lineHeight: 1,
                    cursor: 'pointer'
                  }}
                >
                  {getHomeDateRangeDisplay()}
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(160px, 1fr))', gap: '14px', marginTop: '24px' }}>
                <div
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedNoteCategory(null);
                    setSelectedProjectId(null);
                  }}
                  style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}
                >
                  <div style={{ fontSize: '12px', color: '#7b6b8b', marginBottom: '10px' }}>Выполнено задач</div>
                  <div style={{ fontSize: '28px', color: '#2f2b35', fontWeight: '400', lineHeight: 1 }}>{completedTasksCount}</div>
                </div>
                <div
                  onClick={() => {
                    setSelectedCategory('projects');
                    setSelectedNoteCategory(null);
                    setSelectedProjectId(null);
                  }}
                  style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}
                >
                  <div style={{ fontSize: '12px', color: '#7b6b8b', marginBottom: '10px' }}>Активных проектов</div>
                  <div style={{ fontSize: '28px', color: '#2f2b35', fontWeight: '400', lineHeight: 1 }}>{activeProjectsCount}</div>
                </div>
                <div
                  onClick={() => {
                    setSelectedCategory('finances');
                    setSelectedNoteCategory(null);
                    setSelectedProjectId(null);
                  }}
                  style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}
                >
                  <div style={{ fontSize: '12px', color: '#7b6b8b', marginBottom: '10px' }}>Доход</div>
                  <div style={{ fontSize: '30px', color: '#1d7f3f', fontWeight: '400', lineHeight: 1 }}>{formatRub(totalIncomeAmount)}</div>
                </div>
                <div
                  onClick={() => {
                    setSelectedCategory('finances');
                    setSelectedNoteCategory(null);
                    setSelectedProjectId(null);
                  }}
                  style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}
                >
                  <div style={{ fontSize: '12px', color: '#7b6b8b', marginBottom: '10px' }}>Расход</div>
                  <div style={{ fontSize: '30px', color: '#5b466f', fontWeight: '400', lineHeight: 1 }}>{formatRub(totalExpenseAmount)}</div>
                </div>
                <div
                  onClick={() => {
                    setSelectedCategory('finances');
                    setSelectedNoteCategory(null);
                    setSelectedProjectId(null);
                  }}
                  style={{ background: '#d6c6eb', border: '1px solid #cbb7e6', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}
                >
                  <div style={{ fontSize: '12px', color: '#5b466f', marginBottom: '10px' }}>Бюджет</div>
                  <div style={{ fontSize: '30px', color: '#3a2d4c', fontWeight: '400', lineHeight: 1 }}>{formatRub(totalProfitAmount)}</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(280px, 1fr)', gap: '16px', marginTop: '22px' }}>
                <div
                  onClick={() => {
                    setSelectedCategory('productivity');
                    setSelectedNoteCategory(null);
                    setSelectedProjectId(null);
                  }}
                  style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}
                >
                  <div style={{ fontSize: '28px', fontWeight: '400', color: '#33263f', marginBottom: '12px' }}>
                    {'\u041f\u0440\u043e\u0434\u0443\u043a\u0442\u0438\u0432\u043d\u043e\u0441\u0442\u044c \u0437\u0430 \u043f\u0435\u0440\u0438\u043e\u0434'}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(120px, 1fr))', gap: '10px', marginBottom: '14px' }}>
                    <div style={{ background: '#f7f3fc', border: '1px solid #ece8f3', borderRadius: '10px', padding: '10px 12px' }}>
                      <div style={{ fontSize: '12px', color: '#7a6b8a', marginBottom: '6px' }}>{'\u0421\u0430\u043c\u044b\u0439 \u043f\u0440\u043e\u0434\u0443\u043a\u0442\u0438\u0432\u043d\u044b\u0439 \u0434\u0435\u043d\u044c'}</div>
                      <div style={{ fontSize: '23px', color: '#2f2b35', fontWeight: '400', lineHeight: 1.1, textTransform: 'capitalize' }}>{mostProductiveDayLabel}</div>
                    </div>
                    <div style={{ background: '#f7f3fc', border: '1px solid #ece8f3', borderRadius: '10px', padding: '10px 12px' }}>
                      <div style={{ fontSize: '12px', color: '#7a6b8a', marginBottom: '6px' }}>{'\u0421\u0440\u0435\u0434\u043d\u0435\u0435 \u0432 \u0434\u0435\u043d\u044c'}</div>
                      <div style={{ fontSize: '23px', color: '#2f2b35', fontWeight: '400', lineHeight: 1.1 }}>{`${averagePerDayCount} \u0437\u0430\u0434\u0430\u0447`}</div>
                    </div>
                    <div style={{ background: '#f7f3fc', border: '1px solid #ece8f3', borderRadius: '10px', padding: '10px 12px' }}>
                      <div style={{ fontSize: '12px', color: '#7a6b8a', marginBottom: '6px' }}>{'\u041b\u0443\u0447\u0448\u0438\u0439 \u0440\u0435\u0437\u0443\u043b\u044c\u0442\u0430\u0442'}</div>
                      <div style={{ fontSize: '23px', color: '#2f2b35', fontWeight: '400', lineHeight: 1.1 }}>{`${maxWeekdayCount} \u0437\u0430\u0434\u0430\u0447`}</div>
                    </div>
                  </div>

                  <div style={{ height: '238px', border: '1px solid #f1edf7', borderRadius: '10px', padding: '12px 10px 8px', background: '#fcfaff' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', alignItems: 'end', gap: '8px', height: '100%' }}>
                      {weekdayCounts.map((count, index) => {
                        const denominator = maxWeekdayCount > 0 ? maxWeekdayCount : 1;
                        const barHeight = count > 0 ? Math.max((count / denominator) * 150, 8) : 0;
                        return (
                          <div key={`weekday-${index}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                            <div style={{ minHeight: '20px', fontSize: '13px', color: '#6f6280', marginBottom: '6px' }}>{count > 0 ? count : ''}</div>
                            <div style={{ width: '100%', maxWidth: '54px', height: `${barHeight}px`, borderRadius: '9px 9px 6px 6px', background: '#c7b0e8', transition: 'height 0.25s ease' }} />
                            <div style={{ marginTop: '8px', fontSize: '13px', color: '#7b6b8b' }}>{weekdayLabels[index]}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div
                  onClick={() => {
                    setSelectedNoteCategory('all');
                    setSelectedCategory(null);
                    setSelectedProjectId(null);
                  }}
                  style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}
                >
                  <div style={{ fontSize: '28px', fontWeight: '400', color: '#33263f', marginBottom: '12px' }}>
                    {'\u041f\u043e\u0441\u043b\u0435\u0434\u043d\u0438\u0435 \u0437\u0430\u043c\u0435\u0442\u043a\u0438'}
                  </div>
                  <div style={{ display: 'grid', gap: '10px' }}>
                    {latestNotes.length > 0 ? latestNotes.map((note) => {
                      const noteTitle = (note?.title || '\u0411\u0435\u0437 \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u044f').trim();
                      const noteText = stripHtml(note?.text);
                      return (
                        <div key={`home-note-${note.id}`} style={{ border: '1px solid #ece8f3', borderRadius: '10px', padding: '8px 10px', background: '#fcfbff', height: '86px', overflow: 'hidden' }}>
                          <div style={{ fontSize: '15px', fontWeight: '400', color: '#3b2f4d', marginBottom: '6px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {noteTitle}
                          </div>
                          <div
                            style={{
                              fontSize: '13px',
                              color: '#6f6280',
                              lineHeight: 1.35,
                              whiteSpace: 'pre-line',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              display: '-webkit-box',
                              WebkitLineClamp: 3,
                              WebkitBoxOrient: 'vertical'
                            }}
                          >
                            {noteText || '\u041f\u0443\u0441\u0442\u0430\u044f \u0437\u0430\u043c\u0435\u0442\u043a\u0430'}
                          </div>
                        </div>
                      );
                    }) : (
                      <div style={{ border: '1px dashed #dccfed', borderRadius: '10px', padding: '16px', color: '#7a6b8a', fontSize: '14px' }}>
                        {'\u041f\u043e\u043a\u0430 \u043d\u0435\u0442 \u0437\u0430\u043c\u0435\u0442\u043e\u043a'}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '16px', marginTop: '16px' }}>
                <div
                  onClick={() => {
                    setSelectedCategory('finances');
                    setSelectedNoteCategory(null);
                    setSelectedProjectId(null);
                  }}
                  style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}
                >
                  <div style={{ fontSize: '24px', fontWeight: '400', color: '#33263f', marginBottom: '12px' }}>
                    {'\u0424\u0438\u043d\u0430\u043d\u0441\u044b \u0437\u0430 \u043f\u0435\u0440\u0438\u043e\u0434'}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '170px 1fr', gap: '14px', alignItems: 'center' }}>
                    <div style={{ width: '170px', height: '170px', borderRadius: '50%', background: donutGradient, position: 'relative', justifySelf: 'center' }}>
                      <div style={{ position: 'absolute', inset: '30px', borderRadius: '50%', background: '#fff' }} />
                    </div>
                    <div>
                      <div style={{ color: '#7a6b8a', fontSize: '12px', marginBottom: '4px' }}>{'\u0421\u0430\u043c\u0430\u044f \u0437\u0430\u0442\u0440\u0430\u0442\u043d\u0430\u044f \u043a\u0430\u0442\u0435\u0433\u043e\u0440\u0438\u044f'}</div>
                      <div style={{ color: '#352a45', fontSize: '23px', marginBottom: '8px' }}>
                        {topExpenseCategory ? `${topExpenseCategory.name} (${topExpenseCategory.percent}%)` : '-'}
                      </div>
                      <div style={{ color: '#7a6b8a', fontSize: '12px', marginBottom: '4px' }}>{'\u0421\u0430\u043c\u044b\u0439 \u0437\u0430\u0442\u0440\u0430\u0442\u043d\u044b\u0439 \u0434\u0435\u043d\u044c'}</div>
                      <div style={{ color: '#352a45', fontSize: '23px', marginBottom: '8px' }}>
                        {topExpenseDayLabel}
                      </div>
                      <div style={{ color: '#7a6b8a', fontSize: '12px', marginBottom: '6px' }}>{'\u0414\u043e\u043b\u044f \u043a\u0440\u0443\u043f\u043d\u0435\u0439\u0448\u0435\u0439 \u043a\u0430\u0442\u0435\u0433\u043e\u0440\u0438\u0438'}</div>
                      <div style={{ background: '#f1edf7', borderRadius: '999px', height: '8px', marginBottom: '6px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${topExpenseCategoryShare}%`, background: topExpenseCategory?.color || '#c7b0e8', borderRadius: '999px' }} />
                      </div>
                      <div style={{ color: '#6f6280', fontSize: '16px' }}>{`${topExpenseCategoryShare}%`}</div>
                      {topExpenseDayAmount > 0 && (
                        <div style={{ color: '#7a6b8a', fontSize: '12px', marginTop: '6px' }}>
                          {`\u041f\u043e\u0442\u0440\u0430\u0447\u0435\u043d\u043e: ${formatRub(topExpenseDayAmount)}`}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px 16px', marginTop: '12px', borderTop: '1px solid #f1edf7', paddingTop: '10px' }}>
                    {expenseCategoryStats.length > 0 ? expenseCategoryStats.map((item) => (
                      <div key={`expense-legend-${item.name}`} style={{ display: 'flex', alignItems: 'center', color: '#6f6280', fontSize: '13px', minWidth: 0 }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: item.color, marginRight: '8px' }} />
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {`${item.name} (${item.percent}%)`}
                        </span>
                      </div>
                    )) : (
                      <div style={{ color: '#7a6b8a', fontSize: '14px' }}>{'\u041d\u0435\u0442 \u0440\u0430\u0441\u0445\u043e\u0434\u043e\u0432 \u0437\u0430 \u043f\u0435\u0440\u0438\u043e\u0434'}</div>
                    )}
                  </div>
                </div>

                <div
                  style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px' }}
                >
                  <div
                    onClick={() => {
                      setSelectedCategory('projects');
                      setSelectedNoteCategory(null);
                      setSelectedProjectId(null);
                    }}
                    style={{ fontSize: '24px', fontWeight: '400', color: '#33263f', marginBottom: '12px', cursor: 'pointer' }}
                  >
                    {'\u0410\u043a\u0442\u0438\u0432\u043d\u044b\u0435 \u043f\u0440\u043e\u0435\u043a\u0442\u044b'}
                  </div>
                  <div style={{ display: 'grid', gap: '10px' }}>
                    {activeProjectsForHome.length > 0 ? activeProjectsForHome.map((project) => (
                      <div
                        key={`home-project-${project.id}`}
                        onClick={() => {
                          setSelectedCategory('projects');
                          setSelectedNoteCategory(null);
                          setSelectedProjectId(project.id);
                        }}
                        style={{ border: '1px solid #ece8f3', borderRadius: '10px', padding: '10px 12px', background: '#fcfbff', cursor: 'pointer' }}
                      >
                        <div style={{ fontSize: '20px', color: '#352a45', marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {project.name}
                        </div>
                        <div style={{ fontSize: '14px', color: '#7a6b8a', marginBottom: '6px' }}>{`\u041f\u0440\u043e\u0433\u0440\u0435\u0441\u0441: ${project.progress}%`}</div>
                        <div style={{ background: '#efeaf7', borderRadius: '999px', height: '7px', marginBottom: '6px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${project.progress}%`, background: '#c7b0e8', borderRadius: '999px' }} />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ color: '#7a6b8a', fontSize: '14px' }}>{'\u041f\u0440\u0438\u0431\u044b\u043b\u044c'}</span>
                          <span style={{ color: project.profit >= 0 ? '#239a45' : '#5b466f', fontSize: '20px' }}>
                            {`${project.profit >= 0 ? '+' : '-'}${formatRub(Math.abs(project.profit))}`}
                          </span>
                        </div>
                      </div>
                    )) : (
                      <div style={{ border: '1px dashed #dccfed', borderRadius: '10px', padding: '16px', color: '#7a6b8a', fontSize: '14px' }}>
                        {'\u041d\u0435\u0442 \u0430\u043a\u0442\u0438\u0432\u043d\u044b\u0445 \u043f\u0440\u043e\u0435\u043a\u0442\u043e\u0432'}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <FinanceDateRangePicker
            isOpen={showHomeDateRangePicker}
            onClose={() => setShowHomeDateRangePicker(false)}
            onApply={handleHomeDateRangeApply}
            currentStartDate={homeDateRangeStart}
            currentEndDate={homeDateRangeEnd}
          />

          {selectedCategory === 'productivity' && (
            <ProductivityChartSection tasks={tasks} />
          )}

          {/* --- Р¤РёРЅР°РЅСЃС‹ --- */}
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
                      category: op.category || 'Р”СЂСѓРіРѕРµ'
                    });
                    setOperations(prev => [...prev, { ...newOp, id: newOp.id, amount: (newOp && newOp.type === 'expense') ? -Math.abs(Number(newOp.amount)) : Math.abs(Number(newOp.amount)) }]);
                  } catch (error) {
                    console.error('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё РѕРїРµСЂР°С†РёРё:', error);
                    alert('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё РѕРїРµСЂР°С†РёРё.');
                  }
                }}
              onUpdateFinanceCategory={updateFinanceCategory}
              onDeleteFinanceCategory={deleteFinanceCategory}
              onUpdateOperation={updateOperation}
              onDeleteOperation={deleteOperation}
            />
          )}

          {/* --- РџСЂРѕРµРєС‚С‹ --- */}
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

          {/* --- Р•СЃР»Рё РІС‹Р±СЂР°РЅС‹ Р·Р°РґР°С‡Рё --- */}
          {selectedNoteCategory === null && selectedCategory !== 'home' && selectedCategory !== 'productivity' && selectedCategory !== 'finances' && selectedCategory !== 'projects' && (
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
                <div className="calendar-container" style={{ flex: 1, marginTop: '4px' }}>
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
                <div className="histogram-container" style={{ flex: 1, marginTop: '4px' }}>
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

export default App;





