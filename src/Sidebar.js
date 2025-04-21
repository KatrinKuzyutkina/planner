import React, { useState } from 'react';
import { SketchPicker } from 'react-color';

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
    setNewNoteCategoryName('');
    setNewNoteCategoryColor('#ffffff');
  };

  const handleNoteCancel = () => {
    setShowNoteColorPicker(false);
    setNewNoteCategoryName('');
    setNewNoteCategoryColor('#ffffff');
  };

  return (
    <div className="sidebar">
      {/* Заголовок */}
      <div className="sidebar-header">
        <h2>TakeWave</h2>
      </div>
      
      {/* Список задач */}
      <ul className="sidebar-main-list">
        <li className="sidebar-main-item">
          <span onClick={() => onCategoryClick('all')} style={{cursor:'pointer'}}>Все задачи</span>
          <button
            className="add-category-inline-btn"
            onClick={() => setShowTaskColorPicker(true)}
            title="Добавить категорию задач"
          >+
          </button>
        </li>
        {categories.map((category) => (
          <li key={category.id || category.name} onClick={() => onCategoryClick(category.name)} style={{display:'flex',alignItems:'center',justifyContent:'space-between',cursor:'pointer'}}>
            <span style={{ color: category.color }}>●</span> {category.name}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteCategory(category.id);
              }}
              className="remove-category-btn"
              title="Удалить категорию"
              style={{fontWeight:'bold'}}
            >×</button>
          </li>
        ))}
      </ul>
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
      {/* Список заметок */}
      <ul className="sidebar-main-list">
        <li className="sidebar-main-item">
          <span onClick={() => onNoteCategoryClick('all')} style={{cursor:'pointer'}}>Все заметки</span>
          <button
            className="add-category-inline-btn"
            onClick={() => setShowNoteColorPicker(true)}
            title="Добавить категорию заметок"
          >+
          </button>
        </li>
        {noteCategories.map((category, index) => (
          <li key={category.id || category.name} onClick={() => onNoteCategoryClick(category.name)} style={{display:'flex',alignItems:'center',justifyContent:'space-between',cursor:'pointer'}}>
            <span style={{ color: category.color }}>●</span> {category.name}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteNoteCategory(category.id);
              }}
              className="remove-category-btn"
              title="Удалить категорию"
              style={{fontWeight:'bold'}}
            >×</button>
          </li>
        ))}
      </ul>
      {showNoteColorPicker && (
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
            <button className="cancel-button" onClick={handleNoteCancel}>
              Отмена
            </button>
          </div>
        </div>
      )}
      
      {/* Диаграмма продуктивности */}
      <div>
        <ul>
          <li className="sidebar-main-item" onClick={() => onCategoryClick('productivity')} style={{cursor:'pointer'}}>Диаграмма продуктивности</li>
        </ul>
      </div>
    </div>
  );
};

export default Sidebar;