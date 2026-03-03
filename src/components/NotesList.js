import React, { useState } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const NotesList = ({ notes, onEditNote, onDeleteNote, noteCategories, selectedNoteCategory, projects, onOpenProject }) => {
  const [editingNoteId, setEditingNoteId] = useState(null); 
  const [editedTitle, setEditedTitle] = useState(''); 
  const [editedText, setEditedText] = useState(''); 

  const startEditing = (note) => {
    setEditingNoteId(note.id);
    setEditedTitle(note.title || '');
    setEditedText(note.text);
  };

  const saveEdit = async (id) => {
    if (editedText.trim() === '') return; 
  
    const currentNote = notes.find((note) => note.id === id);
    if (!currentNote) return;
  
    await onEditNote(id, editedTitle, editedText, currentNote.category); 
    setEditingNoteId(null); 
  };

  return (
    <div className="notes-list">
      {selectedNoteCategory === 'all' ? (
        <h3 style={{ marginTop: '0px' }}>Все заметки</h3>
      ) : (
        <h3 style={{ marginTop: '0px' }}>Категория: {selectedNoteCategory}</h3>
      )}

      {notes.map((note) => (
        <div
          key={note.id}
          className="note-item"
          onClick={() => {
            if (editingNoteId !== note.id) startEditing(note);
          }}
          style={{
            borderColor: getNoteCategoryColor(note.category, noteCategories),
            marginBottom: '10px',
            marginTop: '-5px',
            cursor: editingNoteId === note.id ? 'default' : 'pointer',
          }}
        >
          {editingNoteId === note.id ? (
            <div>
              <input
                type="text"
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                placeholder="Название заметки"
                style={{
                  padding: '6px 10px',
                  border: '1px solid #ced4da',
                  borderRadius: '4px',
                  fontSize: '14px',
                  width: '100%',
                  maxWidth: '1225px',
                  marginBottom: '8px'
                }}
              />
              <ReactQuill
                value={editedText}
                onChange={setEditedText}
                modules={{
                  toolbar: [
                    ['bold', 'italic', 'underline', 'strike'],
                    ['blockquote', 'code-block'],
                    [{ list: 'ordered' }, { list: 'bullet' }],
                    ['clean']
                  ]
                }}
                style={{ backgroundColor: '#fff', marginBottom: '10px', minHeight: '150px' }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  onClick={() => saveEdit(note.id)}
                  style={{
                    backgroundColor: 'white',
                    color: '#212529',
                    border: '1px solid #ced4da',
                    padding: '6px 12px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    transition: 'background-color 0.3s',
                    marginTop: '10px',
                  }}
                >
                  Сохранить
                </button>
                <button
                  onClick={() => { setEditingNoteId(null); setEditedTitle(''); setEditedText(''); }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '4px',
                    marginRight: '5px',
                    marginTop: '10px',
                    backgroundColor: '#e6d6ea',
                    color: '#5a2c63',
                    border: '1px solid #d1b8d9',
                  }}
                >
                  Отменить
                </button>
              </div>
            </div>
          ) : (
            <div>
              {note.title && (
              <h4 style={{ margin: '0 0 8px 0', color: '#212529' }}>{note.title}</h4>
            )}
              {(() => {
                const pidRaw = note.projectId ?? note.project_id ?? null;
                const pid = pidRaw == null ? null : Number(pidRaw);
                const projectName = note.projectName || note.project_name || null;
                const projectLabel = projectName || (Number.isFinite(pid) ? `#${pid}` : null);

                if (!projectLabel) return null;

                return (
                  <div style={{ marginTop: '0px', marginBottom: '8px' }}>
                    {Number.isFinite(pid) ? (
                      <button
                        key={`proj-top-${note.id}`}
                        title={`Открыть проект ${projectLabel}`}
                        onClick={(e) => { e.stopPropagation(); onOpenProject && onOpenProject(pid); }}
                        style={{
                          position: 'static',
                          background: 'none',
                          border: 'none',
                          color: '#5a2c63',
                          cursor: 'pointer',
                          padding: 0,
                          fontSize: '12px',
                          fontWeight: 600
                        }}
                      >
                        {`Проект: ${projectLabel}`}
                      </button>
                    ) : (
                      <div style={{ color: '#5a2c63', fontSize: '12px', fontWeight: 600 }}>
                        {`Проект: ${projectLabel}`}
                      </div>
                    )}
                  </div>
                );
              })()}
              <div
                className="note-text-content"
                style={{
                  wordBreak: 'break-word',
                  marginBottom: '10px',
                  lineHeight: '1.25',
                }}
                dangerouslySetInnerHTML={{ __html: note.text }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteNote(note.id); }}
                    style={{
                      backgroundColor: '#e6d6ea',
                      color: '#5a2c63',
                      border: '1px solid #d1b8d9',
                      padding: '6px 12px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}
                  >
                    Удалить
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const getNoteCategoryColor = (categoryName, categories) => {
  const category = categories.find((cat) => cat.name === categoryName);
  return category ? category.color : '#ccc'; 
};

export default NotesList;
