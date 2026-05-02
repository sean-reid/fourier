import './style.css';
import { el } from './utils/dom.ts';
import { createDropzone } from './components/dropzone.ts';
import { createProgress } from './components/progress.ts';
import { createResultsGrid } from './components/results-grid.ts';
import { loadImageAsGrayscale } from './engine/image-utils.ts';
import type { WorkerRequest, WorkerResponse } from './types/messages.ts';

const app = document.getElementById('app')!;

const header = el('header', { className: 'app-header' });
const title = el('h1', { className: 'app-title' }, 'Fourier Phase');
const subtitle = el(
  'p',
  { className: 'app-subtitle' },
  'Demonstrating that phase, not amplitude, carries structural information in images'
);
header.append(title, subtitle);

const dropzoneRow = el('div', { className: 'dropzone-row' });

let fileA: File | null = null;
let fileB: File | null = null;

const dzA = createDropzone('Image A', (f) => {
  fileA = f;
  updateRunButton();
});
const dzB = createDropzone('Image B', (f) => {
  fileB = f;
  updateRunButton();
});
dropzoneRow.append(dzA.element, dzB.element);

const controls = el('div', { className: 'controls' });

const sizeSelect = el('select', { className: 'control-select' });
for (const s of [128, 256, 512]) {
  const opt = el('option', { value: String(s) }, `${s} x ${s}`);
  if (s === 256) opt.selected = true;
  sizeSelect.appendChild(opt);
}
const sizeGroup = el(
  'div',
  { className: 'control-group' },
  el('label', { className: 'control-label' }, 'Resolution'),
  sizeSelect
);

const iterInput = el('input', {
  type: 'number',
  className: 'control-input',
  value: '200',
});
iterInput.min = '10';
iterInput.max = '1000';
iterInput.step = '10';
const iterGroup = el(
  'div',
  { className: 'control-group' },
  el('label', { className: 'control-label' }, 'Iterations'),
  iterInput
);

const runBtn = el('button', { className: 'run-btn', disabled: 'true' }, 'Run');
const resetBtn = el('button', { className: 'reset-btn hidden' }, 'Reset');

controls.append(sizeGroup, iterGroup, runBtn, resetBtn);

const progress = createProgress();
const results = createResultsGrid();

app.append(
  header,
  el('main', { className: 'app-main' }, dropzoneRow, controls, progress.element, results.element)
);

function updateRunButton() {
  if (fileA && fileB) {
    runBtn.removeAttribute('disabled');
  } else {
    runBtn.setAttribute('disabled', 'true');
  }
}

let origA: Float64Array | null = null;
let origB: Float64Array | null = null;

runBtn.addEventListener('click', async () => {
  if (!fileA || !fileB) return;

  const size = parseInt(sizeSelect.value);
  const iterations = parseInt(iterInput.value) || 200;

  runBtn.setAttribute('disabled', 'true');
  runBtn.textContent = 'Processing...';
  progress.reset();
  progress.show();
  results.clear();

  try {
    [origA, origB] = await Promise.all([
      loadImageAsGrayscale(fileA, size),
      loadImageAsGrayscale(fileB, size),
    ]);

    const worker = new Worker(
      new URL('./engine/worker.ts', import.meta.url),
      { type: 'module' }
    );

    const imageACopy = new Float64Array(origA);
    const imageBCopy = new Float64Array(origB);

    const msg: WorkerRequest = {
      type: 'run',
      imageA: imageACopy,
      imageB: imageBCopy,
      size,
      iterations,
    };

    worker.postMessage(msg, [
      imageACopy.buffer,
      imageBCopy.buffer,
    ] as Transferable[]);

    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      switch (e.data.type) {
        case 'progress':
          progress.update(e.data.iteration, e.data.total);
          break;

        case 'complete':
          progress.update(iterations, iterations);
          results.setResults(origA!, origB!, e.data.result, size);
          runBtn.textContent = 'Run';
          resetBtn.classList.remove('hidden');
          worker.terminate();
          break;

        case 'error':
          runBtn.textContent = 'Run';
          runBtn.removeAttribute('disabled');
          progress.hide();
          console.error(e.data.message);
          worker.terminate();
          break;
      }
    };
  } catch (err) {
    runBtn.textContent = 'Run';
    runBtn.removeAttribute('disabled');
    progress.hide();
    console.error(err);
  }
});

resetBtn.addEventListener('click', () => {
  fileA = null;
  fileB = null;
  origA = null;
  origB = null;
  dzA.reset();
  dzB.reset();
  progress.hide();
  progress.reset();
  results.clear();
  runBtn.textContent = 'Run';
  runBtn.setAttribute('disabled', 'true');
  resetBtn.classList.add('hidden');
});
