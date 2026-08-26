import React, { useState } from 'react';
import { useSong } from '../../context/SongContext';
import { DURATIONS, createNote, vexPitchesToTabs, TUNINGS, OPEN_STRINGS } from '../../utils/noteUtils';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { trackEvent } from '../../utils/analytics';
import { useLanguage } from '../../context/LanguageContext';

const NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const OCTAVES = [3, 4, 5];
const TIME_NUMBERS = [2, 3, 4, 6];
const TIME_DENOMINATORS = [4, 8];

export default function Toolbar({ onSave, onExportTXT, onExportImage, onCopyTXT, selectedDuration, onDurationChange }) {
  const { state, dispatch } = useSong();
    const { translate, translations } = useLanguage();
  const { playSong, stop } = useAudioPlayer();
  const [isPlaying, setIsPlaying] = useState(false);
  const [addNote, setAddNote] = useState('');
  const [addOctave, setAddOctave] = useState(4);

  function handleAddNote() {
    if (!addNote) return;
    const vexPitch = `${addNote}/${addOctave}`;
    const openStrings = TUNINGS[state.tuning]?.strings ?? OPEN_STRINGS;
    const tabPositions = vexPitchesToTabs([vexPitch], openStrings);
    const note = createNote({ duration: selectedDuration, pitches: [vexPitch], tabPositions });
    dispatch({ type: 'ADD_NOTE', payload: { measureIdx: state.selectedMeasureIdx, note } });
  }

  function handleDurationChange(dur) {
    onDurationChange(dur);
    if (state.selectedNoteId) {
      dispatch({ type: 'UPDATE_NOTE_DURATION', payload: { noteId: state.selectedNoteId, duration: dur } });
    }
  }

  async function handlePlay() {
    if (isPlaying) {
      stop();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      trackEvent('play_song');
      try {
        await playSong(state);
      } catch (e) {
        console.error(e);
      }
      setTimeout(() => setIsPlaying(false), 3000);
    }
  }

  return (
    <div className="toolbar">
      {/* Title */}
      <div className="toolbar-section">
        <input
          className="song-title-input"
          value={state.title === 'Sin título' ? translate('untitled') : state.title}
          onChange={(e) => dispatch({ type: 'UPDATE_TITLE', payload: e.target.value })}
            placeholder={translate('titlePlaceholder')}
        />
      </div>

      {/* Tuning */}
      <div className="toolbar-section">
        <label className="toolbar-label">{translate('tuning')}</label>
        <select
          value={state.tuning || 'high-g'}
          onChange={(e) => dispatch({ type: 'UPDATE_TUNING', payload: e.target.value })}
          className="note-select"
        >
          {Object.entries(TUNINGS).map(([key]) => (
            <option key={key} value={key}>{translations.tunings[key]}</option>
          ))}
        </select>
      </div>

      {/* BPM */}
      <div className="toolbar-section">
        <label className="toolbar-label">BPM</label>
        <input
          type="number"
          className="bpm-input"
          value={state.bpm}
          min={20}
          max={300}
          onChange={(e) => dispatch({ type: 'UPDATE_BPM', payload: parseInt(e.target.value, 10) })}
        />
      </div>

      {/* Time signature */}
      <div className="toolbar-section">
        <label className="toolbar-label">{translate('timeSignature')}</label>
        <select
          value={state.timeSignature[0]}
          onChange={(e) => dispatch({
            type: 'UPDATE_TIME_SIGNATURE',
            payload: [Number(e.target.value), state.timeSignature[1]],
          })}
          className="note-select"
        >
          {TIME_NUMBERS.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <span>/</span>
        <select
          value={state.timeSignature[1]}
          onChange={(e) => dispatch({
            type: 'UPDATE_TIME_SIGNATURE',
            payload: [state.timeSignature[0], Number(e.target.value)],
          })}
          className="note-select"
        >
          {TIME_DENOMINATORS.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>

      {/* Durations */}
      <div className="toolbar-section">
        <label className="toolbar-label">{translate('duration')}</label>
        <div className="duration-buttons">
          {DURATIONS.map((d) => (
            <button
              key={d.value}
              className={`duration-btn ${selectedDuration === d.value ? 'active' : ''}`}
              onClick={() => handleDurationChange(d.value)}
              title={translations.durations[DURATIONS.findIndex((duration) => duration.value === d.value)]}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Add note */}
      <div className="toolbar-section">
        <label className="toolbar-label">{translate('addNote')}</label>
        <div className="add-note-row">
          <select value={addNote} onChange={(e) => setAddNote(e.target.value)} className="note-select">
            <option value="">{translate('note')}</option>
            {NOTE_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <select value={addOctave} onChange={(e) => setAddOctave(Number(e.target.value))} className="octave-select">
            {OCTAVES.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <button className="btn btn-primary" onClick={handleAddNote} disabled={!addNote}>
            + {translate('addNoteButton')}
          </button>
        </div>
      </div>

      {/* Measure controls */}
      <div className="toolbar-section">
        <label className="toolbar-label">{translate('measure')}</label>
        <div className="measure-buttons">
          <button className="btn btn-secondary" onClick={() => dispatch({ type: 'ADD_MEASURE' })}>
            + {translate('addMeasure')}
          </button>
          <button
            className="btn btn-danger"
            onClick={() => dispatch({ type: 'DELETE_NOTE', payload: { noteId: state.selectedNoteId } })}
            disabled={!state.selectedNoteId}
          >
            🗑 {translate('selectedNote')}
          </button>
        </div>
      </div>

      {/* Playback */}
      <div className="toolbar-section">
        <button className={`btn ${isPlaying ? 'btn-danger' : 'btn-play'}`} onClick={handlePlay}>
            {isPlaying ? `⏹ ${translate('stop')}` : `▶ ${translate('play')}`}
        </button>
      </div>

      {/* Save & Export */}
      <div className="toolbar-section toolbar-right">
        <button className="btn btn-secondary" onClick={onSave}>
            💾 {translate('save')}
        </button>
        <button className="btn btn-secondary" onClick={onExportTXT}>
          📄 TXT
        </button>
        <button className="btn btn-secondary" onClick={onCopyTXT}>
            📋 {translate('copy')}
        </button>
        <button className="btn btn-secondary" onClick={onExportImage}>
            🖼 {translate('image')}
        </button>
      </div>
    </div>
  );
}
