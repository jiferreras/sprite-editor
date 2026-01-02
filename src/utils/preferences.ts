/**
 * Preferences stored in localStorage
 */

const STORAGE_KEY = 'sprite-editor-preferences';

export interface Preferences {
  // Last used paths/filenames
  lastPngPath?: string;
  lastJsonExportPath?: string;
  lastJsonImportPath?: string;
  
  // UI preferences
  propertiesPanelWidth?: number;
}

const defaultPreferences: Preferences = {
  propertiesPanelWidth: 280,
};

/**
 * Load preferences from localStorage
 */
export function loadPreferences(): Preferences {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return { ...defaultPreferences, ...JSON.parse(stored) };
    }
  } catch (e) {
    console.warn('Failed to load preferences:', e);
  }
  return { ...defaultPreferences };
}

/**
 * Save preferences to localStorage
 */
export function savePreferences(prefs: Partial<Preferences>): void {
  try {
    const current = loadPreferences();
    const updated = { ...current, ...prefs };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn('Failed to save preferences:', e);
  }
}

/**
 * Get a single preference value
 */
export function getPreference<K extends keyof Preferences>(key: K): Preferences[K] {
  const prefs = loadPreferences();
  return prefs[key];
}

/**
 * Set a single preference value
 */
export function setPreference<K extends keyof Preferences>(key: K, value: Preferences[K]): void {
  savePreferences({ [key]: value });
}

