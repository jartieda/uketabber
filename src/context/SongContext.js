import React, { createContext, useContext, useReducer } from 'react';
import { createSong, createMeasure, vexPitchesToTabs, tabsToVexPitches, measureBeats, DURATION_BEATS, TUNINGS, OPEN_STRINGS, DEFAULT_TUNING } from '../utils/noteUtils';

const SongContext = createContext(null);

function getOpenStrings(state) {
  return TUNINGS[state.tuning]?.strings ?? OPEN_STRINGS;
}

function songReducer(state, action) {
  switch (action.type) {
    case 'NEW_SONG':
      return { ...createSong(), selectedNoteId: null, selectedMeasureIdx: 0 };

    case 'LOAD_SONG':
      return { ...action.payload, tuning: action.payload.tuning ?? DEFAULT_TUNING, selectedNoteId: null, selectedMeasureIdx: 0 };

    case 'UPDATE_TITLE':
      return { ...state, title: action.payload };

    case 'UPDATE_BPM':
      return { ...state, bpm: Math.max(20, Math.min(300, action.payload)) };

    case 'UPDATE_TUNING': {
      const tuning = action.payload;
      const openStrings = TUNINGS[tuning]?.strings ?? OPEN_STRINGS;
      const measures = state.measures.map((m) => ({
        ...m,
        notes: m.notes.map((n) => ({
          ...n,
          tabPositions: vexPitchesToTabs(n.pitches, openStrings),
        })),
      }));
      return { ...state, tuning, measures };
    }

    case 'UPDATE_TIME_SIGNATURE':
      return { ...state, timeSignature: action.payload };

    case 'SELECT_NOTE':
      return { ...state, selectedNoteId: action.payload.noteId, selectedMeasureIdx: action.payload.measureIdx };

    case 'ADD_NOTE': {
      const { measureIdx, note } = action.payload;
      const beatsPerMeasure = state.timeSignature[0];
      const currentMeasure = state.measures[measureIdx];
      const usedBeats = measureBeats(currentMeasure);
      const noteBeats = DURATION_BEATS[note.duration] || 1;

      // If note fits in current measure, add it there
      if (usedBeats + noteBeats <= beatsPerMeasure) {
        const measures = state.measures.map((m, i) =>
          i === measureIdx ? { ...m, notes: [...m.notes, note] } : m
        );
        return { ...state, measures, selectedNoteId: note.id, selectedMeasureIdx: measureIdx };
      }

      // Current measure is full → add a new measure and put the note there
      const newMeasure = { ...createMeasure(), notes: [note] };
      const measures = [...state.measures, newMeasure];
      const newMeasureIdx = measures.length - 1;
      return { ...state, measures, selectedNoteId: note.id, selectedMeasureIdx: newMeasureIdx };
    }

    case 'UPDATE_NOTE_TAB': {
      // User edited tab positions → recalculate pitches
      const { noteId, tabPositions } = action.payload;
      const measures = state.measures.map((m) => ({
        ...m,
        notes: m.notes.map((n) =>
          n.id === noteId
            ? {
                ...n,
                tabPositions,
                pitches: tabPositions.length > 0
                  ? tabsToVexPitches(tabPositions, getOpenStrings(state))
                  : n.pitches,
              }
            : n
        ),
      }));
      return { ...state, measures };
    }

    case 'UPDATE_NOTE_PITCH': {
      // User edited pitches on staff → recalculate tab positions
      const { noteId, pitches } = action.payload;
      const tabPositions = vexPitchesToTabs(pitches, getOpenStrings(state));
      const measures = state.measures.map((m) => ({
        ...m,
        notes: m.notes.map((n) =>
          n.id === noteId ? { ...n, pitches, tabPositions } : n
        ),
      }));
      return { ...state, measures };
    }

    case 'UPDATE_NOTE_DURATION': {
      const { noteId, duration } = action.payload;
      const measures = state.measures.map((m) => ({
        ...m,
        notes: m.notes.map((n) =>
          n.id === noteId ? { ...n, duration } : n
        ),
      }));
      return { ...state, measures };
    }

    case 'DELETE_NOTE': {
      const { noteId } = action.payload;
      let newSelectedId = null;
      let newMeasureIdx = state.selectedMeasureIdx;

      // Remove the note and drop any empty measures (keep at least one)
      let measures = state.measures.map((m) => {
        const idx = m.notes.findIndex((n) => n.id === noteId);
        if (idx === -1) return m;
        const notes = m.notes.filter((n) => n.id !== noteId);
        if (notes.length > 0) {
          newSelectedId = notes[Math.max(0, idx - 1)].id;
        }
        return { ...m, notes };
      });

      // Remove empty measures unless it's the only one
      if (measures.length > 1) {
        const emptyIdx = measures.findIndex((m) => m.notes.length === 0);
        if (emptyIdx !== -1) {
          measures = measures.filter((_, i) => i !== emptyIdx);
          newMeasureIdx = Math.min(newMeasureIdx, measures.length - 1);
          // Select last note of previous measure if available
          if (!newSelectedId && measures[newMeasureIdx]) {
            const notes = measures[newMeasureIdx].notes;
            newSelectedId = notes.length > 0 ? notes[notes.length - 1].id : null;
          }
        }
      }

      return { ...state, measures, selectedNoteId: newSelectedId, selectedMeasureIdx: newMeasureIdx };
    }

    case 'ADD_MEASURE': {
      const newMeasure = createMeasure();
      const measures = [...state.measures, newMeasure];
      return { ...state, measures, selectedMeasureIdx: measures.length - 1, selectedNoteId: null };
    }

    case 'DELETE_MEASURE': {
      const { measureIdx } = action.payload;
      if (state.measures.length <= 1) return state;
      const measures = state.measures.filter((_, i) => i !== measureIdx);
      const newMeasureIdx = Math.min(measureIdx, measures.length - 1);
      return { ...state, measures, selectedMeasureIdx: newMeasureIdx, selectedNoteId: null };
    }

    default:
      return state;
  }
}

const initialState = {
  ...createSong(),
  selectedNoteId: null,
  selectedMeasureIdx: 0,
};

export function SongProvider({ children }) {
  const [state, dispatch] = useReducer(songReducer, initialState);
  return <SongContext.Provider value={{ state, dispatch }}>{children}</SongContext.Provider>;
}

export function useSong() {
  const ctx = useContext(SongContext);
  if (!ctx) throw new Error('useSong must be used inside SongProvider');
  return ctx;
}
