import { useRef, useEffect, useState, useCallback } from 'react';
import { useSpriteStore } from '../../store/spriteStore';
import styles from '../../styles/SpritesTab.module.css';

function CanvasViewport() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [lastPanPos, setLastPanPos] = useState({ x: 0, y: 0 });

  const {
    spriteSheet,
    sprites,
    selectedSpriteId,
    setSelectedSpriteId,
    zoom,
    setZoom,
    panOffset,
    setPanOffset,
  } = useSpriteStore();

  // Load image when spriteSheet changes
  useEffect(() => {
    if (!spriteSheet) {
      // Use a microtask to avoid synchronous setState in effect
      queueMicrotask(() => setImage(null));
      return;
    }

    const img = new Image();
    img.onload = () => setImage(img);
    img.onerror = () => setImage(null);
    img.src = spriteSheet.imageData;
  }, [spriteSheet]);

  // Draw canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !image) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size to container size
    const rect = container.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Apply transformations
    ctx.save();
    ctx.translate(panOffset.x + canvas.width / 2, panOffset.y + canvas.height / 2);
    ctx.scale(zoom, zoom);

    // Draw image centered
    const imgX = -image.width / 2;
    const imgY = -image.height / 2;
    
    // Enable crisp pixel rendering for zoomed images
    ctx.imageSmoothingEnabled = zoom < 1;
    ctx.drawImage(image, imgX, imgY);

    // Draw sprite bounding boxes
    sprites.forEach((sprite) => {
      const isSelected = sprite.id === selectedSpriteId;
      
      ctx.strokeStyle = isSelected ? '#00ff88' : '#00ccff';
      ctx.lineWidth = isSelected ? 2 / zoom : 1 / zoom;
      ctx.strokeRect(
        imgX + sprite.x,
        imgY + sprite.y,
        sprite.width,
        sprite.height
      );

      // Draw selection fill for selected sprite
      if (isSelected) {
        ctx.fillStyle = 'rgba(0, 255, 136, 0.1)';
        ctx.fillRect(
          imgX + sprite.x,
          imgY + sprite.y,
          sprite.width,
          sprite.height
        );
      }
    });

    ctx.restore();
  }, [image, sprites, selectedSpriteId, zoom, panOffset]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (canvas && container) {
        const rect = container.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Handle mouse events for panning and selection
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      // Middle click or Alt+click for panning
      setIsPanning(true);
      setLastPanPos({ x: e.clientX, y: e.clientY });
      e.preventDefault();
    } else if (e.button === 0 && image) {
      // Left click for selection
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // Transform mouse coordinates to image space
      const imgX = (mouseX - canvas.width / 2 - panOffset.x) / zoom + image.width / 2;
      const imgY = (mouseY - canvas.height / 2 - panOffset.y) / zoom + image.height / 2;

      // Check if click is on any sprite
      let found = false;
      for (const sprite of sprites) {
        if (
          imgX >= sprite.x &&
          imgX <= sprite.x + sprite.width &&
          imgY >= sprite.y &&
          imgY <= sprite.y + sprite.height
        ) {
          setSelectedSpriteId(sprite.id);
          found = true;
          break;
        }
      }
      if (!found) {
        setSelectedSpriteId(null);
      }
    }
  }, [image, sprites, zoom, panOffset, setSelectedSpriteId]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning) {
      const dx = e.clientX - lastPanPos.x;
      const dy = e.clientY - lastPanPos.y;
      setPanOffset({
        x: panOffset.x + dx,
        y: panOffset.y + dy,
      });
      setLastPanPos({ x: e.clientX, y: e.clientY });
    }
  }, [isPanning, lastPanPos, panOffset, setPanOffset]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom(zoom * delta);
  }, [zoom, setZoom]);

  const handleZoomIn = () => setZoom(zoom * 1.25);
  const handleZoomOut = () => setZoom(zoom * 0.8);
  const handleZoomReset = () => {
    setZoom(1);
    setPanOffset({ x: 0, y: 0 });
  };

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: '100%', position: 'relative' }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          cursor: isPanning ? 'grabbing' : 'crosshair',
        }}
      />
      
      <div className={styles.zoomControls}>
        <button onClick={handleZoomOut} title="Zoom Out">−</button>
        <span className={styles.zoomLevel}>{Math.round(zoom * 100)}%</span>
        <button onClick={handleZoomIn} title="Zoom In">+</button>
        <button onClick={handleZoomReset} title="Reset View">⟲</button>
      </div>
    </div>
  );
}

export default CanvasViewport;

