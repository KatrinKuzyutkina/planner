import React from 'react';
import ColorPickerPanel from '../libraries/react-color/ColorPickerPanel';
import ProductivityChartSection from '../features/productivity/components/ProductivityChartSection';
import FinanceSection from '../features/finance/components/FinanceSection';
import FinanceDateRangePicker from '../features/finance/components/FinanceDateRangePicker';
import ProjectsSection from '../features/projects/components/ProjectsSection';
import NotesForm from '../features/notes/components/NotesForm';
import NotesList from '../features/notes/components/NotesList';
import HomeDashboardSection from '../features/home/components/HomeDashboardSection';
import TaskBoardSection from '../features/tasks/components/TaskBoardSection';
import mapVisibleNotes from '../features/notes/mapVisibleNotes';

export default function AppContent(props) {
  const {
    showBgPicker,
    tempBgColor,
    setTempBgColor,
    appBackgroundColor,
    setShowBgPicker,
    saveBgColor,
    selectedCategory,
    selectedNoteCategory,
    setSelectedCategory,
    setSelectedNoteCategory,
    setSelectedProjectId,
    showHomeDateRangePicker,
    setShowHomeDateRangePicker,
    handleHomeDateRangeApply,
    homeDateRangeStart,
    homeDateRangeEnd,
    homeMetrics,
    tasks,
    financeCategories,
    navigateToTask,
    navigateToProject,
    addFinanceCategory,
    operations,
    onAddOperation,
    updateFinanceCategory,
    deleteFinanceCategory,
    updateOperation,
    deleteOperation,
    projects,
    addProject,
    deleteProject,
    selectedProjectId,
    categories,
    noteCategories,
    fetchAllData,
    newTask,
    newDueDate,
    newStartTime,
    newEndTime,
    newCategory,
    newFinanceType,
    newFinanceAmount,
    newFinanceCategory,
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
    calendarDate,
    formatDateISO,
    isDueDateTouched,
    isFormVisible,
    setIsFormVisible,
    handleCalendarDateChange,
    filteredTasks,
    filterDropdownRef,
    filterStatus,
    isFilterDropdownOpen,
    setFilterStatus,
    setIsFilterDropdownOpen,
    getFilteredTasks,
    editTask,
    deleteTask,
    notes,
    notesProjectMap,
    addNote,
    editNote,
    deleteNote,
  } = props;

  const visibleNotes = selectedNoteCategory !== null
    ? mapVisibleNotes(notes, selectedNoteCategory, projects, notesProjectMap)
    : [];

  return (
    <div className="content">
      {showBgPicker && (
        <ColorPickerPanel
          color={tempBgColor}
          onChange={setTempBgColor}
          onSave={saveBgColor}
          onCancel={() => {
            setTempBgColor(appBackgroundColor);
            setShowBgPicker(false);
          }}
        />
      )}

      {selectedCategory === 'home' && (
        <HomeDashboardSection
          getHomeDateRangeDisplay={homeMetrics.getHomeDateRangeDisplay}
          onOpenDateRangePicker={() => setShowHomeDateRangePicker(true)}
          completedTasksCount={homeMetrics.completedTasksCount}
          activeProjectsCount={homeMetrics.activeProjectsCount}
          totalIncomeAmount={homeMetrics.totalIncomeAmount}
          totalExpenseAmount={homeMetrics.totalExpenseAmount}
          totalProfitAmount={homeMetrics.totalProfitAmount}
          formatRub={homeMetrics.formatRub}
          onOpenAllTasks={() => {
            setSelectedCategory('all');
            setSelectedNoteCategory(null);
            setSelectedProjectId(null);
          }}
          onOpenProjects={() => {
            setSelectedCategory('projects');
            setSelectedNoteCategory(null);
            setSelectedProjectId(null);
          }}
          onOpenFinances={() => {
            setSelectedCategory('finances');
            setSelectedNoteCategory(null);
            setSelectedProjectId(null);
          }}
          onOpenProductivity={() => {
            setSelectedCategory('productivity');
            setSelectedNoteCategory(null);
            setSelectedProjectId(null);
          }}
          onOpenAllNotes={() => {
            setSelectedNoteCategory('all');
            setSelectedCategory(null);
            setSelectedProjectId(null);
          }}
          mostProductiveDayLabel={homeMetrics.mostProductiveDayLabel}
          averagePerDayCount={homeMetrics.averagePerDayCount}
          maxWeekdayCount={homeMetrics.maxWeekdayCount}
          weekdayCounts={homeMetrics.weekdayCounts}
          weekdayLabels={homeMetrics.weekdayLabels}
          latestNotes={homeMetrics.latestNotes}
          stripHtml={homeMetrics.stripHtml}
          donutGradient={homeMetrics.donutGradient}
          topExpenseCategory={homeMetrics.topExpenseCategory}
          topExpenseDayLabel={homeMetrics.topExpenseDayLabel}
          topExpenseCategoryShare={homeMetrics.topExpenseCategoryShare}
          topExpenseDayAmount={homeMetrics.topExpenseDayAmount}
          expenseCategoryStats={homeMetrics.expenseCategoryStats}
          activeProjectsForHome={homeMetrics.activeProjectsForHome}
          onOpenProjectById={(projectId) => {
            setSelectedCategory('projects');
            setSelectedNoteCategory(null);
            setSelectedProjectId(projectId);
          }}
        />
      )}

      <FinanceDateRangePicker
        isOpen={showHomeDateRangePicker}
        onClose={() => setShowHomeDateRangePicker(false)}
        onApply={handleHomeDateRangeApply}
        currentStartDate={homeDateRangeStart}
        currentEndDate={homeDateRangeEnd}
      />

      {selectedCategory === 'productivity' && (
        <ProductivityChartSection tasks={tasks} />
      )}

      {selectedCategory === 'finances' && (
        <FinanceSection
          tasks={tasks}
          financeCategories={financeCategories}
          onNavigateToTask={navigateToTask}
          onNavigateToProject={navigateToProject}
          onAddFinanceCategory={addFinanceCategory}
          operations={operations}
          onAddOperation={onAddOperation}
          onUpdateFinanceCategory={updateFinanceCategory}
          onDeleteFinanceCategory={deleteFinanceCategory}
          onUpdateOperation={updateOperation}
          onDeleteOperation={deleteOperation}
        />
      )}

      {selectedCategory === 'projects' && (
        <ProjectsSection
          projects={projects}
          onCreateProject={addProject}
          onDeleteProject={deleteProject}
          onSelectProject={(id) => setSelectedProjectId(id)}
          selectedProjectId={selectedProjectId}
          categories={categories}
          financeCategories={financeCategories}
          noteCategories={noteCategories}
          onProjectsUpdate={fetchAllData}
        />
      )}

      {selectedNoteCategory === null && selectedCategory !== 'home' && selectedCategory !== 'productivity' && selectedCategory !== 'finances' && selectedCategory !== 'projects' && (
        <TaskBoardSection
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
          addTask={addTask}
          setNewTask={setNewTask}
          setNewDueDate={setNewDueDate}
          setIsDueDateTouched={setIsDueDateTouched}
          setNewStartTime={setNewStartTime}
          setNewEndTime={setNewEndTime}
          setNewCategory={setNewCategory}
          setNewFinanceType={setNewFinanceType}
          setNewFinanceAmount={setNewFinanceAmount}
          setNewFinanceCategory={setNewFinanceCategory}
          selectedCategory={selectedCategory}
          calendarDate={calendarDate}
          formatDateISO={formatDateISO}
          isDueDateTouched={isDueDateTouched}
          isFormVisible={isFormVisible}
          setIsFormVisible={setIsFormVisible}
          handleCalendarDateChange={handleCalendarDateChange}
          filteredTasks={filteredTasks}
          tasks={tasks}
          filterDropdownRef={filterDropdownRef}
          filterStatus={filterStatus}
          isFilterDropdownOpen={isFilterDropdownOpen}
          setFilterStatus={setFilterStatus}
          setIsFilterDropdownOpen={setIsFilterDropdownOpen}
          getFilteredTasks={getFilteredTasks}
          editTask={editTask}
          deleteTask={deleteTask}
          projects={projects}
          setSelectedProjectId={setSelectedProjectId}
          setSelectedCategory={setSelectedCategory}
        />
      )}

      {selectedNoteCategory !== null && (
        <>
          <NotesForm
            onAddNote={addNote}
            noteCategories={noteCategories}
            selectedNoteCategory={selectedNoteCategory}
            onNoteCategoryChange={setSelectedNoteCategory}
          />
          <NotesList
            notes={visibleNotes}
            onEditNote={editNote}
            onDeleteNote={deleteNote}
            noteCategories={noteCategories}
            selectedNoteCategory={selectedNoteCategory}
            projects={projects}
            onOpenProject={navigateToProject}
          />
        </>
      )}
    </div>
  );
}
