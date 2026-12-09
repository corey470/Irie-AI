import React from 'react';

/**
 * Split a line of text into characters for the hero reveal.
 *
 * Words stay whole so the text still reads and still copies; only the
 * characters inside them are wrapped.
 */
export default function splitChars(text = '') {
  return String(text)
    .split(/(\s+)/)
    .map((word, wi) => {
      if (!word.trim()) return ' ';
      // Return the elements, not a joined string — joining would stringify
      // them into "[object Object]".
      return Array.from(word).map((ch, ci) => (
        <span className="r-char" style={{ '--r-i': wi * 2 + ci }} key={`${wi}-${ci}`}>
          {ch}
        </span>
      ));
    });
}
