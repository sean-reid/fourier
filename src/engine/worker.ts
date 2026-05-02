import { runAlgorithm } from './algorithm.ts';
import type { WorkerRequest, WorkerResponse } from '../types/messages.ts';

declare const self: DedicatedWorkerGlobalScope;

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  if (e.data.type !== 'run') return;

  try {
    const result = runAlgorithm({
      imageA: e.data.imageA,
      imageB: e.data.imageB,
      size: e.data.size,
      iterations: e.data.iterations,
      onProgress: (iteration, total) => {
        self.postMessage({
          type: 'progress',
          iteration,
          total,
        } satisfies WorkerResponse);
      },
    });

    const msg: WorkerResponse = { type: 'complete', result };
    const transfers: Transferable[] = [
      result.modifiedA.buffer,
      result.modifiedB.buffer,
      result.amplitudeA.buffer,
      result.amplitudeB.buffer,
      result.phaseA.buffer,
      result.phaseB.buffer,
    ];
    self.postMessage(msg, transfers);
  } catch (err) {
    self.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : String(err),
    } satisfies WorkerResponse);
  }
};
