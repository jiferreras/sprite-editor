import { useRef, useCallback, useEffect } from 'react';
import { useSpriteStore } from '../store/spriteStore';
import SpritesTab from './SpritesTab/SpritesTab';
import AnimationsTab from './AnimationsTab/AnimationsTab';
import SheetSidebar from './SheetSidebar';
import { exportFullJson, downloadJson } from '../utils/exporter';
import { readJsonFile, parseImportedJson, convertImportedSprites, convertImportedAnimations } from '../utils/importer';
import { isProjectModeSupported } from '../utils/project';
import { setPreference } from '../utils/preferences';
import styles from '../styles/App.module.css';
import '../styles/globals.css';

function App() {
  const { 
    activeTab, 
    setActiveTab, 
    spriteSheet, 
    sprites, 
    animations,
    setSprites,
    importAnimations,
    // Project state
    directoryHandle,
    activeImagePath,
    isDirty,
    openProject,
    closeProject,
    saveCurrentSheet,
    toggleSidebar,
    markDirty,
  } = useSpriteStore();
  
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const hasProject = directoryHandle !== null;
  const projectSupported = isProjectModeSupported();

  // Mark dirty when sprites or animations change (only in project mode)
  useEffect(() => {
    if (hasProject && activeImagePath) {
      // We use a ref to track if this is the initial load
      const unsubSprites = useSpriteStore.subscribe(
        (state) => state.sprites,
        () => {
          if (useSpriteStore.getState().directoryHandle && useSpriteStore.getState().activeImagePath) {
            markDirty();
          }
        }
      );
      const unsubAnimations = useSpriteStore.subscribe(
        (state) => state.animations,
        () => {
          if (useSpriteStore.getState().directoryHandle && useSpriteStore.getState().activeImagePath) {
            markDirty();
          }
        }
      );
      return () => {
        unsubSprites();
        unsubAnimations();
      };
    }
  }, [hasProject, activeImagePath, markDirty]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+B - Toggle sidebar
      if (e.ctrlKey && e.key === 'b') {
        e.preventDefault();
        toggleSidebar();
      }
      // Ctrl+S - Save (in project mode)
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        if (hasProject && activeImagePath) {
          saveCurrentSheet();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleSidebar, saveCurrentSheet, hasProject, activeImagePath]);

  // Warn before closing with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const handleExport = useCallback(async () => {
    if (!spriteSheet || sprites.length === 0) return;

    const data = exportFullJson(spriteSheet.name, sprites, animations);
    const filename = spriteSheet.name.replace(/\.png$/i, '') + '.json';
    await downloadJson(data, filename);
  }, [spriteSheet, sprites, animations]);

  const handleImportClick = () => {
    jsonInputRef.current?.click();
  };

  const handleJsonFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const jsonString = await readJsonFile(file);
      const data = parseImportedJson(jsonString);
      
      if (!data) {
        alert('Invalid JSON file');
        return;
      }

      // Save import path for next time
      setPreference('lastJsonImportPath', file.name);

      // Import sprites (replaces existing)
      let importedSprites: typeof sprites = [];
      if (data.sprites && data.sprites.length > 0) {
        importedSprites = convertImportedSprites(data.sprites);
        setSprites(importedSprites);
      } else {
        setSprites([]);
      }

      // Import animations (replaces existing)
      if (data.animations && data.animations.length > 0) {
        const newAnimations = convertImportedAnimations(data.animations, importedSprites);
        importAnimations(newAnimations);
      } else {
        importAnimations([]);
      }
    } catch (err) {
      console.error('Failed to import JSON:', err);
      alert('Failed to import JSON file');
    }

    // Reset input
    e.target.value = '';
  };

  const handleOpenProject = useCallback(async () => {
    await openProject();
  }, [openProject]);

  const handleCloseProject = useCallback(() => {
    if (isDirty) {
      const confirmed = window.confirm('You have unsaved changes. Are you sure you want to close the project?');
      if (!confirmed) return;
    }
    closeProject();
  }, [closeProject, isDirty]);

  const handleSave = useCallback(async () => {
    if (hasProject && activeImagePath) {
      await saveCurrentSheet();
    }
  }, [hasProject, activeImagePath, saveCurrentSheet]);

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}>
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
          </div>
          <span className={styles.logoText}>Sprite Editor</span>
        </div>

        <nav className={styles.tabs}>
          <button
            className={`${styles.tab} ${activeTab === 'sprites' ? styles.active : ''}`}
            onClick={() => setActiveTab('sprites')}
          >
            Sprites
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'animations' ? styles.active : ''}`}
            onClick={() => setActiveTab('animations')}
          >
            Animations
          </button>
        </nav>

        <div className={styles.headerActions}>
          {/* Project mode buttons */}
          {projectSupported && (
            <>
              {hasProject ? (
                <>
                  <button
                    className={`${styles.headerBtn} ${isDirty ? styles.headerBtnDirty : ''}`}
                    onClick={handleSave}
                    disabled={!activeImagePath}
                    title="Save (Ctrl+S)"
                  >
                    Save{isDirty ? '*' : ''}
                  </button>
                  <button
                    className={styles.headerBtn}
                    onClick={handleCloseProject}
                    title="Close Project"
                  >
                    Close
                  </button>
                </>
              ) : (
                <button
                  className={styles.headerBtn}
                  onClick={handleOpenProject}
                  title="Open Project Folder"
                >
                  Open Project
                </button>
              )}
            </>
          )}

          {/* Legacy single-file import/export (hidden when project is open) */}
          {!hasProject && (
            <>
              <input
                ref={jsonInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleJsonFileChange}
                style={{ display: 'none' }}
              />
              <button 
                className={styles.headerBtn}
                onClick={handleImportClick}
                title="Import JSON"
              >
                Import
              </button>
              <button 
                className={styles.headerBtn}
                onClick={handleExport}
                disabled={!spriteSheet || sprites.length === 0}
                title="Export JSON"
              >
                Export
              </button>
            </>
          )}
        </div>
      </header>

      <div className={styles.body}>
        {/* Sidebar */}
        {projectSupported && <SheetSidebar />}

        {/* Main content */}
        <main className={styles.main}>
          {activeTab === 'sprites' && <SpritesTab />}
          {activeTab === 'animations' && <AnimationsTab />}
        </main>
      </div>
    </div>
  );
}

export default App;
