import type { Sprite, SpriteExport, Animation, AnimationExport } from '../types';
import { setPreference, getPreference } from './preferences';

// Type declarations for File System Access API
declare global {
  interface Window {
    showSaveFilePicker?: (options?: {
      suggestedName?: string;
      types?: Array<{
        description: string;
        accept: Record<string, string[]>;
      }>;
    }) => Promise<FileSystemFileHandle>;
  }
}

interface FileSystemFileHandle {
  name: string;
  createWritable: () => Promise<FileSystemWritableFileStream>;
}

interface FileSystemWritableFileStream {
  write: (data: Blob) => Promise<void>;
  close: () => Promise<void>;
}

/**
 * Export sprites to JSON format
 */
export function exportToJson(imageName: string, sprites: Sprite[]): SpriteExport {
  return {
    image: imageName,
    sprites: sprites.map((sprite) => ({
      name: sprite.name,
      x: sprite.x,
      y: sprite.y,
      width: sprite.width,
      height: sprite.height,
    })),
  };
}

/**
 * Export animations to JSON format
 */
export function exportAnimationsToJson(animations: Animation[], sprites: Sprite[]): AnimationExport {
  return {
    animations: animations.map((anim) => ({
      name: anim.name,
      fps: anim.fps,
      defaultOrigin: anim.defaultOrigin,
      defaultDuration: anim.defaultDuration,
      propertySchema: anim.propertySchema || [],
      ...(anim.metadata && Object.keys(anim.metadata).length > 0 ? { metadata: anim.metadata } : {}),
      frames: anim.frames.map((frame) => {
        // Find sprite name if using sprite reference
        let spriteName: string | null = null;
        if (frame.spriteId) {
          const sprite = sprites.find(s => s.id === frame.spriteId);
          spriteName = sprite?.name || null;
        }
        
        return {
          sprite: spriteName,
          region: frame.manualRegion,
          origin: frame.origin,
          duration: frame.duration,
          propertyValues: frame.propertyValues || {},
          ...(frame.metadata && Object.keys(frame.metadata).length > 0 ? { metadata: frame.metadata } : {}),
        };
      }),
    })),
  };
}

interface FullExport extends SpriteExport {
  animations?: AnimationExport['animations'];
}

/**
 * Export sprites and animations together
 */
export function exportFullJson(
  imageName: string, 
  sprites: Sprite[], 
  animations: Animation[]
): FullExport {
  const spriteExport = exportToJson(imageName, sprites);
  const animExport = exportAnimationsToJson(animations, sprites);
  
  return {
    ...spriteExport,
    animations: animExport.animations,
  };
}

/**
 * Save JSON file with "Save As" dialog using File System Access API
 * Falls back to download if the API is not supported
 * Uses last export path as suggestion if available
 */
export async function downloadJson(data: SpriteExport | FullExport, filename: string): Promise<void> {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });

  // Use last export path as suggestion, or provided filename
  const lastPath = getPreference('lastJsonExportPath');
  const suggestedName = lastPath || filename;

  // Try to use File System Access API for "Save As" dialog
  if (window.showSaveFilePicker) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName,
        types: [
          {
            description: 'JSON File',
            accept: { 'application/json': ['.json'] },
          },
        ],
      });
      
      // Save the filename for next time
      setPreference('lastJsonExportPath', handle.name);
      
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return;
    } catch (err) {
      // User cancelled or API failed, fall through to legacy download
      if ((err as Error).name === 'AbortError') {
        return; // User cancelled, don't fall back
      }
    }
  }

  // Fallback: legacy download behavior
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  // Save filename for next time
  setPreference('lastJsonExportPath', filename);
}

