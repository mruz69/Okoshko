import React, { useEffect } from 'react';
import { FONTS, GOOGLE_FONTS, loadFont } from '../lib/brand.js';
import { tm } from './moreText';

/* Выбор шрифта для клиентов: сетка кнопок, каждая подписана своим шрифтом.
   Три системных названия берём из moreText (brand.font.*), остальные это имена шрифтов. */
const NAMES = { inter: 'Inter', roboto: 'Roboto', montserrat: 'Montserrat', nunito: 'Nunito', manrope: 'Manrope', playfair: 'Playfair Display', lora: 'Lora', comfortaa: 'Comfortaa' };

export default function FontPicker({ value, onChange }) {
  useEffect(() => {
    Object.keys(GOOGLE_FONTS).forEach(loadFont);
  }, []);
  return (
    <div className="grid grid-cols-2 gap-2">
      {Object.keys(FONTS).map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onChange(k)}
          style={{ fontFamily: FONTS[k] }}
          className={`rounded-xl border-2 p-3 text-left text-sm text-slate-900 ${value === k ? 'border-blue-600' : 'border-slate-200'}`}
        >
          {NAMES[k] || tm('brand.font.' + k)}
        </button>
      ))}
    </div>
  );
}
// конец файла FontPicker.jsx
