import React, { useState, useRef, useEffect } from 'react';
import '../../style/CustomSelect.css';

const CustomSelect = ({ value, onChange, options, placeholder = 'Выберите...' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(opt => opt.value === value);
  const displayText = selectedOption ? selectedOption.label : placeholder;

  return (
    <div className="custom-select-container" ref={containerRef}>
      <button
        type="button"
        className="custom-select-button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
      >
        <span>{displayText}</span>
        <svg
          className={`custom-select-arrow ${isOpen ? 'open' : ''}`}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>

      {isOpen && (
        <div className="custom-select-dropdown">
          {options.map((option) => {
            const isIncome = option.type === 'income';
            const isExpense = option.type === 'expense';
            const isNormalWeight = option.normalWeight;
            
            return (
              <button
                type="button"
                key={option.value}
                className={`custom-select-option ${value === option.value ? 'selected' : ''} ${isIncome ? 'option-income' : isExpense ? 'option-expense' : ''} ${isNormalWeight ? 'normal-weight-option' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange(option.value);
                  setIsOpen(false);
                }}
              >
                {option.type && (
                  <span className={`option-type-indicator ${option.type}`}></span>
                )}
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CustomSelect;
