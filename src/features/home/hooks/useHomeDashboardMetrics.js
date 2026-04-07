export default function useHomeDashboardMetrics({
  tasks,
  projects,
  notes,
  operations,
  financeCategories,
  homeDateRangeStart,
  homeDateRangeEnd
}) {
  const isInSelectedHomePeriod = (value) => {
    if (!value) return false;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return false;
    const startDate = new Date(homeDateRangeStart);
    const endDate = new Date(homeDateRangeEnd);
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);
    return date >= startDate && date <= endDate;
  };

  const completedTasksCount = (tasks || []).filter((task) => !!task.completed).filter((task) => isInSelectedHomePeriod(task?.dueDate)).length;
  const activeProjectsCount = (projects || []).filter((project) => project?.status !== 'completed').length;
  const totalIncomeAmount = (operations || []).filter((op) => isInSelectedHomePeriod(op?.date)).filter((op) => Number(op.amount) > 0).reduce((sum, op) => sum + Number(op.amount), 0);
  const totalExpenseAmount = Math.abs((operations || []).filter((op) => isInSelectedHomePeriod(op?.date)).filter((op) => Number(op.amount) < 0).reduce((sum, op) => sum + Number(op.amount), 0));
  const totalProfitAmount = totalIncomeAmount - totalExpenseAmount;
  const formatRub = (value) => `${Math.round(value).toLocaleString('ru-RU')} \u20BD`;
  const stripHtml = (html) => String(html || '')
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const completedTasksInRange = (tasks || []).filter((task) => !!task.completed).filter((task) => isInSelectedHomePeriod(task?.dueDate));
  const weekdayLabels = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const weekdayFullLabels = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
  const weekdayCounts = completedTasksInRange.reduce((acc, task) => {
    const date = new Date(task?.dueDate);
    if (Number.isNaN(date.getTime())) return acc;
    const index = (date.getDay() + 6) % 7;
    acc[index] += 1;
    return acc;
  }, [0, 0, 0, 0, 0, 0, 0]);
  const maxWeekdayCount = Math.max(...weekdayCounts, 0);
  const mostProductiveDayIndex = weekdayCounts.findIndex((count) => count === maxWeekdayCount);
  const mostProductiveDayLabel = maxWeekdayCount > 0 && mostProductiveDayIndex >= 0 ? weekdayFullLabels[mostProductiveDayIndex] : '-';
  const averagePerDayCount = Math.round(weekdayCounts.reduce((sum, value) => sum + value, 0) / weekdayCounts.length);
  const latestNotes = [...(notes || [])]
    .sort((a, b) => {
      const aTime = new Date(a?.updatedAt || a?.createdAt || 0).getTime();
      const bTime = new Date(b?.updatedAt || b?.createdAt || 0).getTime();
      if (!Number.isNaN(aTime) && !Number.isNaN(bTime) && aTime !== bTime) return bTime - aTime;
      return Number(b?.id || 0) - Number(a?.id || 0);
    })
    .slice(0, 3);
  const expenseOperationsInRange = (operations || []).filter((op) => isInSelectedHomePeriod(op?.date)).filter((op) => Number(op?.amount) < 0);
  const totalExpensesInRange = expenseOperationsInRange.reduce((sum, op) => sum + Math.abs(Number(op?.amount) || 0), 0);
  const expenseCategoryTotals = expenseOperationsInRange.reduce((acc, op) => {
    const key = op?.category || 'Другое';
    const value = Math.abs(Number(op?.amount) || 0);
    acc[key] = (acc[key] || 0) + value;
    return acc;
  }, {});
  const expenseCategoryStats = Object.keys(expenseCategoryTotals)
    .map((name) => {
      const category = (financeCategories || []).find((c) => c?.name === name);
      const value = expenseCategoryTotals[name];
      return { name, value, percent: totalExpensesInRange > 0 ? Math.round((value / totalExpensesInRange) * 100) : 0, color: category?.color || '#d9c7f2' };
    })
    .sort((a, b) => b.value - a.value);
  const donutGradient = (() => {
    if (expenseCategoryStats.length === 0) return '#f1edf7';
    let current = 0;
    const stops = expenseCategoryStats.map((item) => {
      const start = current;
      const end = Math.min(100, current + (item.value / totalExpensesInRange) * 100);
      current = end;
      return `${item.color} ${start}% ${end}%`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  })();
  const topExpenseCategory = expenseCategoryStats[0] || null;
  const topExpenseCategoryShare = totalExpensesInRange > 0 && topExpenseCategory ? Math.round((topExpenseCategory.value / totalExpensesInRange) * 100) : 0;
  const expenseByDay = expenseOperationsInRange.reduce((acc, op) => {
    const key = String(op?.date || '').slice(0, 10);
    if (!key) return acc;
    acc[key] = (acc[key] || 0) + Math.abs(Number(op?.amount) || 0);
    return acc;
  }, {});
  const topExpenseDayEntry = Object.entries(expenseByDay).sort((a, b) => b[1] - a[1])[0] || null;
  const topExpenseDayLabel = topExpenseDayEntry ? new Date(topExpenseDayEntry[0]).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) : '-';
  const topExpenseDayAmount = topExpenseDayEntry ? topExpenseDayEntry[1] : 0;
  const activeProjectsForHome = (projects || [])
    .filter((project) => project?.status !== 'completed')
    .slice()
    .sort((a, b) => Number(b?.id || 0) - Number(a?.id || 0))
    .slice(0, 3)
    .map((project) => {
      const total = Number(project?.totalTasks || project?.taskCount || 0);
      const done = Number(project?.completedTasks || 0);
      const progress = total > 0 ? Math.round((done / total) * 100) : 0;
      const computedProfit = Number(project?.totalIncome || 0) - Number(project?.totalExpense || 0);
      const profit = Number.isFinite(Number(project?.profit)) ? Number(project?.profit) : computedProfit;
      return { ...project, progress, profit };
    });
  const getHomeDateRangeDisplay = () => {
    const start = new Date(homeDateRangeStart);
    const end = new Date(homeDateRangeEnd);
    return homeDateRangeStart === homeDateRangeEnd ? start.toLocaleDateString('ru-RU') : `${start.toLocaleDateString('ru-RU')} - ${end.toLocaleDateString('ru-RU')}`;
  };

  return {
    completedTasksCount,
    activeProjectsCount,
    totalIncomeAmount,
    totalExpenseAmount,
    totalProfitAmount,
    formatRub,
    stripHtml,
    weekdayLabels,
    weekdayCounts,
    maxWeekdayCount,
    mostProductiveDayLabel,
    averagePerDayCount,
    latestNotes,
    donutGradient,
    topExpenseCategory,
    topExpenseCategoryShare,
    topExpenseDayLabel,
    topExpenseDayAmount,
    expenseCategoryStats,
    activeProjectsForHome,
    getHomeDateRangeDisplay
  };
}
