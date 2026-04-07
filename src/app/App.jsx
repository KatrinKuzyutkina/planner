import React, { useState, useEffect, useRef } from 'react';
import '../style/App.css';
import '../style/calendar-overrides.css';
import '../style/Notes.css';
import '../style/Finance.css';
import Sidebar from './components/Sidebar';
import AiAssistantChat from '../features/assistant/components/AiAssistantChat';
import AppHeader from './components/AppHeader';
import AuthScreen from '../features/account/components/AuthScreen';
import SettingsModal from '../features/account/components/SettingsModal';
import TelegramLinkModal from '../features/account/components/TelegramLinkModal';
import AppContent from './components/AppContent';
import useAdminFeatures from './hooks/useAdminFeatures';
import useHomeDashboardMetrics from '../features/home/hooks/useHomeDashboardMetrics';

import {
  getTasks, addTask as apiAddTask, updateTask as apiUpdateTask, deleteTask as apiDeleteTask,
  getCategories, addCategory as apiAddCategory, deleteCategory as apiDeleteCategory,
  getNoteCategories, addNoteCategory as apiAddNoteCategory, deleteNoteCategory as apiDeleteNoteCategory,
  getNotes, addNote as apiAddNote, updateNote as apiUpdateNote, deleteNote as apiDeleteNote,
  getSettings, updateSettings,
  login as apiLogin, register as apiRegister, getMe as apiGetMe, logout as apiLogout,
  purchaseSubscription as apiPurchaseSubscription,
  updateAdminUserRole as apiUpdateAdminUserRole,
  updateUser as apiUpdateUser,
  getFinanceCategories as apiGetFinanceCategories,
  addFinanceCategory as apiAddFinanceCategory,
  updateFinanceCategory as apiUpdateFinanceCategory,
  deleteFinanceCategory as apiDeleteFinanceCategory,
  getFinanceOperations as apiGetFinanceOperations,
  addFinanceOperation as apiAddFinanceOperation,
  updateFinanceOperation as apiUpdateFinanceOperation,
  deleteFinanceOperation as apiDeleteFinanceOperation,
  // projects
  getProjects, addProject as apiAddProject, deleteProject as apiDeleteProject
} from '../shared/api/client';

function App() {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [isDueDateTouched, setIsDueDateTouched] = useState(false);

  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);
  const [notesProjectMap] = useState({}); // noteId -> projectId mapping
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isPurchasingSubscription, setIsPurchasingSubscription] = useState(false);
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
  const [showSettings, setShowSettings] = useState(false);
  const [operations, setOperations] = useState([]);
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [showTelegramModal, setShowTelegramModal] = useState(false);
  const [telegramCode, setTelegramCode] = useState('');
  const [showAssistantChat, setShowAssistantChat] = useState(false);
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [showHomeDateRangePicker, setShowHomeDateRangePicker] = useState(false);
  const [homeDateRangeStart, setHomeDateRangeStart] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  });
  const [homeDateRangeEnd, setHomeDateRangeEnd] = useState(() => new Date().toISOString().split('T')[0]);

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

  const [filterStatus, setFilterStatus] = useState('all'); 
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const filterDropdownRef = useRef(null);
  const {
    subscriptionPlans,
    setSubscriptionPlans,
    adminUsers,
    adminNotifications,
    adminWsStatus,
    setAdminUsers,
    setAdminNotifications,
    setAdminWsStatus,
    loadSubscriptionState,
    loadAdminData
  } = useAdminFeatures(currentUser);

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
    } catch (error) {
      console.error('Ошибка при загрузке данных:', error);
    }
  };

  // Начальная инициализация приложения выполняется один раз после монтирования.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    // Сброс выбора при старте
    setSelectedCategory('home');
    setSelectedNoteCategory(null);
    setSelectedProjectId(null);
    localStorage.setItem('selectedCategory', 'home');
    localStorage.setItem('selectedNoteCategory', 'null');

    // Проверяем, авторизован ли пользователь по токену
    (async () => {
      try {
        const me = await apiGetMe();
        setCurrentUser(me);
        await fetchAllData();
        await loadSubscriptionState();
        if (me?.role === 'admin') {
          await loadAdminData();
        }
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
      await loadSubscriptionState();
      const freshMe = await apiGetMe();
      setCurrentUser(freshMe);
      if (freshMe?.role === 'admin') {
        await loadAdminData();
      } else {
        setAdminUsers([]);
        setAdminNotifications([]);
      }
    } catch (err) {
      setAuthError(err?.message || ('Не удалось выполнить ' + (authMode === 'login' ? 'вход' : 'регистрацию')));
    }
  };

  const handleLogout = async () => {
    apiLogout();
    setCurrentUser(null);
    setSubscriptionPlans([]);
    setAdminUsers([]);
    setAdminNotifications([]);
    setAdminWsStatus('offline');
    setTasks([]);
    setNotes([]);
    setProjects([]);
    setSelectedProjectId(null);
    // Сбрасываем фон в белый для следующего входа
    setAppBackgroundColor('#ffffff');
  };

  const addTask = async () => {
    if (newTask.trim() === '' || newDueDate === '') {
      return 'empty';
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
      await apiDeleteTask(id);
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

  const handleSubscriptionPurchase = async (planId) => {
    try {
      setIsPurchasingSubscription(true);
      const data = await apiPurchaseSubscription(planId);
      if (data?.user) {
        setCurrentUser(data.user);
      } else {
        const me = await apiGetMe();
        setCurrentUser(me);
      }
      await loadSubscriptionState();
      alert('Подписка успешно оформлена');
    } catch (error) {
      alert(error?.message || 'Ошибка покупки подписки');
    } finally {
      setIsPurchasingSubscription(false);
    }
  };

  const handleAdminRoleChange = async (userId, role) => {
    try {
      await apiUpdateAdminUserRole(userId, role);
      await loadAdminData();
      const me = await apiGetMe();
      setCurrentUser(me);
    } catch (error) {
      alert(error?.message || 'Ошибка смены роли');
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
    setNewDueDate(formattedDate);
  };

  const getFilteredTasks = () => {
    if (filterStatus === 'completed') return tasks.filter(t => t.completed);
    if (filterStatus === 'incomplete') return tasks.filter(t => !t.completed);
    return tasks;
  };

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
  const homeMetrics = useHomeDashboardMetrics({
    tasks,
    projects,
    notes,
    operations,
    financeCategories,
    homeDateRangeStart,
    homeDateRangeEnd
  });
  const handleHomeDateRangeApply = (startDate, endDate) => {
    setHomeDateRangeStart(startDate);
    setHomeDateRangeEnd(endDate);
    setShowHomeDateRangePicker(false);
  };

  if (!currentUser) {
    return (
      <AuthScreen
        authMode={authMode}
        authUsername={authUsername}
        authPassword={authPassword}
        authError={authError}
        onSubmit={handleAuthSubmit}
        onUsernameChange={(e) => setAuthUsername(e.target.value)}
        onPasswordChange={(e) => setAuthPassword(e.target.value)}
        onToggleMode={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
      />
    );
  }

  return (
    <div className="App" style={{ backgroundColor: showBgPicker ? tempBgColor : appBackgroundColor }}>
      <div className="container">
        <AppHeader
          currentUser={currentUser}
          onOpenAssistant={() => setShowAssistantChat(true)}
          onOpenSettings={() => { setEditUsername(currentUser?.username || ''); setEditPassword(''); setShowSettings(true); }}
          onLogout={handleLogout}
          onToggleBgPicker={() => setShowBgPicker(!showBgPicker)}
        />

        <AiAssistantChat
          isOpen={showAssistantChat}
          onClose={() => setShowAssistantChat(false)}
          context={assistantContext}
          projectId={activeProjectId}
        />

        <SettingsModal
          isOpen={showSettings}
          currentUser={currentUser}
          editUsername={editUsername}
          editPassword={editPassword}
          onUsernameChange={(e) => setEditUsername(e.target.value)}
          onPasswordChange={(e) => setEditPassword(e.target.value)}
          onConnectTelegram={connectTelegram}
          subscriptionPlans={subscriptionPlans}
          isPurchasingSubscription={isPurchasingSubscription}
          onPurchaseSubscription={handleSubscriptionPurchase}
          adminUsers={adminUsers}
          adminNotifications={adminNotifications}
          adminWsStatus={adminWsStatus}
          onAdminRoleChange={handleAdminRoleChange}
          onClose={() => setShowSettings(false)}
          onSave={saveSettings}
        />

        <TelegramLinkModal
          isOpen={showTelegramModal}
          telegramCode={telegramCode}
          onClose={() => setShowTelegramModal(false)}
        />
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
        
        <AppContent
          showBgPicker={showBgPicker}
          tempBgColor={tempBgColor}
          setTempBgColor={setTempBgColor}
          appBackgroundColor={appBackgroundColor}
          setShowBgPicker={setShowBgPicker}
          saveBgColor={saveBgColor}
          selectedCategory={selectedCategory}
          selectedNoteCategory={selectedNoteCategory}
          setSelectedCategory={setSelectedCategory}
          setSelectedNoteCategory={setSelectedNoteCategory}
          setSelectedProjectId={setSelectedProjectId}
          showHomeDateRangePicker={showHomeDateRangePicker}
          setShowHomeDateRangePicker={setShowHomeDateRangePicker}
          handleHomeDateRangeApply={handleHomeDateRangeApply}
          homeDateRangeStart={homeDateRangeStart}
          homeDateRangeEnd={homeDateRangeEnd}
          homeMetrics={homeMetrics}
          tasks={tasks}
          financeCategories={financeCategories}
          navigateToTask={navigateToTask}
          navigateToProject={navigateToProject}
          addFinanceCategory={addFinanceCategory}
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
          updateFinanceCategory={updateFinanceCategory}
          deleteFinanceCategory={deleteFinanceCategory}
          updateOperation={updateOperation}
          deleteOperation={deleteOperation}
          projects={projects}
          addProject={addProject}
          deleteProject={deleteProject}
          selectedProjectId={selectedProjectId}
          categories={categories}
          noteCategories={noteCategories}
          fetchAllData={fetchAllData}
          newTask={newTask}
          newDueDate={newDueDate}
          newStartTime={newStartTime}
          newEndTime={newEndTime}
          newCategory={newCategory}
          newFinanceType={newFinanceType}
          newFinanceAmount={newFinanceAmount}
          newFinanceCategory={newFinanceCategory}
          addTask={addTask}
          setNewTask={setNewTask}
          setNewDueDate={setNewDueDate}
          setIsDueDateTouched={setIsDueDateTouched}
          setNewStartTime={setNewStartTime}
          setNewEndTime={setNewEndTime}
          setNewCategory={setNewCategory}
          setNewFinanceType={setNewFinanceType}
          setNewFinanceAmount={setNewFinanceAmount}
          setNewFinanceCategory={setNewFinanceCategory}
          calendarDate={calendarDate}
          formatDateISO={formatDateISO}
          isDueDateTouched={isDueDateTouched}
          isFormVisible={isFormVisible}
          setIsFormVisible={setIsFormVisible}
          handleCalendarDateChange={handleCalendarDateChange}
          filteredTasks={filteredTasks}
          filterDropdownRef={filterDropdownRef}
          filterStatus={filterStatus}
          isFilterDropdownOpen={isFilterDropdownOpen}
          setFilterStatus={setFilterStatus}
          setIsFilterDropdownOpen={setIsFilterDropdownOpen}
          getFilteredTasks={getFilteredTasks}
          editTask={editTask}
          deleteTask={deleteTask}
          notes={notes}
          notesProjectMap={notesProjectMap}
          addNote={addNote}
          editNote={editNote}
          deleteNote={deleteNote}
        />
      </div>
    </div>
  );
}

export default App;
