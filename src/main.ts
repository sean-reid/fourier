import './style.css';
import { el } from './utils/dom.ts';
import { createDropzone } from './components/dropzone.ts';
import { createProgress } from './components/progress.ts';
import { createGameView } from './components/results-grid.ts';
import { loadImageAsGrayscale } from './engine/image-utils.ts';
import type { WorkerRequest, WorkerResponse } from './types/messages.ts';

const ITERATIONS = 200;

const app = document.getElementById('app')!;

const header = el('header', { className: 'app-header' });
header.append(
  el('h1', { className: 'app-title' }, 'Fourier Phase'),
  el('p', { className: 'app-subtitle' }, 'Drop two images to find out what really makes them look different.')
);

const dropzoneRow = el('div', { className: 'dropzone-row' });
let fileA: File | null = null;
let fileB: File | null = null;
let running = false;

const dzA = createDropzone('Image A', (f) => { fileA = f; tryRun(); });
const dzB = createDropzone('Image B', (f) => { fileB = f; tryRun(); });
dropzoneRow.append(dzA.element, dzB.element);

const resetBtn = el('button', { className: 'reset-btn hidden' }, 'Try again');
const actionBar = el('div', { className: 'action-bar' }, resetBtn);

const progress = createProgress();
const game = createGameView();

app.append(header, dropzoneRow, actionBar, progress.element, game.element);

function nearestPow2(v: number): number {
  let p = 1;
  while (p * 2 <= v) p *= 2;
  return Math.min(p, 512);
}

let origA: Float64Array | null = null;
let origB: Float64Array | null = null;

async function tryRun() {
  if (!fileA || !fileB || running) return;
  running = true;

  progress.reset();
  progress.show();
  game.clear();

  try {
    const imgA = new Image();
    const imgB = new Image();
    const [urlA, urlB] = [URL.createObjectURL(fileA), URL.createObjectURL(fileB)];

    await Promise.all([
      new Promise<void>((res, rej) => { imgA.onload = () => res(); imgA.onerror = rej; imgA.src = urlA; }),
      new Promise<void>((res, rej) => { imgB.onload = () => res(); imgB.onerror = rej; imgB.src = urlB; }),
    ]);

    const size = nearestPow2(Math.min(imgA.naturalWidth, imgA.naturalHeight, imgB.naturalWidth, imgB.naturalHeight));
    URL.revokeObjectURL(urlA);
    URL.revokeObjectURL(urlB);

    [origA, origB] = await Promise.all([
      loadImageAsGrayscale(fileA, size),
      loadImageAsGrayscale(fileB, size),
    ]);

    const worker = new Worker(
      new URL('./engine/worker.ts', import.meta.url),
      { type: 'module' }
    );

    const copyA = new Float64Array(origA);
    const copyB = new Float64Array(origB);

    worker.postMessage(
      { type: 'run', imageA: copyA, imageB: copyB, size, iterations: ITERATIONS } satisfies WorkerRequest,
      [copyA.buffer, copyB.buffer] as Transferable[]
    );

    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      switch (e.data.type) {
        case 'progress':
          progress.update(e.data.iteration, e.data.total);
          break;
        case 'complete':
          progress.update(ITERATIONS, ITERATIONS);
          setTimeout(() => progress.hide(), 400);
          game.start(origA!, origB!, e.data.result, size);
          resetBtn.classList.remove('hidden');
          running = false;
          worker.terminate();
          break;
        case 'error':
          progress.hide();
          running = false;
          console.error(e.data.message);
          worker.terminate();
          break;
      }
    };
  } catch (err) {
    progress.hide();
    running = false;
    console.error(err);
  }
}

resetBtn.addEventListener('click', () => {
  fileA = null;
  fileB = null;
  origA = null;
  origB = null;
  running = false;
  dzA.reset();
  dzB.reset();
  progress.hide();
  progress.reset();
  game.clear();
  resetBtn.classList.add('hidden');
});
