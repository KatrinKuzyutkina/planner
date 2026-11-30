const { registerAiRoutes } = require('./routers/ai.router');
const { registerAuthRoutes } = require('./routers/auth.router');
const { registerTaskRoutes } = require('./routers/task.router');
const { registerProjectRoutes } = require('./routers/project.router');
const { registerFinanceRoutes } = require('./routers/finance.router');
const { registerCategoryRoutes } = require('./routers/category.router');
const { registerNoteRoutes } = require('./routers/note.router');
const { registerSettingsRoutes } = require('./routers/settings.router');

function registerAllRoutes(app, deps) {
  registerAiRoutes(app, deps.ai);
  registerAuthRoutes(app, deps.auth);
  registerTaskRoutes(app, deps.tasks);
  registerProjectRoutes(app, deps.projects);
  registerFinanceRoutes(app, deps.finance);
  registerCategoryRoutes(app, deps.categories);
  registerNoteRoutes(app, deps.notes);
  registerSettingsRoutes(app, deps.settings);
}

module.exports = {
  registerAllRoutes,
};
