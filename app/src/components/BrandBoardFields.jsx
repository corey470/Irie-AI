import React from 'react';
import { brandColor, emptyBrandBoard } from '../../shared/brandBoard.js';
import '../styles/brand-board.css';

export default function BrandBoardFields({ value = emptyBrandBoard, onChange, disabled }) {
  function change(key, next) {
    onChange({...value,[key]:next});
  }
  return <fieldset className="brand-board" disabled={disabled}>
    <legend>Brand board</legend>
    <div className="brand-board-colors">
      {[['primary','Primary color'],['secondary','Supporting color']].map(([key,label]) => (
        <div key={key} className="brand-board-color">
          <label>{label}<input type="text" value={value[key] || ''} maxLength={7} pattern="#[0-9A-Fa-f]{6}"
            placeholder={key==='primary'?'#A52132':'#F4D6D5'} autoCapitalize="none" spellCheck={false} onChange={e=>change(key,e.target.value)} /></label>
          <input type="color" aria-label={'Pick '+label.toLowerCase()} value={brandColor(value[key]) || '#707070'}
            onChange={e=>change(key,e.target.value)} />
        </div>
      ))}
    </div>
    <label>Visual brief<textarea rows={2} maxLength={450} value={value.direction || ''}
      onChange={e=>change('direction',e.target.value)} placeholder="Rich red accents, warm neutrals and photos of painting in progress" /></label>
    <p>Leave colors blank to use the template palette. The visual brief is saved for AI design builds.</p>
  </fieldset>;
}
