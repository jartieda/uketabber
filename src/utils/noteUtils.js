/**
 * Ukulele tuning: G4-C4-E4-A4 (string 4 to string 1)
 * str 4 = G4 (high G, soprano ukulele)
 * str 3 = C4
 * str 2 = E4
 * str 1 = A4
 */

// Semitone values (C0 = 0)
const NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const CHROMATIC_MAP = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };

export function pitchToSemitone(noteName, octave) {
  return (octave + 1) * 12 + (CHROMATIC_MAP[noteName] ?? 0);
}

// Open string pitches as semitones (C0 = 0, so C4 = 48)
const OPEN_STRINGS = {
  4: pitchToSemitone('G', 4),  // G4 = 55
  3: pitchToSemitone('C', 4),  // C4 = 48
  2: pitchToSemitone('E', 4),  // E4 = 52
  1: pitchToSemitone('A', 4),  // A4 = 57
};
export { OPEN_STRINGS };

export const DEFAULT_TUNING = 'high-g';

export const TUNINGS = {
  'high-g': {
    label: 'High-G (G4-C4-E4-A4)',
    stringLabels: { 1: 'A', 2: 'E', 3: 'C', 4: 'G' },
    strings: {
      4: pitchToSemitone('G', 4),
      3: pitchToSemitone('C', 4),
      2: pitchToSemitone('E', 4),
      1: pitchToSemitone('A', 4),
    },
  },
  'low-g': {
    label: 'Low-G (G3-C4-E4-A4)',
    stringLabels: { 1: 'A', 2: 'E', 3: 'C', 4: 'g' },
    strings: {
      4: pitchToSemitone('G', 3),
      3: pitchToSemitone('C', 4),
      2: pitchToSemitone('E', 4),
      1: pitchToSemitone('A', 4),
    },
  },
  'd-tuning': {
    label: 'D Tuning (A4-D4-F#4-B4)',
    stringLabels: { 1: 'B', 2: 'F#', 3: 'D', 4: 'A' },
    strings: {
      4: pitchToSemitone('A', 4),
      3: pitchToSemitone('D', 4),
      2: pitchToSemitone('F#', 4),
      1: pitchToSemitone('B', 4),
    },
  },
  'baritone': {
    label: 'Barítono (D3-G3-B3-E4)',
    stringLabels: { 1: 'E', 2: 'B', 3: 'G', 4: 'D' },
    strings: {
      4: pitchToSemitone('D', 3),
      3: pitchToSemitone('G', 3),
      2: pitchToSemitone('B', 3),
      1: pitchToSemitone('E', 4),
    },
  },
};

export function semitoneToNoteName(semitone) {
  const octave = Math.floor(semitone / 12) - 1;
  const noteIndex = ((semitone % 12) + 12) % 12;
  return { name: NOTE_NAMES[noteIndex], octave };
}

/**
 * Convert VexFlow pitch string "C/4" to semitone
 */
export function vexPitchToSemitone(vexPitch) {
  const [note, octave] = vexPitch.split('/');
  return pitchToSemitone(note, parseInt(octave, 10));
}

/**
 * Convert semitone to VexFlow pitch string "C/4"
 * Uses flats (Db instead of C#)
 */
export function semitoneToVexPitch(semitone) {
  const { name, octave } = semitoneToNoteName(semitone);
  return `${name}/${octave}`;
}

/**
 * Convert tab position {str, fret} to VexFlow pitch string
 * str: 1-4 (1=A, 2=E, 3=C, 4=G)
 */
export function tabToVexPitch(str, fret, openStrings = OPEN_STRINGS) {
  const openSemitone = openStrings[str];
  const semitone = openSemitone + fret;
  return semitoneToVexPitch(semitone);
}

/**
 * Convert semitone to tab position(s) on ukulele
 * Returns array of possible positions sorted by (fret ASC, str DESC)
 * to prefer lower frets and higher strings (closer to nut, easier to play)
 */
export function semitoneToTabPositions(semitone, openStrings = OPEN_STRINGS) {
  const positions = [];
  for (let str = 1; str <= 4; str++) {
    const fret = semitone - openStrings[str];
    if (fret >= 0 && fret <= 12) {
      positions.push({ str, fret });
    }
  }
  // Sort: lower fret first, then higher string number (lower pitch string)
  positions.sort((a, b) => a.fret - b.fret || b.str - a.str);
  return positions;
}

/**
 * Convert VexFlow pitch to best tab position
 */
export function vexPitchToTab(vexPitch, openStrings = OPEN_STRINGS) {
  const semitone = vexPitchToSemitone(vexPitch);
  const positions = semitoneToTabPositions(semitone, openStrings);
  return positions[0] ?? null;
}

export function vexPitchesToTabs(pitches, openStrings = OPEN_STRINGS) {
  const usedStrings = new Set();
  const result = [];
  for (const pitch of pitches) {
    const semitone = vexPitchToSemitone(pitch);
    const positions = semitoneToTabPositions(semitone, openStrings);
    const pos = positions.find(p => !usedStrings.has(p.str)) ?? positions[0];
    if (pos) {
      usedStrings.add(pos.str);
      result.push(pos);
    }
  }
  return result;
}

export function tabsToVexPitches(tabPositions, openStrings = OPEN_STRINGS) {
  return tabPositions.map(({ str, fret }) => tabToVexPitch(str, fret, openStrings));
}

// Duration map: VexFlow duration string -> display name
export const DURATIONS = [
  { value: 'w', label: '𝅝', name: 'Redonda' },
  { value: 'h', label: '𝅗𝅥', name: 'Blanca' },
  { value: 'q', label: '♩', name: 'Negra' },
  { value: '8', label: '♪', name: 'Corchea' },
  { value: '16', label: '𝅘𝅥𝅯', name: 'Semicorchea' },
];

// VexFlow duration to Tone.js duration
export const DURATION_TO_TONE = {
  w: '1n',
  h: '2n',
  q: '4n',
  8: '8n',
  16: '16n',
};

// Duration beat values (in quarter notes)
export const DURATION_BEATS = {
  w: 4,
  h: 2,
  q: 1,
  8: 0.5,
  16: 0.25,
};

/**
 * Generate unique ID
 */
export function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Create a default empty note
 */
export function createNote(overrides = {}) {
  return {
    id: generateId(),
    duration: 'q',
    pitches: ['C/4'],
    tabPositions: [{ str: 3, fret: 0 }],
    ...overrides,
  };
}

/**
 * Create a default empty measure
 */
export function createMeasure(overrides = {}) {
  return {
    id: generateId(),
    notes: [],
    ...overrides,
  };
}

/**
 * Create a new song
 */
export function createSong(overrides = {}) {
  return {
    id: generateId(),
    title: 'Sin título',
    bpm: 120,
    timeSignature: [4, 4],
    tuning: DEFAULT_TUNING,
    measures: [createMeasure()],
    ...overrides,
  };
}

/**
 * Get beat count of a measure
 */
export function measureBeats(measure) {
  return measure.notes.reduce((sum, note) => sum + (DURATION_BEATS[note.duration] || 1), 0);
}

/**
 * Get ukulele string label
 */
export function stringLabel(str) {
  const labels = { 1: 'A', 2: 'E', 3: 'C', 4: 'G' };
  return labels[str] ?? str;
}
