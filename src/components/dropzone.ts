import { el } from '../utils/dom.ts';

export interface Dropzone {
  element: HTMLElement;
  reset: () => void;
}

export function createDropzone(
  label: string,
  onFile: (file: File) => void
): Dropzone {
  const input = el('input', { type: 'file', className: 'dropzone-input' });
  input.accept = 'image/*';

  const icon = el('div', { className: 'dropzone-icon' });
  icon.innerHTML = `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`;

  const labelEl = el('span', { className: 'dropzone-label' }, label);
  const hint = el('span', { className: 'dropzone-hint' }, 'Drop image or click to browse');
  const preview = el('img', { className: 'dropzone-preview' });
  const fileName = el('span', { className: 'dropzone-filename' });
  const removeBtn = el('button', { className: 'dropzone-remove' }, '×');

  const uploadState = el('div', { className: 'dropzone-upload-state' }, icon, hint);
  const previewState = el(
    'div',
    { className: 'dropzone-preview-state hidden' },
    preview,
    fileName,
    removeBtn
  );

  const zone = el(
    'div',
    { className: 'dropzone' },
    labelEl,
    uploadState,
    previewState,
    input
  );

  function handleFile(file: File) {
    if (!file.type.startsWith('image/')) return;

    const url = URL.createObjectURL(file);
    preview.src = url;
    fileName.textContent = file.name;
    uploadState.classList.add('hidden');
    previewState.classList.remove('hidden');
    zone.classList.add('has-image');
    onFile(file);
  }

  function reset() {
    if (preview.src) URL.revokeObjectURL(preview.src);
    preview.src = '';
    fileName.textContent = '';
    uploadState.classList.remove('hidden');
    previewState.classList.add('hidden');
    zone.classList.remove('has-image');
    input.value = '';
  }

  input.addEventListener('change', () => {
    if (input.files?.[0]) handleFile(input.files[0]);
  });

  zone.addEventListener('click', (e) => {
    if (e.target === removeBtn) return;
    if (!zone.classList.contains('has-image')) {
      input.click();
    }
  });

  removeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    reset();
  });

  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('drag-over');
  });

  zone.addEventListener('dragleave', () => {
    zone.classList.remove('drag-over');
  });

  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    if (e.dataTransfer?.files[0]) handleFile(e.dataTransfer.files[0]);
  });

  return { element: zone, reset };
}
