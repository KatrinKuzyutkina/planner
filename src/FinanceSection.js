import React, { useState, useEffect } from 'react';
import { SketchPicker } from 'react-color';
import FinanceDateRangePicker from './FinanceDateRangePicker';
import CustomSelect from './CustomSelect';
import './style/Finance.css';
import { getSettings, updateSettings } from './api';

const sampleOperations = [];

const FinanceSection = ({ operations = sampleOperations, onAddCategory, onAddOperation, categories = [], financeCategories, onAddFinanceCategory, onUpdateFinanceCategory, onDeleteFinanceCategory, onUpdateOperation, onDeleteOperation, tasks = [], onNavigateToTask, onNavigateToProject }) => {
  // Date range filter for Finance section (independent from Task calendar)
  const [showDateRangePicker, setShowDateRangePicker] = useState(false);
  const [dateRangeStart, setDateRangeStart] = useState(() => {
    const today = new Date();
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    return monthStart.toISOString().split('T')[0];
  });
  const [dateRangeEnd, setDateRangeEnd] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  // Old states (kept for backward compatibility with any existing code)
  const [timePeriod, setTimePeriod] = useState('month'); // 'month', 'week', 'day'
  const [selectedPeriodValue, setSelectedPeriodValue] = useState(() => {
    // Инициализируем текущим месяцем/неделей/днём
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('#d9c7f2');
  const [newCategoryType, setNewCategoryType] = useState('expense');
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [showCategoriesModal, setShowCategoriesModal] = useState(false);
  const [modalCatType, setModalCatType] = useState('expense');

  const [showOpModal, setShowOpModal] = useState(false);
  const [opType, setOpType] = useState('expense'); // 'income' or 'expense'
  const [opAmount, setOpAmount] = useState('');
  const [opCategory, setOpCategory] = useState('');
  const [opDate, setOpDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [opComment, setOpComment] = useState('');

  const [showOpDetail, setShowOpDetail] = useState(false);
  const [detailOp, setDetailOp] = useState(null);
  const [detailAmount, setDetailAmount] = useState('');
  const [detailCategory, setDetailCategory] = useState('');
  const [detailDate, setDetailDate] = useState('');
  const [detailComment, setDetailComment] = useState('');
  const [detailType, setDetailType] = useState('expense');

  const [showAllOpsModal, setShowAllOpsModal] = useState(false);
  const [allOpsTimeFilter, setAllOpsTimeFilter] = useState('all');
  const [allOpsCatFilter, setAllOpsCatFilter] = useState('all');
  const [allOpsCatTypeFilter, setAllOpsCatTypeFilter] = useState('all'); // 'all', 'income', 'expense'
  const [showOperationsPage, setShowOperationsPage] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [budgetAmount, setBudgetAmount] = useState('40000');
  const [budgetMonth, setBudgetMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [detailsModalType, setDetailsModalType] = useState('income'); // 'income' или 'expense'

  const formatDisplayDate = (d) => {
    try {
      if (!d) return '';
      const dt = new Date(d);
      if (!isNaN(dt)) return dt.toLocaleDateString('ru-RU');
      return d;
    } catch (e) {
      return d;
    }
  };

  const formatMonthDisplay = (monthStr) => {
    if (!monthStr) return '';
    const [year, month] = monthStr.split('-');
    const months = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    return `${months[parseInt(month) - 1]} ${year}`;
  };

  useEffect(() => {
    let mounted = true;
    getSettings().then(s => {
      if (!mounted) return;
      if (s && typeof s.monthlyBudget !== 'undefined' && s.monthlyBudget !== null) {
        setBudgetAmount(String(s.monthlyBudget));
      }
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  // finance categories: prefer financeCategories prop, fall back to categories for compatibility
  const cats = financeCategories && financeCategories.length ? financeCategories : categories;
  const addFinance = onAddFinanceCategory || onAddCategory;
  const updateFinance = onUpdateFinanceCategory;
  const deleteFinance = onDeleteFinanceCategory;

  const renderProjectLink = (op) => {
    if (op && op.projectId && op.projectName) {
      return (
        <div className="op-project-link" style={{fontSize: '12px', color: '#0b66c3', cursor: 'pointer', marginTop: 2}} onClick={(e) => {
            e.stopPropagation();
            onNavigateToProject && onNavigateToProject(op.projectId);
        }}>
          {`Проект: ${op.projectName}`}
        </div>
      );
    }
    return null;
  }
  const renderComment = (comment) => {
    if (!comment) return '—';
    // Try to detect an ID like #123 or task:123 or задача:123
    const idMatch = String(comment).match(/(?:#|(?:task[:\s]*))(\d+)/i) || String(comment).match(/задача[:\s#]*(\d+)/i);
    if (idMatch) {
      const id = Number(idMatch[1]);
      return (
        <span style={{ color: '#0b66c3', cursor: 'pointer', textDecoration: 'underline' }} onClick={(e) => { e.stopPropagation(); onNavigateToTask && onNavigateToTask(id); }}>
          {comment}
        </span>
      );
    }

    // Try to detect a title reference like "Задача: <title>" or "Task: <title>"
    const titleMatch = String(comment).match(/(?:Задача|Task)[:\-\s]+(.+)/i);
    if (titleMatch && titleMatch[1] && tasks && tasks.length) {
      const title = titleMatch[1].trim();
      // try to find task by exact or partial match
      let found = tasks.find(t => t.title && (t.title === title || t.title.includes(title) || title.includes(t.title)));
      if (found) {
        return (
          <span style={{ color: '#0b66c3', cursor: 'pointer', textDecoration: 'underline' }} onClick={(e) => { e.stopPropagation(); onNavigateToTask && onNavigateToTask(found.id); }}>
            {comment}
          </span>
        );
      }
    }

    // fallback: plain text
    return comment;
  };

  const handleSaveCategory = async () => {
    const payload = { name: newCategoryName || 'Новая категория', color: newCategoryColor, type: newCategoryType };
    if (editingCategoryId && updateFinance) {
      try {
        await updateFinance({ id: editingCategoryId, ...payload });
      } catch (e) {
        console.error('Ошибка при обновлении категории финансов:', e);
      }
    } else if (addFinance) {
      try {
        await addFinance(payload);
      } catch (e) {
        console.error('Ошибка при добавлении категории финансов:', e);
      }
    }
    setShowCategoryModal(false);
    setNewCategoryName('');
    setNewCategoryColor('#d9c7f2');
    setNewCategoryType('expense');
    setEditingCategoryId(null);
  };

  const handleDateRangeApply = (startDate, endDate) => {
    setDateRangeStart(startDate);
    setDateRangeEnd(endDate);
    setShowDateRangePicker(false);
  };

  const getDateRangeDisplay = () => {
    const start = new Date(dateRangeStart).toLocaleDateString('ru-RU');
    const end = new Date(dateRangeEnd).toLocaleDateString('ru-RU');
    
    if (dateRangeStart === dateRangeEnd) {
      return start;
    }
    return `${start} — ${end}`;
  };

  const handleCancelCategory = () => {
    setShowCategoryModal(false);
    setNewCategoryName('');
    setNewCategoryColor('#d9c7f2');
    setEditingCategoryId(null);
  };

  const openEditCategory = (cat) => {
    setEditingCategoryId(cat.id || null);
    setNewCategoryName(cat.name || '');
    setNewCategoryColor(cat.color || '#d9c7f2');
    setNewCategoryType(cat.type || 'expense');
    setShowCategoryModal(true);
  };

  const handleDeleteCategory = async (cat) => {
    try {
      if (deleteFinance) {
        await deleteFinance(cat.id);
      }
    } catch (e) {
      console.error('Ошибка при удалении категории финансов:', e);
    }
  };

  const openAddOp = () => {
    setOpType('expense');
    setOpAmount('');
    setOpCategory('');
    setOpDate(new Date().toISOString().split('T')[0]);
    setOpComment('');
    setShowOpModal(true);
  };

  const openOpDetail = (op) => {
    setDetailOp(op);
    setDetailAmount(Math.abs(op.amount || 0));
    setDetailType((op.amount || 0) > 0 ? 'income' : 'expense');
    setDetailCategory(op.category || '');
    setDetailDate(op.date || new Date().toISOString().split('T')[0]);
    setDetailComment(op.comment || '');
    setShowOpDetail(true);
  };

  const handleSaveDetail = async () => {
    const amountNum = parseFloat(String(detailAmount).replace(',', '.')) || 0;
    if (!amountNum || amountNum <= 0) {
      alert('Введите сумму больше 0');
      return;
    }
    let signed = amountNum;
    if (detailType === 'expense') signed = -Math.abs(amountNum);
    if (detailType === 'income') signed = Math.abs(amountNum);
    const payload = { ...detailOp, amount: signed, category: (detailCategory || 'Другое'), date: detailDate, comment: detailComment };
    if (onUpdateOperation) {
      await onUpdateOperation(payload);
    }
    setShowOpDetail(false);
    setDetailOp(null);
  };

  const handleDeleteDetail = async () => {
    if (!detailOp) return;
    if (onDeleteOperation) {
      await onDeleteOperation(detailOp.id);
    }
    setShowOpDetail(false);
    setDetailOp(null);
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
    const payload = { amount: signed, type: opType, category: (opCategory || 'Другое'), date: opDate, comment: opComment };
    if (onAddOperation) {
      await onAddOperation(payload);
    }
    setShowOpModal(false);
  };

  const handleCancelOp = () => { setShowOpModal(false); };

  const getMonthsList = () => {
    const list = [];
    for (let i = 0; i < 12; i++) {
      const date = new Date(new Date().getFullYear(), new Date().getMonth() - i, 1);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const label = date.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
      list.push({ value: `${year}-${month}`, label });
    }
    return list;
  };

  const getWeeksList = () => {
    const list = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const curr = new Date();
      curr.setDate(now.getDate() - 7 * i);
      const monday = new Date(curr);
      monday.setDate(curr.getDate() - curr.getDay() + 1);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      const weekKey = `${monday.getFullYear()}-W${String(Math.ceil(((monday - new Date(monday.getFullYear(), 0, 1)) / 86400000 + 1) / 7)).padStart(2, '0')}`;
      const label = `${monday.toLocaleDateString('ru-RU')}-${sunday.toLocaleDateString('ru-RU')}`;
      list.push({ value: weekKey, label });
    }
    return list;
  };

  const getDaysList = () => {
    const list = [];
    const now = new Date();
    for (let i = 0; i < 30; i++) {
      const date = new Date();
      date.setDate(now.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const label = date.toLocaleDateString('ru-RU');
      list.push({ value: dateStr, label });
    }
    return list;
  };

  const getFilteredOperations = () => {
    // Filter operations by the new date range
    return operations.filter(op => {
      const opDate = new Date(op.date);
      const startDate = new Date(dateRangeStart);
      const endDate = new Date(dateRangeEnd);
      
      // Set time to midnight for proper comparison
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
      
      return opDate >= startDate && opDate <= endDate;
    });
  };

  return (
    <div className="finance-root">
      <div className="finance-header" style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
        <div style={{display:'flex', gap:8, alignItems:'center'}}>
          <button className={`view-all-btn ${!showOperationsPage ? 'active' : ''}`} onClick={() => setShowOperationsPage(false)}>Статистика</button>
          <button className={`view-all-btn ${showOperationsPage ? 'active' : ''}`} onClick={() => setShowOperationsPage(true)}>Операции</button>
          <button 
            className="date-range-btn" 
            onClick={() => setShowDateRangePicker(true)}
            title="Выбрать период"
          >
            {getDateRangeDisplay()}
          </button>
        </div>
      </div>

      {!showOperationsPage && (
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
              const items = Object.keys(categoryTotals).map(key => ({ name: key, value: categoryTotals[key], color: (cats.find(c=>c.name===key)||{}).color || '#d9c7f2' }));
              // order by provided finance categories, then rest
              const ordered = cats.map(c => items.find(i => i.name === c.name)).filter(Boolean).concat(items.filter(i=>!cats.find(c=>c.name===i.name)));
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
              const expenses = filtered.reduce((s, o) => s + (o.amount < 0 ? -o.amount : 0), 0);
              filtered.forEach(o => {
                if (o.amount < 0) {
                  const key = o.category || 'Другое';
                  categoryTotals[key] = (categoryTotals[key] || 0) + (-o.amount);
                }
              });
              if (Object.keys(categoryTotals).length === 0) {
                // don't show categories with zero operations — show simple empty state
                return (
                  <div style={{padding:12, color:'#6b5878'}}><em>Нет данных по категориям расходов</em></div>
                );
              }
              // list totals
              return Object.keys(categoryTotals).map((k, i) => (
                <div key={i} className="legend-item"><span className="dot" style={{background:(cats.find(c=>c.name===k)||{}).color || '#d9c7f2'}}></span> {k} <strong>{categoryTotals[k].toLocaleString('ru-RU')} ₽</strong></div>
              ));
            })()}
          </div>
        </div>

          <div className="finance-right">
          <div className="recent-ops">
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
              <h3>Последние операции</h3>
            </div>
            <div className="ops-list">
              {(() => {
                const recent = getFilteredOperations().slice().sort((a,b) => {
                  const da = new Date(a.date);
                  const db = new Date(b.date);
                  const diff = db - da;
                  if (diff !== 0) return diff;
                  // fallback: newer id first if available
                  return (b.id || 0) - (a.id || 0);
                }).slice(0,4);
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

        <div style={{background:'#fff', borderRadius:'12px', padding:'18px', marginTop:'24px', boxShadow:'0 10px 30px rgba(20,10,30,0.05)'}}>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'12px'}}>
            <h4 style={{margin:0, color:'#3b2b46', fontSize:'16px', fontWeight:'700'}}>Бюджет на месяц</h4>
            <button onClick={() => setShowBudgetModal(true)} style={{background:'transparent', border:'none', color:'#8b7aa3', cursor:'pointer', fontSize:'14px', fontWeight:'600'}}>Изменить бюджет</button>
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
                <div style={{background:'#f2eef8', borderRadius:'8px', height:'12px', marginBottom:'12px', overflow:'hidden'}}>
                  <div style={{background:'#d9c7f2', height:'100%', width:`${Math.min(percentage, 100)}%`, borderRadius:'8px'}}></div>
                </div>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', color:'#6b5878', fontSize:'13px'}}>
                  <div>Потрачено {expenses.toLocaleString('ru-RU')} ₽ из {monthlyBudget.toLocaleString('ru-RU')} ₽</div>
                  <div style={{color:'#8b7aa3', fontWeight:'700'}}>{percentage}%</div>
                </div>
              </>
            );
          })()}
        </div>
        </>) }

      {showOperationsPage && (
        <div className="operations-page" style={{paddingLeft:0, paddingRight:24, paddingTop:0, paddingBottom:24}}>
          <div style={{marginBottom:16}}>
          </div>
          <div style={{display:'flex', gap:12, marginBottom:16, alignItems:'center'}}>
            {/* Category Type Filter - Buttons */}
            <div style={{display:'flex', gap:8}}>
              <button 
                className={`op-type compact ${allOpsCatTypeFilter === 'all' ? 'active' : ''}`}
                onClick={() => { setAllOpsCatTypeFilter('all'); setAllOpsCatFilter('all'); }}
              >
                Все операции
              </button>
              <button 
                className={`op-type compact ${allOpsCatTypeFilter === 'income' ? 'active' : ''}`}
                onClick={() => { setAllOpsCatTypeFilter('income'); setAllOpsCatFilter('all'); }}
              >
                Доходы
              </button>
              <button 
                className={`op-type compact ${allOpsCatTypeFilter === 'expense' ? 'active' : ''}`}
                onClick={() => { setAllOpsCatTypeFilter('expense'); setAllOpsCatFilter('all'); }}
              >
                Расходы
              </button>
            </div>
            {/* Category Select */}
            <CustomSelect
              value={allOpsCatFilter}
              onChange={(value) => setAllOpsCatFilter(value)}
              placeholder={`Все ${allOpsCatTypeFilter === 'all' ? 'категории' : allOpsCatTypeFilter === 'income' ? 'доходы' : 'расходы'}`}
              options={[
                { value: 'all', label: `Все ${allOpsCatTypeFilter === 'all' ? 'категории' : allOpsCatTypeFilter === 'income' ? 'доходы' : 'расходы'}` },
                ...cats
                  .filter(c => allOpsCatTypeFilter === 'all' || c.type === allOpsCatTypeFilter)
                  .map((c, i) => ({ value: c.name, label: c.name, type: c.type }))
              ]}
            />
            <div style={{flex:1}} />
          </div>
          <div className="all-ops-table">
            <div style={{display:'grid', gridTemplateColumns:'1fr 1.2fr 2fr 1fr', gap:16, paddingBottom:16, borderBottom:'1px solid #e6d6ea', fontWeight:700, color:'#7f59a8', fontSize:15}}>
              <div style={{marginLeft:12}}>Дата</div>
              <div>Категория</div>
              <div>Комментарий</div>
              <div style={{textAlign:'right'}}>Сумма</div>
            </div>
            <div style={{maxHeight:'60vh', overflowY:'auto'}}>
              {(() => {
                let filtered = getFilteredOperations();
                
                // Filter by category type (income/expense)
                if (allOpsCatTypeFilter === 'income') {
                  filtered = filtered.filter(op => Number(op.amount) > 0);
                } else if (allOpsCatTypeFilter === 'expense') {
                  filtered = filtered.filter(op => Number(op.amount) < 0);
                }
                
                // Filter by specific category
                if (allOpsCatFilter !== 'all') {
                  filtered = filtered.filter(op => (op.category || 'Другое') === allOpsCatFilter);
                }
                
                // sort by date desc
                filtered = filtered.slice().sort((a,b)=>{ const da=new Date(a.date); const db=new Date(b.date); const diff = db-da; if(diff!==0) return diff; return (b.id||0)-(a.id||0); });
                return filtered.length > 0 ? filtered.map(op => (
                  <div key={op.id} style={{display:'grid', gridTemplateColumns:'1fr 1.2fr 2fr 1fr', gap:16, padding:16, borderBottom:'1px solid #f2eef8', alignItems:'center', cursor:'pointer'}} onClick={() => { openOpDetail(op); }}>
                    <div style={{fontSize:15, color:'#6b5878'}}>{formatDisplayDate(op.date)}</div>
                    <div style={{fontSize:15, display:'flex', flexDirection:'column', gap:4}}>
                      <span style={{color: Number(op.amount) > 0 ? '#1b8a3a' : '#8f5494', fontSize:13, fontWeight:700}}>{op.category || 'Другое'}</span>
                      {renderProjectLink(op)}
                    </div>
                    <div style={{fontSize:15, color:'#6b5878'}}>{renderComment(op.comment)}</div>
                    <div style={{fontSize:15, fontWeight:700, textAlign:'right', color: Number(op.amount) > 0 ? '#1b8a3a' : '#8f5494'}}>{Number(op.amount) > 0 ? `+${Number(op.amount).toLocaleString('ru-RU')} ₽` : `-${Math.abs(Number(op.amount)).toLocaleString('ru-RU')} ₽`}</div>
                  </div>
                )) : (
                  <div style={{padding:24, textAlign:'center', color:'#8b7aa3', fontSize:13}}>Нет операций</div>
                );
              })()}
            </div>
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
                <div style={{display:'flex', flexDirection:'column', gap:12}}>
                  <div className="picker-small"><SketchPicker width={200} height={250} color={newCategoryColor} onChangeComplete={(c) => setNewCategoryColor(c.hex)} /></div>
                  <input className="modal-input" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} placeholder="Название категории" />
                  <div style={{display:'flex', gap:8, marginTop:6}}>
                    <button className={`op-type modal-compact ${newCategoryType==='income'?'active':''}`} style={{flex:1}} onClick={() => setNewCategoryType('income')}>Доход</button>
                    <button className={`op-type modal-compact ${newCategoryType==='expense'?'active':''}`} style={{flex:1}} onClick={() => setNewCategoryType('expense')}>Расход</button>
                  </div>
                </div>
              </div>
              <div className="modal-actions">
                <button className="modal-btn modal-save modal-btn-compact" onClick={handleSaveCategory}>Добавить категорию</button>
                <button className="modal-btn modal-cancel modal-btn-compact" onClick={handleCancelCategory}>Отмена</button>
              </div>
            </div>
          </div>
        )}

        {showCategoriesModal && (
          <div className="modal-overlay" onClick={() => setShowCategoriesModal(false)}>
            <div className="modal modal-detail" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Категории</h3>
              </div>
              <div className="modal-body">
                  <div style={{display:'flex', gap:8, marginBottom:12, marginRight:18}}>
                  <button className={`op-type modal-compact ${modalCatType==='income'?'active':''}`} onClick={() => setModalCatType('income')}>Доходы</button>
                  <button className={`op-type modal-compact ${modalCatType==='expense'?'active':''}`} onClick={() => setModalCatType('expense')}>Расходы</button>
                  <div style={{flex:1}} />
                  <button className="add-category-link" onClick={() => { setEditingCategoryId(null); setNewCategoryName(''); setNewCategoryColor('#d9c7f2'); setNewCategoryType(modalCatType); setShowCategoriesModal(false); setShowCategoryModal(true); }}>+ Добавить категорию</button>
                </div>
                <div style={{display:'flex', flexDirection:'column', gap:10}}>
                  {cats.filter(c => (modalCatType==='income' ? c.type==='income' : c.type!=='income')).map(c => (
                    <div key={c.id || c.name} style={{display:'flex', justifyContent:'space-between', alignItems:'center', padding:8, borderRadius:8, background:'#fbf9fd', cursor:'pointer', transition:'background 0.2s'}} onClick={() => { openEditCategory(c); setShowCategoriesModal(false); }} onMouseEnter={(e) => e.currentTarget.style.background='#f5f2f9'} onMouseLeave={(e) => e.currentTarget.style.background='#fbf9fd'}>
                      <div style={{display:'flex', alignItems:'center', gap:10}}>
                        <span className="category-swatch" style={{background:c.color || '#d9c7f2'}}></span>
                        <div style={{fontSize:13}}>{c.name}</div>
                      </div>
                      <div style={{display:'flex', gap:6}}>
                        <button className="modal-btn modal-btn-small modal-delete" onClick={(e) => { e.stopPropagation(); handleDeleteCategory(c); }}>Удалить</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="modal-actions" style={{marginRight:18}}>
                <button className="modal-btn modal-cancel" onClick={() => setShowCategoriesModal(false)}>Отмена</button>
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
                <button className={`op-type ${opType==='income'?'active':''}`} onClick={() => { setOpType('income'); setOpCategory(''); }}>Доход</button>
                <button className={`op-type ${opType==='expense'?'active':''}`} onClick={() => { setOpType('expense'); setOpCategory(''); }}>Расход</button>
              </div>

              <label className="modal-label">Сумма</label>
              <input className="modal-input" value={opAmount} onChange={(e)=>setOpAmount(e.target.value)} placeholder="0" />

              <label className="modal-label">Категория</label>
              <CustomSelect
                value={opCategory}
                onChange={(e) => setOpCategory(e)}
                placeholder="Выберите категорию"
                options={cats.filter(c => (opType==='income' ? c.type==='income' : c.type!=='income')).map((c) => ({ value: c.name, label: c.name, type: c.type }))}
              />

              <label className="modal-label">Дата</label>
              <input type="date" className="modal-input" value={opDate} onChange={(e)=>setOpDate(e.target.value)} />

              <label className="modal-label">Комментарий</label>
              <textarea className="modal-input" value={opComment} onChange={(e)=>setOpComment(e.target.value)} placeholder="Добавьте заметку..." />
            </div>
            <div className="modal-actions">
              <button className="modal-btn modal-save" onClick={handleSaveOperation}>Сохранить</button>
              <button className="modal-btn modal-cancel" onClick={handleCancelOp}>Отмена</button>
            </div>
          </div>
        </div>
      )}

      {showOpDetail && detailOp && (
        <div className="modal-overlay" onClick={() => { setShowOpDetail(false); setDetailOp(null); }}>
          <div className="modal modal-detail" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Детали операции</h3>
          {detailOp && detailOp.projectName && (
            <div style={{marginBottom: '8px'}}>
              Проект: <span style={{color:'#0b66c3', cursor:'pointer', textDecoration:'underline'}} onClick={(e)=>{ e.stopPropagation(); onNavigateToProject && onNavigateToProject(detailOp.projectId); }}>{detailOp.projectName}</span>
            </div>
          )}
            </div>
            <div className="modal-body">
              <label className="modal-label">Тип</label>
              <div style={{display:'flex', gap:8, marginBottom:12}}>
                <button className={`op-type ${detailType==='income'?'active':''}`} onClick={() => setDetailType('income')}>Доход</button>
                <button className={`op-type ${detailType==='expense'?'active':''}`} onClick={() => setDetailType('expense')}>Расход</button>
              </div>

              <label className="modal-label">Сумма</label>
              <input className="modal-input" value={detailAmount} onChange={(e)=>setDetailAmount(e.target.value)} />

              <label className="modal-label">Категория</label>
              <CustomSelect
                value={detailCategory}
                onChange={(e) => setDetailCategory(e)}
                placeholder="Другое"
                options={cats.filter(c => (detailType==='income' ? c.type==='income' : c.type!=='income')).map((c) => ({ value: c.name, label: c.name, type: c.type }))}
              />

              <label className="modal-label">Дата</label>
              <input type="date" className="modal-input" value={detailDate} onChange={(e)=>setDetailDate(e.target.value)} />

              <label className="modal-label">Комментарий</label>
              <textarea className="modal-input" value={detailComment} onChange={(e)=>setDetailComment(e.target.value)} />
            </div>
            <div className="modal-actions" style={{justifyContent:'space-between'}}>
              <div>
                <button className="modal-btn modal-delete" onClick={handleDeleteDetail}>Удалить</button>
              </div>
              <div style={{display:'flex', gap:12}}>
                <button className="modal-btn modal-save" onClick={handleSaveDetail}>Сохранить</button>
                <button className="modal-btn modal-cancel" onClick={() => { setShowOpDetail(false); setDetailOp(null); }}>Отмена</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAllOpsModal && (
        <div className="modal-overlay" onClick={() => setShowAllOpsModal(false)}>
          <div className="modal-all-ops" onClick={(e) => e.stopPropagation()}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16}}>
              <h3 style={{margin:0}}>Все операции</h3>
              <button style={{background:'none', border:'none', fontSize:20, cursor:'pointer'}} onClick={() => setShowAllOpsModal(false)}>←</button>
            </div>
            <div style={{display:'flex', gap:12, marginBottom:16}}>
              <select className="filter-select" value={allOpsTimeFilter} onChange={(e)=>setAllOpsTimeFilter(e.target.value)}>
                <option value="all">Все времени</option>
                <option value="month">Этот месяц</option>
                <option value="week">Эта неделя</option>
              </select>
              <CustomSelect
                value={allOpsCatFilter}
                onChange={(value) => setAllOpsCatFilter(value)}
                placeholder="Все категории"
                options={[
                  { value: 'all', label: 'Все категории' },
                  ...cats.map((c) => ({ value: c.name, label: c.name, type: c.type }))
                ]}
              />
              <div style={{flex:1}} />
              <div style={{color:'#8b7aa3', fontWeight:700}}>{(() => {
                let filtered = getFilteredOperations();
                if (allOpsCatFilter !== 'all') {
                  filtered = filtered.filter(op => (op.category || 'Другое') === allOpsCatFilter);
                }
                return `${filtered.length} операций`;
              })()}</div>
            </div>
            <div className="all-ops-table">
              <div style={{display:'grid', gridTemplateColumns:'1fr 1.2fr 2fr 1fr', gap:16, paddingBottom:12, borderBottom:'1px solid #e6d6ea', fontWeight:700, color:'#7f59a8', fontSize:13}}>
                <div>Дата</div>
                <div>Категория</div>
                <div>Комментарий</div>
                <div style={{textAlign:'right'}}>Сумма</div>
              </div>
              <div style={{maxHeight:'60vh', overflowY:'auto'}}>
                {(() => {
                  let filtered = getFilteredOperations();
                  if (allOpsCatFilter !== 'all') {
                    filtered = filtered.filter(op => (op.category || 'Другое') === allOpsCatFilter);
                  }
                  return filtered.map(op => (
                    <div key={op.id} style={{display:'grid', gridTemplateColumns:'1fr 1.2fr 2fr 1fr', gap:16, padding:12, borderBottom:'1px solid #f2eef8', alignItems:'center', cursor:'pointer'}} onClick={() => { openOpDetail(op); setShowAllOpsModal(false); }}>
                      <div style={{fontSize:13, color:'#6b5878'}}>{formatDisplayDate(op.date)}</div>
                      <div style={{fontSize:13, display:'flex', flexDirection:'column', gap:2}}>
                        <span style={{color: Number(op.amount) > 0 ? '#1b8a3a' : '#8f5494', fontSize:12, fontWeight:700}}>{op.category || 'Другое'}</span>
                        {renderProjectLink(op)}
                      </div>
                      <div style={{fontSize:13, color:'#6b5878'}}>{renderComment(op.comment)}</div>
                      <div style={{fontSize:13, fontWeight:700, textAlign:'right', color: Number(op.amount) > 0 ? '#1b8a3a' : '#8f5494'}}>{Number(op.amount) > 0 ? `+${Number(op.amount).toLocaleString('ru-RU')} ₽` : `-${Math.abs(Number(op.amount)).toLocaleString('ru-RU')} ₽`}</div>
                    </div>
                  ));
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Finance Date Range Picker Modal */}
      {showBudgetModal && (
        <div className="modal-overlay" onClick={() => setShowBudgetModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Бюджет на месяц</h3>
            </div>
            <div className="modal-body">
              <label className="modal-label">Месяц</label>
              <input 
                type="month" 
                className="modal-input" 
                value={budgetMonth}
                onChange={(e) => setBudgetMonth(e.target.value)}
                style={{padding:'12px 14px', fontSize:'15px'}}
              />

              <label className="modal-label">Сумма бюджета</label>
              <input 
                type="number" 
                className="modal-input" 
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(e.target.value)}
                placeholder="40000"
                style={{padding:'12px 14px', fontSize:'15px'}}
              />
            </div>
            <div className="modal-actions">
              <button className="modal-btn modal-save" onClick={async () => {
                try {
                  await updateSettings({ monthlyBudget: Number(budgetAmount) });
                } catch (e) {
                  console.error('Ошибка при сохранении бюджета:', e);
                }
                setShowBudgetModal(false);
              }}>Сохранить</button>
              <button className="modal-btn modal-cancel" onClick={() => setShowBudgetModal(false)}>Отмена</button>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal - Доходы/Расходы по категориям */}
      {showDetailsModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 4000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{
            backgroundColor: '#fdfdfe',
            border: '1px solid #d6d8db',
            borderRadius: '12px',
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.12)',
            padding: '20px',
            maxWidth: '600px',
            width: '90%',
            maxHeight: '80vh',
            overflowY: 'auto'
          }}>
            <h2 style={{ margin: '0 0 20px 0', color: detailsModalType === 'income' ? '#28a745' : '#dc3545' }}>
              {detailsModalType === 'income' ? '📈 Доходы' : '📉 Расходы'}
            </h2>

            {(() => {
              const filtered = getFilteredOperations();
              const ops = filtered.filter(o => detailsModalType === 'income' ? o.amount > 0 : o.amount < 0);
              
              // Группируем по категориям
              const byCategory = {};
              ops.forEach(op => {
                const cat = op.category || 'Другое';
                if (!byCategory[cat]) byCategory[cat] = { sum: 0, ops: [] };
                byCategory[cat].sum += Math.abs(op.amount);
                byCategory[cat].ops.push(op);
              });

              const totalSum = Object.values(byCategory).reduce((s, v) => s + v.sum, 0);

              // Разделяем на "От задач" и "Прочие"
              const taskOps = ops.filter(o => o.taskTitle); // Операции от задач имеют taskTitle
              const otherOps = ops.filter(o => !o.taskTitle);
              const taskSum = taskOps.reduce((s, o) => s + Math.abs(o.amount), 0);
              const otherSum = totalSum - taskSum;

              return (
                <div>
                  <div style={{ marginBottom: '20px' }}>
                    <h3 style={{ margin: '0 0 10px 0', color: '#495057' }}>
                      Всего {detailsModalType === 'income' ? 'доходов' : 'расходов'}
                    </h3>
                    <div style={{
                      fontSize: '24px',
                      fontWeight: 'bold',
                      color: detailsModalType === 'income' ? '#28a745' : '#dc3545'
                    }}>
                      {totalSum.toLocaleString('ru-RU')} ₽
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid #dee2e6', paddingTop: '15px', marginBottom: '15px' }}>
                    <h4 style={{ margin: '0 0 10px 0', color: '#495057', fontSize: '14px' }}>
                      {detailsModalType === 'income' ? '✓ От задач' : '📋 От задач'}
                    </h4>
                    <div style={{
                      backgroundColor: '#f8f9fa',
                      padding: '12px',
                      borderRadius: '6px',
                      marginBottom: '10px'
                    }}>
                      {taskOps.length > 0 ? (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <span>Количество операций: {taskOps.length}</span>
                            <span style={{ fontWeight: 'bold', color: detailsModalType === 'income' ? '#28a745' : '#dc3545' }}>
                              {taskSum.toLocaleString('ru-RU')} ₽
                            </span>
                          </div>
                          {taskOps.map((op, idx) => (
                            <div key={idx} style={{ fontSize: '13px', color: '#666', borderTop: idx > 0 ? '1px solid #e9ecef' : 'none', paddingTop: idx > 0 ? '8px' : '0' }}>
                              <div>{op.taskTitle || op.category || 'Другое'}</div>
                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>{new Date(op.date).toLocaleDateString('ru-RU')}</span>
                                <span style={{ color: detailsModalType === 'income' ? '#28a745' : '#dc3545' }}>
                                  {Math.abs(op.amount).toLocaleString('ru-RU')} ₽
                                </span>
                              </div>
                            </div>
                          ))}
                        </>
                      ) : (
                        <div style={{ color: '#999', fontStyle: 'italic' }}>Нет операций от задач</div>
                      )}
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid #dee2e6', paddingTop: '15px', marginBottom: '15px' }}>
                    <h4 style={{ margin: '0 0 10px 0', color: '#495057', fontSize: '14px' }}>
                      Прочие {detailsModalType === 'income' ? 'доходы' : 'расходы'}
                    </h4>
                    <div style={{
                      backgroundColor: '#f8f9fa',
                      padding: '12px',
                      borderRadius: '6px'
                    }}>
                      {otherOps.length > 0 ? (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <span>Количество операций: {otherOps.length}</span>
                            <span style={{ fontWeight: 'bold', color: detailsModalType === 'income' ? '#28a745' : '#dc3545' }}>
                              {otherSum.toLocaleString('ru-RU')} ₽
                            </span>
                          </div>
                          {otherOps.map((op, idx) => (
                            <div key={idx} style={{ fontSize: '13px', color: '#666', borderTop: idx > 0 ? '1px solid #e9ecef' : 'none', paddingTop: idx > 0 ? '8px' : '0' }}>
                              <div><strong>{op.category || 'Другое'}</strong></div>
                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>{new Date(op.date).toLocaleDateString('ru-RU')}</span>
                                <span style={{ color: detailsModalType === 'income' ? '#28a745' : '#dc3545' }}>
                                  {Math.abs(op.amount).toLocaleString('ru-RU')} ₽
                                </span>
                              </div>
                              {op.comment && <div style={{ fontSize: '12px', color: '#999', marginTop: '4px' }}>{renderComment(op.comment)}</div>}
                            </div>
                          ))}
                        </>
                      ) : (
                        <div style={{ color: '#999', fontStyle: 'italic' }}>Нет прочих операций</div>
                      )}
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid #dee2e6', paddingTop: '15px' }}>
                    <h4 style={{ margin: '0 0 10px 0', color: '#495057', fontSize: '14px' }}>
                      По категориям
                    </h4>
                    {Object.entries(byCategory).length > 0 ? (
                      Object.entries(byCategory).map(([cat, data], idx) => (
                        <div key={idx} style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '10px',
                          backgroundColor: idx % 2 === 0 ? '#f8f9fa' : '#fff',
                          borderRadius: '4px',
                          marginBottom: '8px'
                        }}>
                          <div>
                            <div style={{ fontWeight: '500', color: '#212529' }}>{cat}</div>
                            <div style={{ fontSize: '12px', color: '#666' }}>Операций: {data.ops.length}</div>
                          </div>
                          <div style={{
                            fontWeight: 'bold',
                            color: detailsModalType === 'income' ? '#28a745' : '#dc3545',
                            textAlign: 'right'
                          }}>
                            {data.sum.toLocaleString('ru-RU')} ₽
                          </div>
                        </div>
                      ))
                    ) : (
                      <div style={{ color: '#999', fontStyle: 'italic' }}>Нет данных</div>
                    )}
                  </div>
                </div>
              );
            })()}

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px', borderTop: '1px solid #dee2e6', paddingTop: '15px' }}>
              <button
                onClick={() => setShowDetailsModal(false)}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#fff',
                  border: '1px solid #d1b8d9',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  color: '#5a2c63',
                  fontWeight: '500'
                }}
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Finance Date Range Picker Modal */}
      <FinanceDateRangePicker
        isOpen={showDateRangePicker}
        onClose={() => setShowDateRangePicker(false)}
        onApply={handleDateRangeApply}
        currentStartDate={dateRangeStart}
        currentEndDate={dateRangeEnd}
      />

      </div>
  );
};

export default FinanceSection;
