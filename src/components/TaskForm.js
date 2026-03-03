import React, { useState, useEffect } from 'react';
import CustomSelect from '../CustomSelect';

const TaskForm = ({
  newTask,
  newDueDate,
  newStartTime,
  newEndTime,
  newCategory,
  newFinanceType,
  newFinanceAmount,
  newFinanceCategory,
  categories,
  financeCategories,
  onAddTask,
  onChangeTask,
  onChangeDueDate,
  onChangeStartTime,
  onChangeEndTime,
  onChangeCategory,
  onChangeFinanceType,
  onChangeFinanceAmount,
  onChangeFinanceCategory,
  selectedCategory,
  calendarDate,
  formatDateISO,
  isDueDateTouched,
  setIsDueDateTouched,
  isFormVisible,
  setIsFormVisible,
}) => {
  const [dateError, setDateError] = useState('');
  const [modalPos, setModalPos] = useState(null);

  useEffect(() => {
    if (isFormVisible && (!newDueDate || !isDueDateTouched)) {
      onChangeDueDate({ target: { value: formatDateISO(calendarDate) } });
    }
  }, [isFormVisible, calendarDate, newDueDate, isDueDateTouched]);

  const handleAddButtonClick = (e) => {
    try {
      const rect = e.currentTarget.getBoundingClientRect();
      const modalWidth = 640;
      const leftRaw = rect.left - 20;
      const left = Math.max(8, Math.min(leftRaw, (window.innerWidth || document.documentElement.clientWidth) - modalWidth - 8));
      const top = rect.bottom + 6;
      setModalPos({ top, left });
    } catch (err) {
      setModalPos(null);
    }
    setIsFormVisible(true);
    setDateError('');
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    const result = await onAddTask();
    if (result === 'empty') {
      setDateError('Пожалуйста, укажите название задачи и её дату.');
      return;
    }
    if (result === 'past_date') {
      setDateError('Нельзя добавить задачу на прошедшую дату.');
      return;
    }
    if (result === 'time_order') {
      setDateError('Время начала не может быть позже времени окончания.');
      return;
    }
    if (result !== false) {
      setIsFormVisible(false);
      setDateError('');
    }
  };

  const handleCancel = () => {
    setIsFormVisible(false);
    onChangeTask({ target: { value: '' } });
    onChangeDueDate({ target: { value: '' } });
    onChangeStartTime({ target: { value: '' } });
    onChangeEndTime({ target: { value: '' } });
    onChangeCategory({ target: { value: '' } });
    onChangeFinanceType({ target: { value: '' } });
    onChangeFinanceAmount({ target: { value: '' } });
    onChangeFinanceCategory({ target: { value: '' } });
    setDateError('');
    setIsDueDateTouched(false);
  };

  const pastelStyle = {
    backgroundColor: '#f8f9fa',
    border: '1px solid #dee2e6',
    borderRadius: '8px',
    padding: '10px',
    fontSize: '14px',
    color: '#495057',
    fontFamily: 'Arial, sans-serif',
  };

  return (
    <div className="task-form" style={{ marginTop: '10px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start' }}>
        <button
          type="button"
          onClick={(e) => handleAddButtonClick(e)}
          className="add-button"
          style={{
            padding: '10px 18px',
            border: '1px solid #d1b8d9',
            borderRadius: '12px',
            cursor: 'pointer',
            backgroundColor: '#e6d6ea',
            color: '#5a2c63',
            fontSize: '16px',
            fontWeight: '500',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => e.target.style.backgroundColor = '#d9c9de'}
          onMouseLeave={(e) => e.target.style.backgroundColor = '#e6d6ea'}
        >
          <span style={{ fontSize: '18px', fontWeight: 'bold' }}>+</span>
          Добавить
        </button>

        {isFormVisible && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 4000 }}>
            <div style={{ position: 'absolute', top: modalPos ? (modalPos.top + 'px') : '50%', left: modalPos ? (modalPos.left + 'px') : '50%', width: '640px', maxWidth: '92%', padding: 6, transform: modalPos ? 'none' : 'translate(-50%, -50%)' }}>
              <form
                onSubmit={handleSave}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  padding: '18px',
                  backgroundColor: '#fdfdfe',
                  border: '1px solid #d6d8db',
                  borderRadius: '12px',
                  boxShadow: '0 10px 40px rgba(0, 0, 0, 0.12)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0 }}>Новая задача</h3>
                </div>
                <input
                  autoFocus
                  type="text"
                  value={newTask}
                  onChange={onChangeTask}
                  placeholder="Введите название задачи"
                  style={{ ...pastelStyle, width: '565px' }}
                />
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={onChangeDueDate}
                    style={{ ...pastelStyle, width: '220px' }}
                  />
                  <input
                    type="time"
                    value={newStartTime}
                    onChange={onChangeStartTime}
                    style={{ ...pastelStyle, width: '140px' }}
                  />
                  <input
                    type="time"
                    value={newEndTime}
                    onChange={onChangeEndTime}
                    style={{ ...pastelStyle, width: '140px' }}
                  />
                </div>
                {dateError && <p style={{ color: '#d9534f', fontSize: '13px' }}>{dateError}</p>}
                {(selectedCategory === 'all' || selectedCategory === 'today' || selectedCategory === 'tomorrow') && (
                  <div style={{ width: '100%' }}>
                    <CustomSelect
                      value={newCategory}
                      onChange={(value) => onChangeCategory({ target: { value } })}
                      placeholder="Выберите категорию (необязательно)"
                      options={[
                        { value: '', label: 'Без категории', normalWeight: true },
                        ...categories.map((cat) => ({ value: cat.name, label: cat.name }))
                      ]}
                    />
                  </div>
                )}
                <div style={{ borderTop: '1px solid #dee2e6', paddingTop: '12px', marginTop: '12px' }}>
                  <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#495057' }}>Финансовая информация (необязательно)</h4>
                  {/* Первая строка: кнопки выбора типа */}
                  <div style={{ display: 'flex', gap: '8px', width: '100%', maxWidth: '560px', marginBottom: 8 }}>
                    <button
                      type="button"
                      className={`op-type modal-compact ${!newFinanceType ? 'active' : ''}`}
                      onClick={() => {
                        onChangeFinanceType({ target: { value: '' } });
                        onChangeFinanceAmount({ target: { value: '' } });
                        onChangeFinanceCategory({ target: { value: '' } });
                      }}
                      style={{ flex: '1 1 auto' }}
                    >
                      Не выбрано
                    </button>
                    <button
                      type="button"
                      className={`op-type modal-compact ${newFinanceType === 'income' ? 'active' : ''}`}
                      onClick={() => onChangeFinanceType({ target: { value: 'income' } })}
                      style={{ flex: '1 1 auto' }}
                    >
                      Доходы
                    </button>
                    <button
                      type="button"
                      className={`op-type modal-compact ${newFinanceType === 'expense' ? 'active' : ''}`}
                      onClick={() => onChangeFinanceType({ target: { value: 'expense' } })}
                      style={{ flex: '1 1 auto' }}
                    >
                      Расходы
                    </button>
                  </div>

                  {/* Вторая строка: сумма и категория (появляются при выборе доход/расход) */}
                  {newFinanceType ? (
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', width: '100%', marginTop: 4 }}>
                      <input
                        type="number"
                        value={newFinanceAmount}
                        onChange={onChangeFinanceAmount}
                        placeholder="Сумма"
                        min="0"
                        step="0.01"
                        style={{ ...pastelStyle, width: '160px' }}
                      />
                      <div style={{ width: '100%', maxWidth: '420px' }}>
                        <CustomSelect
                          value={newFinanceCategory}
                          onChange={(value) => onChangeFinanceCategory({ target: { value } })}
                          placeholder="Выберите категорию"
                          options={[
                            { value: '', label: 'Другое', normalWeight: true },
                            ...financeCategories
                              .filter(cat => cat.type === newFinanceType)
                              .map(cat => ({ value: cat.name, label: cat.name }))
                          ]}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', width: '100%' }}>
                  <button
                    type="submit"
                    className="save-button"
                    style={{
                      ...pastelStyle,
                      backgroundColor: 'white',
                      color: '#212529',
                      border: '1px solid #ced4da',
                    }}
                  >
                    Сохранить
                  </button>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="cancel-button"
                    style={{
                      ...pastelStyle,
                      backgroundColor: '#e6d6ea',
                      color: '#5a2c63',
                      border: '1px solid #d1b8d9',
                    }}
                  >
                    Отменить
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskForm;
