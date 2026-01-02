import { useRef, useEffect, useState, useCallback } from 'react';
import { useSpriteStore } from '../../store/spriteStore';
import type { Animation, AnimationFrame, ManualRegion } from '../../types';
import styles from '../../styles/AnimationsTab.module.css';

interface FrameTimelineProps {
  animation: Animation;
}

interface FrameThumbnailProps {
  frame: AnimationFrame;
  isSelected: boolean;
  index: number;
  totalFrames: number;
  onClick: (e: React.MouseEvent) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onMoveTo: (targetIndex: number) => void;
}

function FrameThumbnail({ 
  frame, 
  isSelected, 
  index, 
  totalFrames,
  onClick, 
  onDelete,
  onDuplicate,
  onMoveLeft, 
  onMoveRight,
  onMoveTo 
}: FrameThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { spriteSheet, sprites } = useSpriteStore();
  const [showMoveTo, setShowMoveTo] = useState(false);
  const [moveToValue, setMoveToValue] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !spriteSheet) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let region: { x: number; y: number; width: number; height: number } | null = null;
    
    if (frame.spriteId) {
      const sprite = sprites.find(s => s.id === frame.spriteId);
      if (sprite) {
        region = { x: sprite.x, y: sprite.y, width: sprite.width, height: sprite.height };
      }
    } else if (frame.manualRegion) {
      region = frame.manualRegion;
    }

    if (!region) return;

    const img = new Image();
    img.onload = () => {
      const scale = Math.min(68 / region!.width, 52 / region!.height);
      const w = region!.width * scale;
      const h = region!.height * scale;
      
      canvas.width = 68;
      canvas.height = 52;
      
      ctx.clearRect(0, 0, 68, 52);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        img,
        region!.x, region!.y, region!.width, region!.height,
        (68 - w) / 2, (52 - h) / 2, w, h
      );
    };
    img.src = spriteSheet.imageData;
  }, [frame, spriteSheet, sprites]);

  const handleMoveToSubmit = () => {
    const targetIndex = parseInt(moveToValue) - 1;
    if (!isNaN(targetIndex) && targetIndex >= 0 && targetIndex < totalFrames) {
      onMoveTo(targetIndex);
    }
    setShowMoveTo(false);
    setMoveToValue('');
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
  };

  return (
    <div
      className={`${styles.frameItem} ${isSelected ? styles.selected : ''}`}
      onClick={onClick}
    >
      <button
        className={styles.frameDeleteBtn}
        onClick={handleDelete}
        title="Remove Frame"
      >
        ✕
      </button>
      <div className={styles.frameThumb}>
        <canvas ref={canvasRef} width={68} height={52} />
      </div>
      <div className={styles.frameIndex}>
        #{index + 1} ({frame.duration}f)
      </div>
      {isSelected && (
        <div className={styles.frameControls} onClick={(e) => e.stopPropagation()}>
          <button
            className={styles.frameMoveBtn}
            onClick={onDuplicate}
            title="Duplicate"
          >
            ⧉
          </button>
          <button
            className={styles.frameMoveBtn}
            onClick={onMoveLeft}
            disabled={index === 0}
            title="Move Left"
          >
            ◀
          </button>
          <button
            className={styles.frameMoveBtn}
            onClick={onMoveRight}
            disabled={index === totalFrames - 1}
            title="Move Right"
          >
            ▶
          </button>
          {showMoveTo ? (
            <div className={styles.moveToWrapper}>
              <input
                type="number"
                className={styles.moveToInput}
                value={moveToValue}
                onChange={(e) => setMoveToValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleMoveToSubmit();
                  if (e.key === 'Escape') setShowMoveTo(false);
                }}
                placeholder="#"
                min={1}
                max={totalFrames}
                autoFocus
              />
              <button
                className={styles.frameMoveBtn}
                onClick={handleMoveToSubmit}
                title="Go"
              >
                ✓
              </button>
            </div>
          ) : (
            <button
              className={styles.frameMoveBtn}
              onClick={() => setShowMoveTo(true)}
              title="Move To..."
              style={{ fontSize: '8px' }}
            >
              →#
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface AddFrameModalProps {
  animation: Animation;
  onClose: () => void;
}

function AddFrameModal({ animation, onClose }: AddFrameModalProps) {
  const { spriteSheet, sprites, addFrame } = useSpriteStore();
  const [mode, setMode] = useState<'sprite' | 'manual'>('sprite');
  const [manualRegion, setManualRegion] = useState<ManualRegion>({ x: 0, y: 0, width: 32, height: 32 });
  const [selectedSpriteIds, setSelectedSpriteIds] = useState<Set<string>>(new Set());
  const [lastClickedId, setLastClickedId] = useState<string | null>(null);
  const canvasRefs = useRef<Map<string, HTMLCanvasElement>>(new Map());

  // Draw sprite thumbnails
  useEffect(() => {
    if (!spriteSheet) return;

    const img = new Image();
    img.onload = () => {
      sprites.forEach((sprite) => {
        const canvas = canvasRefs.current.get(sprite.id);
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const scale = Math.min(48 / sprite.width, 48 / sprite.height, 2);
        const w = sprite.width * scale;
        const h = sprite.height * scale;
        
        canvas.width = 48;
        canvas.height = 48;
        
        ctx.clearRect(0, 0, 48, 48);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          img,
          sprite.x, sprite.y, sprite.width, sprite.height,
          (48 - w) / 2, (48 - h) / 2, w, h
        );
      });
    };
    img.src = spriteSheet.imageData;
  }, [spriteSheet, sprites]);

  const handleSpriteClick = (spriteId: string, e: React.MouseEvent) => {
    if (e.shiftKey && lastClickedId) {
      // Shift+click: select range
      const lastIndex = sprites.findIndex(s => s.id === lastClickedId);
      const currentIndex = sprites.findIndex(s => s.id === spriteId);
      if (lastIndex !== -1 && currentIndex !== -1) {
        const start = Math.min(lastIndex, currentIndex);
        const end = Math.max(lastIndex, currentIndex);
        const rangeIds = sprites.slice(start, end + 1).map(s => s.id);
        setSelectedSpriteIds(prev => {
          const newSet = new Set(prev);
          rangeIds.forEach(id => newSet.add(id));
          return newSet;
        });
      }
    } else {
      // Regular click: toggle individual selection
      setSelectedSpriteIds(prev => {
        const newSet = new Set(prev);
        if (newSet.has(spriteId)) {
          newSet.delete(spriteId);
        } else {
          newSet.add(spriteId);
        }
        return newSet;
      });
      setLastClickedId(spriteId);
    }
  };

  const handleAddSelected = () => {
    // Add frames in order
    const orderedIds = sprites
      .filter(s => selectedSpriteIds.has(s.id))
      .map(s => s.id);
    
    orderedIds.forEach(spriteId => {
      addFrame(animation.id, {
        spriteId,
        manualRegion: null,
        origin: { ...animation.defaultOrigin },
        duration: animation.defaultDuration,
        properties: [],
      });
    });
    onClose();
  };

  const handleAddManual = () => {
    addFrame(animation.id, {
      spriteId: null,
      manualRegion,
      origin: { ...animation.defaultOrigin },
      duration: animation.defaultDuration,
      properties: [],
    });
    onClose();
  };

  return (
    <>
      <div className={styles.modalOverlay} onClick={onClose} />
      <div className={styles.addFrameModal}>
        <div className={styles.modalTitle}>Add Frame</div>

        <div className={styles.modeToggle} style={{ marginBottom: '16px' }}>
          <button
            className={`${styles.modeBtn} ${mode === 'sprite' ? styles.active : ''}`}
            onClick={() => setMode('sprite')}
          >
            From Sprite
          </button>
          <button
            className={`${styles.modeBtn} ${mode === 'manual' ? styles.active : ''}`}
            onClick={() => setMode('manual')}
          >
            Manual Region
          </button>
        </div>

        {mode === 'sprite' && (
          <div className={styles.modalSection}>
            {sprites.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>
                No sprites available. Slice sprites in the Sprites tab first.
              </div>
            ) : (
              <>
                <div className={styles.selectionHint}>
                  Click to select/deselect • Shift+click for range
                </div>
                <div className={styles.spriteGrid}>
                  {sprites.map((sprite) => (
                    <div
                      key={sprite.id}
                      className={`${styles.spriteOption} ${selectedSpriteIds.has(sprite.id) ? styles.selected : ''}`}
                      onClick={(e) => handleSpriteClick(sprite.id, e)}
                      title={sprite.name}
                    >
                      <canvas
                        ref={(el) => {
                          if (el) canvasRefs.current.set(sprite.id, el);
                        }}
                        width={48}
                        height={48}
                      />
                    </div>
                  ))}
                </div>
                {selectedSpriteIds.size > 0 && (
                  <div className={styles.selectionFooter}>
                    <span className={styles.selectionCount}>
                      Selected: <strong>{selectedSpriteIds.size}</strong> sprite{selectedSpriteIds.size !== 1 ? 's' : ''}
                    </span>
                    <button className="primary" onClick={handleAddSelected}>
                      Add Selected
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {mode === 'manual' && (
          <div className={styles.modalSection}>
            <div className={styles.manualRegionInputs}>
              <div className={styles.field}>
                <label>X</label>
                <input
                  type="number"
                  value={manualRegion.x}
                  onChange={(e) => setManualRegion(r => ({ ...r, x: parseInt(e.target.value) || 0 }))}
                  min={0}
                />
              </div>
              <div className={styles.field}>
                <label>Y</label>
                <input
                  type="number"
                  value={manualRegion.y}
                  onChange={(e) => setManualRegion(r => ({ ...r, y: parseInt(e.target.value) || 0 }))}
                  min={0}
                />
              </div>
              <div className={styles.field}>
                <label>Width</label>
                <input
                  type="number"
                  value={manualRegion.width}
                  onChange={(e) => setManualRegion(r => ({ ...r, width: parseInt(e.target.value) || 1 }))}
                  min={1}
                />
              </div>
              <div className={styles.field}>
                <label>Height</label>
                <input
                  type="number"
                  value={manualRegion.height}
                  onChange={(e) => setManualRegion(r => ({ ...r, height: parseInt(e.target.value) || 1 }))}
                  min={1}
                />
              </div>
            </div>
            <div className={styles.modalActions}>
              <button onClick={handleAddManual} className="primary">
                Add Frame
              </button>
            </div>
          </div>
        )}

        <div className={styles.modalActions}>
          <button onClick={onClose}>Cancel</button>
        </div>
      </div>
    </>
  );
}

function FrameTimeline({ animation }: FrameTimelineProps) {
  const { 
    selectedFrameIds, 
    setSelectedFrameIds, 
    toggleFrameSelection, 
    selectFrameRange,
    removeFrame, 
    duplicateFrame,
    reorderFrames,
    shouldOpenAddFrames,
    setShouldOpenAddFrames,
  } = useSpriteStore();
  const [showAddModal, setShowAddModal] = useState(false);

  // Auto-open add frames dialog when creating a new animation
  useEffect(() => {
    if (shouldOpenAddFrames) {
      // Use microtask to avoid synchronous setState in effect
      queueMicrotask(() => {
        setShowAddModal(true);
        setShouldOpenAddFrames(false);
      });
    }
  }, [shouldOpenAddFrames, setShouldOpenAddFrames]);

  const handleFrameClick = useCallback((frameId: string, e: React.MouseEvent) => {
    if (e.shiftKey) {
      selectFrameRange(animation.id, frameId);
    } else if (e.ctrlKey || e.metaKey) {
      toggleFrameSelection(frameId, true);
    } else {
      setSelectedFrameIds([frameId]);
    }
  }, [animation.id, selectFrameRange, toggleFrameSelection, setSelectedFrameIds]);

  const handleDeleteFrame = useCallback((frameId: string) => {
    removeFrame(animation.id, frameId);
  }, [animation.id, removeFrame]);

  const handleDuplicateFrame = useCallback((frameId: string) => {
    duplicateFrame(animation.id, frameId);
  }, [animation.id, duplicateFrame]);

  const handleMoveLeft = useCallback((index: number) => {
    if (index > 0) {
      reorderFrames(animation.id, index, index - 1);
    }
  }, [animation.id, reorderFrames]);

  const handleMoveRight = useCallback((index: number) => {
    if (index < animation.frames.length - 1) {
      reorderFrames(animation.id, index, index + 1);
    }
  }, [animation.id, animation.frames.length, reorderFrames]);

  const handleMoveTo = useCallback((fromIndex: number, toIndex: number) => {
    if (toIndex >= 0 && toIndex < animation.frames.length && fromIndex !== toIndex) {
      reorderFrames(animation.id, fromIndex, toIndex);
    }
  }, [animation.id, animation.frames.length, reorderFrames]);

  return (
    <div className={styles.timelineArea}>
      <div className={styles.timelineHeader}>
        <span className={styles.timelineTitle}>
          Frames ({animation.frames.length})
          {selectedFrameIds.length > 1 && (
            <span className={styles.selectionBadge}>{selectedFrameIds.length} selected</span>
          )}
        </span>
        <div className={styles.timelineActions}>
          <button onClick={() => setShowAddModal(true)}>
            + Add Frame
          </button>
        </div>
      </div>

      {animation.frames.length === 0 ? (
        <div className={styles.emptyTimeline}>
          No frames yet. Click "Add Frame" to add sprites to this animation.
        </div>
      ) : (
        <div className={styles.frameList}>
          {animation.frames.map((frame, index) => (
            <FrameThumbnail
              key={frame.id}
              frame={frame}
              isSelected={selectedFrameIds.includes(frame.id)}
              index={index}
              totalFrames={animation.frames.length}
              onClick={(e) => handleFrameClick(frame.id, e)}
              onDelete={() => handleDeleteFrame(frame.id)}
              onDuplicate={() => handleDuplicateFrame(frame.id)}
              onMoveLeft={() => handleMoveLeft(index)}
              onMoveRight={() => handleMoveRight(index)}
              onMoveTo={(targetIndex) => handleMoveTo(index, targetIndex)}
            />
          ))}
        </div>
      )}

      {showAddModal && (
        <AddFrameModal
          animation={animation}
          onClose={() => setShowAddModal(false)}
        />
      )}
    </div>
  );
}

export default FrameTimeline;
