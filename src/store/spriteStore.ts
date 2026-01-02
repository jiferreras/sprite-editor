import { create } from 'zustand';
import type { 
  Sprite, 
  SpriteSheet, 
  SlicingMode, 
  GridSettings, 
  ContourSettings, 
  Tab,
  Animation,
  AnimationFrame,
  FrameProperty,
  OriginPoint,
  PropertySchema,
  PropertyValue,
  PropertyType,
  ProjectManifest,
  FolderNode
} from '../types';
import {
  openFolder,
  readManifest,
  writeManifest,
  scanImagesRecursive,
  getAttachedImagesFromManifest,
  readSheetData,
  writeSheetData,
  readImageAsDataUrl,
  getJsonPathForImage,
  addSheetToManifest,
  removeSheetFromManifest,
  deleteFile,
  updateExpandedFolders,
  createDefaultManifest,
} from '../utils/project';
import { exportFullJson } from '../utils/exporter';
import { convertImportedSprites, convertImportedAnimations } from '../utils/importer';

// Helper to generate unique IDs
let idCounter = 0;
export const generateId = (prefix: string = 'id') => `${prefix}_${Date.now()}_${idCounter++}`;

// Default origin point
const defaultOriginPoint: OriginPoint = { preset: 'center', custom: null };

// Get default value for a property type
export function getDefaultValueForType(type: PropertyType): PropertyValue {
  switch (type) {
    case 'pixel-point':
    case 'percent-point':
      return { x: 0, y: 0 };
    case 'box':
      return { x: 0, y: 0, width: 16, height: 16 };
    case 'circle':
      return { x: 0, y: 0, radius: 8 };
    case 'integer':
      return 0;
    case 'float':
      return 0.0;
    case 'string':
      return '';
    case 'boolean':
      return false;
  }
}

interface SpriteStore {
  // Current tab
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;

  // Sprite sheet
  spriteSheet: SpriteSheet | null;
  setSpriteSheet: (sheet: SpriteSheet | null) => void;

  // Sprites
  sprites: Sprite[];
  setSprites: (sprites: Sprite[]) => void;
  addSprite: (sprite: Sprite) => void;
  updateSprite: (id: string, updates: Partial<Sprite>) => void;
  removeSprite: (id: string) => void;
  clearSprites: () => void;

  // Selection
  selectedSpriteId: string | null;
  setSelectedSpriteId: (id: string | null) => void;

  // Slicing settings
  slicingMode: SlicingMode;
  setSlicingMode: (mode: SlicingMode) => void;

  gridSettings: GridSettings;
  setGridSettings: (settings: Partial<GridSettings>) => void;

  contourSettings: ContourSettings;
  setContourSettings: (settings: Partial<ContourSettings>) => void;

  // Canvas view
  zoom: number;
  setZoom: (zoom: number) => void;
  panOffset: { x: number; y: number };
  setPanOffset: (offset: { x: number; y: number }) => void;

  // Animations
  animations: Animation[];
  selectedAnimationId: string | null;
  selectedFrameIds: string[];
  
  // Animation actions
  addAnimation: (name?: string) => void;
  updateAnimation: (id: string, updates: Partial<Animation>) => void;
  removeAnimation: (id: string) => void;
  setSelectedAnimationId: (id: string | null) => void;
  importAnimations: (animations: Animation[]) => void;
  
  // Flag to auto-open add frames dialog for newly created animations
  shouldOpenAddFrames: boolean;
  setShouldOpenAddFrames: (value: boolean) => void;
  
  // Frame actions
  addFrame: (animationId: string, frame: Omit<AnimationFrame, 'id' | 'propertyValues'>) => void;
  updateFrame: (animationId: string, frameId: string, updates: Partial<AnimationFrame>) => void;
  updateFrames: (animationId: string, frameIds: string[], updates: Partial<AnimationFrame>) => void;
  removeFrame: (animationId: string, frameId: string) => void;
  duplicateFrame: (animationId: string, frameId: string) => void;
  duplicateFrames: (animationId: string, frameIds: string[]) => void;
  reorderFrames: (animationId: string, fromIndex: number, toIndex: number) => void;
  moveFrames: (animationId: string, frameIds: string[], direction: 'back' | 'forward') => void;
  setSelectedFrameIds: (ids: string[]) => void;
  toggleFrameSelection: (id: string, multiSelect: boolean) => void;
  selectFrameRange: (animationId: string, toId: string) => void;
  
  // Property Schema actions
  addSchemaProperty: (animationId: string, property: Omit<PropertySchema, 'id'>) => void;
  updateSchemaProperty: (animationId: string, propertyId: string, updates: Partial<PropertySchema>) => void;
  removeSchemaProperty: (animationId: string, propertyId: string) => void;
  copySchemaToAnimations: (sourceAnimationId: string, targetAnimationIds: string[]) => void;
  
  // Frame property value actions
  updateFramePropertyValue: (animationId: string, frameId: string, propertyId: string, value: PropertyValue) => void;
  updateFramesPropertyValue: (animationId: string, frameIds: string[], propertyId: string, value: PropertyValue) => void;
  setFramesPropertyValues: (animationId: string, frameIds: string[], propertyValues: Record<string, PropertyValue>) => void;
  
  // Metadata actions
  updateFrameMetadata: (animationId: string, frameId: string, metadata: Record<string, unknown>) => void;
  updateAnimationMetadata: (animationId: string, metadata: Record<string, unknown>) => void;

  // Legacy Property actions (kept for backwards compatibility)
  addProperty: (animationId: string, frameId: string, property: Omit<FrameProperty, 'id'>) => void;
  updateProperty: (animationId: string, frameId: string, propertyId: string, updates: Partial<FrameProperty>) => void;
  removeProperty: (animationId: string, frameId: string, propertyId: string) => void;

  // Project state
  directoryHandle: FileSystemDirectoryHandle | null;
  projectManifest: ProjectManifest | null;
  fileTree: FolderNode | null;
  activeImagePath: string | null;
  isDirty: boolean;
  sidebarCollapsed: boolean;
  isLoadingSheet: boolean;
  sheetLoadError: string | null;

  // Project actions
  openProject: () => Promise<void>;
  closeProject: () => void;
  refreshProject: () => Promise<void>;
  selectSheet: (imagePath: string) => Promise<void>;
  saveCurrentSheet: () => Promise<void>;
  detachSheet: (imagePath: string) => Promise<void>;
  toggleSidebar: () => void;
  toggleFolder: (folderPath: string) => void;
  markDirty: () => void;
  clearDirty: () => void;
}

export const useSpriteStore = create<SpriteStore>((set) => ({
  // Current tab
  activeTab: 'sprites',
  setActiveTab: (tab) => set({ activeTab: tab }),

  // Sprite sheet
  spriteSheet: null,
  setSpriteSheet: (sheet) => set({ spriteSheet: sheet }),

  // Sprites
  sprites: [],
  setSprites: (sprites) => set({ sprites }),
  addSprite: (sprite) => set((state) => ({ sprites: [...state.sprites, sprite] })),
  updateSprite: (id, updates) =>
    set((state) => ({
      sprites: state.sprites.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    })),
  removeSprite: (id) =>
    set((state) => ({
      sprites: state.sprites.filter((s) => s.id !== id),
      selectedSpriteId: state.selectedSpriteId === id ? null : state.selectedSpriteId,
    })),
  clearSprites: () => set({ sprites: [], selectedSpriteId: null }),

  // Selection
  selectedSpriteId: null,
  setSelectedSpriteId: (id) => set({ selectedSpriteId: id }),

  // Slicing settings
  slicingMode: 'grid',
  setSlicingMode: (mode) => set({ slicingMode: mode }),

  gridSettings: {
    cellWidth: 32,
    cellHeight: 32,
    offsetX: 0,
    offsetY: 0,
  },
  setGridSettings: (settings) =>
    set((state) => ({ gridSettings: { ...state.gridSettings, ...settings } })),

  contourSettings: {
    tolerance: 0,
    backgroundColor: null,
  },
  setContourSettings: (settings) =>
    set((state) => ({ contourSettings: { ...state.contourSettings, ...settings } })),

  // Canvas view
  zoom: 1,
  setZoom: (zoom) => set({ zoom: Math.max(0.1, Math.min(10, zoom)) }),
  panOffset: { x: 0, y: 0 },
  setPanOffset: (offset) => set({ panOffset: offset }),

  // Animations
  animations: [],
  selectedAnimationId: null,
  selectedFrameIds: [],
  shouldOpenAddFrames: false,
  setShouldOpenAddFrames: (value) => set({ shouldOpenAddFrames: value }),

  // Animation actions
  addAnimation: (name) =>
    set((state) => {
      const newAnimation: Animation = {
        id: generateId('anim'),
        name: name || `Animation ${state.animations.length + 1}`,
        fps: 12,
        defaultOrigin: { ...defaultOriginPoint },
        defaultDuration: 1,
        propertySchema: [],
        frames: [],
      };
      return {
        animations: [...state.animations, newAnimation],
        selectedAnimationId: newAnimation.id,
        selectedFrameIds: [],
        shouldOpenAddFrames: true, // Auto-open add frames dialog
      };
    }),

  updateAnimation: (id, updates) =>
    set((state) => ({
      animations: state.animations.map((a) =>
        a.id === id ? { ...a, ...updates } : a
      ),
    })),

  removeAnimation: (id) =>
    set((state) => ({
      animations: state.animations.filter((a) => a.id !== id),
      selectedAnimationId: state.selectedAnimationId === id ? null : state.selectedAnimationId,
      selectedFrameIds: state.selectedAnimationId === id ? [] : state.selectedFrameIds,
    })),

  setSelectedAnimationId: (id) =>
    set((state) => {
      // Find the animation and select its first frame if available
      const animation = state.animations.find(a => a.id === id);
      const firstFrameId = animation?.frames[0]?.id;
      return {
        selectedAnimationId: id,
        selectedFrameIds: firstFrameId ? [firstFrameId] : [],
      };
    }),

  importAnimations: (animations) =>
    set(() => ({
      animations: animations,
      selectedAnimationId: animations.length > 0 ? animations[0].id : null,
      selectedFrameIds: [],
    })),

  // Frame actions
  addFrame: (animationId, frame) =>
    set((state) => {
      const animation = state.animations.find(a => a.id === animationId);
      
      // Build initial propertyValues from schema
      const propertyValues: Record<string, PropertyValue> = {};
      if (animation) {
        animation.propertySchema.forEach(schema => {
          propertyValues[schema.id] = schema.defaultValue;
        });
      }
      
      const newFrame: AnimationFrame = {
        ...frame,
        id: generateId('frame'),
        propertyValues,
      };
      return {
        animations: state.animations.map((a) =>
          a.id === animationId
            ? { ...a, frames: [...a.frames, newFrame] }
            : a
        ),
        selectedFrameIds: [newFrame.id],
      };
    }),

  updateFrame: (animationId, frameId, updates) =>
    set((state) => ({
      animations: state.animations.map((a) =>
        a.id === animationId
          ? {
              ...a,
              frames: a.frames.map((f) =>
                f.id === frameId ? { ...f, ...updates } : f
              ),
            }
          : a
      ),
    })),

  updateFrames: (animationId, frameIds, updates) =>
    set((state) => ({
      animations: state.animations.map((a) =>
        a.id === animationId
          ? {
              ...a,
              frames: a.frames.map((f) =>
                frameIds.includes(f.id) ? { ...f, ...updates } : f
              ),
            }
          : a
      ),
    })),

  removeFrame: (animationId, frameId) =>
    set((state) => ({
      animations: state.animations.map((a) =>
        a.id === animationId
          ? { ...a, frames: a.frames.filter((f) => f.id !== frameId) }
          : a
      ),
      selectedFrameIds: state.selectedFrameIds.filter(id => id !== frameId),
    })),

  duplicateFrame: (animationId, frameId) =>
    set((state) => {
      const animation = state.animations.find(a => a.id === animationId);
      if (!animation) return state;
      
      const frameIndex = animation.frames.findIndex(f => f.id === frameId);
      if (frameIndex === -1) return state;
      
      const originalFrame = animation.frames[frameIndex];
      const newFrame: AnimationFrame = {
        ...originalFrame,
        id: generateId('frame'),
        propertyValues: { ...originalFrame.propertyValues },
      };
      
      const newFrames = [...animation.frames];
      newFrames.splice(frameIndex + 1, 0, newFrame);
      
      return {
        animations: state.animations.map((a) =>
          a.id === animationId ? { ...a, frames: newFrames } : a
        ),
        selectedFrameIds: [newFrame.id],
      };
    }),

  duplicateFrames: (animationId, frameIds) =>
    set((state) => {
      const animation = state.animations.find(a => a.id === animationId);
      if (!animation || frameIds.length === 0) return state;
      
      // Get indices of selected frames, sorted
      const indices = frameIds
        .map(id => animation.frames.findIndex(f => f.id === id))
        .filter(i => i !== -1)
        .sort((a, b) => a - b);
      
      if (indices.length === 0) return state;
      
      // Find insertion point (after the last selected frame)
      const insertionPoint = indices[indices.length - 1] + 1;
      
      // Create duplicates maintaining order
      const newFrames: AnimationFrame[] = indices.map(idx => ({
        ...animation.frames[idx],
        id: generateId('frame'),
        propertyValues: { ...animation.frames[idx].propertyValues },
        metadata: animation.frames[idx].metadata ? { ...animation.frames[idx].metadata } : undefined,
      }));
      
      const updatedFrames = [...animation.frames];
      updatedFrames.splice(insertionPoint, 0, ...newFrames);
      
      return {
        animations: state.animations.map((a) =>
          a.id === animationId ? { ...a, frames: updatedFrames } : a
        ),
        selectedFrameIds: newFrames.map(f => f.id),
      };
    }),

  reorderFrames: (animationId, fromIndex, toIndex) =>
    set((state) => ({
      animations: state.animations.map((a) => {
        if (a.id !== animationId) return a;
        const frames = [...a.frames];
        const [removed] = frames.splice(fromIndex, 1);
        frames.splice(toIndex, 0, removed);
        return { ...a, frames };
      }),
    })),

  moveFrames: (animationId, frameIds, direction) =>
    set((state) => {
      const animation = state.animations.find(a => a.id === animationId);
      if (!animation || frameIds.length === 0) return state;
      
      // Get indices of selected frames, sorted
      const indices = frameIds
        .map(id => animation.frames.findIndex(f => f.id === id))
        .filter(i => i !== -1)
        .sort((a, b) => a - b);
      
      if (indices.length === 0) return state;
      
      // Check if move is valid
      if (direction === 'back' && indices[0] === 0) return state;
      if (direction === 'forward' && indices[indices.length - 1] === animation.frames.length - 1) return state;
      
      const frames = [...animation.frames];
      
      if (direction === 'back') {
        // Move each frame back one position, starting from the first
        for (const idx of indices) {
          const temp = frames[idx - 1];
          frames[idx - 1] = frames[idx];
          frames[idx] = temp;
        }
      } else {
        // Move each frame forward one position, starting from the last
        for (let i = indices.length - 1; i >= 0; i--) {
          const idx = indices[i];
          const temp = frames[idx + 1];
          frames[idx + 1] = frames[idx];
          frames[idx] = temp;
        }
      }
      
      return {
        animations: state.animations.map((a) =>
          a.id === animationId ? { ...a, frames } : a
        ),
      };
    }),

  setSelectedFrameIds: (ids) => set({ selectedFrameIds: ids }),

  toggleFrameSelection: (id, multiSelect) =>
    set((state) => {
      if (multiSelect) {
        // Ctrl+click: toggle individual
        if (state.selectedFrameIds.includes(id)) {
          return { selectedFrameIds: state.selectedFrameIds.filter(fid => fid !== id) };
        } else {
          return { selectedFrameIds: [...state.selectedFrameIds, id] };
        }
      } else {
        // Regular click: select only this one
        return { selectedFrameIds: [id] };
      }
    }),

  selectFrameRange: (animationId, toId) =>
    set((state) => {
      const animation = state.animations.find(a => a.id === animationId);
      if (!animation || state.selectedFrameIds.length === 0) {
        return { selectedFrameIds: [toId] };
      }
      
      const lastSelectedId = state.selectedFrameIds[state.selectedFrameIds.length - 1];
      const lastIndex = animation.frames.findIndex(f => f.id === lastSelectedId);
      const toIndex = animation.frames.findIndex(f => f.id === toId);
      
      if (lastIndex === -1 || toIndex === -1) {
        return { selectedFrameIds: [toId] };
      }
      
      const start = Math.min(lastIndex, toIndex);
      const end = Math.max(lastIndex, toIndex);
      const rangeIds = animation.frames.slice(start, end + 1).map(f => f.id);
      
      // Merge with existing selection
      const newSelection = new Set([...state.selectedFrameIds, ...rangeIds]);
      return { selectedFrameIds: Array.from(newSelection) };
    }),

  // Property Schema actions
  addSchemaProperty: (animationId, property) =>
    set((state) => {
      const newProperty: PropertySchema = {
        ...property,
        id: generateId('schema'),
      };
      
      return {
        animations: state.animations.map((a) => {
          if (a.id !== animationId) return a;
          
          // Add to schema and add default value to all frames
          return {
            ...a,
            propertySchema: [...a.propertySchema, newProperty],
            frames: a.frames.map((f) => ({
              ...f,
              propertyValues: {
                ...f.propertyValues,
                [newProperty.id]: newProperty.defaultValue,
              },
            })),
          };
        }),
      };
    }),

  updateSchemaProperty: (animationId, propertyId, updates) =>
    set((state) => ({
      animations: state.animations.map((a) => {
        if (a.id !== animationId) return a;
        
        return {
          ...a,
          propertySchema: a.propertySchema.map((p) =>
            p.id === propertyId ? { ...p, ...updates } : p
          ),
        };
      }),
    })),

  removeSchemaProperty: (animationId, propertyId) =>
    set((state) => ({
      animations: state.animations.map((a) => {
        if (a.id !== animationId) return a;
        
        // Remove from schema and remove from all frames
        return {
          ...a,
          propertySchema: a.propertySchema.filter((p) => p.id !== propertyId),
          frames: a.frames.map((f) => {
            const { [propertyId]: _removed, ...restValues } = f.propertyValues;
            void _removed; // Explicitly ignore the removed property
            return { ...f, propertyValues: restValues };
          }),
        };
      }),
    })),

  copySchemaToAnimations: (sourceAnimationId, targetAnimationIds) =>
    set((state) => {
      const sourceAnimation = state.animations.find(a => a.id === sourceAnimationId);
      if (!sourceAnimation) return state;
      
      // Clone schema with new IDs
      const cloneSchema = sourceAnimation.propertySchema.map(p => ({
        ...p,
        id: generateId('schema'),
      }));
      
      return {
        animations: state.animations.map((a) => {
          if (!targetAnimationIds.includes(a.id)) return a;
          
          // Build property values for all frames
          const newFrames = a.frames.map((f) => {
            const newPropertyValues: Record<string, PropertyValue> = {};
            cloneSchema.forEach(schema => {
              newPropertyValues[schema.id] = schema.defaultValue;
            });
            return { ...f, propertyValues: newPropertyValues };
          });
          
          return {
            ...a,
            propertySchema: cloneSchema,
            frames: newFrames,
          };
        }),
      };
    }),

  // Frame property value actions
  updateFramePropertyValue: (animationId, frameId, propertyId, value) =>
    set((state) => ({
      animations: state.animations.map((a) =>
        a.id === animationId
          ? {
              ...a,
              frames: a.frames.map((f) =>
                f.id === frameId
                  ? {
                      ...f,
                      propertyValues: {
                        ...f.propertyValues,
                        [propertyId]: value,
                      },
                    }
                  : f
              ),
            }
          : a
      ),
    })),

  updateFramesPropertyValue: (animationId, frameIds, propertyId, value) =>
    set((state) => ({
      animations: state.animations.map((a) =>
        a.id === animationId
          ? {
              ...a,
              frames: a.frames.map((f) =>
                frameIds.includes(f.id)
                  ? {
                      ...f,
                      propertyValues: {
                        ...f.propertyValues,
                        [propertyId]: value,
                      },
                    }
                  : f
              ),
            }
          : a
      ),
    })),

  setFramesPropertyValues: (animationId, frameIds, propertyValues) =>
    set((state) => ({
      animations: state.animations.map((a) =>
        a.id === animationId
          ? {
              ...a,
              frames: a.frames.map((f) =>
                frameIds.includes(f.id)
                  ? {
                      ...f,
                      propertyValues: { ...f.propertyValues, ...propertyValues },
                    }
                  : f
              ),
            }
          : a
      ),
    })),

  // Metadata actions
  updateFrameMetadata: (animationId, frameId, metadata) =>
    set((state) => ({
      animations: state.animations.map((a) =>
        a.id === animationId
          ? {
              ...a,
              frames: a.frames.map((f) =>
                f.id === frameId ? { ...f, metadata } : f
              ),
            }
          : a
      ),
    })),

  updateAnimationMetadata: (animationId, metadata) =>
    set((state) => ({
      animations: state.animations.map((a) =>
        a.id === animationId ? { ...a, metadata } : a
      ),
    })),

  // Legacy Property actions (kept for backwards compatibility)
  addProperty: (animationId, frameId, property) =>
    set((state) => {
      const newProperty: FrameProperty = {
        ...property,
        id: generateId('prop'),
      };
      return {
        animations: state.animations.map((a) =>
          a.id === animationId
            ? {
                ...a,
                frames: a.frames.map((f) =>
                  f.id === frameId
                    ? { ...f, properties: [...(f.properties || []), newProperty] }
                    : f
                ),
              }
            : a
        ),
      };
    }),

  updateProperty: (animationId, frameId, propertyId, updates) =>
    set((state) => ({
      animations: state.animations.map((a) =>
        a.id === animationId
          ? {
              ...a,
              frames: a.frames.map((f) =>
                f.id === frameId
                  ? {
                      ...f,
                      properties: (f.properties || []).map((p) =>
                        p.id === propertyId ? { ...p, ...updates } : p
                      ),
                    }
                  : f
              ),
            }
          : a
      ),
    })),

  removeProperty: (animationId, frameId, propertyId) =>
    set((state) => ({
      animations: state.animations.map((a) =>
        a.id === animationId
          ? {
              ...a,
              frames: a.frames.map((f) =>
                f.id === frameId
                  ? {
                      ...f,
                      properties: (f.properties || []).filter((p) => p.id !== propertyId),
                    }
                  : f
              ),
            }
          : a
      ),
    })),

  // Project state
  directoryHandle: null,
  projectManifest: null,
  fileTree: null,
  activeImagePath: null,
  isDirty: false,
  sidebarCollapsed: false,
  isLoadingSheet: false,
  sheetLoadError: null,

  // Project actions
  openProject: async () => {
    try {
      const handle = await openFolder();
      const manifest = await readManifest(handle);
      const attachedImages = getAttachedImagesFromManifest(manifest);
      const fileTree = await scanImagesRecursive(handle, attachedImages);
      
      // If manifest didn't exist, write it now
      await writeManifest(handle, manifest);
      
      set({
        directoryHandle: handle,
        projectManifest: manifest,
        fileTree,
        activeImagePath: null,
        spriteSheet: null,
        sprites: [],
        animations: [],
        isDirty: false,
        sheetLoadError: null,
      });
    } catch (err) {
      // User cancelled or error
      console.error('Failed to open project:', err);
    }
  },

  closeProject: () => {
    set({
      directoryHandle: null,
      projectManifest: null,
      fileTree: null,
      activeImagePath: null,
      spriteSheet: null,
      sprites: [],
      animations: [],
      isDirty: false,
      sheetLoadError: null,
    });
  },

  refreshProject: async () => {
    const state = useSpriteStore.getState();
    if (!state.directoryHandle || !state.projectManifest) return;
    
    try {
      const attachedImages = getAttachedImagesFromManifest(state.projectManifest);
      const fileTree = await scanImagesRecursive(state.directoryHandle, attachedImages);
      set({ fileTree });
    } catch (err) {
      console.error('Failed to refresh project:', err);
    }
  },

  selectSheet: async (imagePath: string) => {
    const state = useSpriteStore.getState();
    if (!state.directoryHandle) return;
    
    // Don't reload if already selected
    if (state.activeImagePath === imagePath) return;
    
    set({ isLoadingSheet: true, sheetLoadError: null });
    
    try {
      // Load image
      const imageData = await readImageAsDataUrl(state.directoryHandle, imagePath);
      
      // Get image dimensions
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = imageData;
      });
      
      // Try to load sheet data
      const jsonPath = getJsonPathForImage(imagePath);
      const sheetData = await readSheetData(state.directoryHandle, jsonPath);
      
      let sprites: Sprite[] = [];
      let animations: Animation[] = [];
      
      if (sheetData) {
        // Convert imported data to internal format
        if (sheetData.sprites && sheetData.sprites.length > 0) {
          sprites = convertImportedSprites(sheetData.sprites);
        }
        if (sheetData.animations && sheetData.animations.length > 0) {
          animations = convertImportedAnimations(sheetData.animations, sprites);
        }
      }
      
      set({
        activeImagePath: imagePath,
        spriteSheet: {
          name: imagePath.split('/').pop() || imagePath,
          imageData,
          width: img.width,
          height: img.height,
        },
        sprites,
        animations,
        selectedSpriteId: null,
        selectedAnimationId: animations.length > 0 ? animations[0].id : null,
        selectedFrameIds: [],
        isDirty: false,
        isLoadingSheet: false,
        sheetLoadError: null,
        zoom: 1,
        panOffset: { x: 0, y: 0 },
      });
    } catch (err) {
      console.error('Failed to load sheet:', err);
      set({
        isLoadingSheet: false,
        sheetLoadError: err instanceof Error ? err.message : 'Failed to load sheet',
      });
    }
  },

  saveCurrentSheet: async () => {
    const state = useSpriteStore.getState();
    if (!state.directoryHandle || !state.activeImagePath || !state.spriteSheet) return;
    
    try {
      const imagePath = state.activeImagePath;
      const jsonPath = getJsonPathForImage(imagePath);
      
      // Build sheet data using existing exporter
      const exportData = exportFullJson(
        imagePath.split('/').pop() || imagePath,
        state.sprites,
        state.animations
      );
      
      // Write the JSON file
      await writeSheetData(state.directoryHandle, jsonPath, exportData);
      
      // Update manifest if this is a newly attached sheet
      let manifest = state.projectManifest;
      if (manifest) {
        const wasAttached = manifest.sheets.some(s => s.image === imagePath);
        if (!wasAttached) {
          manifest = addSheetToManifest(manifest, imagePath);
          await writeManifest(state.directoryHandle, manifest);
          
          // Refresh file tree to update attachment status
          const attachedImages = getAttachedImagesFromManifest(manifest);
          const fileTree = await scanImagesRecursive(state.directoryHandle, attachedImages);
          
          set({ projectManifest: manifest, fileTree, isDirty: false });
        } else {
          set({ isDirty: false });
        }
      }
    } catch (err) {
      console.error('Failed to save sheet:', err);
      alert('Failed to save: ' + (err instanceof Error ? err.message : 'Unknown error'));
    }
  },

  detachSheet: async (imagePath: string) => {
    const state = useSpriteStore.getState();
    if (!state.directoryHandle || !state.projectManifest) return;
    
    const jsonPath = getJsonPathForImage(imagePath);
    
    try {
      // Delete the JSON file
      await deleteFile(state.directoryHandle, jsonPath);
      
      // Update manifest
      const manifest = removeSheetFromManifest(state.projectManifest, imagePath);
      await writeManifest(state.directoryHandle, manifest);
      
      // Refresh file tree
      const attachedImages = getAttachedImagesFromManifest(manifest);
      const fileTree = await scanImagesRecursive(state.directoryHandle, attachedImages);
      
      // If the detached sheet was active, clear the editor
      if (state.activeImagePath === imagePath) {
        set({
          projectManifest: manifest,
          fileTree,
          activeImagePath: null,
          spriteSheet: null,
          sprites: [],
          animations: [],
          isDirty: false,
        });
      } else {
        set({ projectManifest: manifest, fileTree });
      }
    } catch (err) {
      console.error('Failed to detach sheet:', err);
      alert('Failed to detach: ' + (err instanceof Error ? err.message : 'Unknown error'));
    }
  },

  toggleSidebar: () => {
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }));
  },

  toggleFolder: (folderPath: string) => {
    const state = useSpriteStore.getState();
    if (!state.projectManifest) return;
    
    const expandedFolders = [...state.projectManifest.settings.expandedFolders];
    const index = expandedFolders.indexOf(folderPath);
    
    if (index === -1) {
      expandedFolders.push(folderPath);
    } else {
      expandedFolders.splice(index, 1);
    }
    
    const manifest = updateExpandedFolders(state.projectManifest, expandedFolders);
    set({ projectManifest: manifest });
    
    // Save manifest in background
    if (state.directoryHandle) {
      writeManifest(state.directoryHandle, manifest).catch(console.error);
    }
  },

  markDirty: () => {
    set({ isDirty: true });
  },

  clearDirty: () => {
    set({ isDirty: false });
  },
}));
