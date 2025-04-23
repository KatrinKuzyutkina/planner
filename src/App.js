import React, { useState, useEffect } from 'react';
import './App.css';
import './calendar-overrides.css';
import Sidebar from './Sidebar';
import TaskList from './TaskList';
import Calendar from 'react-calendar';
import { SketchPicker } from 'react-color';
import TaskHistogram from './TaskHistogram';
import ProductivityChartSection from './ProductivityChartSection';

import {
  getTasks, addTask as apiAddTask, updateTask as apiUpdateTask, deleteTask as apiDeleteTask,
  getCategories, addCategory as apiAddCategory, deleteCategory as apiDeleteCategory,
  getNoteCategories, addNoteCategory as apiAddNoteCategory, deleteNoteCategory as apiDeleteNoteCategory,
  getNotes, addNote as apiAddNote, updateNote as apiUpdateNote, deleteNote as apiDeleteNote,
  getSettings, updateSettings
} from './api';

function App() {
  const handleCategoryClick = (cat) => {
    setSelectedCategory(cat);
    setSelectedNoteCategory(null);
    localStorage.setItem('selectedCategory', cat);
    localStorage.setItem('selectedNoteCategory', 'null');
  };
  const handleNoteCategoryClick = (cat) => {
    setSelectedNoteCategory(cat);
    setSelectedCategory(null);
    localStorage.setItem('selectedNoteCategory', cat);
    localStorage.setItem('selectedCategory', '');
  };

  const [isFormVisible, setIsFormVisible] = useState(false);
  const [isDueDateTouched, setIsDueDateTouched] = useState(false);

  const handleCalendarDateChange = (date) => {
    setCalendarDate(date);
    const formattedDate = formatDateISO(date);
    const tasksForDate = getTasksByDate()[formattedDate] || [];
    setSelectedDateTasks(tasksForDate);
    setNewDueDate(formattedDate); 
  };
  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);
  const [newTask, setNewTask] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [newStartTime, setNewStartTime] = useState('');
  const [newEndTime, setNewEndTime] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [categories, setCategories] = useState([
    { name: 'Работа', color: '#ff69b4' },
    { name: 'Дом', color: '#90ee90' },
  ]);
  const [noteCategories, setNoteCategories] = useState([
    { name: 'Личные', color: '#87cefa' },
    { name: 'Работа', color: '#ff69b4' },
  ]);
  const [selectedCategory, setSelectedCategory] = useState(() => localStorage.getItem('selectedCategory') || 'all');
  const [selectedNoteCategory, setSelectedNoteCategory] = useState(() => {
    const val = localStorage.getItem('selectedNoteCategory');
    if (val === null || val === '' || val === 'null') return null;
    return val;
  });
  const [appBackgroundColor, setAppBackgroundColor] = useState('#ffffff');
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [tempBgColor, setTempBgColor] = useState(appBackgroundColor);
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedDateTasks, setSelectedDateTasks] = useState([]);
  const [editCalendarTaskIndex, setEditCalendarTaskIndex] = useState(null);
  const [editCalendarTaskData, setEditCalendarTaskData] = useState({});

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
      const [tasksData, categoriesData, noteCategoriesData, notesData, settingsData] = await Promise.all([
        getTasks(),
        getCategories(),
        getNoteCategories(),
        getNotes(),
        getSettings()
      ]);
      setTasks(tasksData);
      setCategories(categoriesData);
      setNoteCategories(noteCategoriesData);
      setNotes(notesData);
      if (settingsData.backgroundColor) setAppBackgroundColor(settingsData.backgroundColor);
    } catch (error) {
      console.error('Ошибка при загрузке данных:', error);
    }
  };

  useEffect(() => {
    setSelectedCategory('all');
    setSelectedNoteCategory(null);
    localStorage.setItem('selectedCategory', 'all');
    localStorage.setItem('selectedNoteCategory', 'null');
    fetchAllData();
  }, []);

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
      if (newCategory !== '') {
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
        category: categoryForTask
      });
      await fetchAllData();
      setNewTask('');
      setNewDueDate('');
      setNewStartTime('');
      setNewEndTime('');
      setNewCategory('');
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
  const editNote = async (id, newText) => {
    try {
      await apiUpdateNote(id, { text: newText });
      await fetchAllData();
    } catch (error) {
      alert('Ошибка при редактировании заметки.');
    }
  };

  const editTask = async (taskId, updatedTask) => {
    try {
      // Преобразуем дату в правильный формат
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


  const addNote = async (noteText, category) => {
    try {
      await apiAddNote({ text: noteText, category });
      await fetchAllData();
    } catch (error) {
      alert('Ошибка при добавлении заметки.');
    }
  };

  const filteredTasks =
    selectedCategory === 'all'
      ? tasks
      : selectedCategory === 'today'
      ? tasks.filter((task) => task.dueDate === todayFormatted)
      : selectedCategory === 'tomorrow'
      ? tasks.filter((task) => task.dueDate === tomorrowFormatted)
      : tasks.filter((task) => task.category === selectedCategory && task.category);

  const getTasksByDate = () => {
    const tasksByDate = {};
    const filteredTasksForCalendar =
      selectedCategory === 'all'
        ? tasks
        : selectedCategory === 'today'
        ? tasks.filter((task) => task.dueDate === todayFormatted)
        : selectedCategory === 'tomorrow'
        ? tasks.filter((task) => task.dueDate === tomorrowFormatted)
        : tasks.filter((task) => task.category === selectedCategory);
    filteredTasksForCalendar.forEach((task) => {
      if (!tasksByDate[task.dueDate]) {
        tasksByDate[task.dueDate] = [];
      }
      tasksByDate[task.dueDate].push(task);
    });
    return tasksByDate;
  };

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

  const tasksForHistogram = tasks.filter(task => task.dueDate && task.startTime && task.endTime);

  return (
    <div className="App" style={{ backgroundColor: showBgPicker ? tempBgColor : appBackgroundColor }}>
      <div className="container">
        {/* Кнопка-гамбургер для мобильных устройств */}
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
        {/* Sidebar с адаптивным поведением */}
        <div className={`sidebar-responsive${isSidebarOpen ? ' open' : ''}`}>
          <Sidebar
            categories={categories}
            onCategoryClick={(cat) => {
              setSelectedCategory(cat);
              setSelectedNoteCategory(null); // Показываем задачи
              setIsSidebarOpen(false);
            }}
            onAddCategory={addCategory}
            onDeleteCategory={deleteCategory}
            noteCategories={noteCategories}
            onNoteCategoryClick={(cat) => {
              setSelectedNoteCategory(cat);
              setSelectedCategory(null); // Показываем заметки
              setIsSidebarOpen(false);
            }}
            onAddNoteCategory={addNoteCategory}
            onDeleteNoteCategory={handleDeleteNoteCategory}
          />
          {/* Кнопка закрытия для мобильного меню */}
          <button
            className="sidebar-close-btn"
            onClick={toggleSidebar}
            aria-label="Закрыть меню"
            style={{
              display: typeof window !== 'undefined' && window.innerWidth <= 900 ? 'block' : 'none',
              position: 'absolute',
              top: 10,
              right: 10,
              background: 'transparent',
              border: 'none',
              fontSize: 32,
              color: '#333',
              zIndex: 2002,
              cursor: 'pointer',
            }}
          >×</button>
        </div>
        <div className="content">
          {/* Кнопка и палитра для смены фона */}
          <button className="bg-color-picker" onClick={() => setShowBgPicker(!showBgPicker)}>
            Изменить фон
          </button>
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

          {/* --- Если выбраны задачи --- */}
          {selectedNoteCategory === null && selectedCategory !== 'productivity' && (
            <>
              {/* --- TaskForm теперь сразу после кнопки-гамбургера --- */}
              <TaskForm
                newTask={newTask}
                newDueDate={newDueDate}
                newStartTime={newStartTime}
                newEndTime={newEndTime}
                newCategory={newCategory}
                categories={categories}
                onAddTask={addTask}
                onChangeTask={(e) => setNewTask(e.target.value)}
                onChangeDueDate={(e) => {
                  setNewDueDate(e.target.value);
                  setIsDueDateTouched(true);
                }}
                onChangeStartTime={(e) => setNewStartTime(e.target.value)}
                onChangeEndTime={(e) => setNewEndTime(e.target.value)}
                onChangeCategory={(e) => setNewCategory(e.target.value)}
                selectedCategory={selectedCategory}
                calendarDate={calendarDate}
                formatDateISO={formatDateISO}
                isDueDateTouched={isDueDateTouched}
                setIsDueDateTouched={setIsDueDateTouched}
                isFormVisible={isFormVisible}
                setIsFormVisible={setIsFormVisible}
              />
              {/* --- Далее календарь, гистограмма и списки --- */}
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
                <h4>Задачи на {formatDateISO(calendarDate)}</h4>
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
                      tasks={categoryTasksForDate}
                      categories={categories}
                      selectedCategory={selectedCategory}
                      onEditTask={(taskId, updatedTask) => editTask(taskId, updatedTask)}
                      onDeleteTask={deleteTask}
                    />
                  );
                })()}

              </div>
              {isMobile && (
                <TaskForm
                  newTask={newTask}
                  newDueDate={newDueDate}
                  newStartTime={newStartTime}
                  newEndTime={newEndTime}
                  newCategory={newCategory}
                  categories={categories}
                  onAddTask={addTask}
                  onChangeTask={(e) => setNewTask(e.target.value)}
                  onChangeDueDate={(e) => {
                    setNewDueDate(e.target.value);
                    setIsDueDateTouched(true);
                  }}
                  onChangeStartTime={(e) => setNewStartTime(e.target.value)}
                  onChangeEndTime={(e) => setNewEndTime(e.target.value)}
                  onChangeCategory={(e) => setNewCategory(e.target.value)}
                  selectedCategory={selectedCategory}
                  calendarDate={calendarDate}
                  formatDateISO={formatDateISO}
                  isDueDateTouched={isDueDateTouched}
                  setIsDueDateTouched={setIsDueDateTouched}
                  isFormVisible={isFormVisible}
                  setIsFormVisible={setIsFormVisible}
                />
              )}
            </>
          )}
          {/* --- Если выбраны заметки --- */}
          {selectedNoteCategory !== null && (
            <>
              <NotesForm
                onAddNote={addNote}
                noteCategories={noteCategories}
                selectedNoteCategory={selectedNoteCategory}
                onNoteCategoryChange={setSelectedNoteCategory}
              />
              <NotesList
                notes={selectedNoteCategory === 'all'
                  ? notes.filter(note => !note.category)
                  : notes.filter(note => note.category === selectedNoteCategory)}
                onEditNote={editNote}
                onDeleteNote={deleteNote}
                noteCategories={noteCategories}
                selectedNoteCategory={selectedNoteCategory}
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
  categories,
  onAddTask,
  onChangeTask,
  onChangeDueDate,
  onChangeStartTime,
  onChangeEndTime,
  onChangeCategory,
  selectedCategory,
  calendarDate,
  formatDateISO,
  isDueDateTouched,
  setIsDueDateTouched,
  isFormVisible,
  setIsFormVisible,
}) => {
  const [dateError, setDateError] = useState('');

  useEffect(() => {
    if (isFormVisible && (!newDueDate || !isDueDateTouched)) {
      onChangeDueDate({ target: { value: formatDateISO(calendarDate) } });
    }
  }, [isFormVisible, calendarDate, newDueDate, isDueDateTouched]);

  const handleAddButtonClick = () => {
    setIsFormVisible(true);
    setDateError('');
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    const result = await onAddTask();
    if (result === 'empty') {
      setDateError('Пожалуйста, укажите название задачи и её срок.');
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
          onClick={handleAddButtonClick}
          className="add-button"
          style={{
            padding: '8px 14px',
            border: '2px solid #adb5bd',
            borderRadius: '8%',
            cursor: 'pointer',
            backgroundColor: '#c7c3dc',
            color: 'black',
            fontSize: '18px',
            fontWeight: 'bold',
          }}
        >
          +
        </button>

        {isFormVisible && (
          <form
            onSubmit={handleSave}
            style={{
              marginLeft: '15px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              padding: '16px',
              backgroundColor: '#fdfdfe',
              border: '1px solid #d6d8db',
              borderRadius: '10px',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
            }}
          >
            <input
              type="text"
              value={newTask}
              onChange={onChangeTask}
              placeholder="Введите название задачи"
              style={{ ...pastelStyle, width: '400px' }}
            />
            <div style={{ display: 'flex', gap: '10px' }}>
              <input
                type="date"
                value={newDueDate}
                onChange={onChangeDueDate}
                style={{ ...pastelStyle, width: '200px' }}
              />
              <input
                type="time"
                value={newStartTime}
                onChange={onChangeStartTime}
                style={{ ...pastelStyle, width: '100px' }}
              />
              <input
                type="time"
                value={newEndTime}
                onChange={onChangeEndTime}
                style={{ ...pastelStyle, width: '100px' }}
              />
            </div>
            {dateError && <p style={{ color: '#d9534f', fontSize: '13px' }}>{dateError}</p>}
            {(selectedCategory === 'all' || selectedCategory === 'today' || selectedCategory === 'tomorrow') && (
              <select
                value={newCategory}
                onChange={onChangeCategory}
                style={{ ...pastelStyle, width: '400px' }}
              >
                <option value="">Выберите категорию (необязательно)</option>
                {categories.map((category) => (
                  <option key={category.name} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            )}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="submit"
                className="save-button"
                style={{
                  ...pastelStyle,
                  backgroundColor: 'white',
                  color: '#212529',
                  fontWeight: 'bold',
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
                  fontWeight: 'bold',
                  border: '1px solid #d1b8d9',
                }}
              >
                Отменить
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

const NotesForm = ({ onAddNote, noteCategories, selectedNoteCategory, onNoteCategoryChange }) => {
  const [noteText, setNoteText] = useState('');
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');

  const toggleForm = () => {
    setIsFormVisible(!isFormVisible);
    setNoteText('');
    setSelectedCategory('');
  };

  const addNote = async () => {
    if (noteText.trim() === '') return;
    const category = selectedNoteCategory === 'all' ? selectedCategory : selectedNoteCategory;
    await onAddNote(noteText, category);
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
          padding: '8px 14px',
          border: '2px solid #adb5bd',
          borderRadius: '8%',
          cursor: 'pointer',
          backgroundColor: '#c7c3dc',
          color: 'black',
          fontSize: '18px',
          fontWeight: 'bold',
        }}
      >
        +
      </button>

      {isFormVisible && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addNote();
          }}
          style={{
            marginTop: '15px',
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
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Введите текст заметки"
            style={{ ...pastelStyle, width: '98%', height: '100px', resize: 'none' }}
          />
          {selectedNoteCategory === 'all' && (
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{ ...pastelStyle, width: '30%' }}
            >
              <option value="">Выберите категорию</option>
              {noteCategories.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          )}
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="submit"
              disabled={!noteText.trim()}
              style={{
                ...pastelStyle,
                backgroundColor: 'white',
                color: '#212529',
                border: '1px solid #ced4da',
                cursor: 'pointer',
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

const NotesList = ({ notes, onEditNote, onDeleteNote, noteCategories, selectedNoteCategory }) => {
  const [editingNoteId, setEditingNoteId] = useState(null); 
  const [editedText, setEditedText] = useState(''); 

  const startEditing = (note) => {
    setEditingNoteId(note.id);
    setEditedText(note.text);
  };

  const saveEdit = async (id) => {
    if (editedText.trim() === '') return; 
    await onEditNote(id, editedText); 
    setEditingNoteId(null); 
  };

  return (
    <div className="notes-list">
      {/* Меняем заголовок */}
      {selectedNoteCategory === 'all' ? (
        <h3>Все заметки</h3>
      ) : (
        <h3>Категория: {selectedNoteCategory}</h3>
      )}

      {notes.map((note) => (
        <div
          key={note.id}
          className="note-item"
          style={{
            border: '2px solid', 
            borderColor: getNoteCategoryColor(note.category, noteCategories), 
            padding: '10px',
            borderRadius: '5px',
            marginBottom: '10px',
          }}
        >
          {/* Если заметка находится в режиме редактирования */}
          {editingNoteId === note.id ? (
            <div>
              <textarea
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                autoFocus
                style={{
                  width: '99%',
                  padding: '8px',
                  marginBottom: '10px',
                  resize: 'none',
                  border: 'none',
                  borderRadius: '4px',
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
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
                    marginRight: '100px',
                    marginTop: '70px',
                  }}
                  onMouseOver={(e) => (e.target.style.backgroundColor = '#ced4da')}
                  onMouseOut={(e) => (e.target.style.backgroundColor = '#e9ecef')}
                >
                  Сохранить
                </button>
                <button
                  onClick={() => setEditingNoteId(null)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '4px',
                    
                    marginRight: '5px',
                    marginTop: '70px',
                    backgroundColor: '#e6d6ea',
                    color: '#5a2c63',
                    border: '1px solid #d1b8d9',
                  }}
                  onMouseOver={(e) => (e.target.style.backgroundColor = '#f1b0b7')}
                  onMouseOut={(e) => (e.target.style.backgroundColor = '#f8d7da')}
                >
                  Отменить
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div
                style={{
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  marginBottom: '10px',
                }}
              >
                {note.text}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                <button
                  onClick={() => startEditing(note)}
                  style={{
                    padding: '6px 12px',
                    backgroundColor: '#e9ecef',
                    color: '#212529',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    transition: 'background-color 0.3s',
                    marginRight: '80px',
                  }}
                  onMouseOver={(e) => (e.target.style.backgroundColor = '#ced4da')}
                  onMouseOut={(e) => (e.target.style.backgroundColor = '#e9ecef')}
                >
                  Редактировать
                </button>
                <button
                  onClick={() => onDeleteNote(note.id)}
                  style={{
                    backgroundColor: '#e6d6ea',
                    color: '#5a2c63',
                    border: '1px solid #d1b8d9',
                    padding: '6px 12px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                  }}
                  onMouseOver={(e) => (e.target.style.backgroundColor = '#f1b0b7')}
                  onMouseOut={(e) => (e.target.style.backgroundColor = '#f8d7da')}
                >
                  Удалить
                </button>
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
