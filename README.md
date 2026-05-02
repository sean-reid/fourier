# Fourier Phase

Interactive demo showing that phase, not amplitude, carries the visual structure in images.

Upload two images. The app modifies both to share the exact same Fourier amplitude spectrum, then challenges you to tell their spectra apart. You can't -- because they're identical. The images remain recognizable thanks to their distinct phase information.

**[Try it live](https://sean-reid.github.io/fourier/)**

## How it works

The app uses an iterative Gerchberg-Saxton-style algorithm:

1. Compute the 2D FFT of both images
2. Average their amplitude spectra, keeping each image's phase
3. Inverse FFT back to spatial domain, blend with originals for stability
4. Repeat for 200 iterations until the amplitudes converge

All computation runs client-side in a Web Worker using [fft.js](https://github.com/indutny/fft.js/).

## Development

```
npm install
npm run dev
```

## Stack

Vite, TypeScript, fft.js. No frameworks, no backend.
