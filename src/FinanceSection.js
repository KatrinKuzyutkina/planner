import React, { useState } from 'react';
import './style/Finance.css';

const FinanceSection = () => {
  const [finances] = useState({
    balance: 0,
    income: 0,
    expenses: 0,
    monthlyBudget: {
      limit: 0,
      spent: 0,
      averageDailyExpense: 0,
      daysRemaining: 0,
      recommendedDaily: 0
    },
    expensesByCategory: {},
    recentOperations: []
  });

  const getExpenseColor = (index) => {
    const colors = ['#d4a5f9', '#a8d4f9', '#ffc0a8', '#a8f9c0', '#f9e9a8'];
    return colors[index % colors.length];
  };

  const expenseCategories = Object.entries(finances.expensesByCategory);
  const budgetPercentage = finances.monthlyBudget.limit > 0 
    ? (finances.monthlyBudget.spent / finances.monthlyBudget.limit) * 100 
    : 0;
  const remaining = finances.monthlyBudget.limit - finances.monthlyBudget.spent;

  return (
    <div className="finance-section">
      <h1>Финансы</h1>
      
      {/* Stats Cards */}
      <div className="finance-stats">
        <div className="stat-card">
          <div className="stat-icon">💳</div>
          <h3>Баланс</h3>
          <p className="stat-amount">{finances.balance.toLocaleString('ru-RU')} Р</p>
          <span className="stat-label">общий баланс</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📈</div>
          <h3>Доходы</h3>
          <p className="stat-amount">{finances.income.toLocaleString('ru-RU')} Р</p>
          <span className="stat-label">+0% к прошлому месяцу</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📉</div>
          <h3>Расходы</h3>
          <p className="stat-amount">{finances.expenses.toLocaleString('ru-RU')} Р</p>
          <span className="stat-label">+0% к прошлому месяцу</span>
        </div>
      </div>

      {/* Main Content: Chart and Operations */}
      <div className="finance-main">
        {/* Pie Chart */}
        <div className="finance-chart-container">
          <h3>Расходы по категориям</h3>
          {expenseCategories.length > 0 ? (
            <>
              <div className="chart-wrapper">
                <svg className="pie-chart" viewBox="0 0 200 200">
                  <circle cx="100" cy="100" r="80" fill="none" stroke="#f0f0f0" strokeWidth="3" />
                  {expenseCategories.map((_, index) => {
                    const startAngle = expenseCategories.slice(0, index).reduce((sum, [, data]) => sum + (data.percentage / 100) * 360, 0);
                    const endAngle = startAngle + (expenseCategories[index][1].percentage / 100) * 360;
                    const startRad = (startAngle - 90) * (Math.PI / 180);
                    const endRad = (endAngle - 90) * (Math.PI / 180);
                    
                    const x1 = 100 + 80 * Math.cos(startRad);
                    const y1 = 100 + 80 * Math.sin(startRad);
                    const x2 = 100 + 80 * Math.cos(endRad);
                    const y2 = 100 + 80 * Math.sin(endRad);
                    
                    const largeArc = expenseCategories[index][1].percentage > 50 ? 1 : 0;
                    const pathData = `M 100 100 L ${x1} ${y1} A 80 80 0 ${largeArc} 1 ${x2} ${y2} Z`;
                    
                    return (
                      <path
                        key={index}
                        d={pathData}
                        fill={getExpenseColor(index)}
                        stroke="white"
                        strokeWidth="2"
                      />
                    );
                  })}
                  <circle cx="100" cy="100" r="50" fill="white" />
                  <text x="100" y="95" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#333">Всего</text>
                  <text x="100" y="112" textAnchor="middle" fontSize="16" fontWeight="bold" fill="#333">
                    {finances.expenses.toLocaleString('ru-RU')} Р
                  </text>
                </svg>
              </div>

              {/* Legend */}
              <div className="chart-legend">
                {expenseCategories.map((_, index) => (
                  <div key={index} className="legend-item">
                    <span className="legend-color" style={{ backgroundColor: getExpenseColor(index) }}></span>
                    <span className="legend-name">{expenseCategories[index][0]}</span>
                    <span className="legend-amount">{expenseCategories[index][1].amount.toLocaleString('ru-RU')} Р</span>
                    <span className="legend-percent">{expenseCategories[index][1].percentage}%</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <p>Нет данных о расходах</p>
              <p className="empty-state-hint">Добавьте операции, чтобы увидеть диаграмму</p>
            </div>
          )}
        </div>

        {/* Recent Operations */}
        <div className="recent-operations">
          <h3>Последние операции</h3>
          {finances.recentOperations.length > 0 ? (
            <>
              <div className="operations-list">
                {finances.recentOperations.map((op) => (
                  <div key={op.id} className="operation-item">
                    <div className="operation-icon">
                      {op.isIncome ? '📚' : '🛒'}
                    </div>
                    <div className="operation-details">
                      <p className="operation-name">{op.name}</p>
                      <p className="operation-date">{op.date}</p>
                    </div>
                    <p className={`operation-amount ${op.isIncome ? 'income' : 'expense'}`}>
                      {op.isIncome ? '+' : ''}{op.amount.toLocaleString('ru-RU')} Р
                    </p>
                  </div>
                ))}
              </div>
              <button className="add-operation-btn">+ Добавить операцию</button>
            </>
          ) : (
            <div className="empty-state">
              <p>Нет операций</p>
              <p className="empty-state-hint">Добавьте первую операцию</p>
              <button className="add-operation-btn">+ Добавить операцию</button>
            </div>
          )}
        </div>
      </div>

      {/* Monthly Budget */}
      <div className="monthly-budget">
        <h3>Бюджет на месяц</h3>
        {finances.monthlyBudget.limit > 0 ? (
          <>
            <div className="budget-spent">
              <span className="budget-label">Потрачено</span>
              <span className="budget-amount">{finances.monthlyBudget.spent.toLocaleString('ru-RU')} Р <span className="budget-limit">из {finances.monthlyBudget.limit.toLocaleString('ru-RU')} Р</span></span>
            </div>
            <div className="budget-progress">
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${budgetPercentage}%` }}></div>
              </div>
              <span className="progress-percent">{Math.round(budgetPercentage)}% использовано</span>
            </div>
            <div className="budget-remaining">
              Осталось {remaining.toLocaleString('ru-RU')} Р
            </div>

            <div className="budget-stats">
              <div className="budget-stat">
                <p className="budget-stat-label">Средний расход</p>
                <p className="budget-stat-value">{finances.monthlyBudget.averageDailyExpense.toLocaleString('ru-RU')} Р/день</p>
              </div>
              <div className="budget-stat">
                <p className="budget-stat-label">Осталось дней</p>
                <p className="budget-stat-value">{finances.monthlyBudget.daysRemaining}</p>
              </div>
              <div className="budget-stat">
                <p className="budget-stat-label">Рекомендуемый</p>
                <p className="budget-stat-value">{finances.monthlyBudget.recommendedDaily.toLocaleString('ru-RU')} Р/день</p>
              </div>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <p>Бюджет не установлен</p>
            <p className="empty-state-hint">Установите месячный лимит траты</p>
            <button className="add-operation-btn">Установить бюджет</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FinanceSection;
