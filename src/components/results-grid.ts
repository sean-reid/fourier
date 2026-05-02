import { el } from '../utils/dom.ts';
import {
  grayscaleToImageData,
  normalizedToImageData,
} from '../engine/image-utils.ts';
import { FFT2D, extractAmplitudePhase, fftShift } from '../engine/fft2d.ts';
import type { AlgorithmResult } from '../types/messages.ts';

export interface ResultsGrid {
  element: HTMLElement;
  setResults: (
    origA: Float64Array,
    origB: Float64Array,
    result: AlgorithmResult,
    size: number
  ) => void;
  clear: () => void;
}

function createCanvasCell(): {
  cell: HTMLElement;
  canvas: HTMLCanvasElement;
} {
  const canvas = el('canvas', { className: 'result-canvas' });
  const cell = el('div', { className: 'result-cell' }, canvas);
  return { cell, canvas };
}

function drawToCanvas(
  canvas: HTMLCanvasElement,
  imageData: ImageData,
  size: number
) {
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.putImageData(imageData, 0, 0);
}

function logAmpFromGray(gray: Float64Array, size: number): Float64Array {
  const fft = new FFT2D(size);
  const spec = fft.forward(gray);
  const amp = new Float64Array(size * size);
  const phase = new Float64Array(size * size);
  extractAmplitudePhase(spec, amp, phase);
  const log = new Float64Array(size * size);
  for (let i = 0; i < amp.length; i++) log[i] = Math.log1p(amp[i]);
  return fftShift(log, size);
}

function phaseFromGray(gray: Float64Array, size: number): Float64Array {
  const fft = new FFT2D(size);
  const spec = fft.forward(gray);
  const amp = new Float64Array(size * size);
  const phase = new Float64Array(size * size);
  extractAmplitudePhase(spec, amp, phase);
  return fftShift(phase, size);
}

export function createResultsGrid(): ResultsGrid {
  const element = el('div', { className: 'results-section hidden' });

  const heading = el('h2', { className: 'results-heading' }, 'Results');
  const subtext = el(
    'p',
    { className: 'results-subtext' },
    'Both modified images share the same amplitude spectrum. The images remain recognizable because phase encodes structure.'
  );

  const grid = el('div', { className: 'results-grid' });

  const rowLabels = ['Spatial', 'Amplitude', 'Phase'];
  const colLabels = ['Original A', 'Modified A', 'Original B', 'Modified B'];

  const cells: { canvas: HTMLCanvasElement }[][] = [];

  const cornerCell = el('div', { className: 'result-cell label-cell' });
  grid.appendChild(cornerCell);
  for (const col of colLabels) {
    grid.appendChild(
      el('div', { className: 'result-cell col-header' }, col)
    );
  }

  for (let r = 0; r < 3; r++) {
    const rowCells: { canvas: HTMLCanvasElement }[] = [];
    grid.appendChild(
      el('div', { className: 'result-cell row-header' }, rowLabels[r])
    );
    for (let c = 0; c < 4; c++) {
      const { cell, canvas } = createCanvasCell();
      grid.appendChild(cell);
      rowCells.push({ canvas });
    }
    cells.push(rowCells);
  }

  element.appendChild(heading);
  element.appendChild(subtext);
  element.appendChild(grid);

  return {
    element,
    setResults(origA, origB, result, size) {
      drawToCanvas(cells[0][0].canvas, grayscaleToImageData(origA, size), size);
      drawToCanvas(cells[0][1].canvas, grayscaleToImageData(result.modifiedA, size), size);
      drawToCanvas(cells[0][2].canvas, grayscaleToImageData(origB, size), size);
      drawToCanvas(cells[0][3].canvas, grayscaleToImageData(result.modifiedB, size), size);

      drawToCanvas(cells[1][0].canvas, normalizedToImageData(logAmpFromGray(origA, size), size, 'viridis'), size);
      drawToCanvas(cells[1][1].canvas, normalizedToImageData(result.amplitudeA, size, 'viridis'), size);
      drawToCanvas(cells[1][2].canvas, normalizedToImageData(logAmpFromGray(origB, size), size, 'viridis'), size);
      drawToCanvas(cells[1][3].canvas, normalizedToImageData(result.amplitudeB, size, 'viridis'), size);

      drawToCanvas(cells[2][0].canvas, normalizedToImageData(phaseFromGray(origA, size), size, 'twilight'), size);
      drawToCanvas(cells[2][1].canvas, normalizedToImageData(result.phaseA, size, 'twilight'), size);
      drawToCanvas(cells[2][2].canvas, normalizedToImageData(phaseFromGray(origB, size), size, 'twilight'), size);
      drawToCanvas(cells[2][3].canvas, normalizedToImageData(result.phaseB, size, 'twilight'), size);

      element.classList.remove('hidden');

      const allCells = element.querySelectorAll('.result-cell');
      allCells.forEach((cell, i) => {
        (cell as HTMLElement).style.animationDelay = `${i * 30}ms`;
        cell.classList.add('fade-in');
      });
    },
    clear() {
      element.classList.add('hidden');
      const allCells = element.querySelectorAll('.result-cell');
      allCells.forEach((cell) => cell.classList.remove('fade-in'));
    },
  };
}
