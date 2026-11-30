import { filterTasksByCategory, filterTasksByStatus } from './filterTasks';

const tasks = [
  { title: 'Купить тетради', category: 'Учёба', completed: false },
  { title: 'Оплатить счёт', category: 'Дом', completed: true },
];

test('Б20 в списке остаётся выбранная категория', () => {
  expect(filterTasksByCategory(tasks, 'Учёба').map((task) => task.title)).toEqual(['Купить тетради']);
});

test('Б21 чужая категория и другое состояние не остаются в фильтре', () => {
  expect(filterTasksByStatus(tasks, 'completed').map((task) => task.title)).toEqual(['Оплатить счёт']);
  expect(filterTasksByCategory(tasks, 'Учёба').map((task) => task.title)).not.toContain('Оплатить счёт');
});

test('невыполненные остаются, а пустой статус возвращает весь список', () => {
  expect(filterTasksByStatus(tasks, 'incomplete').map((task) => task.title)).toEqual(['Купить тетради']);
  expect(filterTasksByStatus(tasks, 'all').map((task) => task.title)).toEqual(['Купить тетради', 'Оплатить счёт']);
  expect(filterTasksByCategory(tasks, 'today', '2026-03-15', '2026-03-16')).toEqual([]);
  expect(filterTasksByCategory(tasks, 'tomorrow', '2026-03-15', '2026-03-16')).toEqual([]);
  expect(filterTasksByCategory(tasks, 'no-category')).toEqual([]);
  expect(filterTasksByCategory(tasks, 'all')).toHaveLength(2);
});
