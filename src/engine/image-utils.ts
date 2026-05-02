export function imageToGrayscale(imageData: ImageData): Float64Array {
  const { data, width, height } = imageData;
  const gray = new Float64Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;
  }
  return gray;
}

export function nearestPowerOf2(value: number): number {
  let p = 1;
  while (p * 2 <= value) p *= 2;
  return Math.min(p, 512);
}

export function loadImageAsGrayscale(
  file: File,
  targetSize: number
): Promise<Float64Array> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = targetSize;
      canvas.height = targetSize;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, targetSize, targetSize);
      const imageData = ctx.getImageData(0, 0, targetSize, targetSize);
      URL.revokeObjectURL(url);
      resolve(imageToGrayscale(imageData));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };
    img.src = url;
  });
}

export function grayscaleToImageData(
  gray: Float64Array,
  size: number
): ImageData {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const v = Math.round(Math.max(0, Math.min(255, gray[i])));
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  return new ImageData(data, size, size);
}

export function normalizedToImageData(
  values: Float64Array,
  size: number,
  colormap: 'gray' | 'viridis' | 'twilight' = 'gray'
): ImageData {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < values.length; i++) {
    if (values[i] < min) min = values[i];
    if (values[i] > max) max = values[i];
  }
  const range = max - min || 1;

  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const t = (values[i] - min) / range;
    const [r, g, b] = applyColormap(t, colormap);
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  return new ImageData(data, size, size);
}

function applyColormap(
  t: number,
  map: 'gray' | 'viridis' | 'twilight'
): [number, number, number] {
  t = Math.max(0, Math.min(1, t));

  if (map === 'gray') {
    const v = Math.round(t * 255);
    return [v, v, v];
  }

  if (map === 'viridis') {
    return viridis(t);
  }

  return twilight(t);
}

function viridis(t: number): [number, number, number] {
  const r = Math.round(
    255 *
      Math.max(
        0,
        Math.min(1, 0.267 + t * (0.004 + t * (2.892 + t * (-7.546 + t * 5.385))))
      )
  );
  const g = Math.round(
    255 * Math.max(0, Math.min(1, 0.004 + t * (1.42 + t * (-0.764 + t * 0.337))))
  );
  const b = Math.round(
    255 *
      Math.max(
        0,
        Math.min(1, 0.329 + t * (1.442 + t * (-4.894 + t * (6.228 + t * -3.1))))
      )
  );
  return [r, g, b];
}

function twilight(t: number): [number, number, number] {
  const angle = t * Math.PI * 2;
  const r = Math.round(255 * (0.5 + 0.5 * Math.sin(angle + 0.0)));
  const g = Math.round(255 * (0.5 + 0.5 * Math.sin(angle + 2.094)));
  const b = Math.round(255 * (0.5 + 0.5 * Math.sin(angle + 4.189)));
  return [r, g, b];
}
