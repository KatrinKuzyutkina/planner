import React, { useState, useEffect } from 'react';
import './App.css';
import Sidebar from './Sidebar';
import TaskList from './TaskList';
import Calendar from 'react-calendar';
import { SketchPicker } from 'react-color';
import TaskHistogram from './TaskHistogram';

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
  
  
  const fetchTasks = async () => {
    try {
      const response = await fetch('http://localhost:3001/tasks');
      const data = await response.json();
      const formattedData = data.map(task => ({
        ...task,
        dueDate: task.due_date,
        startTime: task.start_time,
        endTime: task.end_time,
      }));
      setTasks(formattedData);
    } catch (error) {
      console.error('Ошибка при загрузке задач:', error);
    }
  };
  
  
  useEffect(() => {
    fetchTasks(); // Загрузка задач при запуске приложения
  }, []);

  useEffect(() => {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  }, [tasks, selectedCategory]);

  useEffect(() => {
    const formattedDate = formatDateISO(calendarDate);
    const tasksForDate = getTasksByDate()[formattedDate] || [];
    setSelectedDateTasks(tasksForDate);
  }, [selectedCategory, calendarDate, tasks]);

  useEffect(() => {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  }, [tasks]);
  const addTask = async () => {
    if (newTask.trim() === '' || newDueDate === '') {
      alert('Пожалуйста, укажите название задачи и её срок.');
      return false; // Возвращаем false, чтобы форма не закрывалась
    }
  
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selectedDate = new Date(newDueDate);
    selectedDate.setHours(0, 0, 0, 0);
  
    if (selectedDate < today) {
      alert('Нельзя добавить задачу на прошедшую дату.');
      return false; // Возвращаем false, чтобы форма не закрывалась
    }
  
    const newTaskObj = {
      title: newTask,
      dueDate: newDueDate,
      startTime: newStartTime,
      endTime: newEndTime,
      category: newCategory,
      completed: false,
    };
  
    try {
      const response = await fetch('http://localhost:3001/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTaskObj),
      });
  
      if (!response.ok) {
        throw new Error('Ошибка при добавлении задачи');
      }
  
      const data = await response.json();
      setTasks([...tasks, { ...newTaskObj, id: data.id }]);
      setNewTask('');
      setNewDueDate('');
      setNewStartTime('');
      setNewEndTime('');
      setNewCategory('');
  
      return true; // Возвращаем true, чтобы форма закрывалась
    } catch (error) {
      console.error('Ошибка при добавлении задачи:', error);
      return false; // Возвращаем false, чтобы форма не закрывалась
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

  
  const deleteTask = async (index) => {
    const taskToDelete = tasks[index]; // Получаем задачу, которую нужно удалить
    try {
      // Отправляем запрос на сервер для удаления задачи из базы данных
      const response = await fetch(`http://localhost:3001/tasks/${taskToDelete.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Ошибка при удалении задачи');
  
      // Удаляем задачу из локального состояния
      const updatedTasks = tasks.filter((_, i) => i !== index);
      setTasks(updatedTasks);
    } catch (error) {
      console.error('Ошибка при удалении задачи:', error);
    }
  };
  const saveEditCalendarTask = () => {
    if (!editCalendarTaskData.title || !editCalendarTaskData.dueDate) {
      alert('Пожалуйста, укажите название задачи и её срок.');
      return;
    }
  
    const updatedTask = { ...selectedDateTasks[editCalendarTaskIndex], ...editCalendarTaskData };
    const updatedTasks = tasks.map((task, index) =>
      selectedDateTasks.includes(task) && selectedDateTasks.indexOf(task) === editCalendarTaskIndex
        ? updatedTask
        : task
    );
  
    setTasks(updatedTasks);
    setEditCalendarTaskIndex(null); // Закрываем диалог редактирования
  };

  const handleDateChange = (date) => {
    setCalendarDate(date);
    const formattedDate = formatDateISO(date);
    const tasksForDate = getTasksByDate()[formattedDate] || [];
    setSelectedDateTasks(tasksForDate);
  };

  const addNote = (noteText, category) => {
    if (noteText.trim() === '') return;
    const newNote = {
      text: noteText,
      id: Date.now(),
      category: category || '', // Используем переданную категорию
    };
    setNotes([...notes, newNote]);
  };

  const filteredNotes =
    selectedNoteCategory === 'all'
      ? notes.filter((note) => !note.category) // Показываем только заметки без категории
      : notes.filter((note) => note.category === selectedNoteCategory);

  const editNote = (id, newText) => {
    const updatedNotes = notes.map((note) =>
      note.id === id ? { ...note, text: newText } : note
    );
    setNotes(updatedNotes);
  };
  const editTask = async (index, updatedTask) => {
    try {
      const response = await fetch(`http://localhost:3001/tasks/${updatedTask.id}`, {
        method: 'PUT', // Изменено с PATCH на PUT
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedTask),
      });
      
      const text = await response.text();
      if (!response.ok) {
        console.error("Ошибка от сервера:", text);
        throw new Error(`Ошибка сервера: ${response.status}`);
      }
      
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        console.error("Ответ сервера не в формате JSON:", text);
        return;
      }
      
      const updatedTasks = [...tasks];
      updatedTasks[index] = data.updatedTask || updatedTask;
      setTasks(updatedTasks);
    } catch (error) {
      console.error('Ошибка при редактировании задачи:', error);
      alert('Не удалось сохранить изменения.');
    }
  };
  
  const saveEdit = async () => {
    if (!editData.title || !editData.dueDate) {
      alert('Пожалуйста, укажите название задачи и её срок.');
      return;
    }
  
    // Находим задачу по её ID
    const taskToEdit = tasks.find((task) => task.id === editData.id);
    if (!taskToEdit) {
      console.error('Задача для редактирования не найдена');
      return;
    }
  
    // Создаем объект с обновленными данными, включая дату и время
    const updatedTask = { 
      ...taskToEdit, 
      ...editData,
      due_date: editData.dueDate,  // Убедитесь, что поле называется due_date
      start_time: editData.startTime,
      end_time: editData.endTime
    };
  
    try {
      const response = await fetch(`http://localhost:3001/tasks/${updatedTask.id}`, {
        method: 'PUT', // Используем PUT метод
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedTask),
      });
  
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Ошибка сервера: ${errorData.message}`);
      }
  
      // Обновляем локальное состояние после успешного обновления на сервере
      const updatedTasks = tasks.map((task) =>
        task.id === updatedTask.id ? updatedTask : task
      );
      setTasks(updatedTasks);
      setEditIndex(null); // Закрываем диалог редактирования
  
    } catch (error) {
      console.error('Ошибка при редактировании задачи:', error);
      alert('Не удалось сохранить изменения. Попробуйте еще раз.');
    }
  };
  const deleteNote = (id) => {
    const updatedNotes = notes.filter((note) => note.id !== id);
    setNotes(updatedNotes);
  };

  const saveBgColor = () => {
    setAppBackgroundColor(tempBgColor);
    setShowBgPicker(false);
  };

  const cancelBgChange = () => {
    setTempBgColor(appBackgroundColor); // Восстанавливаем предыдущий цвет
    setShowBgPicker(false); // Скрываем палитру цветов
  };

  const formatTime = (time) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':');
    return `${hours}:${minutes}`;
  };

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
  
  return (
    <div className="App" style={{ backgroundColor: showBgPicker ? tempBgColor : appBackgroundColor }}>
      <div className="container">
        {/* Боковое меню */}
        <Sidebar
          categories={categories}
          onCategoryClick={(category) => setSelectedCategory(category)}
          onAddCategory={(category) => setCategories([...categories, category])}
          onDeleteCategory={(categoryName) => {
            const updatedCategories = categories.filter((cat) => cat.name !== categoryName);
            setCategories(updatedCategories);
            const updatedTasks = tasks.filter((task) => task.category !== categoryName);
            setTasks(updatedTasks);
          }}
          noteCategories={noteCategories}
          onNoteCategoryClick={(category) => {
            setSelectedNoteCategory(category);
            setSelectedCategory('notes');
          }}
          onAddNoteCategory={(category) => setNoteCategories([...noteCategories, category])}
          onDeleteNoteCategory={(categoryName) => {
            const updatedCategories = noteCategories.filter((cat) => cat.name !== categoryName);
            setNoteCategories(updatedCategories);
            // Удаляем заметки, принадлежащие удаляемой категории
            const updatedNotes = notes.filter((note) => note.category !== categoryName);
            setNotes(updatedNotes);
            // Если удаляемая категория была выбрана - переходим на "Все заметки"
            if (selectedNoteCategory === categoryName) {
              setSelectedNoteCategory('all');
            }
          }}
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
              <button className="cancel-button" onClick={cancelBgChange}>Отмена</button>
            </div>
          </div>
        )}
        {/* Основной контент */}
        <div className="content">
          {/* Форма для добавления задачи или заметки */}
          {selectedCategory === 'notes' ? (
            <NotesForm
              onAddNote={addNote}
              noteCategories={noteCategories}
              selectedNoteCategory={selectedNoteCategory}
              onNoteCategoryChange={(category) => setSelectedNoteCategory(category)}
            />
          ) : (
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
          )}
          {/* Список задач или заметок */}
          {selectedCategory === 'notes' ? (
            <NotesList
              notes={filteredNotes}
              onEditNote={editNote}
              onDeleteNote={deleteNote}
              noteCategories={noteCategories}
              selectedNoteCategory={selectedNoteCategory} // Передаем выбранную категорию
            />
          ) : (
            <TaskList
              tasks={filteredTasks}
              categories={categories}
              selectedCategory={selectedCategory}
              onEditTask={editTask}
              onDeleteTask={deleteTask}
              onSaveEdit={saveEdit}
            />
          )}
          {/* Контейнер для календаря и гистограммы - показываем только для задач */}
          {selectedCategory !== 'notes' && (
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
                    tasks={selectedDateTasks}
                    categories={categories}
                  />
                </div>
              </div>
            </div>
          )}
          {/* Список задач на выбранную дату - показываем только для задач */}
          {selectedCategory !== 'notes' && selectedDateTasks.length > 0 && (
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
                            const updatedTasks = tasks.map((t, i) => (i === index ? updatedTask : t));
                            setTasks(updatedTasks);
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
                            const updatedTasks = tasks.filter((_, i) => i !== index);
                            setTasks(updatedTasks);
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

  const handleSave = async () => {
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

    // Вызываем функцию добавления задачи и ждём результат
    const success = await onAddTask();

    if (success) {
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
                type="button"
                onClick={handleSave}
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
    </div>
  );
};

const NotesForm = ({ onAddNote, noteCategories, selectedNoteCategory, onNoteCategoryChange }) => {
  const [noteText, setNoteText] = useState('');
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(''); // Состояние для выбранной категории

  const toggleForm = () => {
    setIsFormVisible(!isFormVisible);
    setNoteText('');
    setSelectedCategory(''); // Сбрасываем выбранную категорию
  };

  const addNote = () => {
    if (noteText.trim() === '') return;
    // Если выбрана конкретная категория - автоматически назначаем эту категорию
    const category = selectedNoteCategory === 'all' ? selectedCategory : selectedNoteCategory;
    onAddNote(noteText, category); // Передаем текст и категорию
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
          {/* Показываем выпадающий список категорий только если выбрана категория "Все заметки" */}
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
                opacity: noteText.trim() ? 1 : 0.5, // Меняем прозрачность если текст пустой
              }}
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
              }}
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

  // Сохранить изменения
  const saveEdit = (id) => {
    if (editedText.trim() === '') return; // Не сохраняем пустые заметки
    onEditNote(id, editedText); // Передаем изменения в родительский компонент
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