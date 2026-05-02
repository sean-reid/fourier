import { FFT2D, extractAmplitudePhase, reconstructComplex, fftShift } from './fft2d.ts';
import type { AlgorithmResult } from '../types/messages.ts';

export interface AlgorithmParams {
  imageA: Float64Array;
  imageB: Float64Array;
  size: number;
  iterations: number;
  onProgress: (iteration: number, total: number) => void;
}

export function runAlgorithm(params: AlgorithmParams): AlgorithmResult {
  const { size, iterations, onProgress } = params;
  const n = size;
  const pixelCount = n * n;

  const fft = new FFT2D(n);

  let currentA = new Float64Array(params.imageA);
  let currentB = new Float64Array(params.imageB);
  const origA = params.imageA;
  const origB = params.imageB;

  const ampA = new Float64Array(pixelCount);
  const ampB = new Float64Array(pixelCount);
  const phaseA = new Float64Array(pixelCount);
  const phaseB = new Float64Array(pixelCount);
  const ampTarget = new Float64Array(pixelCount);
  const complexBuf = new Float64Array(pixelCount * 2);

  for (let iter = 0; iter < iterations; iter++) {
    const blend = 0.8 * Math.exp(-4 * iter / iterations);

    const specA = fft.forward(currentA);
    const specB = fft.forward(currentB);

    extractAmplitudePhase(specA, ampA, phaseA);
    extractAmplitudePhase(specB, ampB, phaseB);

    for (let i = 0; i < pixelCount; i++) {
      ampTarget[i] = (ampA[i] + ampB[i]) * 0.5;
    }

    reconstructComplex(ampTarget, phaseA, complexBuf);
    const rawA = fft.inverse(complexBuf);

    reconstructComplex(ampTarget, phaseB, complexBuf);
    const rawB = fft.inverse(complexBuf);

    for (let i = 0; i < pixelCount; i++) {
      currentA[i] = Math.max(
        0,
        Math.min(255, blend * origA[i] + (1 - blend) * rawA[i])
      );
      currentB[i] = Math.max(
        0,
        Math.min(255, blend * origB[i] + (1 - blend) * rawB[i])
      );
    }

    if (iter % 5 === 0) {
      onProgress(iter, iterations);
    }
  }

  const finalSpecA = fft.forward(currentA);
  const finalSpecB = fft.forward(currentB);

  const finalAmpA = new Float64Array(pixelCount);
  const finalAmpB = new Float64Array(pixelCount);
  const finalPhaseA = new Float64Array(pixelCount);
  const finalPhaseB = new Float64Array(pixelCount);

  extractAmplitudePhase(finalSpecA, finalAmpA, finalPhaseA);
  extractAmplitudePhase(finalSpecB, finalAmpB, finalPhaseB);

  const logAmpA = new Float64Array(pixelCount);
  const logAmpB = new Float64Array(pixelCount);
  for (let i = 0; i < pixelCount; i++) {
    logAmpA[i] = Math.log1p(finalAmpA[i]);
    logAmpB[i] = Math.log1p(finalAmpB[i]);
  }

  onProgress(iterations, iterations);

  return {
    modifiedA: currentA,
    modifiedB: currentB,
    amplitudeA: fftShift(logAmpA, n),
    amplitudeB: fftShift(logAmpB, n),
    phaseA: fftShift(finalPhaseA, n),
    phaseB: fftShift(finalPhaseB, n),
  };
}
