import { el } from '../utils/dom.ts';

export interface Progress {
  element: HTMLElement;
  update: (iteration: number, total: number) => void;
  show: () => void;
  hide: () => void;
  reset: () => void;
}

export function createProgress(): Progress {
  const fill = el('div', { className: 'progress-fill' });
  const bar = el('div', { className: 'progress-bar' }, fill);
  const label = el('span', { className: 'progress-label' });
  const element = el('div', { className: 'progress-container hidden' }, bar, label);

  return {
    element,
    update(iteration: number, total: number) {
      const pct = Math.min(100, (iteration / total) * 100);
      fill.style.width = `${pct}%`;
      label.textContent = iteration >= total
        ? 'Complete'
        : `Iteration ${iteration} / ${total}`;
    },
    show() {
      element.classList.remove('hidden');
    },
    hide() {
      element.classList.add('hidden');
    },
    reset() {
      fill.style.width = '0%';
      label.textContent = '';
    },
  };
}
