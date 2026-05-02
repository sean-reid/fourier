declare module 'fft.js' {
  export default class FFT {
    constructor(size: number);
    size: number;
    createComplexArray(): number[];
    toComplexArray(input: number[] | Float64Array, storage?: number[]): number[];
    fromComplexArray(complex: number[], storage?: number[]): number[];
    completeSpectrum(spectrum: number[]): void;
    transform(output: number[], input: number[]): void;
    realTransform(output: number[], input: number[] | Float64Array): void;
    inverseTransform(output: number[], input: number[]): void;
  }
}
