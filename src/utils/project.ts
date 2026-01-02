import type { 
  ProjectManifest, 
  ProjectSettings, 
  SheetEntry, 
  FolderNode, 
  ImageFileNode,
  SheetData 
} from '../types';

// Supported image extensions
const IMAGE_EXTENSIONS = ['.png', '.webp', '.jpg', '.jpeg', '.gif'];

// Default project settings
export const defaultProjectSettings: ProjectSettings = {
  defaultGridWidth: 32,
  defaultGridHeight: 32,
  expandedFolders: [],
};

// Default empty manifest
export function createDefaultManifest(name: string = 'Untitled Project'): ProjectManifest {
  return {
    version: 1,
    name,
    settings: { ...defaultProjectSettings },
    sheets: [],
  };
}

/**
 * Check if File System Access API is supported
 */
export function isProjectModeSupported(): boolean {
  return 'showDirectoryPicker' in window;
}

/**
 * Open a folder using the File System Access API
 */
export async function openFolder(): Promise<FileSystemDirectoryHandle> {
  // @ts-expect-error - showDirectoryPicker is not in all TS lib versions
  return await window.showDirectoryPicker({ mode: 'readwrite' });
}

/**
 * Check if a file exists in the directory
 */
async function fileExists(
  dirHandle: FileSystemDirectoryHandle, 
  filename: string
): Promise<boolean> {
  try {
    await dirHandle.getFileHandle(filename);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get a nested directory handle from a path
 */
async function getNestedDirectoryHandle(
  rootHandle: FileSystemDirectoryHandle,
  path: string
): Promise<FileSystemDirectoryHandle> {
  if (!path || path === '.') return rootHandle;
  
  const parts = path.split('/').filter(Boolean);
  let currentHandle = rootHandle;
  
  for (const part of parts) {
    currentHandle = await currentHandle.getDirectoryHandle(part);
  }
  
  return currentHandle;
}

/**
 * Get a file handle from a relative path
 */
export async function getFileHandle(
  rootHandle: FileSystemDirectoryHandle,
  relativePath: string,
  create: boolean = false
): Promise<FileSystemFileHandle> {
  const parts = relativePath.split('/').filter(Boolean);
  const filename = parts.pop();
  
  if (!filename) {
    throw new Error('Invalid file path');
  }
  
  let dirHandle = rootHandle;
  for (const part of parts) {
    dirHandle = await dirHandle.getDirectoryHandle(part, { create });
  }
  
  return await dirHandle.getFileHandle(filename, { create });
}

/**
 * Get the JSON path for an image (replaces extension with .json)
 */
export function getJsonPathForImage(imagePath: string): string {
  const lastDot = imagePath.lastIndexOf('.');
  if (lastDot === -1) return imagePath + '.json';
  return imagePath.substring(0, lastDot) + '.json';
}

/**
 * Check if a filename is a supported image format
 */
function isImageFile(filename: string): boolean {
  const lower = filename.toLowerCase();
  return IMAGE_EXTENSIONS.some(ext => lower.endsWith(ext));
}

/**
 * Recursively scan a directory for image files
 */
export async function scanImagesRecursive(
  handle: FileSystemDirectoryHandle,
  attachedImages: Set<string>,
  currentPath: string = ''
): Promise<FolderNode> {
  const children: (FolderNode | ImageFileNode)[] = [];
  
  for await (const entry of handle.values()) {
    const entryPath = currentPath ? `${currentPath}/${entry.name}` : entry.name;
    
    if (entry.kind === 'directory') {
      // Skip common non-asset directories
      if (entry.name.startsWith('.') || entry.name === 'node_modules') {
        continue;
      }
      
      const subHandle = await handle.getDirectoryHandle(entry.name);
      const subFolder = await scanImagesRecursive(subHandle, attachedImages, entryPath);
      
      // Only include folders that have images (directly or nested)
      if (subFolder.children.length > 0) {
        children.push(subFolder);
      }
    } else if (entry.kind === 'file' && isImageFile(entry.name)) {
      const imageNode: ImageFileNode = {
        type: 'file',
        name: entry.name,
        path: entryPath,
        isAttached: attachedImages.has(entryPath),
      };
      children.push(imageNode);
    }
  }
  
  // Sort: folders first, then files, both alphabetically
  children.sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === 'folder' ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });
  
  return {
    type: 'folder',
    name: currentPath ? currentPath.split('/').pop()! : 'root',
    path: currentPath,
    children,
  };
}

/**
 * Read the project manifest from a directory
 * Creates a default one if it doesn't exist
 */
export async function readManifest(
  handle: FileSystemDirectoryHandle
): Promise<ProjectManifest> {
  try {
    const fileHandle = await handle.getFileHandle('project.json');
    const file = await fileHandle.getFile();
    const text = await file.text();
    const manifest = JSON.parse(text) as ProjectManifest;
    
    // Ensure all required fields exist
    return {
      version: manifest.version || 1,
      name: manifest.name || 'Untitled Project',
      settings: {
        ...defaultProjectSettings,
        ...manifest.settings,
      },
      sheets: manifest.sheets || [],
    };
  } catch {
    // Create default manifest
    return createDefaultManifest(handle.name);
  }
}

/**
 * Write the project manifest to a directory
 */
export async function writeManifest(
  handle: FileSystemDirectoryHandle,
  manifest: ProjectManifest
): Promise<void> {
  const fileHandle = await handle.getFileHandle('project.json', { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(JSON.stringify(manifest, null, 2));
  await writable.close();
}

/**
 * Read sheet data (sprites + animations) from a JSON file
 */
export async function readSheetData(
  handle: FileSystemDirectoryHandle,
  jsonPath: string
): Promise<SheetData | null> {
  try {
    const fileHandle = await getFileHandle(handle, jsonPath);
    const file = await fileHandle.getFile();
    const text = await file.text();
    return JSON.parse(text) as SheetData;
  } catch {
    return null;
  }
}

/**
 * Write sheet data to a JSON file
 */
export async function writeSheetData(
  handle: FileSystemDirectoryHandle,
  jsonPath: string,
  data: SheetData
): Promise<void> {
  const fileHandle = await getFileHandle(handle, jsonPath, true);
  const writable = await fileHandle.createWritable();
  await writable.write(JSON.stringify(data, null, 2));
  await writable.close();
}

/**
 * Delete a file from the directory
 */
export async function deleteFile(
  handle: FileSystemDirectoryHandle,
  relativePath: string
): Promise<void> {
  const parts = relativePath.split('/').filter(Boolean);
  const filename = parts.pop();
  
  if (!filename) {
    throw new Error('Invalid file path');
  }
  
  const dirHandle = await getNestedDirectoryHandle(handle, parts.join('/'));
  await dirHandle.removeEntry(filename);
}

/**
 * Read an image file and return as a data URL
 */
export async function readImageAsDataUrl(
  handle: FileSystemDirectoryHandle,
  imagePath: string
): Promise<string> {
  const fileHandle = await getFileHandle(handle, imagePath);
  const file = await fileHandle.getFile();
  
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Check if a JSON file exists for the given image path
 */
export async function checkJsonExists(
  handle: FileSystemDirectoryHandle,
  imagePath: string
): Promise<boolean> {
  const jsonPath = getJsonPathForImage(imagePath);
  try {
    await getFileHandle(handle, jsonPath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get a set of all attached image paths from the manifest
 */
export function getAttachedImagesFromManifest(manifest: ProjectManifest): Set<string> {
  return new Set(manifest.sheets.map(sheet => sheet.image));
}

/**
 * Add a sheet entry to the manifest
 */
export function addSheetToManifest(
  manifest: ProjectManifest,
  imagePath: string
): ProjectManifest {
  const jsonPath = getJsonPathForImage(imagePath);
  
  // Check if already exists
  if (manifest.sheets.some(s => s.image === imagePath)) {
    return manifest;
  }
  
  return {
    ...manifest,
    sheets: [...manifest.sheets, { image: imagePath, data: jsonPath }],
  };
}

/**
 * Remove a sheet entry from the manifest
 */
export function removeSheetFromManifest(
  manifest: ProjectManifest,
  imagePath: string
): ProjectManifest {
  return {
    ...manifest,
    sheets: manifest.sheets.filter(s => s.image !== imagePath),
  };
}

/**
 * Update expanded folders in manifest settings
 */
export function updateExpandedFolders(
  manifest: ProjectManifest,
  expandedFolders: string[]
): ProjectManifest {
  return {
    ...manifest,
    settings: {
      ...manifest.settings,
      expandedFolders,
    },
  };
}

