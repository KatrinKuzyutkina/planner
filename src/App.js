import React, { useState, useEffect } from 'react';
import './App.css';
import Sidebar from './Sidebar';
import TaskList from './TaskList';
import Calendar from 'react-calendar';
import { SketchPicker } from 'react-color';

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
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [appBackgroundColor, setAppBackgroundColor] = useState('#ffffff');
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [tempBgColor, setTempBgColor] = useState(appBackgroundColor);
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedDateTasks, setSelectedDateTasks] = useState([]);

  // Функция для форматирования даты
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

  useEffect(() => {
    const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
    setTasks(storedTasks);
  }, []);

  useEffect(() => {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  }, [tasks]);

  // Проверка, существует ли выбранная категория
  useEffect(() => {
    if (
      selectedCategory !== 'all' &&
      selectedCategory !== 'today' &&
      selectedCategory !== 'tomorrow' &&
      !categories.some((cat) => cat.name === selectedCategory)
    ) {
      setSelectedCategory('all'); // Переключаемся на "Все задачи"
    }
  }, [categories, selectedCategory]);

  const addTask = () => {
    if (newTask.trim() === '' || newDueDate === '') {
      alert('Пожалуйста, укажите название задачи и её срок.');
      return;
    }
    const categoryToAssign =
      selectedCategory === 'all' || selectedCategory === 'today' || selectedCategory === 'tomorrow'
        ? newCategory
        : selectedCategory;

    const newTaskObj = {
      title: newTask,
      dueDate: newDueDate,
      startTime: newStartTime,
      endTime: newEndTime,
      category: categoryToAssign,
      completed: false,
    };
    setTasks([...tasks, newTaskObj]);
    setNewTask('');
    setNewDueDate('');
    setNewStartTime('');
    setNewEndTime('');
    setNewCategory('');
  };

  const filteredTasks =
    selectedCategory === 'all'
      ? tasks
      : selectedCategory === 'today'
      ? tasks.filter((task) => task.dueDate === todayFormatted)
      : selectedCategory === 'tomorrow'
      ? tasks.filter((task) => task.dueDate === tomorrowFormatted)
      : tasks.filter((task) => task.category === selectedCategory);

  // Группировка задач по датам
  const getTasksByDate = () => {
    const tasksByDate = {};
    tasks.forEach((task) => {
      if (!tasksByDate[task.dueDate]) {
        tasksByDate[task.dueDate] = [];
      }
      tasksByDate[task.dueDate].push(task);
    });
    return tasksByDate;
  };

  // Обработка выбора даты в календаре
  const handleDateChange = (date) => {
    setCalendarDate(date);
    const formattedDate = formatDateISO(date);
    const tasksForDate = getTasksByDate()[formattedDate] || [];
    setSelectedDateTasks(tasksForDate);
  };

  const addNote = (noteText) => {
    if (noteText.trim() === '') return;
    const newNote = {
      text: noteText,
      id: Date.now(),
    };
    setNotes([...notes, newNote]);
  };

  const editNote = (id, newText) => {
    const updatedNotes = notes.map((note) =>
      note.id === id ? { ...note, text: newText } : note
    );
    setNotes(updatedNotes);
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
    setTempBgColor(appBackgroundColor);
    setShowBgPicker(false);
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
        />
        {/* Кнопка для изменения цвета фона */}
        <button
          className="bg-color-picker"
          onClick={() => setShowBgPicker(!showBgPicker)}
        >
          Изменить фон
        </button>
        {/* Палитра для изменения цвета фона */}
        {showBgPicker && (
          <div className="color-picker-right">
            <SketchPicker
              color={tempBgColor}
              onChangeComplete={(color) => setTempBgColor(color.hex)}
            />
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
            <NotesForm onAddNote={addNote} />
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
              notes={notes}
              onEditNote={editNote}
              onDeleteNote={deleteNote}
            />
          ) : (
            <TaskList
              tasks={filteredTasks}
              categories={categories}
              selectedCategory={selectedCategory}
              onEditTask={(index, updatedTask) => {
                const updatedTasks = [...tasks];
                updatedTasks[index] = updatedTask;
                setTasks(updatedTasks);
              }}
              onDeleteTask={(index) => {
                const updatedTasks = tasks.filter((_, i) => i !== index);
                setTasks(updatedTasks);
              }}
            />
          )}
          {/* Календарь */}
          <div className="calendar-container">
            <h4>Календарь задач</h4>
            <Calendar
              onChange={handleDateChange}
              value={calendarDate}
              tileContent={({ date, view }) => {
                if (view === 'month') {
                  const formattedDate = formatDateISO(date);
                  const tasksForDate = getTasksByDate()[formattedDate] || [];
                  return tasksForDate.length > 0 ? (
                    <div className="calendar-tile">{tasksForDate.length}</div>
                  ) : null;
                }
                return null;
              }}
            />
          </div>
          {/* Отображение задач за выбранную дату */}
          {selectedDateTasks.length > 0 && (
            <div className="selected-date-tasks">
              <h4>Задачи на {formatDateISO(calendarDate)}</h4>
              <ul>
                {selectedDateTasks.map((task, index) => (
                  <li key={index}>
                    <span>{task.title}</span>
                    <span style={{ marginLeft: '10px', color: '#555' }}>
                      {task.startTime} - {task.endTime}
                    </span>
                  </li>
                ))}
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

  const handleSave = () => {
    if (newTask.trim() === '' || newDueDate === '') {
      alert('Пожалуйста, укажите название задачи и её срок.');
      return;
    }
    // Проверка на прошедшую дату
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

    onAddTask();
    setIsFormVisible(false);
    setDateError('');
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
        {/* Кнопка "+" для показа формы */}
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
        {/* Форма добавления задачи */}
        {isFormVisible && (
          <div style={{ marginLeft: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {/* Поле для названия задачи */}
            <input
              type="text"
              value={newTask}
              onChange={onChangeTask}
              placeholder="Введите название задачи"
              style={{ width: '400px', padding: '8px' }}
            />
            {/* Поле для срока задачи */}
            <div style={{ display: 'flex', gap: '10px' }}>
              {/* Поле для даты */}
              <input
                type="date"
                value={newDueDate}
                onChange={onChangeDueDate}
                placeholder="Дата задачи"
                style={{ width: '200px', padding: '8px' }}
              />
              {/* Поле для времени начала */}
              <input
                type="time"
                value={newStartTime}
                onChange={onChangeStartTime}
                placeholder="Время начала"
                style={{ width: '100px', padding: '8px' }}
              />
              {/* Поле для времени окончания */}
              <input
                type="time"
                value={newEndTime}
                onChange={onChangeEndTime}
                placeholder="Время окончания"
                style={{ width: '100px', padding: '8px' }}
              />
            </div>
            {dateError && <p style={{ color: 'red', fontSize: '12px' }}>{dateError}</p>}
            {/* Поле для категории (скрыто только для конкретных категорий) */}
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
            {/* Кнопки "Сохранить" и "Отменить" */}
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

const NotesForm = ({ onAddNote }) => {
  const [noteText, setNoteText] = useState('');

  const addNote = () => {
    if (noteText.trim() === '') return;
    onAddNote(noteText);
    setNoteText('');
  };

  return (
    <div className="notes-form">
      <form>
        <div className="form-header">
          <button type="button" onClick={addNote} className="add-button">
            <span className="plus-icon">+</span> Добавить заметку
          </button>
        </div>
        <textarea
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder="Введите текст заметки"
        />
      </form>
    </div>
  );
};

const NotesList = ({ notes, onEditNote, onDeleteNote }) => {
  return (
    <div className="notes-list">
      {notes.map((note) => (
        <div key={note.id} className="note-item">
          <textarea
            defaultValue={note.text}
            onBlur={(e) => onEditNote(note.id, e.target.value)}
          />
          <button onClick={() => onDeleteNote(note.id)}>Удалить</button>
        </div>
      ))}
    </div>
  );
};

export default App;