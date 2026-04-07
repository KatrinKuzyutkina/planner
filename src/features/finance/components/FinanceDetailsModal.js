import React from 'react';

const FinanceDetailsModal = ({ isOpen, detailsModalType, onClose, getFilteredOperations, renderComment }) => {
  if (!isOpen) return null;

  return (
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

          const byCategory = {};
          ops.forEach(op => {
            const cat = op.category || 'Другое';
            if (!byCategory[cat]) byCategory[cat] = { sum: 0, ops: [] };
            byCategory[cat].sum += Math.abs(op.amount);
            byCategory[cat].ops.push(op);
          });

          const totalSum = Object.values(byCategory).reduce((s, v) => s + v.sum, 0);
          const taskOps = ops.filter(o => o.taskTitle);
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
            onClick={onClose}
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
  );
};

export default FinanceDetailsModal;
