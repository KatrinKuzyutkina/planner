function mapVisibleNotes(notes, selectedNoteCategory, projects, notesProjectMap) {
  const filteredNotes = selectedNoteCategory === 'all'
    ? notes
    : selectedNoteCategory === 'no-category'
      ? notes.filter((note) => !note.category)
      : notes.filter((note) => note.category === selectedNoteCategory);

  return filteredNotes.map((note) => {
    const projectIdRaw =
      note.projectId ??
      note.project_id ??
      (note.project && (note.project.id || note.project.projectId || note.project.project_id)) ??
      notesProjectMap[note.id] ??
      null;

    const projectId = projectIdRaw == null ? null : Number(projectIdRaw);
    const linkedProject = Number.isFinite(projectId)
      ? (projects || []).find((project) => Number(project.id) === projectId)
      : null;

    const projectName =
      note.projectName ||
      note.project_name ||
      (note.project && (note.project.name || note.project.title)) ||
      (linkedProject && (linkedProject.name || linkedProject.title)) ||
      null;

    return {
      ...note,
      projectId: Number.isFinite(projectId) ? projectId : null,
      projectName,
    };
  });
}

export default mapVisibleNotes;
