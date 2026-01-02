import { useRef, useEffect, useState, useCallback } from 'react';
import { useSpriteStore } from '../../store/spriteStore';
import { getOriginCoordinates } from '../../utils/origin';
import type { AnimationFrame, BoxValue, CircleValue, PropertySchema, PropertyValue, PixelPointValue } from '../../types';
import styles from '../../styles/AnimationsTab.module.css';

interface FramePreviewProps {
  frame: AnimationFrame | null;
  schema?: PropertySchema[];
}

const CANVAS_SIZE = 256;
const HANDLE_SIZE = 8;
const HANDLE_HIT_SIZE = 12;
const POINT_SIZE = 10;

type HandleType = 
  | { type: 'box'; propId: string; handle: 'tl' | 't' | 'tr' | 'l' | 'center' | 'r' | 'bl' | 'b' | 'br' }
  | { type: 'circle'; propId: string; handle: 'center' | 'radius' }
  | { type: 'point'; propId: string; handle: 'center' };

interface HandleInfo {
  handleType: HandleType;
  x: number;
  y: number;
  cursor: string;
}

interface VisibilityState {
  boxes: boolean;
  circles: boolean;
  points: boolean;
}

function FramePreview({ frame, schema = [] }: FramePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { spriteSheet, sprites, updateFramesPropertyValue, selectedAnimationId, selectedFrameIds } = useSpriteStore();
  
  // Zoom and pan state
  const [zoom, setZoom] = useState(2);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  
  // Visibility toggles (UI-only, not persisted)
  const [visibility, setVisibility] = useState<VisibilityState>({
    boxes: true,
    circles: true,
    points: true,
  });
  
  // Handle interaction state
  const [hoveredHandle, setHoveredHandle] = useState<HandleType | null>(null);
  const [draggingHandle, setDraggingHandle] = useState<HandleType | null>(null);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const dragStartValue = useRef<PropertyValue | null>(null);
  
  // Store computed handles for hit testing
  const handlesRef = useRef<HandleInfo[]>([]);

  // Get canvas-relative mouse position
  const getCanvasPos = useCallback((e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }, []);

  // Find handle at position
  const findHandleAt = useCallback((x: number, y: number): HandleType | null => {
    for (const handle of handlesRef.current) {
      const dx = x - handle.x;
      const dy = y - handle.y;
      if (Math.abs(dx) <= HANDLE_HIT_SIZE / 2 && Math.abs(dy) <= HANDLE_HIT_SIZE / 2) {
        return handle.handleType;
      }
    }
    return null;
  }, []);

  // Get cursor for handle
  const getCursorForHandle = useCallback((handle: HandleType | null): string => {
    if (!handle) return isHovering ? 'crosshair' : 'grab';
    if (handle.type === 'box') {
      switch (handle.handle) {
        case 'tl': case 'br': return 'nwse-resize';
        case 'tr': case 'bl': return 'nesw-resize';
        case 't': case 'b': return 'ns-resize';
        case 'l': case 'r': return 'ew-resize';
        case 'center': return 'move';
      }
    } else if (handle.type === 'circle') {
      return handle.handle === 'center' ? 'move' : 'ew-resize';
    } else if (handle.type === 'point') {
      return 'move';
    }
    return 'default';
  }, [isHovering]);

  // Handle mouse wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom(z => Math.max(0.5, Math.min(8, z * delta)));
  }, []);

  // Handle mouse down
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    const pos = getCanvasPos(e);
    const handle = findHandleAt(pos.x, pos.y);
    
    if (handle && frame && selectedAnimationId) {
      // Start dragging handle
      setDraggingHandle(handle);
      dragStartPos.current = pos;
      
      // Store initial value
      const propId = handle.propId;
      const schemaProp = schema.find(s => s.id === propId);
      if (schemaProp) {
        const value = frame.propertyValues?.[propId] ?? schemaProp.defaultValue;
        dragStartValue.current = JSON.parse(JSON.stringify(value));
      }
      e.preventDefault();
    } else if (e.button === 0 || e.button === 1) {
      // Start panning
      setIsPanning(true);
      lastMousePos.current = { x: e.clientX, y: e.clientY };
    }
  }, [getCanvasPos, findHandleAt, frame, selectedAnimationId, schema]);

  // Handle mouse move
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const pos = getCanvasPos(e);
    
    if (draggingHandle && frame && selectedAnimationId && dragStartValue.current) {
      // Calculate delta in property coordinates
      const dx = (pos.x - dragStartPos.current.x) / zoom;
      const dy = (pos.y - dragStartPos.current.y) / zoom;
      
      const propId = draggingHandle.propId;
      const schemaProp = schema.find(s => s.id === propId);
      
      if (draggingHandle.type === 'box') {
        const startVal = dragStartValue.current as BoxValue;
        const newValue: BoxValue = { ...startVal };
        
        switch (draggingHandle.handle) {
          case 'center':
            newValue.x = startVal.x + dx;
            newValue.y = startVal.y + dy;
            break;
          case 'tl':
            newValue.x = startVal.x + dx / 2;
            newValue.y = startVal.y + dy / 2;
            newValue.width = Math.max(1, startVal.width - dx);
            newValue.height = Math.max(1, startVal.height - dy);
            break;
          case 'tr':
            newValue.x = startVal.x + dx / 2;
            newValue.y = startVal.y + dy / 2;
            newValue.width = Math.max(1, startVal.width + dx);
            newValue.height = Math.max(1, startVal.height - dy);
            break;
          case 'bl':
            newValue.x = startVal.x + dx / 2;
            newValue.y = startVal.y + dy / 2;
            newValue.width = Math.max(1, startVal.width - dx);
            newValue.height = Math.max(1, startVal.height + dy);
            break;
          case 'br':
            newValue.x = startVal.x + dx / 2;
            newValue.y = startVal.y + dy / 2;
            newValue.width = Math.max(1, startVal.width + dx);
            newValue.height = Math.max(1, startVal.height + dy);
            break;
          case 't':
            newValue.y = startVal.y + dy / 2;
            newValue.height = Math.max(1, startVal.height - dy);
            break;
          case 'b':
            newValue.y = startVal.y + dy / 2;
            newValue.height = Math.max(1, startVal.height + dy);
            break;
          case 'l':
            newValue.x = startVal.x + dx / 2;
            newValue.width = Math.max(1, startVal.width - dx);
            break;
          case 'r':
            newValue.x = startVal.x + dx / 2;
            newValue.width = Math.max(1, startVal.width + dx);
            break;
        }
        
        const frameIdsToUpdate = selectedFrameIds.length > 0 ? selectedFrameIds : [frame.id];
        updateFramesPropertyValue(selectedAnimationId, frameIdsToUpdate, propId, newValue);
      } else if (draggingHandle.type === 'circle') {
        const startVal = dragStartValue.current as CircleValue;
        const newValue: CircleValue = { ...startVal };
        
        if (draggingHandle.handle === 'center') {
          newValue.x = startVal.x + dx;
          newValue.y = startVal.y + dy;
        } else {
          const distFromStart = Math.sqrt(dx * dx + dy * dy);
          const direction = dx >= 0 ? 1 : -1;
          newValue.radius = Math.max(1, startVal.radius + distFromStart * direction);
        }
        
        const frameIdsToUpdate = selectedFrameIds.length > 0 ? selectedFrameIds : [frame.id];
        updateFramesPropertyValue(selectedAnimationId, frameIdsToUpdate, propId, newValue);
      } else if (draggingHandle.type === 'point') {
        const startVal = dragStartValue.current as PixelPointValue;
        const isPercent = schemaProp?.type === 'percent-point';
        const newValue: PixelPointValue = { ...startVal };
        
        newValue.x = startVal.x + dx;
        newValue.y = startVal.y + dy;
        
        // Round pixel points to integers
        if (!isPercent) {
          newValue.x = Math.round(newValue.x);
          newValue.y = Math.round(newValue.y);
        }
        
        const frameIdsToUpdate = selectedFrameIds.length > 0 ? selectedFrameIds : [frame.id];
        updateFramesPropertyValue(selectedAnimationId, frameIdsToUpdate, propId, newValue);
      }
    } else if (isPanning) {
      const dx = e.clientX - lastMousePos.current.x;
      const dy = e.clientY - lastMousePos.current.y;
      lastMousePos.current = { x: e.clientX, y: e.clientY };
      setPan(p => ({ x: p.x + dx, y: p.y + dy }));
    } else {
      const handle = findHandleAt(pos.x, pos.y);
      setHoveredHandle(handle);
    }
  }, [getCanvasPos, draggingHandle, frame, selectedAnimationId, selectedFrameIds, zoom, updateFramesPropertyValue, isPanning, findHandleAt, schema]);

  // Handle mouse up
  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
    setDraggingHandle(null);
    dragStartValue.current = null;
  }, []);

  // Reset view
  const handleReset = useCallback(() => {
    setZoom(2);
    setPan({ x: 0, y: 0 });
  }, []);

  // Toggle visibility
  const toggleVisibility = useCallback((key: keyof VisibilityState) => {
    setVisibility(v => ({ ...v, [key]: !v[key] }));
  }, []);

  // Draw function
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;

    const checkSize = 8;

    // Draw checkerboard background
    ctx.fillStyle = '#1a1d23';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#22262e';
    for (let y = 0; y < canvas.height; y += checkSize * 2) {
      for (let x = 0; x < canvas.width; x += checkSize * 2) {
        ctx.fillRect(x, y, checkSize, checkSize);
        ctx.fillRect(x + checkSize, y + checkSize, checkSize, checkSize);
      }
    }

    // Clear handles list
    handlesRef.current = [];

    if (!frame || !spriteSheet) {
      return;
    }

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

    const originCoords = getOriginCoordinates(frame.origin);
    const canvasCenterX = CANVAS_SIZE / 2;
    const canvasCenterY = CANVAS_SIZE / 2;
    const scale = zoom;
    const scaledWidth = region.width * scale;
    const scaledHeight = region.height * scale;
    const originPxX = originCoords.x * scaledWidth;
    const originPxY = originCoords.y * scaledHeight;
    const spriteX = canvasCenterX - originPxX + pan.x;
    const spriteY = canvasCenterY - originPxY + pan.y;

    const img = new Image();
    img.onload = () => {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        img,
        region!.x, region!.y, region!.width, region!.height,
        spriteX, spriteY, scaledWidth, scaledHeight
      );

      const originOnCanvasX = canvasCenterX + pan.x;
      const originOnCanvasY = canvasCenterY + pan.y;
      const propertyValues = frame.propertyValues || {};

      // Helper to draw a square handle
      const drawHandle = (x: number, y: number, color: string, isCircle: boolean = false) => {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        
        if (isCircle) {
          ctx.beginPath();
          ctx.arc(x, y, HANDLE_SIZE / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillRect(x - HANDLE_SIZE / 2, y - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE);
          ctx.strokeRect(x - HANDLE_SIZE / 2, y - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE);
        }
      };

      // Helper to draw a point (diamond shape)
      const drawPoint = (x: number, y: number, color: string) => {
        const size = POINT_SIZE;
        
        // Draw diamond shape with translucent fill
        ctx.fillStyle = color + '66';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.moveTo(x, y - size);
        ctx.lineTo(x + size, y);
        ctx.lineTo(x, y + size);
        ctx.lineTo(x - size, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Draw center dot
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      };

      // Draw properties and handles
      schema.forEach((schemaProp) => {
        const value = propertyValues[schemaProp.id] ?? schemaProp.defaultValue;
        
        if (schemaProp.type === 'box' && visibility.boxes) {
          const box = value as BoxValue;
          // Skip if disabled
          if (box.enabled === false) return;
          const color = schemaProp.color || '#00ff88';
          
          const boxCenterX = originOnCanvasX + box.x * scale;
          const boxCenterY = originOnCanvasY + box.y * scale;
          const boxW = box.width * scale;
          const boxH = box.height * scale;
          const boxLeft = boxCenterX - boxW / 2;
          const boxTop = boxCenterY - boxH / 2;
          const boxRight = boxCenterX + boxW / 2;
          const boxBottom = boxCenterY + boxH / 2;
          
          // Draw box fill and stroke
          ctx.fillStyle = color + '33';
          ctx.fillRect(boxLeft, boxTop, boxW, boxH);
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.strokeRect(boxLeft, boxTop, boxW, boxH);
          
          // Define handle positions
          const handlePositions: Array<{ handle: 'tl' | 't' | 'tr' | 'l' | 'center' | 'r' | 'bl' | 'b' | 'br'; x: number; y: number; cursor: string }> = [
            { handle: 'tl', x: boxLeft, y: boxTop, cursor: 'nwse-resize' },
            { handle: 't', x: boxCenterX, y: boxTop, cursor: 'ns-resize' },
            { handle: 'tr', x: boxRight, y: boxTop, cursor: 'nesw-resize' },
            { handle: 'l', x: boxLeft, y: boxCenterY, cursor: 'ew-resize' },
            { handle: 'center', x: boxCenterX, y: boxCenterY, cursor: 'move' },
            { handle: 'r', x: boxRight, y: boxCenterY, cursor: 'ew-resize' },
            { handle: 'bl', x: boxLeft, y: boxBottom, cursor: 'nesw-resize' },
            { handle: 'b', x: boxCenterX, y: boxBottom, cursor: 'ns-resize' },
            { handle: 'br', x: boxRight, y: boxBottom, cursor: 'nwse-resize' },
          ];
          
          // Draw handles and store for hit testing
          handlePositions.forEach(({ handle, x, y, cursor }) => {
            drawHandle(x, y, color, handle === 'center');
            handlesRef.current.push({
              handleType: { type: 'box', propId: schemaProp.id, handle },
              x, y, cursor
            });
          });
        } else if (schemaProp.type === 'circle' && visibility.circles) {
          const circle = value as CircleValue;
          // Skip if disabled
          if (circle.enabled === false) return;
          const color = schemaProp.color || '#00ccff';
          
          const circleX = originOnCanvasX + circle.x * scale;
          const circleY = originOnCanvasY + circle.y * scale;
          const circleR = circle.radius * scale;
          
          // Draw circle fill and stroke
          ctx.fillStyle = color + '33';
          ctx.beginPath();
          ctx.arc(circleX, circleY, circleR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.stroke();
          
          // Draw handles: center and radius (right edge)
          drawHandle(circleX, circleY, color, true);
          handlesRef.current.push({
            handleType: { type: 'circle', propId: schemaProp.id, handle: 'center' },
            x: circleX, y: circleY, cursor: 'move'
          });
          
          drawHandle(circleX + circleR, circleY, color, false);
          handlesRef.current.push({
            handleType: { type: 'circle', propId: schemaProp.id, handle: 'radius' },
            x: circleX + circleR, y: circleY, cursor: 'ew-resize'
          });
        } else if ((schemaProp.type === 'pixel-point' || schemaProp.type === 'percent-point') && visibility.points) {
          const point = value as PixelPointValue;
          // Skip if disabled
          if (point.enabled === false) return;
          const defaultColor = schemaProp.type === 'pixel-point' ? '#ffaa00' : '#ff66cc';
          const color = schemaProp.color || defaultColor;
          
          const pointX = originOnCanvasX + point.x * scale;
          const pointY = originOnCanvasY + point.y * scale;
          
          // Draw point
          drawPoint(pointX, pointY, color);
          
          // Store for hit testing
          handlesRef.current.push({
            handleType: { type: 'point', propId: schemaProp.id, handle: 'center' },
            x: pointX, y: pointY, cursor: 'move'
          });
        }
      });

      // Draw origin crosshair only on hover
      if (isHovering || draggingHandle) {
        const crosshairX = canvasCenterX + pan.x;
        const crosshairY = canvasCenterY + pan.y;
        const crosshairSize = 12;
        
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(crosshairX - crosshairSize, crosshairY);
        ctx.lineTo(crosshairX + crosshairSize, crosshairY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(crosshairX, crosshairY - crosshairSize);
        ctx.lineTo(crosshairX, crosshairY + crosshairSize);
        ctx.stroke();
        
        ctx.strokeStyle = '#ff4466';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(crosshairX - crosshairSize, crosshairY);
        ctx.lineTo(crosshairX + crosshairSize, crosshairY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(crosshairX, crosshairY - crosshairSize);
        ctx.lineTo(crosshairX, crosshairY + crosshairSize);
        ctx.stroke();

        ctx.fillStyle = '#ff4466';
        ctx.beginPath();
        ctx.arc(crosshairX, crosshairY, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    img.src = spriteSheet.imageData;
  }, [frame, spriteSheet, sprites, schema, zoom, pan, isHovering, draggingHandle, visibility]);

  if (!frame) {
    return (
      <div className={styles.noPreview}>
        <svg className={styles.noPreviewIcon} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
          <path d="M21 15l-5-5L5 21" />
        </svg>
        <div>Select a frame to preview</div>
      </div>
    );
  }

  const cursor = draggingHandle 
    ? getCursorForHandle(draggingHandle)
    : isPanning 
      ? 'grabbing' 
      : hoveredHandle 
        ? getCursorForHandle(hoveredHandle)
        : 'grab';

  return (
    <div className={styles.previewContainer} ref={containerRef}>
      <div className={styles.previewControls}>
        <button 
          className={styles.previewControlBtn} 
          onClick={() => setZoom(z => Math.min(8, z * 1.25))}
          title="Zoom In"
        >
          +
        </button>
        <span className={styles.zoomLabel}>{Math.round(zoom * 100)}%</span>
        <button 
          className={styles.previewControlBtn} 
          onClick={() => setZoom(z => Math.max(0.5, z / 1.25))}
          title="Zoom Out"
        >
          −
        </button>
        <button 
          className={styles.previewControlBtn} 
          onClick={handleReset}
          title="Reset View"
        >
          ⌂
        </button>
        <span className={styles.previewSeparator}>|</span>
        <button 
          className={`${styles.previewControlBtn} ${styles.visibilityToggle} ${visibility.boxes ? styles.active : ''}`}
          onClick={() => toggleVisibility('boxes')}
          title="Toggle Boxes"
        >
          ▢
        </button>
        <button 
          className={`${styles.previewControlBtn} ${styles.visibilityToggle} ${visibility.circles ? styles.active : ''}`}
          onClick={() => toggleVisibility('circles')}
          title="Toggle Circles"
        >
          ○
        </button>
        <button 
          className={`${styles.previewControlBtn} ${styles.visibilityToggle} ${visibility.points ? styles.active : ''}`}
          onClick={() => toggleVisibility('points')}
          title="Toggle Points"
        >
          ◇
        </button>
      </div>
      <canvas
        ref={canvasRef}
        className={styles.previewCanvas}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          handleMouseUp();
          setIsHovering(false);
          setHoveredHandle(null);
        }}
        onMouseEnter={() => setIsHovering(true)}
        style={{ cursor }}
      />
    </div>
  );
}

export default FramePreview;
