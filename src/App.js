import React, { useState, useEffect } from 'react';
import './App.css';
import Sidebar from './Sidebar';
import TaskList from './TaskList';
import Calendar from 'react-calendar';
import { SketchPicker } from 'react-color';
import {
  getTasks, addTask as apiAddTask, updateTask as apiUpdateTask, deleteTask as apiDeleteTask,
  getCategories, addCategory as apiAddCategory, deleteCategory as apiDeleteCategory,
  getNoteCategories, addNoteCategory as apiAddNoteCategory, deleteNoteCategory as apiDeleteNoteCategory,
  getNotes, addNote as apiAddNote, updateNote as apiUpdateNote, deleteNote as apiDeleteNote,
  getSettings, updateSettings as apiUpdateSettings
} from './api';

function App() {
  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);
  const [newTask, setNewTask] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [newStartTime, setNewStartTime] = useState('');
  const [newEndTime, setNewEndTime] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [categories, setCategories] = useState([]);
  const [noteCategories, setNoteCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [appBackgroundColor, setAppBackgroundColor] = useState('#ffffff');
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [tempBgColor, setTempBgColor] = useState(appBackgroundColor);
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedDateTasks, setSelectedDateTasks] = useState([]);
  const [dateError, setDateError] = useState('');
  const [newNoteCategory, setNewNoteCategory] = useState('');

  useEffect(() => {
    async function fetchData() {
      try {
        const cats = await getCategories();
        setCategories(Array.isArray(cats) ? cats : []);
        const noteCats = await getNoteCategories();
        setNoteCategories(Array.isArray(noteCats) ? noteCats : []);
        setTasks(await getTasks());
        setNotes(await getNotes());
        const settings = await getSettings();
        if (settings && settings.bg_color) setAppBackgroundColor(settings.bg_color);
      } catch (err) {
        console.error('Ошибка загрузки данных:', err);
      }
    }
    fetchData();
  }, []);

  useEffect(() => {
    (async () => {
      const settings = await getSettings();
      if (settings && settings.bg_color) {
        setAppBackgroundColor(settings.bg_color);
      }
    })();
  }, []);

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

  const addTask = async () => {
    if (newTask.trim() === '' || newDueDate === '') {
      alert('Пожалуйста, укажите название задачи и её срок.');
      return;
    }
    let categoryToAssign =
      selectedCategory === 'all' || selectedCategory === 'today' || selectedCategory === 'tomorrow'
        ? newCategory
        : selectedCategory;
    let categoryObj = categories.find(c => c.name === categoryToAssign);
    const newTaskObj = {
      title: newTask,
      due_date: newDueDate, // строка YYYY-MM-DD
      start_time: newStartTime,
      end_time: newEndTime,
      category_id: categoryObj ? categoryObj.id : null,
      completed: false,
    };
    try {
      await apiAddTask(newTaskObj);
      setTasks(await getTasks());
      setNewTask('');
      setNewDueDate('');
      setNewStartTime('');
      setNewEndTime('');
      setNewCategory('');
    } catch (err) {
      alert('Ошибка добавления задачи! Проверьте заполненность всех полей и наличие категорий.');
      console.error(err);
    }
  };

  const addNote = async (noteText) => {
    if (noteText.trim() === '') return;
    let cat = safeNoteCategories.find(c => c.name === (isNoteCategory ? selectedCategory : newNoteCategory));
    let category_id = cat ? cat.id : null;
    if (!category_id) {
      alert('Выберите категорию заметок!');
      return;
    }
    await apiAddNote({ text: noteText, category_id });
    setNotes(await getNotes());
  };

  const editNote = async (id, newText) => {
    await apiUpdateNote(id, { text: newText, category_id: null });
    setNotes(await getNotes());
  };

  const deleteNote = async (id) => {
    await apiDeleteNote(id);
    setNotes(await getNotes());
  };

  const handleBgColorChange = async (color) => {
    setAppBackgroundColor(color);
    await apiUpdateSettings({ bg_color: color });
  };

  const saveBgColor = async () => {
    try {
      await apiUpdateSettings({ bg_color: tempBgColor });
      setAppBackgroundColor(tempBgColor);
      setShowBgPicker(false);
    } catch (err) {
      alert('Ошибка сохранения цвета фона!');
    }
  };

  const cancelBgChange = () => {
    setTempBgColor(appBackgroundColor);
    setShowBgPicker(false);
  };

  const filteredTasks =
    selectedCategory === 'all'
      ? tasks
      : selectedCategory === 'today'
      ? tasks.filter((task) => task.due_date === todayFormatted)
      : selectedCategory === 'tomorrow'
      ? tasks.filter((task) => task.due_date === tomorrowFormatted)
      : selectedCategory === 'notes'
      ? []
      : tasks.filter((task) => {
          const cat = categories.find(c => c.name === selectedCategory);
          return cat && task.category_id === cat.id;
        });

  const getTasksByDate = () => {
    const tasksByDate = {};
    tasks.forEach((task) => {
      if (!tasksByDate[task.due_date]) {
        tasksByDate[task.due_date] = [];
      }
      tasksByDate[task.due_date].push(task);
    });
    return tasksByDate;
  };

  const handleDateChange = (date) => {
    setCalendarDate(date);
    const formattedDate = formatDateISO(date);
    const tasksForDate = getTasksByDate()[formattedDate] || [];
    setSelectedDateTasks(tasksForDate);
  };

  const handleDeleteTask = async (taskId) => {
    await apiDeleteTask(taskId);
    setTasks(await getTasks());
  };

  const handleEditTask = async (taskId, updatedTask) => {
    let categoryObj = categories.find(c => c.name === updatedTask.category);
    let category_id = categoryObj ? categoryObj.id : updatedTask.category_id;
    await apiUpdateTask(taskId, {
      id: taskId,
      title: updatedTask.title,
      due_date: updatedTask.due_date,
      start_time: updatedTask.start_time,
      end_time: updatedTask.end_time,
      category_id,
      completed: updatedTask.completed
    });
    setTasks(await getTasks());
  };

  const handleDeleteCategory = async (categoryId, type = 'task') => {
    await apiDeleteCategory(categoryId);
    setCategories(await getCategories());
    setTasks(await getTasks());
    if (type === 'task' && selectedCategory && categories.find(cat => cat.id === categoryId && cat.name === selectedCategory)) {
      setSelectedCategory('all');
    }
    if (type === 'note' && selectedCategory && noteCategories.find(cat => cat.id === categoryId && cat.name === selectedCategory)) {
      setSelectedCategory('notes');
    }
  };

  const handleDeleteNoteCategory = async (categoryId) => {
    await apiDeleteNoteCategory(categoryId);
    setNoteCategories(await getNoteCategories());
    if (selectedCategory && noteCategories.find(cat => cat.id === categoryId && cat.name === selectedCategory)) {
      setSelectedCategory('notes');
    }
  };

  const safeNoteCategories = Array.isArray(noteCategories) ? noteCategories.filter(cat => cat && typeof cat.id !== 'undefined') : [];
  const safeNotes = Array.isArray(notes) ? notes.filter(note => note && typeof note.id !== 'undefined') : [];

  const isNoteCategory = safeNoteCategories.some(cat => cat.name === selectedCategory);
  const filteredNotes = isNoteCategory
    ? safeNotes.filter(note => note.category_id === safeNoteCategories.find(cat => cat.name === selectedCategory).id)
    : safeNotes;

  return (
    <div className="App" style={{ backgroundColor: showBgPicker ? tempBgColor : appBackgroundColor }}>
      <div className="container">
        {/* Боковое меню */}
        <Sidebar
          categories={Array.isArray(categories) ? categories : []}
          noteCategories={safeNoteCategories}
          onCategoryClick={(category) => setSelectedCategory(category)}
          onAddCategory={async (category) => {
            await apiAddCategory(category);
            setCategories(await getCategories());
          }}
          onAddNoteCategory={async (category) => {
            await apiAddNoteCategory(category);
            setNoteCategories(await getNoteCategories());
          }}
          onDeleteCategory={handleDeleteCategory}
          onDeleteNoteCategory={handleDeleteNoteCategory}
          onBgColorChange={handleBgColorChange}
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
          {isNoteCategory || selectedCategory === 'notes' ? (
            <NotesForm
              onAddNote={addNote}
              noteCategories={safeNoteCategories}
              selectedCategory={selectedCategory}
              onChangeCategory={e => setNewNoteCategory(e.target.value)}
              newNoteCategory={newNoteCategory}
            />
          ) : (
            <TaskForm
              newTask={newTask}
              newDueDate={newDueDate}
              newStartTime={newStartTime}
              newEndTime={newEndTime}
              newCategory={newCategory}
              categories={Array.isArray(categories) ? categories : []}
              onAddTask={addTask}
              onChangeTask={(e) => setNewTask(e.target.value)}
              onChangeDueDate={(e) => setNewDueDate(e.target.value)}
              onChangeStartTime={(e) => setNewStartTime(e.target.value)}
              onChangeEndTime={(e) => setNewEndTime(e.target.value)}
              onChangeCategory={(e) => setNewCategory(e.target.value)}
              selectedCategory={selectedCategory}
              dateError={dateError}
              setDateError={setDateError}
            />
          )}
          {/* Список задач или заметок */}
          {isNoteCategory || selectedCategory === 'notes' ? (
            <NotesList
              notes={filteredNotes}
              onEditNote={editNote}
              onDeleteNote={deleteNote}
            />
          ) : (
            <TaskList
              tasks={filteredTasks}
              categories={Array.isArray(categories) ? categories : []}
              selectedCategory={selectedCategory}
              onEditTask={handleEditTask}
              onDeleteTask={handleDeleteTask}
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
                      {task.start_time} - {task.end_time}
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
  dateError,
  setDateError,
}) => {
  const [isFormVisible, setIsFormVisible] = useState(false);

  const handleAddButtonClick = () => {
    setIsFormVisible(true);
    setDateError('');
  };

  const handleSave = async () => {
    if (newTask.trim() === '' || newDueDate === '') {
      alert('Пожалуйста, укажите название задачи и её срок.');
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

    await onAddTask();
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

const NotesForm = ({ onAddNote, noteCategories, selectedCategory, onChangeCategory, newNoteCategory }) => (
  <div className="notes-form">
    <form onSubmit={e => { e.preventDefault(); onAddNote(e.target.elements.noteText.value); e.target.reset(); }}>
      <textarea name="noteText" placeholder="Текст заметки" />
      {/* Показываем выбор категории только если выбрана не конкретная категория заметок */}
      {!noteCategories.some(cat => cat.name === selectedCategory) && (
        <select value={newNoteCategory} onChange={onChangeCategory}>
          <option value="">Выберите категорию заметок</option>
          {noteCategories.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
        </select>
      )}
      <button type="submit">Добавить заметку</button>
    </form>
  </div>
);

const NotesList = ({ notes, onEditNote, onDeleteNote }) => (
  <div className="notes-list">
    {notes.map(note => (
      <div key={note.id} className="note-item">
        <textarea
          defaultValue={note.text}
          onBlur={e => onEditNote(note.id, e.target.value)}
        />
        <button onClick={() => onDeleteNote(note.id)}>Удалить</button>
      </div>
    ))}
  </div>
);

export default App;