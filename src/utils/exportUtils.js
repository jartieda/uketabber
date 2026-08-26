

/**
 * Export song as ASCII tablature text
 * Format:
 *   Title: My Song (120 BPM)
 *   G|--0--2--3--|--...--|
 *   C|--0--0--0--|--...--|
 *   E|--0--1--0--|--...--|
 *   A|--0--0--0--|--...--|
 */import { TUNINGS } from './noteUtils';

export function exportTXT(song) {
  const sl = TUNINGS[song.tuning]?.stringLabels ?? { 1: 'A', 2: 'E', 3: 'C', 4: 'G' };
  const lines = {
    4: [`${sl[4]}|`],
    3: [`${sl[3]}|`],
    2: [`${sl[2]}|`],
    1: [`${sl[1]}|`],
  };

  song.measures.forEach((measure) => {
    const measureCols = { 4: '', 3: '', 2: '', 1: '' };

    measure.notes.forEach((note) => {
      // Build a column for each string
      const fretByStr = {};
      note.tabPositions.forEach(({ str, fret }) => {
        fretByStr[str] = fret;
      });

      for (let str = 1; str <= 4; str++) {
        const fret = fretByStr[str];
        const cell = fret !== undefined ? String(fret) : '-';
        measureCols[str] += `-${cell.padStart(2, '-')}-`;
      }
    });

    // Pad all strings to same length
    const maxLen = Math.max(...Object.values(measureCols).map((s) => s.length));
    for (let str = 1; str <= 4; str++) {
      const padded = measureCols[str].padEnd(maxLen, '-');
      lines[str].push(padded + '|');
    }
  });

  const header = `${song.title}\nTempo: ${song.bpm} BPM  Comp\u00e1s: ${song.timeSignature[0]}/${song.timeSignature[1]}\n${'─'.repeat(40)}\n`;
  const tabLines = [1, 2, 3, 4].map((str) => lines[str].join('')).join('\n');
  return header + tabLines + '\n';
}

/**
 * Export the SVG rendered by VexFlow as a PNG image download.
 * @param {HTMLElement} container - the div containing the VexFlow SVG
 * @param {string} filename
 */
export function exportImage(container, filename = 'tablatura.png', messages = {}) {
  const svg = container.querySelector('svg');
  if (!svg) {
    alert(messages.noContent || 'No hay nada que exportar todavía.');
    return;
  }

  // Get SVG dimensions
  const svgWidth = parseInt(svg.getAttribute('width') || svg.viewBox?.baseVal?.width || 800);
  const svgHeight = parseInt(svg.getAttribute('height') || svg.viewBox?.baseVal?.height || 400);

  // Serialize SVG to string
  const svgData = new XMLSerializer().serializeToString(svg);
  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    const scale = 2; // 2x for retina quality
    canvas.width = svgWidth * scale;
    canvas.height = svgHeight * scale;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0);
    URL.revokeObjectURL(url);

    canvas.toBlob((blob) => {
      const link = document.createElement('a');
      link.download = filename;
      link.href = URL.createObjectURL(blob);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }, 'image/png');
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    alert(messages.error || 'Error al exportar la imagen.');
  };
  img.src = url;
}

/**
 * Trigger a text file download
 */
export function downloadText(text, filename = 'tablatura.txt') {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.download = filename;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
