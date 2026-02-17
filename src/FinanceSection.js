import React, { useState } from 'react';
import { SketchPicker } from 'react-color';
import './style/Finance.css';

const sampleOperations = [];

const FinanceSection = ({ operations = sampleOperations, onAddCategory, onAddOperation, categories = [] }) => {
  const [view, setView] = useState('statistics'); // 'statistics' or 'operations'
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('#d9c7f2');

  const [showOpModal, setShowOpModal] = useState(false);
  const [opType, setOpType] = useState('expense'); // 'income' or 'expense'
  const [opAmount, setOpAmount] = useState('');
  const [opCategory, setOpCategory] = useState('');
  const [opDate, setOpDate] = useState(() => {
    const d = new Date();
    return d.toLocaleDateString('ru-RU');
  });
  const [opComment, setOpComment] = useState('');

  const handleSaveCategory = async () => {
    const payload = { name: newCategoryName || 'Новая категория', color: newCategoryColor };
    if (onAddCategory) {
      try {
        await onAddCategory(payload);
      } catch (e) {
        console.error('Ошибка при добавлении категории:', e);
      }
    }
    setShowCategoryModal(false);
    setNewCategoryName('');
    setNewCategoryColor('#d9c7f2');
  };

  const handleCancelCategory = () => {
    setShowCategoryModal(false);
    setNewCategoryName('');
    setNewCategoryColor('#d9c7f2');
  };

  const openAddOp = () => {
    setOpType('expense');
    setOpAmount('');
    setOpCategory(categories[0]?.name || '');
    setOpDate(new Date().toLocaleDateString('ru-RU'));
    setOpComment('');
    setShowOpModal(true);
  };

  const handleSaveOperation = async () => {
    const amountNum = parseFloat(String(opAmount).replace(',', '.')) || 0;
    if (!amountNum || amountNum <= 0) {
      alert('Введите сумму больше 0');
      return;
    }
    let signed = amountNum;
    if (opType === 'expense') signed = -Math.abs(amountNum);
    if (opType === 'income') signed = Math.abs(amountNum);
    const payload = { type: opType, amount: signed, category: opCategory, date: opDate, comment: opComment };
    if (onAddOperation) {
      await onAddOperation(payload);
    }
    setShowOpModal(false);
  };

  const handleCancelOp = () => { setShowOpModal(false); };

  return (
    <div className="finance-root">
      <div className="finance-header">
        <div className="finance-tabs">
          <button className={`finance-tab ${view === 'statistics' ? 'active' : ''}`} onClick={() => setView('statistics')}>Статистика</button>
          <button className={`finance-tab ${view === 'operations' ? 'active' : ''}`} onClick={() => setView('operations')}>Операции</button>
        </div>
      </div>

      <div className="finance-cards">
        <div className="finance-card">
          <div className="card-icon">📁</div>
          <div className="card-title">Баланс</div>
          <div className="card-value">{(() => {
            const income = operations.reduce((s, o) => s + (o.amount > 0 ? o.amount : 0), 0);
            const expenses = operations.reduce((s, o) => s + (o.amount < 0 ? -o.amount : 0), 0);
            const balance = income - expenses;
            return balance !== 0 ? `${balance.toLocaleString('ru-RU')} ₽` : 'Нет данных';
          })()}</div>
          <div className="card-sub">за месяц</div>
        </div>
        <div className="finance-card">
          <div className="card-icon green">📈</div>
          <div className="card-title">Доходы</div>
          <div className="card-value">{(() => {
            const income = operations.reduce((s, o) => s + (o.amount > 0 ? o.amount : 0), 0);
            return income !== 0 ? `${income.toLocaleString('ru-RU')} ₽` : 'Нет данных';
          })()}</div>
          <div className="card-sub">за месяц</div>
        </div>
        <div className="finance-card">
          <div className="card-icon red">📉</div>
          <div className="card-title">Расходы</div>
          <div className="card-value">{(() => {
            const expenses = operations.reduce((s, o) => s + (o.amount < 0 ? -o.amount : 0), 0);
            return expenses !== 0 ? `${expenses.toLocaleString('ru-RU')} ₽` : 'Нет данных';
          })()}</div>
          <div className="card-sub">за месяц</div>
        </div>
      </div>

      {view === 'statistics' && (
        <div className="finance-body">
          <div className="finance-left">
            <div className="categories-header">
              <h4>Расходы по категориям</h4>
              <button className="add-category-small" onClick={() => setShowCategoryModal(true)}>Добавить категорию</button>
            </div>
          <div className="donut-wrapper">
            {(() => {
              const categoryTotals = {};
              const expenses = operations.reduce((s, o) => s + (o.amount < 0 ? -o.amount : 0), 0);
              operations.forEach(o => {
                if (o.amount < 0) {
                  const key = o.category || 'Без категории';
                  categoryTotals[key] = (categoryTotals[key] || 0) + (-o.amount);
                }
              });
              const items = Object.keys(categoryTotals).map(key => ({ name: key, value: categoryTotals[key], color: (categories.find(c=>c.name===key)||{}).color || '#d9c7f2' }));
              // order by provided categories, then rest
              const ordered = categories.map(c => items.find(i => i.name === c.name)).filter(Boolean).concat(items.filter(i=>!categories.find(c=>c.name===i.name)));
              if (expenses === 0) {
                return (
                  <svg viewBox="0 0 42 42" className="donut" width="140" height="140">
                    <circle className="donut-ring" cx="21" cy="21" r="15.9155" fill="transparent" stroke="#f2f0f7" strokeWidth="6"></circle>
                  </svg>
                );
              }
              let offset = 25;
              return (
                <svg viewBox="0 0 42 42" className="donut" width="140" height="140">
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
              const categoryTotals = {};
              const expenses = operations.reduce((s, o) => s + (o.amount < 0 ? -o.amount : 0), 0);
              operations.forEach(o => {
                if (o.amount < 0) {
                  const key = o.category || 'Без категории';
                  categoryTotals[key] = (categoryTotals[key] || 0) + (-o.amount);
                }
              });
              if (Object.keys(categoryTotals).length === 0) {
                // show categories with 'Нет данных'
                return (categories.map((c, i) => (
                  <div key={i} className="legend-item"><span className="dot" style={{background:c.color || '#d9c7f2'}}></span> {c.name} <strong>Нет данных</strong></div>
                )));
              }
              // list totals
              return Object.keys(categoryTotals).map((k, i) => (
                <div key={i} className="legend-item"><span className="dot" style={{background:(categories.find(c=>c.name===k)||{}).color || '#d9c7f2'}}></span> {k} <strong>{categoryTotals[k].toLocaleString('ru-RU')} ₽</strong></div>
              ));
            })()}
          </div>
        </div>

          <div className="finance-right">
          <div className="recent-ops">
            <h3>Последние операции</h3>
            <div className="ops-list">
              {operations.map(op => (
                <div key={op.id} className="op-row">
                  <div className="op-left">
                    <div className="op-date">{op.date}</div>
                    <div className="op-cat">{op.category || 'Без категории'}</div>
                  </div>
                  <div className={`op-amount ${op.amount > 0 ? 'pos' : 'neg'}`}>{op.amount > 0 ? `+${op.amount.toLocaleString('ru-RU')} ₽` : `-${Math.abs(op.amount).toLocaleString('ru-RU')} ₽`}</div>
                </div>
              ))}
            </div>
          </div>

          <button className="add-operation" onClick={openAddOp}>+ Добавить операцию</button>
        </div>
        </div>
      )}

      {view === 'operations' && (
        <div className="finance-body operations-view">
          <div className="finance-right" style={{ flex: 1 }}>
            <div className="recent-ops">
              <h3>Последние операции</h3>
              <div className="ops-list">
                {operations.length === 0 ? (
                  <div style={{ color: '#8b7aa3', padding: '18px 0', textAlign: 'center' }}>Нет данных</div>
                ) : (
                  operations.map(op => (
                    <div key={op.id} className="op-row">
                      <div className="op-left">
                        <div className="op-date">{op.date}</div>
                        <div className="op-cat">{op.category || 'Без категории'}</div>
                      </div>
                      <div className={`op-amount ${op.amount > 0 ? 'pos' : 'neg'}`}>{op.amount > 0 ? `+${op.amount.toLocaleString('ru-RU')} ₽` : `-${Math.abs(op.amount).toLocaleString('ru-RU')} ₽`}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

              <button className="add-operation" onClick={openAddOp}>+ Добавить операцию</button>
          </div>
        </div>
      )}

        {showCategoryModal && (
          <div className="modal-overlay" onClick={handleCancelCategory}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Добавить категорию</h3>
              </div>
            <div className="modal-body">
              <div style={{display:'flex', gap:12, alignItems:'flex-start'}}>
                <div className="picker-small"><SketchPicker width={220} color={newCategoryColor} onChangeComplete={(c) => setNewCategoryColor(c.hex)} /></div>
                <div style={{flex:1}}>
                  <label className="modal-label">Название категории задач</label>
                  <input className="modal-input" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} placeholder="Название категории задач" />
                </div>
              </div>
            </div>
              <div className="modal-actions">
                <button className="modal-btn modal-cancel" onClick={handleCancelCategory}>Отмена</button>
                <button className="modal-btn modal-save" onClick={handleSaveCategory}>Добавить категорию</button>
              </div>
            </div>
          </div>
        )}

      {showOpModal && (
        <div className="modal-overlay" onClick={handleCancelOp}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Добавить операцию</h3>
            </div>
            <div className="modal-body">
              <label className="modal-label">Тип операции</label>
              <div style={{display:'flex', gap:8, marginBottom:12}}>
                <button className={`op-type ${opType==='income'?'active':''}`} onClick={() => setOpType('income')}>Доход</button>
                <button className={`op-type ${opType==='expense'?'active':''}`} onClick={() => setOpType('expense')}>Расход</button>
              </div>

              <label className="modal-label">Сумма</label>
              <input className="modal-input" value={opAmount} onChange={(e)=>setOpAmount(e.target.value)} placeholder="0" />

              <label className="modal-label">Категория</label>
              <select className="modal-input" value={opCategory} onChange={(e)=>setOpCategory(e.target.value)}>
                <option value="">Выберите категорию</option>
                {categories.map((c,i)=> <option key={i} value={c.name}>{c.name}</option>)}
              </select>

              <label className="modal-label">Дата</label>
              <input className="modal-input" value={opDate} onChange={(e)=>setOpDate(e.target.value)} />

              <label className="modal-label">Комментарий (опционально)</label>
              <textarea className="modal-input" value={opComment} onChange={(e)=>setOpComment(e.target.value)} placeholder="Добавьте заметку..." />
            </div>
            <div className="modal-actions">
              <button className="modal-btn modal-cancel" onClick={handleCancelOp}>Отмена</button>
              <button className="modal-btn modal-save" onClick={handleSaveOperation}>Сохранить</button>
            </div>
          </div>
        </div>
      )}

      </div>
  );
};

export default FinanceSection;
