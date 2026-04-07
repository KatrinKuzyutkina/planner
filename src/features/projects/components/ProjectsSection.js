import React, { useState, useRef } from 'react';
import ProjectDetails from './ProjectDetails';
import '../../../style/ProjectsSection.css';

const ProjectsSection = ({ projects, onCreateProject, onDeleteProject, onSelectProject, selectedProjectId, categories, financeCategories, noteCategories, onProjectsUpdate, onNoteAddedToProject }) => {
  const [showForm, setShowForm] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDescription, setNewProjectDescription] = useState('');
  const [modalPos, setModalPos] = useState(null);
  const addProjectBtnRef = useRef(null);

  const selectedProject = selectedProjectId ? projects.find(p => p.id === selectedProjectId) : null;

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) {
      alert('Пожалуйста, введите название проекта');
      return;
    }

    try {
      await onCreateProject({
        name: newProjectName,
        description: newProjectDescription
      });
      setNewProjectName('');
      setNewProjectDescription('');
      setShowForm(false);
    } catch (error) {
      alert('Ошибка при создании проекта');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="projects-section">
      {selectedProject ? (
        <div style={{ marginTop: '-78px' }}>
          <ProjectDetails
            project={selectedProject}
            onBack={() => onSelectProject(null)}
            onUpdate={() => {
              if (onProjectsUpdate) {
                onProjectsUpdate();
              }
            }}
            categories={categories || []}
            financeCategories={financeCategories || []}
            noteCategories={noteCategories || []}
            onNoteAddedToProject={onNoteAddedToProject}
          />
        </div>
      ) : (
        <>
          <div className="projects-header" style={{ justifyContent: 'flex-start' }}>
            <button
              ref={addProjectBtnRef}
              className="add-project-btn"
              onClick={() => {
                if (!showForm && addProjectBtnRef.current) {
                  const rect = addProjectBtnRef.current.getBoundingClientRect();
                  setModalPos({
                    top: rect.bottom + window.scrollY + 8,
                    left: rect.left
                  });
                }
                setShowForm(!showForm);
              }}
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
              Добавить проект
            </button>
          </div>

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 4000 }}>
          <div style={{ position: 'absolute', top: modalPos ? (modalPos.top + 'px') : '50%', left: modalPos ? (modalPos.left + 'px') : '50%', width: '500px', maxWidth: '92%', padding: 6, transform: modalPos ? 'none' : 'translate(-50%, -50%)' }}>
            <form
              onSubmit={handleCreateProject}
              className="project-form"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                padding: '18px',
                backgroundColor: '#fdfdfe',
                border: '1px solid #d6d8db',
                borderRadius: '12px',
                boxShadow: '0 10px 40px rgba(0, 0, 0, 0.12)',
              }}
            >
              <h3 style={{ margin: 0 }}>Новый проект</h3>
              <input
                autoFocus
                type="text"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="Название проекта"
                style={{
                  padding: '10px 12px',
                  border: '1px solid #ced4da',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontFamily: 'Arial, sans-serif',
                }}
              />
              <textarea
                value={newProjectDescription}
                onChange={(e) => setNewProjectDescription(e.target.value)}
                placeholder="Описание проекта"
                style={{
                  padding: '10px 12px',
                  border: '1px solid #ced4da',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontFamily: 'Arial, sans-serif',
                  minHeight: '80px',
                  resize: 'vertical',
                }}
              />
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  style={{
                    padding: '10px 18px',
                    backgroundColor: 'white',
                    color: '#212529',
                    border: '1px solid #ced4da',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '500',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = 'white'}
                >
                  Создать проект
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setNewProjectName('');
                    setNewProjectDescription('');
                  }}
                  style={{
                    padding: '10px 18px',
                    backgroundColor: '#e6d6ea',
                    color: '#5a2c63',
                    border: '1px solid #d1b8d9',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '500',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#d9c9de'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = '#e6d6ea'}
                >
                  Отменить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="projects-grid">
        {projects.length === 0 ? (
          <div style={{ color: '#888', padding: '20px', gridColumn: '1 / -1' }}>
            Нет проектов. Создайте первый проект!
          </div>
        ) : (
          projects.slice().reverse().map((project) => {
            const total = project.totalTasks || project.taskCount || 0;
            const done = project.completedTasks || 0;
            const percent = total > 0 ? Math.round((done / total) * 100) : 0;
            return (
              <div
                key={project.id}
                className={`project-card ${selectedProjectId === project.id ? 'selected' : ''}`}
                onClick={() => onSelectProject(project.id)}
                style={{
                  opacity: project.status === 'completed' ? 0.6 : 1,
                  filter: project.status === 'completed' ? 'grayscale(80%)' : 'none',
                  transition: 'all 0.3s ease'
                }}
              >
                <div className="project-card-header">
                  <div className="project-title-wrap">
                    <h3 className="project-name">{project.name}</h3>
                    {project.status && (
                      <span className={`project-status ${project.status}`}>{project.status === 'active' ? 'Активный' : 'Завершенный'}</span>
                    )}
                  </div>
                  <div className="project-actions">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`Удалить проект "${project.name}"?`)) {
                          onDeleteProject(project.id);
                        }
                      }}
                      style={{
                        padding: '6px 12px',
                        border: '1px solid #d1b8d9',
                        borderRadius: '5px',
                        backgroundColor: '#e6d6ea',
                        color: '#5a2c63',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontWeight: '500',
                      }}
                    >
                      Удалить
                    </button>
                  </div>
                </div>

                {project.description && (
                  <p className="project-description">{project.description}</p>
                )}

                <div className="project-progress">
                  <div className="progress-info">{done} из {total} задач — {percent}%</div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: percent + '%' }}></div>
                  </div>
                </div>

                <div className="project-finance" style={{ borderTop: '1px solid #e0e0e0', paddingTop: '12px', marginTop: '12px' }}>
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(3, 1fr)', 
                    gap: '64px',
                    fontSize: '13px'
                  }}>
                    <div>
                      <div style={{ color: '#888', marginBottom: '4px' }}>Доход</div>
                      <div style={{ 
                        color: '#27ae60', 
                        fontWeight: 'bold',
                        fontSize: '15px'
                      }}>
                        {formatCurrency(project.totalIncome)}
                      </div>
                    </div>
                    <div>
                      <div style={{ color: '#888', marginBottom: '4px' }}>Расход</div>
                      <div style={{ 
                        color: '#8f5494', 
                        fontWeight: 'bold',
                        fontSize: '15px'
                      }}>
                        {formatCurrency(project.totalExpense)}
                      </div>
                    </div>
                    <div>
                      <div style={{ color: '#888', marginBottom: '4px' }}>Прибыль</div>
                      <div style={{ 
                        color: '#212529', 
                        fontWeight: 'bold',
                        fontSize: '15px'
                      }}>
                        {formatCurrency(project.profit)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
        </div>
        </>
      )}
    </div>
  );
};

export default ProjectsSection;
