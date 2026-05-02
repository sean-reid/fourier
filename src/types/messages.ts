export type WorkerRequest = {
  type: 'run';
  imageA: Float64Array;
  imageB: Float64Array;
  size: number;
  iterations: number;
};

export type WorkerResponse =
  | { type: 'progress'; iteration: number; total: number }
  | {
      type: 'complete';
      result: AlgorithmResult;
    }
  | { type: 'error'; message: string };

export type AlgorithmResult = {
  modifiedA: Float64Array;
  modifiedB: Float64Array;
  amplitudeA: Float64Array;
  amplitudeB: Float64Array;
  phaseA: Float64Array;
  phaseB: Float64Array;
};
