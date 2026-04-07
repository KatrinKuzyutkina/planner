import React from 'react';
import TaskForm from './TaskForm';
import TaskList from './TaskList';
import TaskCalendarHistogramPanel from './TaskCalendarHistogramPanel';

export default function TaskBoardSection(props) {
  const {
    newTask,
    newDueDate,
    newStartTime,
    newEndTime,
    newCategory,
    newFinanceType,
    newFinanceAmount,
    newFinanceCategory,
    categories,
    financeCategories,
    addTask,
    setNewTask,
    setNewDueDate,
    setIsDueDateTouched,
    setNewStartTime,
    setNewEndTime,
    setNewCategory,
    setNewFinanceType,
    setNewFinanceAmount,
    setNewFinanceCategory,
    selectedCategory,
    calendarDate,
    formatDateISO,
    isDueDateTouched,
    isFormVisible,
    setIsFormVisible,
    handleCalendarDateChange,
    filteredTasks,
    tasks,
    filterDropdownRef,
    filterStatus,
    isFilterDropdownOpen,
    setFilterStatus,
    setIsFilterDropdownOpen,
    getFilteredTasks,
    editTask,
    deleteTask,
    projects,
    setSelectedProjectId,
    setSelectedCategory
  } = props;

  return (
    <>
      <TaskForm
        newTask={newTask}
        newDueDate={newDueDate}
        newStartTime={newStartTime}
        newEndTime={newEndTime}
        newCategory={newCategory}
        newFinanceType={newFinanceType}
        newFinanceAmount={newFinanceAmount}
        newFinanceCategory={newFinanceCategory}
        categories={categories}
        financeCategories={financeCategories}
        onAddTask={addTask}
        onChangeTask={(e) => setNewTask(e.target.value)}
        onChangeDueDate={(e) => {
          setNewDueDate(e.target.value);
          setIsDueDateTouched(true);
        }}
        onChangeStartTime={(e) => setNewStartTime(e.target.value)}
        onChangeEndTime={(e) => setNewEndTime(e.target.value)}
        onChangeCategory={(e) => setNewCategory(e.target.value)}
        onChangeFinanceType={(e) => setNewFinanceType(e.target.value)}
        onChangeFinanceAmount={(e) => setNewFinanceAmount(e.target.value)}
        onChangeFinanceCategory={(e) => setNewFinanceCategory(e.target.value)}
        selectedCategory={selectedCategory}
        calendarDate={calendarDate}
        formatDateISO={formatDateISO}
        isDueDateTouched={isDueDateTouched}
        setIsDueDateTouched={setIsDueDateTouched}
        isFormVisible={isFormVisible}
        setIsFormVisible={setIsFormVisible}
      />
      <TaskCalendarHistogramPanel
        calendarDate={calendarDate}
        onCalendarDateChange={handleCalendarDateChange}
        filteredTasks={filteredTasks}
        formatDateISO={formatDateISO}
        selectedCategory={selectedCategory}
        tasks={tasks}
        categories={categories}
      />
      <div className="selected-date-tasks" style={{ marginTop: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <h4 style={{ margin: 0 }}>Задачи на {formatDateISO(calendarDate)}</h4>
          <div className="note-category-select-wrapper" style={{ width: '220px' }} ref={filterDropdownRef}>
            <div className="custom-select-container" style={{ width: '100%' }}>
              <button
                type="button"
                className="custom-select-button"
                onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
                aria-haspopup="listbox"
                aria-expanded={isFilterDropdownOpen}
                style={{ justifyContent: 'space-between' }}
              >
                <span>{filterStatus === 'all' ? 'Все задачи' : filterStatus === 'completed' ? 'Только выполненные' : 'Только невыполненные'}</span>
                <svg className={`custom-select-arrow ${isFilterDropdownOpen ? 'open' : ''}`} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>
              {isFilterDropdownOpen && (
                <div className="custom-select-dropdown" role="listbox">
                  <button type="button" className="custom-select-option" onClick={() => { setFilterStatus('all'); setIsFilterDropdownOpen(false); }}>Все задачи</button>
                  <button type="button" className="custom-select-option" onClick={() => { setFilterStatus('completed'); setIsFilterDropdownOpen(false); }}>Только выполненные</button>
                  <button type="button" className="custom-select-option" onClick={() => { setFilterStatus('incomplete'); setIsFilterDropdownOpen(false); }}>Только невыполненные</button>
                </div>
              )}
            </div>
          </div>
        </div>

        {(() => {
          const allTasksForDate = tasks.filter((task) => formatDateISO(new Date(task.dueDate)) === formatDateISO(calendarDate));
          const categoryTasksForDate = filteredTasks.filter((task) => formatDateISO(new Date(task.dueDate)) === formatDateISO(calendarDate));
          if (allTasksForDate.length === 0) {
            return <div style={{ color: '#888', marginTop: 8 }}>Нет задач на выбранную дату</div>;
          }
          if (categoryTasksForDate.length === 0) {
            return <div style={{ color: '#888', marginTop: 8 }}>Нет задач из этой категории на выбранную дату</div>;
          }
          return (
            <TaskList
              tasks={
                getFilteredTasks()
                  .filter((task) => formatDateISO(new Date(task.dueDate)) === formatDateISO(calendarDate))
                  .filter((task) =>
                    selectedCategory === 'all'
                      ? true
                      : selectedCategory === 'no-category'
                      ? !task.category
                      : task.category === selectedCategory
                  )
              }
              categories={categories}
              financeCategories={financeCategories}
              selectedCategory={selectedCategory}
              onEditTask={editTask}
              onDeleteTask={deleteTask}
              projects={projects}
              onOpenProject={(id) => { setSelectedProjectId(id); setSelectedCategory('projects'); }}
              filterStatus={filterStatus}
            />
          );
        })()}
      </div>
    </>
  );
}
