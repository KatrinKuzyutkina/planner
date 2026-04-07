import React from 'react';

const FinanceDashboardView = ({
  getFilteredOperations,
  setDetailsModalType,
  setShowDetailsModal,
  setModalCatType,
  setShowCategoriesModal,
  cats,
  formatDisplayDate,
  renderComment,
  renderProjectLink,
  openOpDetail,
  openAddOp,
  operations,
  budgetMonth,
  budgetAmount,
  setShowBudgetModal,
}) => {
  return (
    <>
      <div className="finance-cards">
        <div className="finance-card">
          <div className="card-title">Баланс</div>
          <div className="card-value">{(() => {
            const filtered = getFilteredOperations();
            const income = filtered.reduce((s, o) => s + (Number(o.amount) > 0 ? Number(o.amount) : 0), 0);
            const expenses = filtered.reduce((s, o) => s + (Number(o.amount) < 0 ? -Number(o.amount) : 0), 0);
            const balance = income - expenses;
            return balance !== 0 ? `${balance.toLocaleString('ru-RU')} ₽` : 'Нет данных';
          })()}</div>
          <div className="card-sub">за выбранный период</div>
        </div>
        <div className="finance-card">
          <div className="card-title">Доходы</div>
          <div className="card-value" style={{ cursor: 'pointer' }} onClick={() => { setDetailsModalType('income'); setShowDetailsModal(true); }}>{(() => {
            const filtered = getFilteredOperations();
            const income = filtered.reduce((s, o) => s + (o.amount > 0 ? o.amount : 0), 0);
            return income !== 0 ? `${income.toLocaleString('ru-RU')} ₽` : 'Нет данных';
          })()}</div>
          <div className="card-sub">за выбранный период</div>
        </div>
        <div className="finance-card">
          <div className="card-title">Расходы</div>
          <div className="card-value" style={{ cursor: 'pointer' }} onClick={() => { setDetailsModalType('expense'); setShowDetailsModal(true); }}>{(() => {
            const filtered = getFilteredOperations();
            const expenses = filtered.reduce((s, o) => s + (o.amount < 0 ? -o.amount : 0), 0);
            return expenses !== 0 ? `${expenses.toLocaleString('ru-RU')} ₽` : 'Нет данных';
          })()}</div>
          <div className="card-sub">за выбранный период</div>
        </div>
      </div>

      <div className="finance-body">
        <div className="finance-left">
          <div className="categories-header">
            <h4>Расходы по категориям</h4>
            <button className="categories-btn" onClick={() => { setModalCatType('expense'); setShowCategoriesModal(true); }}>Категории</button>
          </div>
          <div className="donut-wrapper">
            {(() => {
              const filtered = getFilteredOperations();
              const categoryTotals = {};
              const expenses = filtered.reduce((s, o) => s + (Number(o.amount) < 0 ? -Number(o.amount) : 0), 0);
              filtered.forEach(o => {
                if (Number(o.amount) < 0) {
                  const key = o.category || 'Другое';
                  categoryTotals[key] = (categoryTotals[key] || 0) + Math.abs(Number(o.amount));
                }
              });
              const items = Object.keys(categoryTotals).map(key => ({ name: key, value: categoryTotals[key], color: (cats.find(c => c.name === key) || {}).color || '#d9c7f2' }));
              const ordered = cats.map(c => items.find(i => i.name === c.name)).filter(Boolean).concat(items.filter(i => !cats.find(c => c.name === i.name)));
              if (expenses === 0) {
                return (
                  <svg viewBox="0 0 42 42" className="donut" width="120" height="120">
                    <circle className="donut-ring" cx="21" cy="21" r="15.9155" fill="transparent" stroke="#f2f0f7" strokeWidth="6"></circle>
                  </svg>
                );
              }
              let offset = 25;
              return (
                <svg viewBox="0 0 42 42" className="donut" width="120" height="120">
                  <circle className="donut-ring" cx="21" cy="21" r="15.9155" fill="transparent" stroke="#f2f0f7" strokeWidth="6"></circle>
                  {ordered.map((it, idx) => {
                    const percent = Math.max(0.5, Math.round((it.value / expenses) * 100));
                    const dash = `${percent} ${100 - percent}`;
                    const dashOffset = offset;
                    offset -= percent;
                    return (
                      <circle key={idx} cx="21" cy="21" r="15.9155" fill="transparent" stroke={it.color} strokeWidth="6" strokeDasharray={dash} strokeDashoffset={dashOffset} />
                    );
                  })}
                </svg>
              );
            })()}
          </div>
          <div className="donut-legend">
            {(() => {
              const filtered = getFilteredOperations();
              const categoryTotals = {};
              filtered.forEach(o => {
                if (o.amount < 0) {
                  const key = o.category || 'Другое';
                  categoryTotals[key] = (categoryTotals[key] || 0) + (-o.amount);
                }
              });
              if (Object.keys(categoryTotals).length === 0) {
                return (
                  <div style={{ padding: 12, color: '#6b5878' }}><em>Нет данных по категориям расходов</em></div>
                );
              }
              return Object.keys(categoryTotals).map((k, i) => (
                <div key={i} className="legend-item"><span className="dot" style={{ background: (cats.find(c => c.name === k) || {}).color || '#d9c7f2' }}></span> {k} <strong>{categoryTotals[k].toLocaleString('ru-RU')} ₽</strong></div>
              ));
            })()}
          </div>
        </div>

        <div className="finance-right">
          <div className="recent-ops">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Последние операции</h3>
            </div>
            <div className="ops-list">
              {(() => {
                const recent = getFilteredOperations().slice().sort((a, b) => {
                  const da = new Date(a.date);
                  const db = new Date(b.date);
                  const diff = db - da;
                  if (diff !== 0) return diff;
                  return (b.id || 0) - (a.id || 0);
                }).slice(0, 4);
                return recent.map(op => (
                  <div key={op.id} className="op-row" onClick={() => openOpDetail(op)}>
                    <div className="op-left">
                      <div className="op-cat" style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className="op-date">{formatDisplayDate(op.date)}</span>
                        <span>{op.category || 'Другое'}</span>
                        {op.comment ? <span style={{ color: '#6b5878' }}>{renderComment(op.comment)}</span> : null}
                      </div>
                      {renderProjectLink(op)}
                    </div>
                    <div className={`op-amount ${Number(op.amount) > 0 ? 'pos' : 'neg'}`}>
                      {Number(op.amount) > 0 ? `+${Number(op.amount).toLocaleString('ru-RU')} ₽` : `-${Math.abs(Number(op.amount)).toLocaleString('ru-RU')} ₽`}
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>

          <button className="add-operation" onClick={openAddOp}>+ Добавить операцию</button>
        </div>
      </div>

      <div style={{ background: '#fff', borderRadius: '12px', padding: '18px', marginTop: '24px', boxShadow: '0 10px 30px rgba(20,10,30,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h4 style={{ margin: 0, color: '#3b2b46', fontSize: '16px', fontWeight: '700' }}>Бюджет на месяц</h4>
          <button onClick={() => setShowBudgetModal(true)} style={{ background: 'transparent', border: 'none', color: '#8b7aa3', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>Изменить бюджет</button>
        </div>
        {(() => {
          const [budgetYear, budgetMonthNum] = budgetMonth.split('-');
          const filtered = operations.filter(o => {
            if (!o.date) return false;
            const opDate = new Date(o.date);
            const opYear = opDate.getFullYear().toString();
            const opMonth = String(opDate.getMonth() + 1).padStart(2, '0');
            return opYear === budgetYear && opMonth === budgetMonthNum;
          });
          const expenses = filtered.reduce((s, o) => s + (Number(o.amount) < 0 ? -Number(o.amount) : 0), 0);
          const monthlyBudget = Number(budgetAmount) || 40000;
          const percentage = Math.round((expenses / monthlyBudget) * 100);
          return (
            <>
              <div style={{ background: '#f2eef8', borderRadius: '8px', height: '12px', marginBottom: '12px', overflow: 'hidden' }}>
                <div style={{ background: '#d9c7f2', height: '100%', width: `${Math.min(percentage, 100)}%`, borderRadius: '8px' }}></div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#6b5878', fontSize: '13px' }}>
                <div>Потрачено {expenses.toLocaleString('ru-RU')} ₽ из {monthlyBudget.toLocaleString('ru-RU')} ₽</div>
                <div style={{ color: '#8b7aa3', fontWeight: '700' }}>{percentage}%</div>
              </div>
            </>
          );
        })()}
      </div>
    </>
  );
};

export default FinanceDashboardView;
