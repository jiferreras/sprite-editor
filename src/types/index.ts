export interface Sprite {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SpriteSheet {
  name: string;
  imageData: string; // base64 data URL
  width: number;
  height: number;
}

export type SlicingMode = 'grid' | 'contour';

export interface GridSettings {
  cellWidth: number;
  cellHeight: number;
  offsetX: number;
  offsetY: number;
}

export interface ContourSettings {
  tolerance: number;
  backgroundColor: string | null; // null = use alpha, string = specific color key
}

export interface SpriteExport {
  image: string;
  sprites: Array<{
    name: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }>;
}

export type Tab = 'sprites' | 'animations';

// Animation Types

export type OriginPreset = 
  | 'top-left' | 'top' | 'top-right'
  | 'center-left' | 'center' | 'center-right'
  | 'bottom-left' | 'bottom' | 'bottom-right';

export interface OriginPoint {
  preset: OriginPreset | null;
  custom: { x: number; y: number } | null; // 0-1 range
}

export type PropertyType = 
  | 'pixel-point' 
  | 'percent-point' 
  | 'box' 
  | 'circle' 
  | 'integer' 
  | 'float' 
  | 'string'
  | 'boolean';

export interface PixelPointValue {
  x: number;
  y: number;
  enabled?: boolean; // Default true if undefined
}

export interface PercentPointValue {
  x: number; // 0-1
  y: number; // 0-1
  enabled?: boolean; // Default true if undefined
}

export interface BoxValue {
  x: number;
  y: number;
  width: number;
  height: number;
  enabled?: boolean; // Default true if undefined
}

export interface CircleValue {
  x: number;
  y: number;
  radius: number;
  enabled?: boolean; // Default true if undefined
}

export type PropertyValue = 
  | PixelPointValue 
  | PercentPointValue 
  | BoxValue 
  | CircleValue 
  | number 
  | string
  | boolean;

// Property schema defines property structure at animation level
export interface PropertySchema {
  id: string;
  name: string;
  type: PropertyType;
  defaultValue: PropertyValue;
  color?: string; // For box/circle types
}

// Legacy FrameProperty kept for backwards compatibility
export interface FrameProperty {
  id: string;
  name: string;
  type: PropertyType;
  value: PropertyValue;
  color?: string; // For box/circle types
}

export interface ManualRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AnimationFrame {
  id: string;
  spriteId: string | null;
  manualRegion: ManualRegion | null;
  origin: OriginPoint;
  duration: number;
  properties?: FrameProperty[];  // Legacy, kept for backwards compatibility (optional)
  propertyValues: Record<string, PropertyValue>; // keyed by schema property id
  metadata?: Record<string, unknown>; // Custom JSON metadata
}

export interface Animation {
  id: string;
  name: string;
  fps: number;
  defaultOrigin: OriginPoint;
  defaultDuration: number;
  propertySchema: PropertySchema[];
  frames: AnimationFrame[];
  metadata?: Record<string, unknown>; // Custom JSON metadata
}

export interface AnimationExport {
  animations: Array<{
    name: string;
    fps: number;
    defaultOrigin: OriginPoint;
    defaultDuration: number;
    propertySchema: PropertySchema[];
    metadata?: Record<string, unknown>;
    frames: Array<{
      sprite: string | null;
      region: ManualRegion | null;
      origin: OriginPoint;
      duration: number;
      propertyValues: Record<string, PropertyValue>;
      metadata?: Record<string, unknown>;
    }>;
  }>;
}

// Project Types

export interface ProjectSettings {
  defaultGridWidth: number;
  defaultGridHeight: number;
  expandedFolders: string[]; // paths of expanded folders
}

export interface SheetEntry {
  image: string;  // relative path from project root
  data: string;   // relative path to json
}

export interface ProjectManifest {
  version: number;
  name: string;
  settings: ProjectSettings;
  sheets: SheetEntry[];
}

export interface ImageFileNode {
  type: 'file';
  name: string;         // filename only
  path: string;         // full relative path
  isAttached: boolean;
}

export interface FolderNode {
  type: 'folder';
  name: string;
  path: string;
  children: (FolderNode | ImageFileNode)[];
}

export type FileTreeNode = FolderNode | ImageFileNode;

// Sheet data structure (what's stored in each .json file)
export interface SheetData {
  image: string;
  sprites: Array<{
    name: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }>;
  animations?: AnimationExport['animations'];
}

