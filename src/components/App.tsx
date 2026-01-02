import { useRef, useCallback } from 'react';
import { useSpriteStore } from '../store/spriteStore';
import SpritesTab from './SpritesTab/SpritesTab';
import AnimationsTab from './AnimationsTab/AnimationsTab';
import { exportFullJson, downloadJson } from '../utils/exporter';
import { readJsonFile, parseImportedJson, convertImportedSprites, convertImportedAnimations } from '../utils/importer';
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
  } = useSpriteStore();
  
  const jsonInputRef = useRef<HTMLInputElement>(null);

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
        </div>
      </header>

      <main className={styles.main}>
        {activeTab === 'sprites' && <SpritesTab />}
        {activeTab === 'animations' && <AnimationsTab />}
      </main>
    </div>
  );
}

export default App;
