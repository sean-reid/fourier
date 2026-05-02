import { el } from '../utils/dom.ts';
import {
  grayscaleToImageData,
  normalizedToImageData,
} from '../engine/image-utils.ts';
import type { AlgorithmResult } from '../types/messages.ts';

export interface GameView {
  element: HTMLElement;
  start: (
    origA: Float64Array,
    origB: Float64Array,
    result: AlgorithmResult,
    size: number
  ) => void;
  clear: () => void;
}

function drawGray(canvas: HTMLCanvasElement, data: Float64Array, size: number) {
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d')!.putImageData(grayscaleToImageData(data, size), 0, 0);
}

function drawSpectrum(canvas: HTMLCanvasElement, data: Float64Array, size: number, cmap: 'viridis' | 'twilight') {
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d')!.putImageData(normalizedToImageData(data, size, cmap), 0, 0);
}

function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  });
}

export function createGameView(): GameView {
  const element = el('div', { className: 'game hidden' });

  return {
    element,
    start(_origA, _origB, result, size) {
      element.innerHTML = '';
      element.classList.remove('hidden');

      const step1 = el('div', { className: 'step' });
      const label1 = el('p', { className: 'step-label' }, 'Here are two images and two Fourier amplitude spectra.');
      const pair1 = el('div', { className: 'image-pair' });
      const canvasA = el('canvas', { className: 'game-canvas' });
      const canvasB = el('canvas', { className: 'game-canvas' });
      drawGray(canvasA, result.modifiedA, size);
      drawGray(canvasB, result.modifiedB, size);

      const cardA = el('div', { className: 'image-card' }, canvasA, el('span', { className: 'image-tag' }, 'Image A'));
      const cardB = el('div', { className: 'image-card' }, canvasB, el('span', { className: 'image-tag' }, 'Image B'));
      pair1.append(cardA, cardB);
      step1.append(label1, pair1);

      const step2 = el('div', { className: 'step' });
      const question = el('p', { className: 'step-label question' }, 'Which amplitude spectrum belongs to Image A?');
      const pair2 = el('div', { className: 'image-pair' });
      const specCanvas1 = el('canvas', { className: 'game-canvas spec-choice' });
      const specCanvas2 = el('canvas', { className: 'game-canvas spec-choice' });
      drawSpectrum(specCanvas1, result.amplitudeA, size, 'viridis');
      drawSpectrum(specCanvas2, result.amplitudeB, size, 'viridis');

      const choice1 = el('div', { className: 'image-card choice' }, specCanvas1, el('span', { className: 'image-tag' }, 'Spectrum 1'));
      const choice2 = el('div', { className: 'image-card choice' }, specCanvas2, el('span', { className: 'image-tag' }, 'Spectrum 2'));
      pair2.append(choice1, choice2);
      step2.append(question, pair2);

      // Step 3: Reveal (hidden until click)
      const reveal = el('div', { className: 'reveal hidden' });
      const revealText = el('p', { className: 'reveal-text' }, "Trick question. Both spectra are identical.");
      const revealSub = el('p', { className: 'reveal-sub' }, 'These images were modified to share the exact same amplitude spectrum. What makes them look different is their phase:');

      const phasePair = el('div', { className: 'image-pair' });
      const phaseA = el('canvas', { className: 'game-canvas' });
      const phaseB = el('canvas', { className: 'game-canvas' });
      drawSpectrum(phaseA, result.phaseA, size, 'twilight');
      drawSpectrum(phaseB, result.phaseB, size, 'twilight');

      const phaseCardA = el('div', { className: 'image-card' }, phaseA, el('span', { className: 'image-tag' }, 'Phase A'));
      const phaseCardB = el('div', { className: 'image-card' }, phaseB, el('span', { className: 'image-tag' }, 'Phase B'));
      phasePair.append(phaseCardA, phaseCardB);

      const takeaway = el('p', { className: 'reveal-takeaway' },
        'Phase encodes where edges and features are located. Amplitude only controls the overall texture and contrast. Structure lives in the phase.');

      const downloads = el('div', { className: 'download-bar' });
      const dlIcon = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M8 2v9m0 0l-3-3m3 3l3-3M3 13h10"/></svg>`;

      function dlBtn(label: string, cvs: HTMLCanvasElement, fname: string) {
        const btn = el('button', { className: 'download-btn' });
        btn.innerHTML = dlIcon;
        btn.appendChild(document.createTextNode(label));
        btn.addEventListener('click', () => downloadCanvas(cvs, fname));
        return btn;
      }

      downloads.append(
        dlBtn('Modified A', canvasA, 'modified-a.png'),
        dlBtn('Modified B', canvasB, 'modified-b.png'),
        dlBtn('Amplitude', specCanvas1, 'shared-amplitude.png'),
        dlBtn('Phase A', phaseA, 'phase-a.png'),
        dlBtn('Phase B', phaseB, 'phase-b.png'),
      );

      reveal.append(revealText, revealSub, phasePair, takeaway, downloads);

      function doReveal() {
        choice1.classList.add('revealed');
        choice2.classList.add('revealed');
        choice1.classList.remove('choice');
        choice2.classList.remove('choice');
        question.textContent = "They're identical.";
        question.classList.add('answered');
        reveal.classList.remove('hidden');
        reveal.classList.add('fade-in');
      }

      choice1.addEventListener('click', doReveal);
      choice2.addEventListener('click', doReveal);

      element.append(step1, step2, reveal);
    },
    clear() {
      element.classList.add('hidden');
      element.innerHTML = '';
    },
  };
}
