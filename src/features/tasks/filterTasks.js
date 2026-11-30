function filterTasksByCategory(tasks, selectedCategory, todayFormatted, tomorrowFormatted) {
  if (selectedCategory === 'all') return tasks;
  if (selectedCategory === 'no-category') return tasks.filter((task) => !task.category);
  if (selectedCategory === 'today') return tasks.filter((task) => task.dueDate === todayFormatted);
  if (selectedCategory === 'tomorrow') return tasks.filter((task) => task.dueDate === tomorrowFormatted);
  return tasks.filter((task) => task.category === selectedCategory && task.category);
}

function filterTasksByStatus(tasks, filterStatus) {
  if (filterStatus === 'completed') return tasks.filter((task) => task.completed);
  if (filterStatus === 'incomplete') return tasks.filter((task) => !task.completed);
  return tasks;
}

export { filterTasksByCategory, filterTasksByStatus };
