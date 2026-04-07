import React from 'react';

export default function HomeDashboardSection({
  getHomeDateRangeDisplay,
  onOpenDateRangePicker,
  completedTasksCount,
  activeProjectsCount,
  totalIncomeAmount,
  totalExpenseAmount,
  totalProfitAmount,
  formatRub,
  onOpenAllTasks,
  onOpenProjects,
  onOpenFinances,
  onOpenProductivity,
  onOpenAllNotes,
  mostProductiveDayLabel,
  averagePerDayCount,
  maxWeekdayCount,
  weekdayCounts,
  weekdayLabels,
  latestNotes,
  stripHtml,
  donutGradient,
  topExpenseCategory,
  topExpenseDayLabel,
  topExpenseCategoryShare,
  topExpenseDayAmount,
  expenseCategoryStats,
  activeProjectsForHome,
  onOpenProjectById
}) {
  return (
    <div style={{ marginTop: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '30px', marginTop: '2px' }}>
        <button
          onClick={onOpenDateRangePicker}
          style={{
            border: '1px solid #c9b2da',
            borderRadius: '10px',
            padding: '8px 14px',
            color: '#5a2c63',
            fontWeight: '500',
            background: '#dfd2eb',
            fontSize: '14px',
            lineHeight: 1,
            cursor: 'pointer'
          }}
        >
          {getHomeDateRangeDisplay()}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(160px, 1fr))', gap: '14px', marginTop: '24px' }}>
        <div onClick={onOpenAllTasks} style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}>
          <div style={{ fontSize: '12px', color: '#7b6b8b', marginBottom: '10px' }}>Выполнено задач</div>
          <div style={{ fontSize: '28px', color: '#2f2b35', fontWeight: '400', lineHeight: 1 }}>{completedTasksCount}</div>
        </div>
        <div onClick={onOpenProjects} style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}>
          <div style={{ fontSize: '12px', color: '#7b6b8b', marginBottom: '10px' }}>Активных проектов</div>
          <div style={{ fontSize: '28px', color: '#2f2b35', fontWeight: '400', lineHeight: 1 }}>{activeProjectsCount}</div>
        </div>
        <div onClick={onOpenFinances} style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}>
          <div style={{ fontSize: '12px', color: '#7b6b8b', marginBottom: '10px' }}>Доход</div>
          <div style={{ fontSize: '30px', color: '#1d7f3f', fontWeight: '400', lineHeight: 1 }}>{formatRub(totalIncomeAmount)}</div>
        </div>
        <div onClick={onOpenFinances} style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}>
          <div style={{ fontSize: '12px', color: '#7b6b8b', marginBottom: '10px' }}>Расход</div>
          <div style={{ fontSize: '30px', color: '#5b466f', fontWeight: '400', lineHeight: 1 }}>{formatRub(totalExpenseAmount)}</div>
        </div>
        <div onClick={onOpenFinances} style={{ background: '#d6c6eb', border: '1px solid #cbb7e6', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}>
          <div style={{ fontSize: '12px', color: '#5b466f', marginBottom: '10px' }}>Бюджет</div>
          <div style={{ fontSize: '30px', color: '#3a2d4c', fontWeight: '400', lineHeight: 1 }}>{formatRub(totalProfitAmount)}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(280px, 1fr)', gap: '16px', marginTop: '22px' }}>
        <div onClick={onOpenProductivity} style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}>
          <div style={{ fontSize: '28px', fontWeight: '400', color: '#33263f', marginBottom: '12px' }}>{'Продуктивность за период'}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(120px, 1fr))', gap: '10px', marginBottom: '14px' }}>
            <div style={{ background: '#f7f3fc', border: '1px solid #ece8f3', borderRadius: '10px', padding: '10px 12px' }}>
              <div style={{ fontSize: '12px', color: '#7a6b8a', marginBottom: '6px' }}>{'Самый продуктивный день'}</div>
              <div style={{ fontSize: '23px', color: '#2f2b35', fontWeight: '400', lineHeight: 1.1, textTransform: 'capitalize' }}>{mostProductiveDayLabel}</div>
            </div>
            <div style={{ background: '#f7f3fc', border: '1px solid #ece8f3', borderRadius: '10px', padding: '10px 12px' }}>
              <div style={{ fontSize: '12px', color: '#7a6b8a', marginBottom: '6px' }}>{'Среднее в день'}</div>
              <div style={{ fontSize: '23px', color: '#2f2b35', fontWeight: '400', lineHeight: 1.1 }}>{`${averagePerDayCount} задач`}</div>
            </div>
            <div style={{ background: '#f7f3fc', border: '1px solid #ece8f3', borderRadius: '10px', padding: '10px 12px' }}>
              <div style={{ fontSize: '12px', color: '#7a6b8a', marginBottom: '6px' }}>{'Лучший результат'}</div>
              <div style={{ fontSize: '23px', color: '#2f2b35', fontWeight: '400', lineHeight: 1.1 }}>{`${maxWeekdayCount} задач`}</div>
            </div>
          </div>
          <div style={{ height: '238px', border: '1px solid #f1edf7', borderRadius: '10px', padding: '12px 10px 8px', background: '#fcfaff' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', alignItems: 'end', gap: '8px', height: '100%' }}>
              {weekdayCounts.map((count, index) => {
                const denominator = maxWeekdayCount > 0 ? maxWeekdayCount : 1;
                const barHeight = count > 0 ? Math.max((count / denominator) * 150, 8) : 0;
                return (
                  <div key={`weekday-${index}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                    <div style={{ minHeight: '20px', fontSize: '13px', color: '#6f6280', marginBottom: '6px' }}>{count > 0 ? count : ''}</div>
                    <div style={{ width: '100%', maxWidth: '54px', height: `${barHeight}px`, borderRadius: '9px 9px 6px 6px', background: '#c7b0e8', transition: 'height 0.25s ease' }} />
                    <div style={{ marginTop: '8px', fontSize: '13px', color: '#7b6b8b' }}>{weekdayLabels[index]}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div onClick={onOpenAllNotes} style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}>
          <div style={{ fontSize: '28px', fontWeight: '400', color: '#33263f', marginBottom: '12px' }}>{'Последние заметки'}</div>
          <div style={{ display: 'grid', gap: '10px' }}>
            {latestNotes.length > 0 ? latestNotes.map((note) => {
              const noteTitle = (note?.title || 'Без названия').trim();
              const noteText = stripHtml(note?.text);
              return (
                <div key={`home-note-${note.id}`} style={{ border: '1px solid #ece8f3', borderRadius: '10px', padding: '8px 10px', background: '#fcfbff', height: '86px', overflow: 'hidden' }}>
                  <div style={{ fontSize: '15px', fontWeight: '400', color: '#3b2f4d', marginBottom: '6px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{noteTitle}</div>
                  <div style={{ fontSize: '13px', color: '#6f6280', lineHeight: 1.35, whiteSpace: 'pre-line', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
                    {noteText || 'Пустая заметка'}
                  </div>
                </div>
              );
            }) : (
              <div style={{ border: '1px dashed #dccfed', borderRadius: '10px', padding: '16px', color: '#7a6b8a', fontSize: '14px' }}>{'Пока нет заметок'}</div>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '16px', marginTop: '16px' }}>
        <div onClick={onOpenFinances} style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}>
          <div style={{ fontSize: '24px', fontWeight: '400', color: '#33263f', marginBottom: '12px' }}>{'Финансы за период'}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '170px 1fr', gap: '14px', alignItems: 'center' }}>
            <div style={{ width: '170px', height: '170px', borderRadius: '50%', background: donutGradient, position: 'relative', justifySelf: 'center' }}>
              <div style={{ position: 'absolute', inset: '30px', borderRadius: '50%', background: '#fff' }} />
            </div>
            <div>
              <div style={{ color: '#7a6b8a', fontSize: '12px', marginBottom: '4px' }}>{'Самая затратная категория'}</div>
              <div style={{ color: '#352a45', fontSize: '23px', marginBottom: '8px' }}>{topExpenseCategory ? `${topExpenseCategory.name} (${topExpenseCategory.percent}%)` : '-'}</div>
              <div style={{ color: '#7a6b8a', fontSize: '12px', marginBottom: '4px' }}>{'Самый затратный день'}</div>
              <div style={{ color: '#352a45', fontSize: '23px', marginBottom: '8px' }}>{topExpenseDayLabel}</div>
              <div style={{ color: '#7a6b8a', fontSize: '12px', marginBottom: '6px' }}>{'Доля крупнейшей категории'}</div>
              <div style={{ background: '#f1edf7', borderRadius: '999px', height: '8px', marginBottom: '6px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${topExpenseCategoryShare}%`, background: topExpenseCategory?.color || '#c7b0e8', borderRadius: '999px' }} />
              </div>
              <div style={{ color: '#6f6280', fontSize: '16px' }}>{`${topExpenseCategoryShare}%`}</div>
              {topExpenseDayAmount > 0 && <div style={{ color: '#7a6b8a', fontSize: '12px', marginTop: '6px' }}>{`Потрачено: ${formatRub(topExpenseDayAmount)}`}</div>}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px 16px', marginTop: '12px', borderTop: '1px solid #f1edf7', paddingTop: '10px' }}>
            {expenseCategoryStats.length > 0 ? expenseCategoryStats.map((item) => (
              <div key={`expense-legend-${item.name}`} style={{ display: 'flex', alignItems: 'center', color: '#6f6280', fontSize: '13px', minWidth: 0 }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: item.color, marginRight: '8px' }} />
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{`${item.name} (${item.percent}%)`}</span>
              </div>
            )) : (
              <div style={{ color: '#7a6b8a', fontSize: '14px' }}>{'Нет расходов за период'}</div>
            )}
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #ece8f3', borderRadius: '12px', padding: '16px' }}>
          <div onClick={onOpenProjects} style={{ fontSize: '24px', fontWeight: '400', color: '#33263f', marginBottom: '12px', cursor: 'pointer' }}>{'Активные проекты'}</div>
          <div style={{ display: 'grid', gap: '10px' }}>
            {activeProjectsForHome.length > 0 ? activeProjectsForHome.map((project) => (
              <div key={`home-project-${project.id}`} onClick={() => onOpenProjectById(project.id)} style={{ border: '1px solid #ece8f3', borderRadius: '10px', padding: '10px 12px', background: '#fcfbff', cursor: 'pointer' }}>
                <div style={{ fontSize: '20px', color: '#352a45', marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{project.name}</div>
                <div style={{ fontSize: '14px', color: '#7a6b8a', marginBottom: '6px' }}>{`Прогресс: ${project.progress}%`}</div>
                <div style={{ background: '#efeaf7', borderRadius: '999px', height: '7px', marginBottom: '6px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${project.progress}%`, background: '#c7b0e8', borderRadius: '999px' }} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ color: '#7a6b8a', fontSize: '14px' }}>{'Прибыль'}</span>
                  <span style={{ color: project.profit >= 0 ? '#239a45' : '#5b466f', fontSize: '20px' }}>{`${project.profit >= 0 ? '+' : '-'}${formatRub(Math.abs(project.profit))}`}</span>
                </div>
              </div>
            )) : (
              <div style={{ border: '1px dashed #dccfed', borderRadius: '10px', padding: '16px', color: '#7a6b8a', fontSize: '14px' }}>{'Нет активных проектов'}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
