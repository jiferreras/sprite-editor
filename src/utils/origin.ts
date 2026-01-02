import type { OriginPoint, OriginPreset } from '../types';

/**
 * Calculate the origin coordinates (0-1 range) from an OriginPoint
 */
export function getOriginCoordinates(origin: OriginPoint): { x: number; y: number } {
  if (origin.custom) {
    return origin.custom;
  }
  
  const presetMap: Record<OriginPreset, { x: number; y: number }> = {
    'top-left': { x: 0, y: 0 },
    'top': { x: 0.5, y: 0 },
    'top-right': { x: 1, y: 0 },
    'center-left': { x: 0, y: 0.5 },
    'center': { x: 0.5, y: 0.5 },
    'center-right': { x: 1, y: 0.5 },
    'bottom-left': { x: 0, y: 1 },
    'bottom': { x: 0.5, y: 1 },
    'bottom-right': { x: 1, y: 1 },
  };
  
  return origin.preset ? presetMap[origin.preset] : { x: 0.5, y: 0.5 };
}

