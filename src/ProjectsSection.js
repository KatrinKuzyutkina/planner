import React, { useState } from 'react';
import ProjectDetails from './ProjectDetails';
import './style/ProjectsSection.css';

const ProjectsSection = ({ projects, onCreateProject, onDeleteProject, onSelectProject, selectedProjectId, categories, financeCategories, noteCategories, onProjectsUpdate }) => {
  const [showForm, setShowForm] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDescription, setNewProjectDescription] = useState('');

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
        />
      ) : (
        <>
          <div className="projects-header">
            <h2>Проекты</h2>
            <button
              className="add-project-btn"
              onClick={() => setShowForm(!showForm)}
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
              Новый проект
            </button>
          </div>

      {showForm && (
        <form
          onSubmit={handleCreateProject}
          className="project-form"
          style={{
            marginBottom: '32px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            padding: '16px',
            backgroundColor: '#fdfdfe',
            border: '1px solid #d6d8db',
            borderRadius: '10px',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
            width: '100%',
            maxWidth: '500px',
          }}
        >
          <input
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
            placeholder="Описание проекта (опционально)"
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
      )}

      <div className="projects-grid">
        {projects.length === 0 ? (
          <div style={{ color: '#888', padding: '20px', gridColumn: '1 / -1' }}>
            Нет проектов. Создайте первый проект!
          </div>
        ) : (
          projects.map((project) => (
            <div
              key={project.id}
              className={`project-card ${selectedProjectId === project.id ? 'selected' : ''}`}
              onClick={() => onSelectProject(project.id)}
              style={{
                padding: '20px',
                backgroundColor: '#fdfdfe',
                border: selectedProjectId === project.id ? '2px solid #5a2c63' : '1px solid #d6d8db',
                borderRadius: '10px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
              onMouseEnter={(e) => {
                if (selectedProjectId !== project.id) {
                  e.currentTarget.style.borderColor = '#5a2c63';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(90, 44, 99, 0.1)';
                }
              }}
              onMouseLeave={(e) => {
                if (selectedProjectId !== project.id) {
                  e.currentTarget.style.borderColor = '#d6d8db';
                  e.currentTarget.style.boxShadow = 'none';
                }
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                <div>
                  <h3 style={{ margin: '0 0 8px 0', color: '#212529', fontSize: '18px' }}>
                    {project.name}
                  </h3>
                  {project.description && (
                    <p style={{ margin: '0', color: '#666', fontSize: '14px' }}>
                      {project.description}
                    </p>
                  )}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (window.confirm(`Удалить проект "${project.name}"?`)) {
                      onDeleteProject(project.id);
                    }
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#5a2c63',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    fontSize: '18px',
                    padding: '0',
                  }}
                  title="Удалить проект"
                >
                  ×
                </button>
              </div>

              <div className="project-stats" style={{ marginTop: '12px' }}>
                <div style={{ display: 'flex', gap: '16px', fontSize: '14px' }}>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <span>📋</span>
                    <span>{project.taskCount} задач</span>
                  </div>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <span>📝</span>
                    <span>{project.noteCount} заметок</span>
                  </div>
                </div>
              </div>

              <div className="project-finance" style={{ borderTop: '1px solid #e0e0e0', paddingTop: '12px' }}>
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(3, 1fr)', 
                  gap: '12px',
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
                      color: '#e74c3c', 
                      fontWeight: 'bold',
                      fontSize: '15px'
                    }}>
                      {formatCurrency(project.totalExpense)}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: '#888', marginBottom: '4px' }}>Прибыль</div>
                    <div style={{ 
                      color: project.profit >= 0 ? '#27ae60' : '#e74c3c', 
                      fontWeight: 'bold',
                      fontSize: '15px'
                    }}>
                      {formatCurrency(project.profit)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
        </div>
        </>
      )}
    </div>
  );
};

export default ProjectsSection;
