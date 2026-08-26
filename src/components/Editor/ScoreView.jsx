import React, { useEffect, useRef, useCallback } from 'react';
import { renderSong } from '../../utils/vexflowUtils';
import { useSong } from '../../context/SongContext';


export default function ScoreView({ onExportRef }) {
  const { state, dispatch } = useSong();
  const containerRef = useRef(null);
  const clickMapRef = useRef({ staffClickMap: [], tabClickMap: [] });

  // Re-render whenever song or selection changes
  useEffect(() => {
    if (!containerRef.current) return;
    try {
      const result = renderSong(containerRef.current, state, state.selectedNoteId);
      clickMapRef.current = result;
    } catch (e) {
      console.error('VexFlow render error', e);
    }
  }, [state]);

  // Expose container ref for image export
  useEffect(() => {
    if (onExportRef) onExportRef(containerRef.current);
  }, [onExportRef]);

  const handleClick = useCallback((e) => {
    const svgEl = containerRef.current?.querySelector('svg');
    if (!svgEl) return;

    // getBoundingClientRect is viewport-relative; we need SVG-space coords.
    // Also account for any scroll inside the .score-view overflow container.
    const svgRect = svgEl.getBoundingClientRect();
    const x = e.clientX - svgRect.left;
    const y = e.clientY - svgRect.top;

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
    }
  }, [dispatch]);

  return (
    <div className="score-view" onClick={handleClick}>
      <div ref={containerRef} className="score-container" />
    </div>
  );
}
