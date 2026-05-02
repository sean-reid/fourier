import FFT from 'fft.js';

export class FFT2D {
  private n: number;
  private fft: FFT;
  private rowIn: number[];
  private rowOut: number[];
  private colIn: number[];
  private colOut: number[];

  constructor(n: number) {
    this.n = n;
    this.fft = new FFT(n);
    this.rowIn = this.fft.createComplexArray();
    this.rowOut = this.fft.createComplexArray();
    this.colIn = this.fft.createComplexArray();
    this.colOut = this.fft.createComplexArray();
  }

  forward(real: Float64Array): Float64Array {
    const n = this.n;
    const intermediate = new Float64Array(n * n * 2);
    const output = new Float64Array(n * n * 2);

    for (let row = 0; row < n; row++) {
      for (let j = 0; j < n; j++) {
        this.rowIn[j * 2] = real[row * n + j];
        this.rowIn[j * 2 + 1] = 0;
      }
      this.fft.transform(this.rowOut, this.rowIn);
      for (let j = 0; j < n; j++) {
        intermediate[(row * n + j) * 2] = this.rowOut[j * 2];
        intermediate[(row * n + j) * 2 + 1] = this.rowOut[j * 2 + 1];
      }
    }

    for (let col = 0; col < n; col++) {
      for (let i = 0; i < n; i++) {
        this.colIn[i * 2] = intermediate[(i * n + col) * 2];
        this.colIn[i * 2 + 1] = intermediate[(i * n + col) * 2 + 1];
      }
      this.fft.transform(this.colOut, this.colIn);
      for (let i = 0; i < n; i++) {
        output[(i * n + col) * 2] = this.colOut[i * 2];
        output[(i * n + col) * 2 + 1] = this.colOut[i * 2 + 1];
      }
    }

    return output;
  }

  inverse(complex: Float64Array): Float64Array {
    const n = this.n;
    const intermediate = new Float64Array(n * n * 2);
    const result = new Float64Array(n * n);
    const scale = 1 / (n * n);

    for (let row = 0; row < n; row++) {
      for (let j = 0; j < n; j++) {
        this.rowIn[j * 2] = complex[(row * n + j) * 2];
        this.rowIn[j * 2 + 1] = complex[(row * n + j) * 2 + 1];
      }
      this.fft.inverseTransform(this.rowOut, this.rowIn);
      for (let j = 0; j < n; j++) {
        intermediate[(row * n + j) * 2] = this.rowOut[j * 2];
        intermediate[(row * n + j) * 2 + 1] = this.rowOut[j * 2 + 1];
      }
    }

    for (let col = 0; col < n; col++) {
      for (let i = 0; i < n; i++) {
        this.colIn[i * 2] = intermediate[(i * n + col) * 2];
        this.colIn[i * 2 + 1] = intermediate[(i * n + col) * 2 + 1];
      }
      this.fft.inverseTransform(this.colOut, this.colIn);
      for (let i = 0; i < n; i++) {
        result[i * n + col] = this.colOut[i * 2] * scale;
      }
    }

    return result;
  }
}

export function extractAmplitudePhase(
  complex: Float64Array,
  amplitude: Float64Array,
  phase: Float64Array
) {
  const len = amplitude.length;
  for (let i = 0; i < len; i++) {
    const re = complex[i * 2];
    const im = complex[i * 2 + 1];
    amplitude[i] = Math.sqrt(re * re + im * im);
    phase[i] = Math.atan2(im, re);
  }
}

export function reconstructComplex(
  amplitude: Float64Array,
  phase: Float64Array,
  output: Float64Array
) {
  const len = amplitude.length;
  for (let i = 0; i < len; i++) {
    output[i * 2] = amplitude[i] * Math.cos(phase[i]);
    output[i * 2 + 1] = amplitude[i] * Math.sin(phase[i]);
  }
}

export function fftShift(data: Float64Array, n: number): Float64Array {
  const shifted = new Float64Array(data.length);
  const half = n >> 1;
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      const srcIdx = row * n + col;
      const dstRow = (row + half) % n;
      const dstCol = (col + half) % n;
      const dstIdx = dstRow * n + dstCol;
      shifted[dstIdx] = data[srcIdx];
    }
  }
  return shifted;
}
