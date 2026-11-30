import { renderHook } from '@testing-library/react';
import useHomeDashboardMetrics from './useHomeDashboardMetrics';

function metrics(tasks, operations, start, end) {
  const { result } = renderHook(() => useHomeDashboardMetrics({
    tasks,
    projects: [],
    notes: [],
    operations,
    financeCategories: [],
    homeDateRangeStart: start,
    homeDateRangeEnd: end,
  }));
  return result.current;
}

test('Б16 выполненная задача и операция внутри периода входят в сводку', () => {
  const current = metrics(
    [{ title: 'Лекция', completed: true, dueDate: '2026-03-15' }],
    [{ date: '2026-03-10', amount: 100 }],
    '2026-03-01',
    '2026-03-31'
  );
  expect(current.completedTasksCount).toBe(1);
  expect(current.totalIncomeAmount).toBe(100);
});

test('Б17 чужая дата и невыполненная задача не входят в сводку', () => {
  const current = metrics(
    [
      { title: 'Отчёт', completed: true, dueDate: '2026-04-02' },
      { title: 'Лекция', completed: false, dueDate: '2026-03-15' },
    ],
    [{ date: '2026-02-01', amount: 100 }],
    '2026-03-01',
    '2026-03-31'
  );
  expect(current.completedTasksCount).toBe(0);
  expect(current.totalIncomeAmount).toBe(0);
});

test('расходы, заметки и проекты периода попадают в сводку главной', () => {
  const { result } = renderHook(() => useHomeDashboardMetrics({
    tasks: [
      { title: 'Лекция', completed: true, dueDate: '2026-03-16' },
      { title: 'Семинар', completed: true, dueDate: '2026-03-17' },
    ],
    projects: [
      { id: 2, name: 'Курсовая', status: 'active', totalTasks: 4, completedTasks: 1, totalIncome: 1000, totalExpense: 200, profit: 800 },
      { id: 1, name: 'Архив', status: 'completed', totalTasks: 1, completedTasks: 1 },
    ],
    notes: [
      { id: 1, title: 'Старая', text: '<p>Текст</p><br><li>пункт</li>', updatedAt: '2026-03-01T10:00:00' },
      { id: 2, title: 'Новая', text: 'Коротко', updatedAt: '2026-03-20T10:00:00' },
    ],
    operations: [
      { date: '2026-03-10', amount: -250, category: 'Еда' },
      { date: '2026-03-12', amount: -50, category: 'Еда' },
    ],
    financeCategories: [{ name: 'Еда', color: '#112233' }],
    homeDateRangeStart: '2026-03-01',
    homeDateRangeEnd: '2026-03-31',
  }));
  const current = result.current;

  expect(current.totalExpenseAmount).toBe(300);
  expect(current.latestNotes[0].title).toBe('Новая');
  expect(current.topExpenseCategory.name).toBe('Еда');
  expect(current.donutGradient).toContain('#112233');
  expect(current.activeProjectsForHome.map((project) => project.name)).toEqual(['Курсовая']);
  expect(current.activeProjectsForHome[0].progress).toBe(25);
  expect(current.stripHtml('<p>Текст</p>')).toContain('Текст');
  expect(current.formatRub(300)).toContain('300');
  expect(current.getHomeDateRangeDisplay()).toContain('-');
  expect(current.mostProductiveDayLabel).not.toBe('-');
});

test('С9 последний день периода входит в сводку, следующий день не входит', () => {
  const lastDay = metrics(
    [{ title: 'Конец', completed: true, dueDate: '2026-03-31' }],
    [],
    '2026-03-01',
    '2026-03-31'
  );
  const nextDay = metrics(
    [{ title: 'Апрель', completed: true, dueDate: '2026-04-01' }],
    [],
    '2026-03-01',
    '2026-03-31'
  );
  expect(lastDay.completedTasksCount).toBe(1);
  expect(nextDay.completedTasksCount).toBe(0);
});
