import { Renderer, Stave, StaveNote, TabStave, TabNote, Formatter, Voice, Accidental } from 'vexflow';

/**
 * Map from VexFlow note name to accidental type
 */
function getAccidental(noteName) {
  if (noteName.includes('b')) return 'b';
  if (noteName.includes('#')) return '#';
  return null;
}

/**
 * Build VexFlow StaveNote objects from our Note model
 */
export function buildStaveNotes(notes) {
  return notes.map((note) => {
    const staveNote = new StaveNote({
      keys: note.pitches,
      duration: note.duration,
      auto_stem: true,
    });
    // Add accidentals
    note.pitches.forEach((pitch, idx) => {
      const noteName = pitch.split('/')[0];
      const acc = getAccidental(noteName);
      if (acc) staveNote.addModifier(new Accidental(acc), idx);
    });
    staveNote._noteId = note.id;
    return staveNote;
  });
}

/**
 * Build VexFlow TabNote objects from our Note model
 */
export function buildTabNotes(notes) {
  return notes.map((note) => {
    const positions = note.tabPositions.length > 0
      ? note.tabPositions.map(({ str, fret }) => ({
          str: str, // VexFlow tab: str 1 = top line (highest) = uke str 1 (A4)
          fret: String(fret),
        }))
      : [{ str: 3, fret: '0' }];
    const tabNote = new TabNote({
      positions,
      duration: note.duration,
    });
    tabNote._noteId = note.id;
    return tabNote;
  });
}

/**
 * Render a full song (staff + tab) into a container element.
 * Returns an object { staffClickMap, tabClickMap } for hit-testing.
 */
export function renderSong(container, song, selectedNoteId) {
  // Clear previous content
  container.innerHTML = '';

  const STAVE_WIDTH = 250;
  const STAVE_X_START = 20;
  const STAVE_Y = 40;
  const TAB_Y = 150;
  const ROW_HEIGHT = 270;
  const MEASURES_PER_ROW = 4;

  const numMeasures = song.measures.length;
  const numRows = Math.ceil(numMeasures / MEASURES_PER_ROW);
  const totalWidth = Math.min(numMeasures, MEASURES_PER_ROW) * STAVE_WIDTH + STAVE_X_START + 40;
  const totalHeight = numRows * ROW_HEIGHT + 60;

  const renderer = new Renderer(container, Renderer.Backends.SVG);
  renderer.resize(totalWidth, totalHeight);
  const context = renderer.getContext();
  context.setFont('Arial', 10);

  const staffClickMap = []; // { measureIdx, noteIdx, noteId, x, y, w, h }
  const tabClickMap = [];
  const staffMeasureMap = []; // { measureIdx, x, y, w, h }

  song.measures.forEach((measure, mIdx) => {
    const row = Math.floor(mIdx / MEASURES_PER_ROW);
    const col = mIdx % MEASURES_PER_ROW;
    const xOffset = STAVE_X_START + col * STAVE_WIDTH;
    const yOffset = row * ROW_HEIGHT;

    // --- Staff Stave ---
    const stave = new Stave(xOffset, STAVE_Y + yOffset, STAVE_WIDTH - 5);
    if (mIdx === 0 || col === 0) {
      stave.addClef('treble');
      if (mIdx === 0) {
        stave.addTimeSignature(`${song.timeSignature[0]}/${song.timeSignature[1]}`);
      }
    }
    stave.setContext(context).draw();
    const topLineY = stave.getYForLine(0);
    const bottomLineY = stave.getYForLine(4);
    const halfStepY = (bottomLineY - topLineY) / 8;
    staffMeasureMap.push({
      measureIdx: mIdx,
      x: xOffset,
      y: topLineY,
      w: STAVE_WIDTH - 5,
      h: bottomLineY - topLineY,
      topLineY,
      bottomLineY,
      halfStepY,
    });

    // --- Tab Stave ---
    const tabStave = new TabStave(xOffset, TAB_Y + yOffset, STAVE_WIDTH - 5);
    if (mIdx === 0 || col === 0) {
      tabStave.addTabGlyph();
    }
    tabStave.setContext(context).draw();

    if (measure.notes.length === 0) return;

    try {
      const staveNotes = buildStaveNotes(measure.notes);
      const tabNotes = buildTabNotes(measure.notes);

      // Highlight selected note
      staveNotes.forEach((sn, i) => {
        if (measure.notes[i].id === selectedNoteId) {
          sn.setStyle({ fillStyle: '#2563eb', strokeStyle: '#2563eb' });
        }
      });
      tabNotes.forEach((tn, i) => {
        if (measure.notes[i].id === selectedNoteId) {
          tn.setStyle({ fillStyle: '#2563eb', strokeStyle: '#2563eb' });
        }
      });

      const voice = new Voice({ numBeats: song.timeSignature[0], beatValue: song.timeSignature[1] });
      voice.setMode(Voice.Mode.SOFT);
      voice.addTickables(staveNotes);

      const tabVoice = new Voice({ numBeats: song.timeSignature[0], beatValue: song.timeSignature[1] });
      tabVoice.setMode(Voice.Mode.SOFT);
      tabVoice.addTickables(tabNotes);

      new Formatter().joinVoices([voice]).format([voice, tabVoice], STAVE_WIDTH - 60);

      voice.draw(context, stave);
      tabVoice.draw(context, tabStave);

      // Build click maps from note bounding boxes
      staveNotes.forEach((sn, i) => {
        try {
          const bb = sn.getBoundingBox();
          if (bb) {
            // bb.x/y are already absolute SVG coordinates
            staffClickMap.push({ measureIdx: mIdx, noteIdx: i, noteId: measure.notes[i].id,
              x: bb.x - 4, y: bb.y - 10, w: bb.w + 8, h: bb.h + 20 });
          }
        } catch (_) {}
      });
      tabNotes.forEach((tn, i) => {
        try {
          const bb = tn.getBoundingBox();
          if (bb) {
            tabClickMap.push({ measureIdx: mIdx, noteIdx: i, noteId: measure.notes[i].id,
              x: bb.x - 4, y: bb.y - 4, w: bb.w + 8, h: bb.h + 8 });
          }
        } catch (_) {}
      });
    } catch (e) {
      console.error('VexFlow render error for measure', mIdx, e);
    }
  });

  return { staffClickMap, tabClickMap, staffMeasureMap };
}
