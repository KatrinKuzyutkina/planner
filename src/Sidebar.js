import React, { useState } from 'react';
import { SketchPicker } from 'react-color';

<<<<<<< HEAD
const Sidebar = ({
  categories,
  onCategoryClick,
  onAddCategory,
  onDeleteCategory,
  noteCategories,
  onNoteCategoryClick,
  onAddNoteCategory,
  onDeleteNoteCategory,
}) => {
  const [showTaskColorPicker, setShowTaskColorPicker] = useState(false);
  const [newTaskCategoryName, setNewTaskCategoryName] = useState('');
  const [newTaskCategoryColor, setNewTaskCategoryColor] = useState('#ffffff');
  const [showNoteColorPicker, setShowNoteColorPicker] = useState(false);
  const [newNoteCategoryName, setNewNoteCategoryName] = useState('');
  const [newNoteCategoryColor, setNewNoteCategoryColor] = useState('#ffffff');

  const handleAddTaskCategory = () => {
    if (newTaskCategoryName && !categories.some((cat) => cat.name === newTaskCategoryName)) {
      onAddCategory({ name: newTaskCategoryName, color: newTaskCategoryColor });
    }
    setShowTaskColorPicker(false);
    setNewTaskCategoryName('');
    setNewTaskCategoryColor('#ffffff');
  };

  const handleTaskCancel = () => {
    setShowTaskColorPicker(false);
    setNewTaskCategoryName('');
    setNewTaskCategoryColor('#ffffff');
  };

  const handleAddNoteCategory = () => {
    if (newNoteCategoryName && !noteCategories.some((cat) => cat.name === newNoteCategoryName)) {
      onAddNoteCategory({ name: newNoteCategoryName, color: newNoteCategoryColor });
    }
    setShowNoteColorPicker(false);
=======
const Sidebar = ({ categories, noteCategories, onCategoryClick, onAddCategory, onAddNoteCategory, onDeleteCategory, onDeleteNoteCategory }) => {
  const [showTaskCatPicker, setShowTaskCatPicker] = useState(false);
  const [showNoteCatPicker, setShowNoteCatPicker] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('#ffffff');
  const [newNoteCategoryName, setNewNoteCategoryName] = useState('');
  const [newNoteCategoryColor, setNewNoteCategoryColor] = useState('#ffffff');

  const formatDate = (date) => {
    const options = { day: 'numeric', month: 'long', year: 'numeric' };
    return date.toLocaleDateString('ru-RU', options);
  };

  const today = new Date(); 
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1); 

  const todayFormatted = formatDate(today);
  const tomorrowFormatted = formatDate(tomorrow);

  const handleTodayClick = () => {
    onCategoryClick('today'); 
  };

  const handleTomorrowClick = () => {
    onCategoryClick('tomorrow'); 
  };

  const handleAddCategory = async () => {
    if (newCategoryName && !categories.some((cat) => cat.name === newCategoryName)) {
      await onAddCategory({ name: newCategoryName, color: newCategoryColor, type: 'task' });
    }
    setShowTaskCatPicker(false);
    setNewCategoryName('');
    setNewCategoryColor('#ffffff');
  };

  const handleAddNoteCategory = async () => {
    if (newNoteCategoryName && !noteCategories.some((cat) => cat.name === newNoteCategoryName)) {
      await onAddNoteCategory({ name: newNoteCategoryName, color: newNoteCategoryColor, type: 'note' });
    }
    setShowNoteCatPicker(false);
>>>>>>> 9a02766f97ed06b50c1f1d94512931c7c724058f
    setNewNoteCategoryName('');
    setNewNoteCategoryColor('#ffffff');
  };

<<<<<<< HEAD
  const handleNoteCancel = () => {
    setShowNoteColorPicker(false);
=======
  const handleCancel = () => {
    setShowTaskCatPicker(false);
    setShowNoteCatPicker(false);
    setNewCategoryName('');
    setNewCategoryColor('#ffffff');
>>>>>>> 9a02766f97ed06b50c1f1d94512931c7c724058f
    setNewNoteCategoryName('');
    setNewNoteCategoryColor('#ffffff');
  };

  return (
    <div className="sidebar">
      {/* Заголовок */}
      <div className="sidebar-header">
        <h2>TakeWave</h2>
<<<<<<< HEAD
      </div>
      
      {/* Раздел "Задачи" */}
      <div>
        <h3>Задачи</h3>
        <ul>
          <li onClick={() => onCategoryClick('all')}>Все задачи</li>
        </ul>
        
        {/* Убраны вкладки Сегодня и Завтра */}
        
        <button
          className="add-category-button"
          onClick={() => setShowTaskColorPicker(true)}
        >
          + 
        </button>
        {showTaskColorPicker && (
          <div className="color-picker-left">
            <SketchPicker
              color={newTaskCategoryColor}
              onChangeComplete={(color) => setNewTaskCategoryColor(color.hex)}
            />
            <input
              type="text"
              value={newTaskCategoryName}
              onChange={(e) => setNewTaskCategoryName(e.target.value)}
              placeholder="Название категории задач"
            />
            <div className="buttons-container">
              <button className="add-button" onClick={handleAddTaskCategory}>
                Добавить категорию
              </button>
              <button className="cancel-button" onClick={handleTaskCancel}>
                Отмена
              </button>
            </div>
          </div>
        )}
        <ul>
          {categories.map((category) => (
            <li key={category.name} onClick={() => onCategoryClick(category.name)}>
              <span style={{ color: category.color }}>●</span> {category.name}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteCategory(category.name);
                }}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      </div>
      
      <div>
      <h3>Заметки</h3>
      <ul>
        <li onClick={() => onNoteCategoryClick('all')}>Все заметки</li>
      </ul>
      <button
        className="add-note-category-button"
        onClick={() => setShowNoteColorPicker(true)}
      >
        +
      </button>
      {showNoteColorPicker && (
=======
        <button className="add-category-button" onClick={() => setShowTaskCatPicker(true)}>
          + Категория задач
        </button>
        <button className="add-category-button" onClick={() => setShowNoteCatPicker(true)}>
          + Категория заметок
        </button>
      </div>
      {showTaskCatPicker && (
>>>>>>> 9a02766f97ed06b50c1f1d94512931c7c724058f
        <div className="color-picker-left">
          <SketchPicker
            color={newNoteCategoryColor}
            onChangeComplete={(color) => setNewNoteCategoryColor(color.hex)}
          />
          <input
            type="text"
<<<<<<< HEAD
            value={newNoteCategoryName}
            onChange={(e) => setNewNoteCategoryName(e.target.value)}
            placeholder="Название категории заметок"
=======
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Название категории задач"
>>>>>>> 9a02766f97ed06b50c1f1d94512931c7c724058f
          />
          <div className="buttons-container">
            <button className="add-button" onClick={handleAddNoteCategory}>
              Добавить категорию
            </button>
            <button className="cancel-button" onClick={handleNoteCancel}>
              Отмена
            </button>
          </div>
        </div>
      )}
      {showNoteCatPicker && (
        <div className="color-picker-left">
          <SketchPicker
            color={newNoteCategoryColor}
            onChangeComplete={(color) => setNewNoteCategoryColor(color.hex)}
          />
          <input
            type="text"
            value={newNoteCategoryName}
            onChange={(e) => setNewNoteCategoryName(e.target.value)}
            placeholder="Название категории заметок"
          />
          <div className="buttons-container">
            <button className="add-button" onClick={handleAddNoteCategory}>
              Добавить категорию
            </button>
            <button className="cancel-button" onClick={handleCancel}>
              Отмена
            </button>
          </div>
        </div>
      )}
      <ul>
<<<<<<< HEAD
        {noteCategories.map((category) => (
          <li key={category.name} onClick={() => onNoteCategoryClick(category.name)}>
            <span style={{ color: category.color }}>●</span> {category.name}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteNoteCategory(category.name);
              }}
            >
              ×
            </button>
          </li>
        ))}
=======
        <li onClick={() => onCategoryClick('all')}>Все задачи</li>
        <li onClick={handleTodayClick}>Сегодня ({todayFormatted})</li>
        <li onClick={handleTomorrowClick}>Завтра ({tomorrowFormatted})</li>
        {categories.map((category) => (
          <li key={category.id} onClick={() => onCategoryClick(category.name)}>
            <span style={{ color: category.color }}>●</span> {category.name}
            <button onClick={(e) => { e.stopPropagation(); onDeleteCategory(category.id); }}>×</button>
          </li>
        ))}
        <li onClick={() => onCategoryClick('notes')}>Заметки</li>
        {noteCategories.map((category) => (
          <li key={category.id} onClick={() => onCategoryClick(category.name)}>
            <span style={{ color: category.color }}>●</span> {category.name}
            <button onClick={(e) => { e.stopPropagation(); onDeleteNoteCategory(category.id); }}>×</button>
          </li>
        ))}
        <li>Диаграмма продуктивности</li>
>>>>>>> 9a02766f97ed06b50c1f1d94512931c7c724058f
      </ul>
    </div>
      
      {/* Диаграмма продуктивности */}
      <div>
        <ul>
          <li>Диаграмма продуктивности</li>
        </ul>
      </div>
    </div>
  );
};

export default Sidebar;