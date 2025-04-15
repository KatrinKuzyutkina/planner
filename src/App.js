import React, { useState, useEffect } from 'react';
import './App.css';
import Sidebar from './Sidebar';
import TaskList from './TaskList';
import Calendar from 'react-calendar';
import { SketchPicker } from 'react-color';
import TaskHistogram from './TaskHistogram';

import {
  getTasks, addTask as apiAddTask, updateTask as apiUpdateTask, deleteTask as apiDeleteTask,
  getCategories, addCategory as apiAddCategory, deleteCategory as apiDeleteCategory,
  getNoteCategories, addNoteCategory as apiAddNoteCategory, deleteNoteCategory as apiDeleteNoteCategory,
  getNotes, addNote as apiAddNote, updateNote as apiUpdateNote, deleteNote as apiDeleteNote,
  getSettings, updateSettings
} from './api';

function App() {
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
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedNoteCategory, setSelectedNoteCategory] = useState('all');
  const [appBackgroundColor, setAppBackgroundColor] = useState('#ffffff');
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [tempBgColor, setTempBgColor] = useState(appBackgroundColor);
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedDateTasks, setSelectedDateTasks] = useState([]);
  const [editCalendarTaskIndex, setEditCalendarTaskIndex] = useState(null);
  const [editCalendarTaskData, setEditCalendarTaskData] = useState({});

  const [activeTab, setActiveTab] = useState('tasks'); // 'tasks', 'notes', 'categories', 'noteCategories'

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

  const [editIndex, setEditIndex] = useState(null); // Индекс редактируемой задачи
  const [editData, setEditData] = useState({});    // Временные данные для редактирования

  const openEditDialog = (index, task) => {
    setEditIndex(index);
    setEditData({
      id: task.id, // Добавьте ID задачи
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
    fetchAllData();
  }, []);

  const addTask = async () => {
    if (newTask.trim() === '' || newDueDate === '') {
      alert('Пожалуйста, укажите название задачи и её срок.');
      return false;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selectedDate = new Date(newDueDate);
    selectedDate.setHours(0, 0, 0, 0);
    if (selectedDate < today) {
      alert('Нельзя добавить задачу на прошедшую дату.');
      return false;
    }
    if (newStartTime && newEndTime && newStartTime > newEndTime) {
      alert('Время начала не может быть позже времени окончания.');
      return false;
    }
    const taskObj = {
      title: newTask,
      dueDate: newDueDate,
      startTime: newStartTime,
      endTime: newEndTime,
      category: newCategory,
      completed: false
    };
    try {
      await apiAddTask(taskObj);
      await fetchAllData();
      setNewTask(''); setNewDueDate(''); setNewStartTime(''); setNewEndTime(''); setNewCategory('');
    } catch (error) {
      alert('Ошибка при добавлении задачи.');
    }
  };

  const deleteTask = async (id) => {
    try {
      await apiDeleteTask(id);
      await fetchAllData();
    } catch (error) {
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

  const deleteNoteCategory = async (id) => {
    try {
      await apiDeleteNoteCategory(id);
      await fetchAllData();
    } catch (error) {
      alert('Ошибка при удалении категории заметок.');
    }
  };

  const saveBgColor = async () => {
    try {
      await updateSettings({ backgroundColor: tempBgColor });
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

  const filteredTasks =
    selectedCategory === 'all'
      ? tasks
      : selectedCategory === 'today'
      ? tasks.filter((task) => task.dueDate === todayFormatted)
      : selectedCategory === 'tomorrow'
      ? tasks.filter((task) => task.dueDate === tomorrowFormatted)
      : tasks.filter((task) => task.category === selectedCategory);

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

  const handleDateChange = (date) => {
    setCalendarDate(date);
    const formattedDate = formatDateISO(date);
    const tasksForDate = getTasksByDate()[formattedDate] || [];
    setSelectedDateTasks(tasksForDate);
  };

  const tasksForHistogram = tasks.filter(task => task.dueDate && task.startTime && task.endTime);

  const openTasksTab = () => setActiveTab('tasks');
  const openNotesTab = () => setActiveTab('notes');
  const openCategoriesTab = () => setActiveTab('categories');
  const openNoteCategoriesTab = () => setActiveTab('noteCategories');

  return (
    <div className="App" style={{ backgroundColor: showBgPicker ? tempBgColor : appBackgroundColor }}>
      <div className="container">
        {/* Боковое меню */}
        <Sidebar
          categories={categories}
          onCategoryClick={setSelectedCategory}
          onAddCategory={addCategory}
          onDeleteCategory={deleteCategory}
          noteCategories={noteCategories}
          onNoteCategoryClick={setSelectedNoteCategory}
          onAddNoteCategory={addNoteCategory}
          onDeleteNoteCategory={deleteNoteCategory}
        />
        {/* Кнопка для изменения цвета фона */}
        <button className="bg-color-picker" onClick={() => setShowBgPicker(!showBgPicker)}>
          Изменить фон
        </button>
        {showBgPicker && (
          <div className="color-picker-right">
            <SketchPicker color={tempBgColor} onChangeComplete={(color) => setTempBgColor(color.hex)} />
            <div className="picker-buttons">
              <button className="save-button" onClick={saveBgColor}>Сохранить</button>
              <button className="cancel-button" onClick={() => {
                setTempBgColor(appBackgroundColor); // Восстанавливаем предыдущий цвет
                setShowBgPicker(false); // Скрываем палитру цветов
              }}>Отмена</button>
            </div>
          </div>
        )}
        {/* Основной контент */}
        <div className="content">
          {/* Вкладки */}
          <div className="tabs">
            <button onClick={openTasksTab} className={activeTab === 'tasks' ? 'active' : ''}>Задачи</button>
            <button onClick={openNotesTab} className={activeTab === 'notes' ? 'active' : ''}>Заметки</button>
            <button onClick={openCategoriesTab} className={activeTab === 'categories' ? 'active' : ''}>Категории задач</button>
            <button onClick={openNoteCategoriesTab} className={activeTab === 'noteCategories' ? 'active' : ''}>Категории заметок</button>
          </div>
          {/* Форма для добавления задачи или заметки */}
          {activeTab === 'tasks' ? (
            <TaskForm
              newTask={newTask}
              newDueDate={newDueDate}
              newStartTime={newStartTime}
              newEndTime={newEndTime}
              newCategory={newCategory}
              categories={categories}
              onAddTask={addTask}
              onChangeTask={(e) => setNewTask(e.target.value)}
              onChangeDueDate={(e) => setNewDueDate(e.target.value)}
              onChangeStartTime={(e) => setNewStartTime(e.target.value)}
              onChangeEndTime={(e) => setNewEndTime(e.target.value)}
              onChangeCategory={(e) => setNewCategory(e.target.value)}
              selectedCategory={selectedCategory}
            />
          ) : activeTab === 'notes' ? (
            <NotesForm
              onAddNote={addNote}
              noteCategories={noteCategories}
              selectedNoteCategory={selectedNoteCategory}
              onNoteCategoryChange={(category) => setSelectedNoteCategory(category)}
            />
          ) : activeTab === 'categories' ? (
            <Sidebar
              categories={categories}
              onCategoryClick={setSelectedCategory}
              onAddCategory={addCategory}
              onDeleteCategory={deleteCategory}
            />
          ) : activeTab === 'noteCategories' ? (
            <Sidebar
              noteCategories={noteCategories}
              onNoteCategoryClick={setSelectedNoteCategory}
              onAddNoteCategory={addNoteCategory}
              onDeleteNoteCategory={deleteNoteCategory}
            />
          ) : null}
          {/* Список задач или заметок */}
          {activeTab === 'tasks' ? (
            <TaskList
              tasks={filteredTasks}
              categories={categories}
              selectedCategory={selectedCategory}
              onEditTask={(index, updatedTask) => {
                try {
                  apiUpdateTask(updatedTask.id, updatedTask);
                  fetchAllData();
                } catch (error) {
                  alert('Ошибка при редактировании задачи.');
                }
              }}
              onDeleteTask={deleteTask}
            />
          ) : activeTab === 'notes' ? (
            <NotesList
              notes={notes.filter((note) => !note.category) || []}
              onEditNote={editNote}
              onDeleteNote={deleteNote}
              noteCategories={noteCategories}
              selectedNoteCategory={selectedNoteCategory} // Передаем выбранную категорию
            />
          ) : null}
          {/* Контейнер для календаря и гистограммы - показываем только для задач */}
          {activeTab === 'tasks' && (
            <div style={{ display: 'flex', gap: '20px', marginTop: '20px' }}>
              {/* Левая колонка: Календарь */}
              <div className="calendar-container">
                <h4>Календарь задач</h4>
                <Calendar
                  onChange={handleDateChange}
                  value={calendarDate}
                  locale="ru-RU"
                  formatShortWeekday={(locale, date) => {
                    const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
                    return days[(date.getDay() + 6) % 7];
                  }}
                  tileContent={({ date, view }) => {
                    if (view === 'month') {
                      const formattedDate = formatDateISO(date);
                      const tasksForDate = getTasksByDate()[formattedDate] || [];
                      return tasksForDate.length > 0 ? (
                        <div className="calendar-task-count">+{tasksForDate.length}</div>
                      ) : null;
                    }
                    return null;
                  }}
                  tileClassName={({ date, view }) => {
                    if (view === 'month') {
                      const isCurrentMonth = date.getMonth() === calendarDate.getMonth();
                      return isCurrentMonth ? '' : 'other-month';
                    }
                    return '';
                  }}
                />
              </div>
              {/* Правая колонка: Гистограмма задач */}
              <div style={{ flex: 1 }}>
                <h4>Гистограмма задач</h4>
                <div className="histogram-container">
                  <TaskHistogram
                    tasks={tasksForHistogram}
                    categories={categories}
                  />
                </div>
              </div>
            </div>
          )}
          {/* Список задач на выбранную дату - показываем только для задач */}
          {activeTab === 'tasks' && selectedDateTasks.length > 0 && (
            <div className="selected-date-tasks" style={{ marginTop: '20px' }}>
              <h4>Задачи на {formatDateISO(calendarDate)}</h4>
              <ul className="task-list">
                {selectedDateTasks.map((task, index) => {
                  const categoryColor = categories.find((cat) => cat.name === task.category)?.color || '#000';
                  const startTimeFormatted = task.startTime ? formatTime(task.startTime) : '';
                  const endTimeFormatted = task.endTime ? formatTime(task.endTime) : '';
                  return (
                    <li
                      key={index}
                      className={`task-item ${task.completed ? 'completed' : ''}`}
                      style={{
                        borderColor: categoryColor,
                        backgroundColor: lightenColor(categoryColor, 120),
                      }}
                    >
                      <div>
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={() => {
                            const updatedTask = { ...task, completed: !task.completed };
                            apiUpdateTask(updatedTask.id, updatedTask);
                            fetchAllData();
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
                        <span style={{ marginRight: '10px', color: '#555' }}>{task.dueDate}</span>
                        <button onClick={() => openEditCalendarDialog(index, task)}>Редактировать</button>
                        <button
                          onClick={() => {
                            deleteTask(task.id);
                          }}
                        >
                          Удалить
                        </button>
                      </div>
                      {editCalendarTaskIndex === index && (
                        <div className="edit-dialog">
                          {/* Код диалога редактирования */}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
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
}) => {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [dateError, setDateError] = useState('');

  const handleAddButtonClick = () => {
    setIsFormVisible(true);
    setDateError('');
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (newTask.trim() === '' || newDueDate === '') {
      setDateError('Пожалуйста, укажите название задачи и её срок.');
      return;
    }

    const today = new Date();
    const selectedDateStart = new Date(`${newDueDate}T${newStartTime}`);
    const selectedDateEnd = new Date(`${newDueDate}T${newEndTime}`);
    const todayStartOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    if (selectedDateStart < todayStartOfDay) {
      setDateError('Нельзя добавить задачу на прошедшую дату.');
      return;
    }

    if (selectedDateStart > selectedDateEnd) {
      setDateError('Время начала должно быть раньше времени окончания.');
      return;
    }

    const success = await onAddTask();
    if (success !== false) {
      setIsFormVisible(false); // Закрываем форму только при успешном добавлении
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
  };

  return (
    <div className="task-form">
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <button
          type="button"
          onClick={handleAddButtonClick}
          className="add-button"
          style={{
            padding: '6px 10px',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            backgroundColor: '#e9ecef',
            color: '#212529',
          }}
        >
          <span className="plus-icon">+</span>
        </button>

        {isFormVisible && (
          <div style={{ marginLeft: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <input
              type="text"
              value={newTask}
              onChange={onChangeTask}
              placeholder="Введите название задачи"
              style={{ width: '400px', padding: '8px' }}
            />
            <div style={{ display: 'flex', gap: '10px' }}>
              <input
                type="date"
                value={newDueDate}
                onChange={onChangeDueDate}
                placeholder="Дата задачи"
                style={{ width: '200px', padding: '8px' }}
              />
              <input
                type="time"
                value={newStartTime}
                onChange={onChangeStartTime}
                placeholder="Время начала"
                style={{ width: '100px', padding: '8px' }}
              />
              <input
                type="time"
                value={newEndTime}
                onChange={onChangeEndTime}
                placeholder="Время окончания"
                style={{ width: '100px', padding: '8px' }}
              />
            </div>
            {dateError && <p style={{ color: 'red', fontSize: '12px' }}>{dateError}</p>}
            {(selectedCategory === 'all' || selectedCategory === 'today' || selectedCategory === 'tomorrow') && (
              <select
                value={newCategory}
                onChange={onChangeCategory}
                style={{ width: '400px', padding: '8px' }}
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
                  padding: '6px 10px',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  backgroundColor: 'white',
                  color: 'black',
                  border: '1px solid #ccc',
                }}
              >
                Сохранить
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="cancel-button"
                style={{
                  padding: '6px 10px',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  backgroundColor: '#f8d7da',
                  color: '#721c24',
                }}
              >
                Отменить
              </button>
            </div>
          </div>
        )}
      </div>
      <form onSubmit={handleSave}>
        {/* ... */}
      </form>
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
    await onAddNote(noteText, category); // Передаем текст и категорию (API)
    toggleForm();
  };

  const cancelNote = () => {
    toggleForm();
  };

  return (
    <div className="notes-form">
      {/* Кнопка "+" для открытия формы */}
      <button
        className="add-note-button"
        onClick={toggleForm}
        style={{
          background: 'transparent',
          border: 'none',
          fontSize: '24px',
          cursor: 'pointer',
          color: '#6c757d',
          marginBottom: '10px',
        }}
      >
        +
      </button>
      {/* Форма добавления заметки */}
      {isFormVisible && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Введите текст заметки"
            style={{ width: '100%', height: '100px', padding: '8px' }}
          />
          {selectedNoteCategory === 'all' && (
            <select
              value={selectedCategory} // Привязываем значение к состоянию
              onChange={(e) => setSelectedCategory(e.target.value)} // Обновляем состояние
              style={{ width: '100%', padding: '8px' }}
            >
              <option value="">Выберите категорию</option>
              {noteCategories.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          )}
          {/* Кнопки действий */}
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={addNote}
              disabled={!noteText.trim()} // Делаем кнопку неактивной, если текст пустой
              style={{
                padding: '6px 12px',
                backgroundColor: '#e9ecef',
                color: '#212529',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                transition: 'background-color 0.3s',
                marginRight: '90px',
                marginTop: '10px',
              }}
              onMouseOver={(e) => (e.target.style.backgroundColor = '#ced4da')}
              onMouseOut={(e) => (e.target.style.backgroundColor = '#e9ecef')}
            >
              Сохранить
            </button>
            <button
              onClick={cancelNote}
              style={{
                padding: '6px 12px',
                backgroundColor: '#f8d7da',
                color: '#721c24',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                transition: 'background-color 0.3s',
                marginTop: '10px',
              }}
              onMouseOver={(e) => (e.target.style.backgroundColor = '#f1b0b7')}
              onMouseOut={(e) => (e.target.style.backgroundColor = '#f8d7da')}
            >
              Отменить
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const NotesList = ({ notes, onEditNote, onDeleteNote, noteCategories, selectedNoteCategory }) => {
  const [editingNoteId, setEditingNoteId] = useState(null); // ID заметки, которую редактируем
  const [editedText, setEditedText] = useState(''); // Текст редактируемой заметки

  // Начать редактирование заметки
  const startEditing = (note) => {
    setEditingNoteId(note.id);
    setEditedText(note.text);
  };

  // Сохранить изменения через API
  const saveEdit = async (id) => {
    if (editedText.trim() === '') return; // Не сохраняем пустые заметки
    await onEditNote(id, editedText); // Передаем изменения в родительский компонент (API)
    setEditingNoteId(null); // Завершаем режим редактирования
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
            border: '2px solid', // Добавляем рамку
            borderColor: getNoteCategoryColor(note.category, noteCategories), // Цвет рамки из категории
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
                  width: '100%',
                  padding: '8px',
                  marginBottom: '10px',
                  resize: 'none',
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                <button
                  onClick={() => saveEdit(note.id)}
                  style={{
                    padding: '6px 12px',
                    backgroundColor: '#e9ecef',
                    color: '#212529',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    transition: 'background-color 0.3s',
                    marginRight: '90px',
                    marginTop: '10px',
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
                    backgroundColor: '#f8d7da',
                    color: '#721c24',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    transition: 'background-color 0.3s',
                    marginTop: '10px',
                  }}
                  onMouseOver={(e) => (e.target.style.backgroundColor = '#f1b0b7')}
                  onMouseOut={(e) => (e.target.style.backgroundColor = '#f8d7da')}
                >
                  Отменить
                </button>
              </div>
            </div>
          ) : (
            // Если заметка не редактируется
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
                    padding: '6px 12px',
                    backgroundColor: '#f8d7da',
                    color: '#721c24',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    transition: 'background-color 0.3s',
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

// Функция для получения цвета категории
const getNoteCategoryColor = (categoryName, categories) => {
  const category = categories.find((cat) => cat.name === categoryName);
  return category ? category.color : '#ccc'; // Если категория не найдена, используем серый цвет
};

export default App;
