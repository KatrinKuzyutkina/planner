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
            <li key={category.id} onClick={() => onCategoryClick(category.name)}>
              <span style={{ color: category.color }}>●</span> {category.name}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteCategory(category.id);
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
        <li onClick={() => onNoteCategoryClick('all')} style={{cursor:'pointer',fontWeight:'bold'}}>Все заметки</li>
      </ul>
      <button
        className="add-note-category-button"
        onClick={() => setShowNoteColorPicker(true)}
      >
        +
      </button>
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
      <ul>
        {noteCategories.map((category) => (
          <li key={category.id} onClick={() => onNoteCategoryClick(category.name)} style={{cursor:'pointer'}}>
            <span style={{ color: category.color }}>●</span> {category.name}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteNoteCategory(category.id);
              }}
            >
              ×
            </button>
          </li>
        ))}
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