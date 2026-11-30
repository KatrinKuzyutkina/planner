import mapVisibleNotes from './mapVisibleNotes';

test('Б18 без категории остаются только заметки без категории', () => {
  const notes = [
    { id: 1, category: '' },
    { id: 2, category: 'Учёба' },
  ];
  const visible = mapVisibleNotes(notes, 'no-category', [], {});
  expect(visible.map((note) => note.id)).toEqual([1]);
});

test('Б19 чужая категория и чужое название проекта не попадают в список', () => {
  const notes = [
    { id: 1, category: 'Учёба', projectId: 2 },
    { id: 2, category: 'Работа', projectId: 2 },
  ];
  const projects = [
    { id: 2, name: 'Курсовая' },
    { id: 9, name: 'Чужой' },
  ];
  const visible = mapVisibleNotes(notes, 'Учёба', projects, {});
  expect(visible).toHaveLength(1);
  expect(visible[0].id).toBe(1);
  expect(visible[0].projectName).toBe('Курсовая');
});
