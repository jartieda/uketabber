import React, { useState } from 'react';
import { useSong } from '../../context/SongContext';
import { DURATIONS, createNote, vexPitchesToTabs, TUNINGS, OPEN_STRINGS } from '../../utils/noteUtils';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { trackEvent } from '../../utils/analytics';

const NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const OCTAVES = [3, 4, 5];
const TIME_NUMBERS = [2, 3, 4, 6];
const TIME_DENOMINATORS = [4, 8];

export default function Toolbar({ onSave, onExportTXT, onExportImage, onCopyTXT, selectedDuration, onDurationChange }) {
  const { state, dispatch } = useSong();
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
          value={state.title}
          onChange={(e) => dispatch({ type: 'UPDATE_TITLE', payload: e.target.value })}
          placeholder="Título de la canción"
        />
      </div>

      {/* Tuning */}
      <div className="toolbar-section">
        <label className="toolbar-label">Afinación</label>
        <select
          value={state.tuning || 'high-g'}
          onChange={(e) => dispatch({ type: 'UPDATE_TUNING', payload: e.target.value })}
          className="note-select"
        >
          {Object.entries(TUNINGS).map(([key, t]) => (
            <option key={key} value={key}>{t.label}</option>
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
        <label className="toolbar-label">Compás</label>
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
        <label className="toolbar-label">Duración</label>
        <div className="duration-buttons">
          {DURATIONS.map((d) => (
            <button
              key={d.value}
              className={`duration-btn ${selectedDuration === d.value ? 'active' : ''}`}
              onClick={() => handleDurationChange(d.value)}
              title={d.name}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Add note */}
      <div className="toolbar-section">
        <label className="toolbar-label">Añadir nota</label>
        <div className="add-note-row">
          <select value={addNote} onChange={(e) => setAddNote(e.target.value)} className="note-select">
            <option value="">Nota</option>
            {NOTE_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <select value={addOctave} onChange={(e) => setAddOctave(Number(e.target.value))} className="octave-select">
            {OCTAVES.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <button className="btn btn-primary" onClick={handleAddNote} disabled={!addNote}>
            + Nota
          </button>
        </div>
      </div>

      {/* Measure controls */}
      <div className="toolbar-section">
        <label className="toolbar-label">Compás</label>
        <div className="measure-buttons">
          <button className="btn btn-secondary" onClick={() => dispatch({ type: 'ADD_MEASURE' })}>
            + Compás
          </button>
          <button
            className="btn btn-danger"
            onClick={() => dispatch({ type: 'DELETE_NOTE', payload: { noteId: state.selectedNoteId } })}
            disabled={!state.selectedNoteId}
          >
            🗑 Nota
          </button>
        </div>
      </div>

      {/* Playback */}
      <div className="toolbar-section">
        <button className={`btn ${isPlaying ? 'btn-danger' : 'btn-play'}`} onClick={handlePlay}>
          {isPlaying ? '⏹ Stop' : '▶ Play'}
        </button>
      </div>

      {/* Save & Export */}
      <div className="toolbar-section toolbar-right">
        <button className="btn btn-secondary" onClick={onSave}>
          💾 Guardar
        </button>
        <button className="btn btn-secondary" onClick={onExportTXT}>
          📄 TXT
        </button>
        <button className="btn btn-secondary" onClick={onCopyTXT}>
          📋 Copiar
        </button>
        <button className="btn btn-secondary" onClick={onExportImage}>
          🖼 Imagen
        </button>
      </div>
    </div>
  );
}
