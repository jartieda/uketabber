import React, { useState, useEffect, useRef } from 'react';
import { useSong } from '../../context/SongContext';
import { TUNINGS } from '../../utils/noteUtils';
import { useLanguage } from '../../context/LanguageContext';

/**
 * Text-based tab input grid below the score.
 * Shows 4 rows (strings G, C, E, A) × measures × notes.
 * Clicking a cell selects that note; user can type a fret number.
 */
export default function TabInput() {
  const { state, dispatch } = useSong();
  const { translate } = useLanguage();
  const [editCell, setEditCell] = useState(null); // { noteId, str }
  const [inputVal, setInputVal] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (editCell && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editCell]);

  function handleCellClick(measureIdx, noteId, str, currentFret) {
    dispatch({ type: 'SELECT_NOTE', payload: { noteId, measureIdx } });
    setEditCell({ noteId, str });
    setInputVal(currentFret !== undefined ? String(currentFret) : '');
  }

  function commitEdit(noteId, str, value) {
    const cleanValue = String(value ?? '').trim();

    // Find existing tabPositions and update the given string
    const measure = state.measures.find((m) => m.notes.some((n) => n.id === noteId));
    if (!measure) {
      setEditCell(null);
      return;
    }
    const note = measure.notes.find((n) => n.id === noteId);
    if (!note) {
      setEditCell(null);
      return;
    }

    if (cleanValue === '' || cleanValue === '-') {
      const newPositions = note.tabPositions.filter((p) => p.str !== str);
      dispatch({ type: 'UPDATE_NOTE_TAB', payload: { noteId, tabPositions: newPositions } });
      setEditCell(null);
      return;
    }

    const fret = parseInt(cleanValue, 10);
    if (isNaN(fret) || fret < 0 || fret > 24) {
      setEditCell(null);
      return;
    }

    const otherPositions = note.tabPositions.filter((p) => p.str !== str);
    const newPositions = [...otherPositions, { str, fret }].sort((a, b) => b.str - a.str);
    dispatch({ type: 'UPDATE_NOTE_TAB', payload: { noteId, tabPositions: newPositions } });
    setEditCell(null);
  }

  function jumpToNeighborCell(noteId, str, step) {
    const timeline = state.measures.flatMap((measure, measureIdx) =>
      measure.notes.map((note) => ({ noteId: note.id, measureIdx, note }))
    );
    const idx = timeline.findIndex((entry) => entry.noteId === noteId);
    if (idx === -1) return;

    const next = timeline[idx + step];
    if (!next) return;

    dispatch({ type: 'SELECT_NOTE', payload: { noteId: next.noteId, measureIdx: next.measureIdx } });
    setEditCell({ noteId: next.noteId, str });
    const currentFret = next.note.tabPositions.find((p) => p.str === str)?.fret;
    setInputVal(currentFret !== undefined ? String(currentFret) : '');
  }

  function handleKeyDown(e, noteId, str) {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitEdit(noteId, str, inputVal);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      commitEdit(noteId, str, inputVal);
      jumpToNeighborCell(noteId, str, e.shiftKey ? -1 : 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      commitEdit(noteId, str, inputVal);
      jumpToNeighborCell(noteId, str, 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      commitEdit(noteId, str, inputVal);
      jumpToNeighborCell(noteId, str, -1);
    } else if (e.key === 'Escape') {
      setEditCell(null);
    }
  }

  const stringLabels = TUNINGS[state.tuning]?.stringLabels ?? { 1: 'A', 2: 'E', 3: 'C', 4: 'G' };
  const strings = [
    { str: 1, label: stringLabels[1] },
    { str: 2, label: stringLabels[2] },
    { str: 3, label: stringLabels[3] },
    { str: 4, label: stringLabels[4] },
  ];

  return (
    <div className="tab-input">
      <div className="tab-grid">
        {strings.map(({ str, label }) => (
          <div key={str} className="tab-row">
            <div className="tab-string-label">{label}</div>
            <div className="tab-string-line">
              {state.measures.map((measure, mIdx) => (
                <React.Fragment key={measure.id}>
                  {measure.notes.map((note, nIdx) => {
                    const pos = note.tabPositions.find((p) => p.str === str);
                    const fret = pos?.fret;
                    const isSelected = note.id === state.selectedNoteId;
                    const isEditing = editCell?.noteId === note.id && editCell?.str === str;

                    return (
                      <div
                        key={note.id}
                        className={`tab-cell ${isSelected ? 'selected' : ''}`}
                        onClick={() => handleCellClick(mIdx, note.id, str, fret)}
                        title={translate('measureInfo', { measure: mIdx + 1, note: nIdx + 1, string: label })}
                      >
                        {isEditing ? (
                          <input
                            ref={inputRef}
                            className="tab-cell-input"
                            type="number"
                            min="0"
                            max="24"
                            value={inputVal}
                            onChange={(e) => setInputVal(e.target.value)}
                            onBlur={() => commitEdit(note.id, str, inputVal)}
                            onKeyDown={(e) => handleKeyDown(e, note.id, str)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        ) : (
                          <span className="tab-fret">{fret !== undefined ? fret : '·'}</span>
                        )}
                      </div>
                    );
                  })}
                  <div className="tab-measure-sep" />
                </React.Fragment>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
