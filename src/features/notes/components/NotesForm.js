import React, { useState } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import CustomSelect from '../../../shared/components/CustomSelect';

const NotesForm = ({ onAddNote, noteCategories, selectedNoteCategory, onNoteCategoryChange }) => {
  const [noteTitle, setNoteTitle] = useState('');
  const [noteText, setNoteText] = useState('');
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');

  const toggleForm = () => {
    setIsFormVisible(!isFormVisible);
    setNoteTitle('');
    setNoteText('');
    setSelectedCategory('');
  };

  const addNote = async () => {
    if (noteText.trim() === '' && noteTitle.trim() === '') return;
    let categoryToSave = selectedCategory;
    if (selectedNoteCategory === 'no-category') {
      categoryToSave = '';
    } else if (selectedNoteCategory && selectedNoteCategory !== 'all') {
      categoryToSave = selectedNoteCategory;
    }
    await onAddNote(noteTitle, noteText, categoryToSave || '');
    toggleForm();
  };


  const cancelNote = () => {
    toggleForm();
  };

  const pastelStyle = {
    backgroundColor: '#f8f9fa',
    border: '1px solid #dee2e6',
    borderRadius: '8px',
    padding: '10px',
    fontSize: '14px',
    color: '#495057',
    fontFamily: 'Arial, sans-serif',
  };

  return (
    <div className="notes-form" style={{ marginTop: '10px' }}>
      <button
        className="add-note-button"
        onClick={toggleForm}
        style={{
          padding: '10px 18px',
          border: '1px solid #d1b8d9',
          borderRadius: '12px',
          cursor: 'pointer',
          backgroundColor: '#e6d6ea',
          color: '#5a2c63',
          fontSize: '16px',
          fontWeight: '500',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          transition: 'all 0.2s ease',
        }}
        onMouseEnter={(e) => e.target.style.backgroundColor = '#d9c9de'}
        onMouseLeave={(e) => e.target.style.backgroundColor = '#e6d6ea'}
      >
        <span style={{ fontSize: '18px', fontWeight: 'bold' }}>+</span>
        Добавить
      </button>
      {isFormVisible && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addNote();
          }}
          style={{
            marginTop: '32px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            padding: '16px',
            backgroundColor: '#fdfdfe',
            border: '1px solid #d6d8db',
            borderRadius: '10px',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
            width: '100%',
            maxWidth: '1200px',
          }}
        >
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Название заметки"
            style={{
              padding: '8px 12px',
              border: '1px solid #ced4da',
              borderRadius: '6px',
              fontSize: '14px',
              width: '98%'
            }}
          />
          <ReactQuill
            value={noteText}
            onChange={setNoteText}
            placeholder="Введите текст заметки"
            modules={{
              toolbar: [
                ['bold', 'italic', 'underline', 'strike'],
                ['blockquote', 'code-block'],
                [{ list: 'ordered' }, { list: 'bullet' }],
                ['clean']
              ]
            }}
            style={{ backgroundColor: '#fff', minHeight: '150px' }}
          />
          {(selectedNoteCategory === null || selectedNoteCategory === 'all') ? (
            noteCategories.length > 0 ? (
              <div style={{ width: '100%' }}>
                <CustomSelect
                  value={selectedCategory}
                  onChange={(value) => setSelectedCategory(value)}
                  placeholder="Выберите категорию"
                  options={[
                    { value: '', label: 'Без категории', normalWeight: true },
                    ...noteCategories.map((cat) => ({ value: cat.name, label: cat.name }))
                  ]}
                />
              </div>
            ) : (
              <div style={{ color: '#888', fontSize: '14px', margin: '8px 0' }}>Нет доступных категорий</div>
            )
          ) : null}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end', 
              marginTop: '-50px', 
            }}
          >
            <button
              type="submit"
              disabled={!noteText.trim()}
              style={{
                ...pastelStyle,
                backgroundColor: 'white',
                color: '#212529',
                border: '1px solid #ced4da',
                cursor: 'pointer',
                marginRight: '10px',
              }}
            >
              Сохранить
            </button>
            <button
              type="button"
              onClick={cancelNote}
              style={{
                ...pastelStyle,
                backgroundColor: '#e6d6ea',
                color: '#5a2c63',
                border: '1px solid #d1b8d9',
                cursor: 'pointer',
              }}
            >
              Отменить
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default NotesForm;
