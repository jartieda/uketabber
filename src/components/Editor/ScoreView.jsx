import React, { useEffect, useRef, useCallback, useState } from 'react';
import { VexFlow } from 'vexflow';
import { renderSong } from '../../utils/vexflowUtils';
import { useSong } from '../../context/SongContext';
import { createNote, vexPitchesToTabs, TUNINGS, OPEN_STRINGS, measureBeats, DURATION_BEATS } from '../../utils/noteUtils';

const DIATONIC_TREBLE = [
  'C/4', 'D/4', 'E/4', 'F/4', 'G/4', 'A/4', 'B/4', 'C/5', 'D/5', 'E/5', 'F/5', 'G/5', 'A/5',
];
// Visual-only calibration for ghost marker: 1 staff line step (downward).
const PREVIEW_Y_OFFSET = 10;
const fontsReady = VexFlow.loadFonts('Bravura', 'Academico').then(() => {
  VexFlow.setFonts('Bravura', 'Academico');
});

function clientToSvgCoords(svgEl, clientX, clientY) {
  const ctm = svgEl.getScreenCTM();
  if (!ctm) return null;
  const point = svgEl.createSVGPoint();
  point.x = clientX;
  point.y = clientY;
  const local = point.matrixTransform(ctm.inverse());
  return { x: local.x, y: local.y };
}

export default function ScoreView({ onExportRef, selectedDuration }) {
  const { state, dispatch } = useSong();
  const containerRef = useRef(null);
  const wrapperRef = useRef(null);
  const clickMapRef = useRef({ staffClickMap: [], tabClickMap: [], staffMeasureMap: [] });
  const [preview, setPreview] = useState({ visible: false, x: 0, y: 0 });

  // Re-render whenever song or selection changes
  useEffect(() => {
    let isCurrent = true;
    if (!containerRef.current) return undefined;

    fontsReady
      .then(() => {
        if (!isCurrent || !containerRef.current) return;
        try {
          const result = renderSong(containerRef.current, state, state.selectedNoteId);
          clickMapRef.current = result;
        } catch (e) {
          console.error('VexFlow render error', e);
        }
      })
      .catch((e) => console.error('VexFlow font loading error', e));

    return () => { isCurrent = false; };
  }, [state]);

  // Expose container ref for image export
  useEffect(() => {
    if (onExportRef) onExportRef(containerRef.current);
  }, [onExportRef]);

  const hidePreview = useCallback(() => {
    setPreview((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, []);

  const resolveInsertMeasureIdx = useCallback((clickedMeasureIdx) => {
    const measure = state.measures[clickedMeasureIdx];
    if (!measure) return clickedMeasureIdx;
    const beatsPerMeasure = state.timeSignature[0];
    const noteBeats = DURATION_BEATS[selectedDuration || 'q'] || 1;
    const usedBeats = measureBeats(measure);
    if (usedBeats + noteBeats <= beatsPerMeasure) return clickedMeasureIdx;
    // Matches reducer behavior: overflow creates a new measure at the end.
    return state.measures.length;
  }, [selectedDuration, state.measures, state.timeSignature]);

  const getPreviewXForMeasure = useCallback((measureIdx, fallbackRegion, staffMeasureMap, staffClickMap) => {
    const region = staffMeasureMap.find((r) => r.measureIdx === measureIdx);
    if (!region) {
      return Math.min(fallbackRegion.x + fallbackRegion.w - 16, fallbackRegion.x + fallbackRegion.w * 0.9);
    }
    const noteBoxes = staffClickMap.filter((entry) => entry.measureIdx === measureIdx);
    if (noteBoxes.length === 0) return region.x + 44;
    const rightMost = Math.max(...noteBoxes.map((entry) => entry.x + entry.w));
    return Math.min(region.x + region.w - 18, rightMost + 14);
  }, []);

  const computeInsertCandidate = useCallback((svgEl, clientX, clientY) => {
    const local = clientToSvgCoords(svgEl, clientX, clientY);
    if (!local) return null;
    const { x, y } = local;

    const { staffClickMap, staffMeasureMap } = clickMapRef.current;
    const onExistingStaffNote = staffClickMap.some((entry) =>
      x >= entry.x && x <= entry.x + entry.w && y >= entry.y && y <= entry.y + entry.h
    );
    if (onExistingStaffNote) return null;

    const staffRegion = staffMeasureMap.find((region) =>
      x >= region.x && x <= region.x + region.w && y >= region.topLineY - 50 && y <= region.bottomLineY + 40
    );
    if (!staffRegion) return null;

    const bottomLineY = staffRegion.bottomLineY;
    const halfStepY = staffRegion.halfStepY || 5;
    const stepsFromBottomRaw = Math.round((bottomLineY - y) / halfStepY);
    const stepsFromBottom = Math.max(0, Math.min(DIATONIC_TREBLE.length - 1, stepsFromBottomRaw));
    const pitch = DIATONIC_TREBLE[stepsFromBottom];
    const snapY = bottomLineY - stepsFromBottom * halfStepY;

    const insertMeasureIdx = resolveInsertMeasureIdx(staffRegion.measureIdx);
    const snapX = getPreviewXForMeasure(
      insertMeasureIdx,
      staffRegion,
      clickMapRef.current.staffMeasureMap,
      clickMapRef.current.staffClickMap
    );

    const wrapperRect = wrapperRef.current?.getBoundingClientRect();
    const svgRect = svgEl.getBoundingClientRect();
    if (!wrapperRect) return null;

    return {
      pitch,
      measureIdx: staffRegion.measureIdx,
      previewX: svgRect.left - wrapperRect.left + snapX,
      previewY: svgRect.top - wrapperRect.top + snapY + PREVIEW_Y_OFFSET,
    };
  }, [getPreviewXForMeasure, resolveInsertMeasureIdx]);

  const handleMouseMove = useCallback((e) => {
    const svgEl = containerRef.current?.querySelector('svg');
    if (!svgEl) return;
    const candidate = computeInsertCandidate(svgEl, e.clientX, e.clientY);
    if (!candidate) {
      hidePreview();
      return;
    }
    setPreview({ visible: true, x: candidate.previewX, y: candidate.previewY });
  }, [computeInsertCandidate, hidePreview]);

  const handleClick = useCallback((e) => {
    const svgEl = containerRef.current?.querySelector('svg');
    if (!svgEl) return;

    // Convert viewport coords to SVG local coords so hit-testing stays exact
    // even with scroll, zoom or CSS transforms.
    const local = clientToSvgCoords(svgEl, e.clientX, e.clientY);
    if (!local) return;
    const { x, y } = local;

    const { staffClickMap, tabClickMap } = clickMapRef.current;
    const allMap = [...staffClickMap, ...tabClickMap];

    // Find the closest note if no exact hit (helps with click tolerance)
    let best = null;
    let bestDist = Infinity;
    for (const entry of allMap) {
      const cx = entry.x + entry.w / 2;
      const cy = entry.y + entry.h / 2;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.abs(dx) + Math.abs(dy);
      if (x >= entry.x && x <= entry.x + entry.w &&
          y >= entry.y && y <= entry.y + entry.h) {
        // Exact hit — use immediately
        dispatch({ type: 'SELECT_NOTE', payload: { noteId: entry.noteId, measureIdx: entry.measureIdx } });
        return;
      }
      if (dist < bestDist && dist < 30) {
        bestDist = dist;
        best = entry;
      }
    }
    if (best) {
      dispatch({ type: 'SELECT_NOTE', payload: { noteId: best.noteId, measureIdx: best.measureIdx } });
      return;
    }

    const candidate = computeInsertCandidate(svgEl, e.clientX, e.clientY);
    if (!candidate) return;

    const pitch = candidate.pitch;
    const openStrings = TUNINGS[state.tuning]?.strings ?? OPEN_STRINGS;
    const tabPositions = vexPitchesToTabs([pitch], openStrings);
    const note = createNote({ duration: selectedDuration || 'q', pitches: [pitch], tabPositions });
    dispatch({ type: 'ADD_NOTE', payload: { measureIdx: candidate.measureIdx, note } });
  }, [computeInsertCandidate, dispatch, selectedDuration, state.tuning]);

  return (
    <div className="score-view" onClick={handleClick} onMouseMove={handleMouseMove} onMouseLeave={hidePreview}>
      <div ref={wrapperRef} className="score-canvas-wrap">
        <div ref={containerRef} className="score-container" />
        {preview.visible && (
          <div
            className="note-hover-preview"
            style={{ left: `${preview.x}px`, top: `${preview.y}px` }}
            aria-hidden="true"
          >
            <div className="note-hover-preview-head" />
            <div className="note-hover-preview-stem" />
          </div>
        )}
      </div>
    </div>
  );
}
