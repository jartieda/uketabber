import React, { useRef, useCallback, useEffect, useState } from 'react';
import Toolbar from './Toolbar';
import ScoreView from './ScoreView';
import TabInput from './TabInput';
import { useSong } from '../../context/SongContext';
import { saveProject } from '../../hooks/useLocalStorage';
import { exportTXT, exportImage, downloadText } from '../../utils/exportUtils';
import { createNote, vexPitchesToTabs, TUNINGS, OPEN_STRINGS, vexPitchToSemitone, semitoneToVexPitch } from '../../utils/noteUtils';
import { trackEvent } from '../../utils/analytics';
import { useLanguage } from '../../context/LanguageContext';
import LanguageSwitcher from '../LanguageSwitcher';

const KEY_TO_NOTE = { a: 'A', b: 'B', c: 'C', d: 'D', e: 'E', f: 'F', g: 'G' };

export default function Editor({ onBack }) {
  const { state, dispatch } = useSong();
  const { translate } = useLanguage();
  const exportContainerRef = useRef(null);
  const [selectedDuration, setSelectedDuration] = useState('q');

  // Auto-save whenever song data changes
  useEffect(() => {
    const timer = setTimeout(() => {
      const { selectedNoteId, selectedMeasureIdx, ...song } = state;
      saveProject(song);
    }, 1500);
    return () => clearTimeout(timer);
  }, [state]);

  // Keyboard shortcut: press a-g to add a note with that pitch
  useEffect(() => {
    function handleKeyDown(e) {
      // Ignore if focus is on any text input / select
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const noteName = KEY_TO_NOTE[e.key.toLowerCase()];

      // Arrow keys: move selected note pitch up/down (semitone; +octave with Shift)
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (!state.selectedNoteId) return;
        e.preventDefault();
        const step = e.shiftKey ? 12 : 1;
        const direction = e.key === 'ArrowUp' ? 1 : -1;
        for (const m of state.measures) {
          const note = m.notes.find((n) => n.id === state.selectedNoteId);
          if (!note) continue;
          const newPitches = note.pitches.map((p) => {
            const semitone = vexPitchToSemitone(p) + direction * step;
            return semitoneToVexPitch(Math.max(12, Math.min(semitone, 95))); // C1–B7
          });
          dispatch({ type: 'UPDATE_NOTE_PITCH', payload: { noteId: state.selectedNoteId, pitches: newPitches } });
          break;
        }
        return;
      }

      // Delete key removes the selected note
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selectedNoteId) {
          dispatch({ type: 'DELETE_NOTE', payload: { noteId: state.selectedNoteId } });
        }
        return;
      }

      if (!noteName) return;

      // Try to infer octave from selected note, default 4
      let octave = 4;
      if (state.selectedNoteId) {
        for (const m of state.measures) {
          const found = m.notes.find((n) => n.id === state.selectedNoteId);
          if (found && found.pitches[0]) {
            const parts = found.pitches[0].split('/');
            if (parts[1]) octave = parseInt(parts[1], 10);
            break;
          }
        }
      }

      const vexPitch = `${noteName}/${octave}`;
      const openStrings = TUNINGS[state.tuning]?.strings ?? OPEN_STRINGS;
      const tabPositions = vexPitchesToTabs([vexPitch], openStrings);
      const note = createNote({ duration: selectedDuration, pitches: [vexPitch], tabPositions });
      dispatch({ type: 'ADD_NOTE', payload: { measureIdx: state.selectedMeasureIdx, note } });
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state, selectedDuration, dispatch]);

  const handleExportRef = useCallback((el) => {
    exportContainerRef.current = el;
  }, []);

  function handleSave() {
    const { selectedNoteId, selectedMeasureIdx, ...song } = state;
    saveProject(song);
    trackEvent('save_song');
    alert(translate('saved'));
  }

  function handleExportTXT() {
    const { selectedNoteId, selectedMeasureIdx, ...song } = state;
    const text = exportTXT(song);
    downloadText(text, `${song.title || 'tablatura'}.txt`);
    trackEvent('export_txt');
  }

  async function handleCopyTXT() {
    const { selectedNoteId, selectedMeasureIdx, ...song } = state;
    const text = exportTXT(song);
    trackEvent('copy_txt');
    try {
      await navigator.clipboard.writeText(text);
      alert(translate('copied'));
    } catch {
      // Fallback for environments without Clipboard API permissions
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      alert(translate('copied'));
    }
  }

  async function handleExportImage() {
    await exportImage(exportContainerRef.current, `${state.title || 'tablatura'}.png`, {
      noContent: translate('noContentToExport'),
      error: translate('imageExportError'),
    });
    trackEvent('export_image');
  }

  return (
    <div className="editor">
      <div className="editor-header">
        <button className="btn btn-back" onClick={onBack}>← {translate('backToProjects')}</button>
        <LanguageSwitcher />
      </div>
      <Toolbar
        onSave={handleSave}
        onExportTXT={handleExportTXT}
        onExportImage={handleExportImage}
        onCopyTXT={handleCopyTXT}
        selectedDuration={selectedDuration}
        onDurationChange={setSelectedDuration}
      />
      <div className="editor-body">
        <div className="score-section">
          <ScoreView onExportRef={handleExportRef} selectedDuration={selectedDuration} />
        </div>
        <div className="tab-section">
          <h3 className="section-title">{translate('tab')}</h3>
          <TabInput />
        </div>
      </div>
    </div>
  );
}
