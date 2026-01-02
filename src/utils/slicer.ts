import type { Sprite, GridSettings, ContourSettings } from '../types';

let spriteIdCounter = 0;

function generateSpriteId(): string {
  return `sprite_${spriteIdCounter++}`;
}

export function resetSpriteCounter(): void {
  spriteIdCounter = 0;
}

/**
 * Grid-based slicing: divides the image into uniform cells
 */
export function sliceByGrid(
  imageWidth: number,
  imageHeight: number,
  settings: GridSettings
): Sprite[] {
  const sprites: Sprite[] = [];
  const { cellWidth, cellHeight, offsetX, offsetY } = settings;

  if (cellWidth <= 0 || cellHeight <= 0) {
    return sprites;
  }

  let index = 0;
  for (let y = offsetY; y + cellHeight <= imageHeight; y += cellHeight) {
    for (let x = offsetX; x + cellWidth <= imageWidth; x += cellWidth) {
      sprites.push({
        id: generateSpriteId(),
        name: `sprite_${index}`,
        x,
        y,
        width: cellWidth,
        height: cellHeight,
      });
      index++;
    }
  }

  return sprites;
}

/**
 * Contour-based slicing: detects sprites by finding connected non-transparent regions
 */
export function sliceByContour(
  imageData: ImageData,
  settings: ContourSettings
): Sprite[] {
  const { width, height, data } = imageData;
  const { tolerance, backgroundColor } = settings;

  // Create a visited array
  const visited = new Uint8Array(width * height);

  // Parse background color if provided
  let bgR = 0, bgG = 0, bgB = 0;
  let useColorKey = false;

  if (backgroundColor) {
    const match = backgroundColor.match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    if (match) {
      bgR = parseInt(match[1], 16);
      bgG = parseInt(match[2], 16);
      bgB = parseInt(match[3], 16);
      useColorKey = true;
    }
  }

  // Check if a pixel is considered "background"
  function isBackground(idx: number): boolean {
    const pixelIdx = idx * 4;
    const r = data[pixelIdx];
    const g = data[pixelIdx + 1];
    const b = data[pixelIdx + 2];
    const a = data[pixelIdx + 3];

    if (useColorKey) {
      // Color key mode: check if pixel matches background color within tolerance
      const dr = Math.abs(r - bgR);
      const dg = Math.abs(g - bgG);
      const db = Math.abs(b - bgB);
      return dr <= tolerance && dg <= tolerance && db <= tolerance;
    } else {
      // Alpha mode: transparent pixels are background
      return a <= tolerance;
    }
  }

  // Flood fill to find connected region bounds
  function floodFill(startX: number, startY: number): { minX: number; minY: number; maxX: number; maxY: number } | null {
    const stack: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
    let minX = startX, maxX = startX, minY = startY, maxY = startY;
    let foundPixels = false;

    while (stack.length > 0) {
      const { x, y } = stack.pop()!;
      const idx = y * width + x;

      if (x < 0 || x >= width || y < 0 || y >= height) continue;
      if (visited[idx]) continue;
      if (isBackground(idx)) continue;

      visited[idx] = 1;
      foundPixels = true;

      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);

      // Add neighbors (4-connectivity)
      stack.push({ x: x - 1, y });
      stack.push({ x: x + 1, y });
      stack.push({ x, y: y - 1 });
      stack.push({ x, y: y + 1 });
    }

    return foundPixels ? { minX, minY, maxX, maxY } : null;
  }

  const sprites: Sprite[] = [];
  let index = 0;

  // Scan the image for unvisited non-background pixels
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (visited[idx]) continue;
      if (isBackground(idx)) {
        visited[idx] = 1;
        continue;
      }

      // Found a new sprite region
      const bounds = floodFill(x, y);
      if (bounds) {
        sprites.push({
          id: generateSpriteId(),
          name: `sprite_${index}`,
          x: bounds.minX,
          y: bounds.minY,
          width: bounds.maxX - bounds.minX + 1,
          height: bounds.maxY - bounds.minY + 1,
        });
        index++;
      }
    }
  }

  return sprites;
}

/**
 * Load image and get its ImageData
 */
export function getImageData(image: HTMLImageElement): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  return ctx.getImageData(0, 0, image.width, image.height);
}

/**
 * Load an image from a data URL
 */
export function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}

