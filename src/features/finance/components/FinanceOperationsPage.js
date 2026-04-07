import React from 'react';
import CustomSelect from '../../../shared/components/CustomSelect';

const FinanceOperationsPage = ({
  allOpsCatTypeFilter,
  setAllOpsCatTypeFilter,
  setAllOpsCatFilter,
  allOpsCatFilter,
  cats,
  getFilteredOperations,
  openOpDetail,
  formatDisplayDate,
  renderProjectLink,
  renderComment,
}) => {
  return (
    <div className="operations-page" style={{ paddingLeft: 0, paddingRight: 24, paddingTop: 0, paddingBottom: 24 }}>
      <div style={{ marginBottom: 16 }}>
      </div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 8 }}>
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
        <CustomSelect
          value={allOpsCatFilter}
          onChange={(value) => setAllOpsCatFilter(value)}
          placeholder={`Все ${allOpsCatTypeFilter === 'all' ? 'категории' : allOpsCatTypeFilter === 'income' ? 'доходы' : 'расходы'}`}
          options={[
            { value: 'all', label: `Все ${allOpsCatTypeFilter === 'all' ? 'категории' : allOpsCatTypeFilter === 'income' ? 'доходы' : 'расходы'}` },
            ...cats
              .filter(c => allOpsCatTypeFilter === 'all' || c.type === allOpsCatTypeFilter)
              .map((c) => ({ value: c.name, label: c.name, type: c.type }))
          ]}
        />
        <div style={{ flex: 1 }} />
      </div>
      <div className="all-ops-table">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 2fr 1fr', gap: 16, paddingBottom: 16, borderBottom: '1px solid #e6d6ea', fontWeight: 700, color: '#7f59a8', fontSize: 15 }}>
          <div style={{ marginLeft: 12 }}>Дата</div>
          <div>Категория</div>
          <div>Комментарий</div>
          <div style={{ textAlign: 'right' }}>Сумма</div>
        </div>
        <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
          {(() => {
            let filtered = getFilteredOperations();

            if (allOpsCatTypeFilter === 'income') {
              filtered = filtered.filter(op => Number(op.amount) > 0);
            } else if (allOpsCatTypeFilter === 'expense') {
              filtered = filtered.filter(op => Number(op.amount) < 0);
            }

            if (allOpsCatFilter !== 'all') {
              filtered = filtered.filter(op => (op.category || 'Другое') === allOpsCatFilter);
            }

            filtered = filtered.slice().sort((a, b) => {
              const da = new Date(a.date);
              const db = new Date(b.date);
              const diff = db - da;
              if (diff !== 0) return diff;
              return (b.id || 0) - (a.id || 0);
            });
            return filtered.length > 0 ? filtered.map(op => (
              <div key={op.id} style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 2fr 1fr', gap: 16, padding: 16, borderBottom: '1px solid #f2eef8', alignItems: 'center', cursor: 'pointer' }} onClick={() => { openOpDetail(op); }}>
                <div style={{ fontSize: 15, color: '#6b5878' }}>{formatDisplayDate(op.date)}</div>
                <div style={{ fontSize: 15, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ color: Number(op.amount) > 0 ? '#1b8a3a' : '#8f5494', fontSize: 13, fontWeight: 700 }}>{op.category || 'Другое'}</span>
                  {renderProjectLink(op)}
                </div>
                <div style={{ fontSize: 15, color: '#6b5878' }}>{renderComment(op.comment)}</div>
                <div style={{ fontSize: 15, fontWeight: 700, textAlign: 'right', color: Number(op.amount) > 0 ? '#1b8a3a' : '#8f5494' }}>{Number(op.amount) > 0 ? `+${Number(op.amount).toLocaleString('ru-RU')} ₽` : `-${Math.abs(Number(op.amount)).toLocaleString('ru-RU')} ₽`}</div>
              </div>
            )) : (
              <div style={{ padding: 24, textAlign: 'center', color: '#8b7aa3', fontSize: 13 }}>Нет операций</div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};

export default FinanceOperationsPage;
