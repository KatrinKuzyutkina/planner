import React, { useState } from 'react';
import { SketchPicker } from 'react-color';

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
    setNewNoteCategoryName('');
    setNewNoteCategoryColor('#ffffff');
  };

  const handleCancel = () => {
    setShowTaskCatPicker(false);
    setShowNoteCatPicker(false);
    setNewCategoryName('');
    setNewCategoryColor('#ffffff');
    setNewNoteCategoryName('');
    setNewNoteCategoryColor('#ffffff');
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2>TakeWave</h2>
        <button className="add-category-button" onClick={() => setShowTaskCatPicker(true)}>
          + Категория задач
        </button>
        <button className="add-category-button" onClick={() => setShowNoteCatPicker(true)}>
          + Категория заметок
        </button>
      </div>
      {showTaskCatPicker && (
        <div className="color-picker-left">
          <SketchPicker
            color={newCategoryColor}
            onChangeComplete={(color) => setNewCategoryColor(color.hex)}
          />
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Название категории задач"
          />
          <div className="buttons-container">
            <button className="add-button" onClick={handleAddCategory}>
              Добавить категорию
            </button>
            <button className="cancel-button" onClick={handleCancel}>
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
      </ul>
    </div>
  );
};

export default Sidebar;