import { useCallback, useState } from 'react';
import { useSpriteStore } from '../../store/spriteStore';
import CanvasViewport from './CanvasViewport';
import SpriteList from './SpriteList';
import ControlPanel from './ControlPanel';
import { setPreference } from '../../utils/preferences';
import styles from '../../styles/SpritesTab.module.css';

function SpritesTab() {
  const { spriteSheet, sprites } = useSpriteStore();
  const [isDragOver, setIsDragOver] = useState(false);

  // Declare handleFileLoad first so it can be used in handleDrop
  const handleFileLoad = useCallback((file: File) => {
    // Save the PNG path for next time
    setPreference('lastPngPath', file.name);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        useSpriteStore.getState().setSpriteSheet({
          name: file.name,
          imageData: dataUrl,
          width: img.width,
          height: img.height,
        });
        useSpriteStore.getState().clearSprites();
        useSpriteStore.getState().setZoom(1);
        useSpriteStore.getState().setPanOffset({ x: 0, y: 0 });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'image/png') {
      handleFileLoad(file);
    }
  }, [handleFileLoad]);

  return (
    <div className={styles.container}>
      <div className={styles.mainArea}>
        <ControlPanel onFileLoad={handleFileLoad} />
        
        <div 
          className={`${styles.canvasArea} ${isDragOver ? styles.dropActive : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {spriteSheet ? (
            <CanvasViewport />
          ) : (
            <div className={styles.dropZone}>
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                <polyline points="17,8 12,3 7,8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <div className={styles.dropZoneText}>Drop a PNG sprite sheet here</div>
              <div className={styles.dropZoneHint}>or use the Import button above</div>
            </div>
          )}
        </div>
      </div>

      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <span className={styles.sidebarTitle}>Sprites</span>
          <span className={styles.spriteCount}>{sprites.length} items</span>
        </div>
        <div className={styles.sidebarContent}>
          <SpriteList />
        </div>
      </aside>
    </div>
  );
}

export default SpritesTab;

