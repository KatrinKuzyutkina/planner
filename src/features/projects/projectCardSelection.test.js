import selectProjectCardRecords from './projectCardSelection';

test('Б22 в карточке остаются записи только этого проекта', () => {
  const records = [
    { title: 'План главы', projectId: 3 },
    { title: 'Заметка', projectId: 3 },
    { title: 'Оплатить счёт', projectId: 9 },
  ];
  expect(selectProjectCardRecords(records, 3).map((record) => record.title)).toEqual(['План главы', 'Заметка']);
});

test('Б23 запись другого проекта не подменяет название', () => {
  const notes = [{ projectId: 3, projectName: 'Курсовая' }, { projectId: 9, projectName: 'Чужой' }];
  const visible = selectProjectCardRecords(notes, 3);
  expect(visible).toHaveLength(1);
  expect(visible[0].projectName).toBe('Курсовая');
});
