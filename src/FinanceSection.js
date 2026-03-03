import React, { useState, useEffect } from 'react';
import { SketchPicker } from 'react-color';
import FinanceDateRangePicker from './FinanceDateRangePicker';
import CustomSelect from './CustomSelect';
import FinanceDashboardView from './components/finance/FinanceDashboardView';
import FinanceOperationsPage from './components/finance/FinanceOperationsPage';
import FinanceDetailsModal from './components/finance/FinanceDetailsModal';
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
        <div className="op-project-link" style={{fontSize: '12px', color: '#5a2c63', fontWeight: '700', cursor: 'pointer', marginTop: 2}} onClick={(e) => {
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
        <FinanceDashboardView
          getFilteredOperations={getFilteredOperations}
          setDetailsModalType={setDetailsModalType}
          setShowDetailsModal={setShowDetailsModal}
          setModalCatType={setModalCatType}
          setShowCategoriesModal={setShowCategoriesModal}
          cats={cats}
          formatDisplayDate={formatDisplayDate}
          renderComment={renderComment}
          renderProjectLink={renderProjectLink}
          openOpDetail={openOpDetail}
          openAddOp={openAddOp}
          operations={operations}
          budgetMonth={budgetMonth}
          budgetAmount={budgetAmount}
          setShowBudgetModal={setShowBudgetModal}
        />
      )}

      {showOperationsPage && (
        <FinanceOperationsPage
          allOpsCatTypeFilter={allOpsCatTypeFilter}
          setAllOpsCatTypeFilter={setAllOpsCatTypeFilter}
          setAllOpsCatFilter={setAllOpsCatFilter}
          allOpsCatFilter={allOpsCatFilter}
          cats={cats}
          getFilteredOperations={getFilteredOperations}
          openOpDetail={openOpDetail}
          formatDisplayDate={formatDisplayDate}
          renderProjectLink={renderProjectLink}
          renderComment={renderComment}
        />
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
              Проект: <span style={{color:'#5a2c63', fontWeight:'700', cursor:'pointer', textDecoration:'underline'}} onClick={(e)=>{ e.stopPropagation(); onNavigateToProject && onNavigateToProject(detailOp.projectId); }}>{detailOp.projectName}</span>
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
              <div style={{display:'grid', gridTemplateColumns:'1fr 1.2fr 2fr 1fr', gap:16, paddingBottom:12, borderBottom:'1px solid #dfcceb', fontWeight:700, color:'#7f59a8', fontSize:13}}>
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
                    <div key={op.id} style={{display:'grid', gridTemplateColumns:'1fr 1.2fr 2fr 1fr', gap:16, padding:12, borderBottom:'1px solid #ebe1f4', alignItems:'center', cursor:'pointer'}} onClick={() => { openOpDetail(op); setShowAllOpsModal(false); }}>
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

      <FinanceDetailsModal
        isOpen={showDetailsModal}
        detailsModalType={detailsModalType}
        onClose={() => setShowDetailsModal(false)}
        getFilteredOperations={getFilteredOperations}
        renderComment={renderComment}
      />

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
