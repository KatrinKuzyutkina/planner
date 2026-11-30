import React from 'react';
import { SketchPicker } from 'react-color';

export default function ColorPickerPanel({ color, onChange, onSave, onCancel }) {
  return (
    <div className="color-picker-right">
      <SketchPicker color={color} onChangeComplete={(c) => onChange(c.hex)} />
      <div className="picker-buttons">
        <button type="button" className="save-button" onClick={onSave}>Сохранить</button>
        <button type="button" className="cancel-button" onClick={onCancel}>Отмена</button>
      </div>
    </div>
  );
}
