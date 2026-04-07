import React, { useState } from 'react';
import { SketchPicker } from 'react-color';
import '../../style/Sidebar.css';

const Sidebar = ({
  categories,
  onCategoryClick,
  onAddCategory,
  onDeleteCategory,
  noteCategories,
  onNoteCategoryClick,
  onAddNoteCategory,
  onDeleteNoteCategory,
  selectedCategory,
  selectedNoteCategory,
}) => {
  const [showTaskColorPicker, setShowTaskColorPicker] = useState(false);
  const [showTaskCategories, setShowTaskCategories] = useState(false);
  const [newTaskCategoryName, setNewTaskCategoryName] = useState('');
  const [newTaskCategoryColor, setNewTaskCategoryColor] = useState('#ffffff');

  const [showNoteColorPicker, setShowNoteColorPicker] = useState(false);
  const [showNoteCategories, setShowNoteCategories] = useState(false);
  const [newNoteCategoryName, setNewNoteCategoryName] = useState('');
  const [newNoteCategoryColor, setNewNoteCategoryColor] = useState('#ffffff');

  const pastelStyle = {
    borderRadius: '6px',
    padding: '0.4rem 0.8rem',
    fontSize: '14px',
    cursor: 'pointer'
  };

  const handleAddTaskCategory = async () => {
    if (!newTaskCategoryName.trim()) {
      alert('Пожалуйста, введите название категории');
      return;
    }
    if ((categories || []).some((cat) => cat.name.toLowerCase() === newTaskCategoryName.toLowerCase())) {
      alert('Категория с таким названием уже существует');
      return;
    }

    try {
      await onAddCategory({ name: newTaskCategoryName, color: newTaskCategoryColor });
      setShowTaskColorPicker(false);
      setNewTaskCategoryName('');
      setNewTaskCategoryColor('#ffffff');
    } catch (error) {
      alert(`Ошибка при добавлении категории: ${error.message}`);
    }
  };

  const handleTaskCancel = () => {
    setShowTaskColorPicker(false);
    setNewTaskCategoryName('');
    setNewTaskCategoryColor('#ffffff');
  };

  const handleAddNoteCategory = async () => {
    if (!newNoteCategoryName.trim()) {
      alert('Пожалуйста, введите название категории');
      return;
    }
    if ((noteCategories || []).some((cat) => cat.name.toLowerCase() === newNoteCategoryName.toLowerCase())) {
      alert('Категория с таким названием уже существует');
      return;
    }

    try {
      await onAddNoteCategory({ name: newNoteCategoryName, color: newNoteCategoryColor });
      setShowNoteColorPicker(false);
      setNewNoteCategoryName('');
      setNewNoteCategoryColor('#ffffff');
    } catch (error) {
      alert(`Ошибка при добавлении категории: ${error.message}`);
    }
  };

  const handleNoteCancel = () => {
    setShowNoteColorPicker(false);
    setNewNoteCategoryName('');
    setNewNoteCategoryColor('#ffffff');
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2>TaskFlow</h2>
      </div>

      <ul className="sidebar-main-list">
        <li className={`sidebar-main-item ${selectedCategory === 'home' ? 'active' : ''}`} onClick={() => onCategoryClick('home')} style={{ cursor: 'pointer' }}>
          <span className="sidebar-item-label">Главная</span>
        </li>

        <li className={`sidebar-main-item ${selectedCategory === 'all' ? 'active' : ''}`}>
          <span className="sidebar-item-label" onClick={() => onCategoryClick('all')} style={{ cursor: 'pointer' }}>
            Все задачи
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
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
            >
              +
            </button>

            <button
              onClick={() => setShowTaskCategories((prev) => !prev)}
              style={{
                background: 'none',
                border: 'none',
                color: '#5a2c63',
                width: '20px',
                height: '20px',
                fontSize: '18px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                lineHeight: 1,
                padding: 0,
                position: 'relative',
                top: '-3px',
                transform: showTaskCategories ? 'rotate(180deg)' : 'rotate(0deg)',
                transformOrigin: '50% 50%',
                transition: 'transform 0.15s ease'
              }}
              title={showTaskCategories ? 'Скрыть категории задач' : 'Показать категории задач'}
            >
              ⌄
            </button>
          </div>
        </li>

        {showTaskCategories && (
          <li className={`sidebar-main-item ${selectedCategory === 'no-category' ? 'active' : ''}`} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ color: '#bbb', fontSize: '18px', marginRight: '4px' }}>●</span>
            <span className="sidebar-item-label" onClick={() => onCategoryClick('no-category')} style={{ cursor: 'pointer' }}>
              Задачи без категории
            </span>
          </li>
        )}

        {showTaskCategories && (categories || []).map((category) => (
          <li
            key={category.id || category.name}
            onClick={() => onCategoryClick(category.name)}
            className={`sidebar-main-item ${selectedCategory === category.name ? 'active' : ''}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer'
            }}
          >
            <span style={{ color: category.color }}>●</span>
            <span className="sidebar-item-label">{category.name}</span>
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
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      {showTaskColorPicker && (
        <div className="color-picker-left" style={{ marginBottom: '0.5rem', padding: '8px', width: '220px' }}>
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
            style={{
              marginTop: '0.4rem',
              padding: '0.25rem 0.5rem',
              borderRadius: '5px',
              border: '1px solid #ccc',
              width: '100%',
              fontSize: '13px',
              boxSizing: 'border-box'
            }}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.4rem', gap: '8px' }}>
            <button
              style={{
                ...pastelStyle,
                backgroundColor: 'white',
                color: '#212529',
                border: '1px solid #ced4da',
                padding: '0.3rem 0.7rem',
                fontSize: '13px',
                order: 1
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
                padding: '0.3rem 0.7rem',
                fontSize: '13px',
                order: 2
              }}
              onClick={handleTaskCancel}
            >
              Отмена
            </button>
          </div>
        </div>
      )}

      <ul className="sidebar-main-list">
        <li className={`sidebar-main-item ${selectedNoteCategory === 'all' ? 'active' : ''}`}>
          <span className="sidebar-item-label" onClick={() => onNoteCategoryClick('all')} style={{ cursor: 'pointer' }}>
            Все заметки
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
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
            >
              +
            </button>
            <button
              onClick={() => setShowNoteCategories((prev) => !prev)}
              style={{
                background: 'none',
                border: 'none',
                color: '#5a2c63',
                width: '20px',
                height: '20px',
                fontSize: '18px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                lineHeight: 1,
                padding: 0,
                position: 'relative',
                top: '-3px',
                transform: showNoteCategories ? 'rotate(180deg)' : 'rotate(0deg)',
                transformOrigin: '50% 50%',
                transition: 'transform 0.15s ease'
              }}
              title={showNoteCategories ? 'Скрыть категории заметок' : 'Показать категории заметок'}
            >
              ⌄
            </button>
          </div>
        </li>

        {showNoteCategories && (
          <li className={`sidebar-main-item ${selectedNoteCategory === 'no-category' ? 'active' : ''}`} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ color: '#bbb', fontSize: '18px', marginRight: '4px' }}>●</span>
            <span className="sidebar-item-label" onClick={() => onNoteCategoryClick('no-category')} style={{ cursor: 'pointer' }}>
              Заметки без категории
            </span>
          </li>
        )}

        {showNoteCategories && (noteCategories || []).map((category) => (
          <li
            key={category.id || category.name}
            onClick={() => onNoteCategoryClick(category.name)}
            className={`sidebar-main-item ${selectedNoteCategory === category.name ? 'active' : ''}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer'
            }}
          >
            <span style={{ color: category.color }}>●</span>
            <span className="sidebar-item-label">{category.name}</span>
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
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      {showNoteColorPicker && (
        <div className="color-picker-left" style={{ marginBottom: '0.5rem', padding: '8px', width: '220px' }}>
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
            style={{
              marginTop: '0.4rem',
              padding: '0.25rem 0.5rem',
              borderRadius: '5px',
              border: '1px solid #ccc',
              width: '100%',
              fontSize: '13px',
              boxSizing: 'border-box'
            }}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.4rem', gap: '8px' }}>
            <button
              style={{
                ...pastelStyle,
                backgroundColor: 'white',
                color: '#212529',
                border: '1px solid #ced4da',
                padding: '0.3rem 0.7rem',
                fontSize: '13px',
                order: 1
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
                padding: '0.3rem 0.7rem',
                fontSize: '13px',
                order: 2
              }}
              onClick={handleNoteCancel}
            >
              Отмена
            </button>
          </div>
        </div>
      )}

      <div>
        <ul>
          <li className={`sidebar-main-item ${selectedCategory === 'productivity' ? 'active' : ''}`} onClick={() => onCategoryClick('productivity')} style={{ cursor: 'pointer' }}>
            <span className="sidebar-item-label">Диаграмма продуктивности</span>
          </li>
        </ul>
      </div>

      <div>
        <ul>
          <li className={`sidebar-main-item ${selectedCategory === 'finances' ? 'active' : ''}`} onClick={() => onCategoryClick('finances')} style={{ cursor: 'pointer' }}>
            <span className="sidebar-item-label">Финансы</span>
          </li>
        </ul>
      </div>

      <div>
        <ul>
          <li className={`sidebar-main-item ${selectedCategory === 'projects' ? 'active' : ''}`} onClick={() => onCategoryClick('projects')} style={{ cursor: 'pointer' }}>
            <span className="sidebar-item-label">Проекты</span>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default Sidebar;
