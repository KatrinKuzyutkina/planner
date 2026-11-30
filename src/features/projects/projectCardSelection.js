function selectProjectCardRecords(records, projectId) {
  const target = Number(projectId);
  return (records || []).filter((record) => {
    const raw = record.projectId ?? record.project_id;
    if (raw == null || raw === '') return true;
    return Number(raw) === target;
  });
}

export default selectProjectCardRecords;
