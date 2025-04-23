import React, { useState } from 'react';
import { SketchPicker } from 'react-color';
import './Sidebar.css';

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

  const pastelStyle = {
    borderRadius: '6px',
    padding: '0.4rem 0.8rem',
    fontSize: '14px',
    cursor: 'pointer',
  };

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
      <div className="sidebar-header">
        <h2>TakeWave</h2>
      </div>

      {/* Задачи */}
      <ul className="sidebar-main-list">
        <li className="sidebar-main-item">
          <span onClick={() => onCategoryClick('all')} style={{ cursor: 'pointer' }}>Все задачи</span>
          <button
            className="add-category-inline-btn"
            onClick={() => setShowTaskColorPicker(true)}
            style={{
              color: '#5a2c63',
              width: '24px',
              height: '24px',
              fontSize: '16px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
            title="Добавить категорию задач"
          >+</button>
        </li>
        {categories.map((category) => (
          <li
            key={category.id || category.name}
            onClick={() => onCategoryClick(category.name)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer'
            }}
          >
            <span style={{ color: category.color }}>●</span> {category.name}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteCategory(category.id);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#5a2c63',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
              title="Удалить категорию"
            >×</button>
          </li>
        ))}
      </ul>

      {showTaskColorPicker && (
        <div className="color-picker-left" style={{ marginBottom: '1rem' }}>
          <SketchPicker
            color={newTaskCategoryColor}
            onChangeComplete={(color) => setNewTaskCategoryColor(color.hex)}
            width={180}
            presetColors={['#f28b82', '#fbbc04', '#fff475', '#ccff90', '#a7ffeb', '#cbf0f8', '#aecbfa', '#d7aefb', '#fdcfe8']}
          />
          <input
            type="text"
            value={newTaskCategoryName}
            onChange={(e) => setNewTaskCategoryName(e.target.value)}
            placeholder="Название категории задач"
            style={{ marginTop: '0.5rem', padding: '0.4rem', borderRadius: '6px', border: '1px solid #ccc' }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <button
              style={{
                ...pastelStyle,
                backgroundColor: 'white',
                color: '#212529',
                border: '1px solid #ced4da',
              }}
              onClick={handleAddTaskCategory}
            >
              Добавить категорию
            </button>
            <button
              style={{
                ...pastelStyle,
                backgroundColor: '#e6d6ea',
                color: '#5a2c63',
                border: '1px solid #d1b8d9',
              }}
              onClick={handleTaskCancel}
            >
              Отмена
            </button>
          </div>
        </div>
      )}

      {/* Заметки */}
      <ul className="sidebar-main-list">
        <li className="sidebar-main-item">
          <span onClick={() => onNoteCategoryClick('all')} style={{ cursor: 'pointer' }}>Все заметки</span>
          <button
            className="add-category-inline-btn"
            onClick={() => setShowNoteColorPicker(true)}
            style={{
              color: '#5a2c63',
              width: '24px',
              height: '24px',
              fontSize: '16px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
            title="Добавить категорию заметок"
          >+</button>
        </li>
        {noteCategories.map((category) => (
          <li
            key={category.id || category.name}
            onClick={() => onNoteCategoryClick(category.name)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer'
            }}
          >
            <span style={{ color: category.color }}>●</span> {category.name}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteNoteCategory(category.id);
              }}
              style={{
                color: '#5a2c63',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
              title="Удалить категорию"
            >×</button>
          </li>
        ))}
      </ul>

      {showNoteColorPicker && (
        <div className="color-picker-left" style={{ marginBottom: '1rem' }}>
          <SketchPicker
            color={newNoteCategoryColor}
            onChangeComplete={(color) => setNewNoteCategoryColor(color.hex)}
            width={180}
            presetColors={['#f28b82', '#fbbc04', '#fff475', '#ccff90', '#a7ffeb', '#cbf0f8', '#aecbfa', '#d7aefb', '#fdcfe8']}
          />
          <input
            type="text"
            value={newNoteCategoryName}
            onChange={(e) => setNewNoteCategoryName(e.target.value)}
            placeholder="Название категории заметок"
            style={{ marginTop: '0.5rem', padding: '0.4rem', borderRadius: '6px', border: '1px solid #ccc' }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <button
              style={{
                ...pastelStyle,
                backgroundColor: 'white',
                color: '#212529',
                border: '1px solid #ced4da',
              }}
              onClick={handleAddNoteCategory}
            >
              Добавить категорию
            </button>
            <button
              style={{
                ...pastelStyle,
                backgroundColor: '#e6d6ea',
                color: '#5a2c63',
                border: '1px solid #d1b8d9',
              }}
              onClick={handleNoteCancel}
            >
              Отмена
            </button>
          </div>
        </div>
      )}

      {/* Диаграмма продуктивности */}
      <div>
        <ul>
          <li className="sidebar-main-item" onClick={() => onCategoryClick('productivity')} style={{ cursor: 'pointer' }}>
            Диаграмма продуктивности
          </li>
        </ul>
      </div>
    </div>
  );
};

export default Sidebar;
