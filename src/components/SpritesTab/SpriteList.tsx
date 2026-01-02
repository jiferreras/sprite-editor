import { useRef, useEffect, useCallback } from 'react';
import { useSpriteStore } from '../../store/spriteStore';
import type { Sprite } from '../../types';
import styles from '../../styles/SpriteList.module.css';

function SpriteThumbnail({ sprite }: { sprite: Sprite }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { spriteSheet } = useSpriteStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !spriteSheet) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Load image and draw sprite region
    const img = new Image();
    img.onload = () => {
      // Scale to fit 40x40 while maintaining aspect ratio
      const scale = Math.min(40 / sprite.width, 40 / sprite.height, 2);
      canvas.width = Math.floor(sprite.width * scale);
      canvas.height = Math.floor(sprite.height * scale);

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        img,
        sprite.x,
        sprite.y,
        sprite.width,
        sprite.height,
        0,
        0,
        canvas.width,
        canvas.height
      );
    };
    img.src = spriteSheet.imageData;
  }, [sprite, spriteSheet]);

  return <canvas ref={canvasRef} />;
}

function SpriteItem({ sprite }: { sprite: Sprite }) {
  const {
    selectedSpriteId,
    setSelectedSpriteId,
    updateSprite,
    removeSprite,
  } = useSpriteStore();

  const isSelected = selectedSpriteId === sprite.id;

  const handleClick = () => {
    setSelectedSpriteId(sprite.id);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateSprite(sprite.id, { name: e.target.value });
  };

  const handleWidthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.max(1, parseInt(e.target.value) || 1);
    updateSprite(sprite.id, { width: value });
  };

  const handleHeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.max(1, parseInt(e.target.value) || 1);
    updateSprite(sprite.id, { height: value });
  };

  const handleXChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.max(0, parseInt(e.target.value) || 0);
    updateSprite(sprite.id, { x: value });
  };

  const handleYChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.max(0, parseInt(e.target.value) || 0);
    updateSprite(sprite.id, { y: value });
  };

  const handleDelete = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    removeSprite(sprite.id);
  }, [removeSprite, sprite.id]);

  return (
    <div
      className={`${styles.spriteItem} ${isSelected ? styles.selected : ''}`}
      onClick={handleClick}
    >
      <div className={styles.spriteHeader}>
        <div className={styles.thumbnail}>
          <SpriteThumbnail sprite={sprite} />
        </div>
        <div className={styles.spriteInfo}>
          <div className={styles.spriteName}>{sprite.name}</div>
          <div className={styles.spriteDimensions}>
            {sprite.width}×{sprite.height} @ ({sprite.x}, {sprite.y})
          </div>
        </div>
        <button
          className={styles.deleteBtn}
          onClick={handleDelete}
          title="Delete sprite"
        >
          ✕
        </button>
      </div>

      <div className={styles.spriteDetails}>
        <div className={styles.detailRow}>
          <label>Name</label>
          <input
            type="text"
            value={sprite.name}
            onChange={handleNameChange}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
        <div className={styles.detailRow}>
          <label>Size</label>
          <div className={styles.coordsRow}>
            <input
              type="number"
              value={sprite.width}
              onChange={handleWidthChange}
              onClick={(e) => e.stopPropagation()}
              min={1}
            />
            <span>×</span>
            <input
              type="number"
              value={sprite.height}
              onChange={handleHeightChange}
              onClick={(e) => e.stopPropagation()}
              min={1}
            />
          </div>
        </div>
        <div className={styles.detailRow}>
          <label>Position</label>
          <div className={styles.coordsRow}>
            <input
              type="number"
              value={sprite.x}
              onChange={handleXChange}
              onClick={(e) => e.stopPropagation()}
              min={0}
            />
            <span>,</span>
            <input
              type="number"
              value={sprite.y}
              onChange={handleYChange}
              onClick={(e) => e.stopPropagation()}
              min={0}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function SpriteList() {
  const { sprites } = useSpriteStore();

  if (sprites.length === 0) {
    return (
      <div className={styles.emptyState}>
        <svg className={styles.emptyIcon} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <line x1="3" y1="9" x2="21" y2="9" />
          <line x1="9" y1="21" x2="9" y2="9" />
        </svg>
        <div className={styles.emptyTitle}>No sprites yet</div>
        <div className={styles.emptyHint}>Import an image and click "Slice Sprites"</div>
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {sprites.map((sprite) => (
        <SpriteItem key={sprite.id} sprite={sprite} />
      ))}
    </div>
  );
}

export default SpriteList;

