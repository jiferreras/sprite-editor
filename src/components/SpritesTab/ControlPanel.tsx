import { useRef, useCallback } from 'react';
import { useSpriteStore } from '../../store/spriteStore';
import { sliceByGrid, sliceByContour, getImageData, loadImage, resetSpriteCounter } from '../../utils/slicer';
import styles from '../../styles/SpritesTab.module.css';

interface ControlPanelProps {
  onFileLoad: (file: File) => void;
}

function ControlPanel({ onFileLoad }: ControlPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    spriteSheet,
    setSprites,
    slicingMode,
    setSlicingMode,
    gridSettings,
    setGridSettings,
    contourSettings,
    setContourSettings,
  } = useSpriteStore();

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'image/png') {
      onFileLoad(file);
    }
    // Reset input
    e.target.value = '';
  };

  const handleSlice = useCallback(async () => {
    if (!spriteSheet) return;

    resetSpriteCounter();

    if (slicingMode === 'grid') {
      const newSprites = sliceByGrid(
        spriteSheet.width,
        spriteSheet.height,
        gridSettings
      );
      setSprites(newSprites);
    } else {
      const img = await loadImage(spriteSheet.imageData);
      const imageData = getImageData(img);
      const newSprites = sliceByContour(imageData, contourSettings);
      setSprites(newSprites);
    }
  }, [spriteSheet, slicingMode, gridSettings, contourSettings, setSprites]);

  const handleClearBgColor = () => {
    setContourSettings({ backgroundColor: null });
  };

  return (
    <div className={styles.controlPanel}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />

      <div className={styles.controlGroup}>
        <label>Image</label>
        <button onClick={handleImportClick}>
          Import PNG
        </button>
      </div>

      <div className={styles.controlGroup}>
        <label>Slicing Mode</label>
        <div className={styles.modeToggle}>
          <button
            className={`${styles.modeBtn} ${slicingMode === 'grid' ? styles.active : ''}`}
            onClick={() => setSlicingMode('grid')}
          >
            Grid
          </button>
          <button
            className={`${styles.modeBtn} ${slicingMode === 'contour' ? styles.active : ''}`}
            onClick={() => setSlicingMode('contour')}
          >
            Contour
          </button>
        </div>
      </div>

      {slicingMode === 'grid' ? (
        <>
          <div className={styles.controlGroup}>
            <label>Cell Size</label>
            <div className={styles.controlRow}>
              <input
                type="number"
                value={gridSettings.cellWidth}
                onChange={(e) => setGridSettings({ cellWidth: Math.max(1, parseInt(e.target.value) || 1) })}
                min={1}
                placeholder="W"
              />
              <span style={{ color: 'var(--text-muted)' }}>×</span>
              <input
                type="number"
                value={gridSettings.cellHeight}
                onChange={(e) => setGridSettings({ cellHeight: Math.max(1, parseInt(e.target.value) || 1) })}
                min={1}
                placeholder="H"
              />
            </div>
          </div>

          <div className={styles.controlGroup}>
            <label>Offset</label>
            <div className={styles.controlRow}>
              <input
                type="number"
                value={gridSettings.offsetX}
                onChange={(e) => setGridSettings({ offsetX: parseInt(e.target.value) || 0 })}
                placeholder="X"
              />
              <input
                type="number"
                value={gridSettings.offsetY}
                onChange={(e) => setGridSettings({ offsetY: parseInt(e.target.value) || 0 })}
                placeholder="Y"
              />
            </div>
          </div>
        </>
      ) : (
        <>
          <div className={styles.controlGroup}>
            <label>Tolerance: {contourSettings.tolerance}</label>
            <input
              type="range"
              className={styles.toleranceSlider}
              min={0}
              max={255}
              value={contourSettings.tolerance}
              onChange={(e) => setContourSettings({ tolerance: parseInt(e.target.value) })}
            />
          </div>

          <div className={styles.controlGroup}>
            <label>Background Color</label>
            <div className={styles.colorPickerWrapper}>
              <input
                type="color"
                value={contourSettings.backgroundColor || '#ff00ff'}
                onChange={(e) => setContourSettings({ backgroundColor: e.target.value })}
              />
              {contourSettings.backgroundColor ? (
                <button className={styles.clearColorBtn} onClick={handleClearBgColor}>
                  Clear
                </button>
              ) : (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Using alpha
                </span>
              )}
            </div>
          </div>
        </>
      )}

      <div className={styles.controlGroup}>
        <label>&nbsp;</label>
        <button
          className={styles.sliceBtn}
          onClick={handleSlice}
          disabled={!spriteSheet}
        >
          Slice Sprites
        </button>
      </div>
    </div>
  );
}

export default ControlPanel;
