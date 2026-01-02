import type { 
  Sprite, 
  Animation, 
  AnimationFrame, 
  OriginPoint, 
  PropertySchema, 
  PropertyValue,
  ManualRegion
} from '../types';

interface ImportedSprite {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ImportedFrame {
  sprite: string | null;
  region: ManualRegion | null;
  origin: OriginPoint;
  duration: number;
  propertyValues?: Record<string, PropertyValue>;
}

interface ImportedAnimation {
  name: string;
  fps?: number;
  defaultOrigin?: OriginPoint;
  defaultDuration?: number;
  propertySchema?: PropertySchema[];
  frames: ImportedFrame[];
}

interface ImportedData {
  image?: string;
  sprites?: ImportedSprite[];
  animations?: ImportedAnimation[];
}

let importIdCounter = 0;
function generateImportId(prefix: string): string {
  return `${prefix}_imp_${++importIdCounter}`;
}

/**
 * Parse and validate imported JSON data
 */
export function parseImportedJson(jsonString: string): ImportedData | null {
  try {
    const data = JSON.parse(jsonString);
    return data as ImportedData;
  } catch {
    return null;
  }
}

/**
 * Convert imported sprites to internal Sprite format
 */
export function convertImportedSprites(importedSprites: ImportedSprite[]): Sprite[] {
  return importedSprites.map((s) => ({
    id: generateImportId('sprite'),
    name: s.name,
    x: s.x,
    y: s.y,
    width: s.width,
    height: s.height,
  }));
}

/**
 * Convert imported animations to internal Animation format
 */
export function convertImportedAnimations(
  importedAnimations: ImportedAnimation[],
  sprites: Sprite[]
): Animation[] {
  return importedAnimations.map((anim) => {
    const animId = generateImportId('anim');
    
    // Convert property schema, generating new IDs
    const schemaIdMap = new Map<string, string>();
    const propertySchema: PropertySchema[] = (anim.propertySchema || []).map((ps) => {
      const newId = generateImportId('prop');
      schemaIdMap.set(ps.id, newId);
      return {
        ...ps,
        id: newId,
      };
    });

    // Convert frames
    const frames: AnimationFrame[] = anim.frames.map((frame) => {
      // Find sprite by name
      let spriteId: string | null = null;
      if (frame.sprite) {
        const matchingSprite = sprites.find((s) => s.name === frame.sprite);
        spriteId = matchingSprite?.id || null;
      }

      // Remap property values to new schema IDs
      const propertyValues: Record<string, PropertyValue> = {};
      if (frame.propertyValues) {
        Object.entries(frame.propertyValues).forEach(([oldId, value]) => {
          const newId = schemaIdMap.get(oldId) || oldId;
          propertyValues[newId] = value;
        });
      }

      return {
        id: generateImportId('frame'),
        spriteId,
        manualRegion: frame.region || null,
        origin: frame.origin || { preset: 'center', custom: null },
        duration: frame.duration || 1,
        properties: [], // Legacy field
        propertyValues,
      };
    });

    return {
      id: animId,
      name: anim.name,
      fps: anim.fps || 12,
      defaultOrigin: anim.defaultOrigin || { preset: 'center', custom: null },
      defaultDuration: anim.defaultDuration || 1,
      propertySchema,
      frames,
    };
  });
}

/**
 * Read a JSON file and return its contents
 */
export function readJsonFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as text'));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

