import { useState, useCallback, useRef, useEffect } from 'react';
import { useSpriteStore } from '../../store/spriteStore';
import OriginSelector from './OriginSelector';
import FrameTimeline from './FrameTimeline';
import FramePreview from './FramePreview';
import FrameEditor from './FrameEditor';
import AnimationPlayer from './AnimationPlayer';
import SchemaEditor from './SchemaEditor';
import MetadataEditor from './MetadataEditor';
import { getPreference, setPreference } from '../../utils/preferences';
import type { Animation, OriginPoint } from '../../types';
import styles from '../../styles/AnimationsTab.module.css';

const MIN_PANEL_WIDTH = 200;
const MAX_PANEL_WIDTH = 500;

interface AnimationEditorProps {
  animation: Animation;
}

function AnimationEditor({ animation }: AnimationEditorProps) {
  const { updateAnimation, updateAnimationMetadata, selectedFrameIds } = useSpriteStore();
  const [panelWidth, setPanelWidth] = useState(() => getPreference('propertiesPanelWidth') || 280);
  const [isResizing, setIsResizing] = useState(false);
  const resizeRef = useRef<{ startX: number; startWidth: number } | null>(null);

  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    resizeRef.current = { startX: e.clientX, startWidth: panelWidth };
  }, [panelWidth]);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!resizeRef.current) return;
      const delta = resizeRef.current.startX - e.clientX;
      const newWidth = Math.min(MAX_PANEL_WIDTH, Math.max(MIN_PANEL_WIDTH, resizeRef.current.startWidth + delta));
      setPanelWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      resizeRef.current = null;
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  // Save panel width to localStorage when resizing ends
  useEffect(() => {
    if (!isResizing) {
      setPreference('propertiesPanelWidth', panelWidth);
    }
  }, [isResizing, panelWidth]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateAnimation(animation.id, { name: e.target.value });
  };

  const handleDefaultOriginChange = (origin: OriginPoint) => {
    updateAnimation(animation.id, { defaultOrigin: origin });
  };

  const handleDefaultDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const duration = Math.max(1, parseInt(e.target.value) || 1);
    updateAnimation(animation.id, { defaultDuration: duration });
  };

  const handleFpsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fps = Math.max(1, Math.min(60, parseInt(e.target.value) || 12));
    updateAnimation(animation.id, { fps });
  };

  // Find selected frames
  const selectedFrames = animation.frames.filter(f => selectedFrameIds.includes(f.id));
  const hasSelection = selectedFrames.length > 0;
  
  // For preview, show first selected frame
  const previewFrame = selectedFrames.length > 0 ? selectedFrames[0] : null;

  // Get property schema (with fallback for older animations)
  const propertySchema = animation.propertySchema || [];

  return (
    <>
      <div className={styles.editorArea}>
        <div className={styles.editorHeader}>
          <input
            type="text"
            className={styles.nameInput}
            value={animation.name}
            onChange={handleNameChange}
            placeholder="Animation name"
          />

          <div className={styles.defaultsGroup}>
            <div className={styles.defaultItem}>
              <label>Duration:</label>
              <input
                type="number"
                value={animation.defaultDuration}
                onChange={handleDefaultDurationChange}
                min={1}
                style={{ width: '50px' }}
              />
            </div>
          </div>

          <AnimationPlayer animation={animation} />

          <div className={styles.fpsGroup}>
            <label>FPS:</label>
            <input
              type="number"
              value={animation.fps}
              onChange={handleFpsChange}
              min={1}
              max={60}
              style={{ width: '50px' }}
            />
          </div>
        </div>

        <FrameTimeline animation={animation} />

        <div className={styles.previewArea}>
          <FramePreview frame={previewFrame} schema={propertySchema} />
        </div>
      </div>

      <aside 
        className={styles.propertiesPanel} 
        style={{ width: panelWidth }}
      >
        <div 
          className={`${styles.resizeHandle} ${isResizing ? styles.resizing : ''}`}
          onMouseDown={handleResizeStart}
        />
        <div className={styles.panelHeader}>
          <span className={styles.panelTitle}>
            {hasSelection 
              ? (selectedFrames.length > 1 ? `${selectedFrames.length} Frames Selected` : 'Frame Properties')
              : 'Animation Defaults'}
          </span>
        </div>

        {hasSelection ? (
          <FrameEditor 
            animationId={animation.id} 
            frames={selectedFrames} 
            schema={propertySchema}
          />
        ) : (
          <div className={styles.panelContent}>
            <div className={styles.section}>
              <div className={styles.sectionTitle}>Default Origin</div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                New frames will use this origin by default.
              </p>
              <OriginSelector
                value={animation.defaultOrigin}
                onChange={handleDefaultOriginChange}
              />
            </div>

            <div className={styles.section}>
              <div className={styles.sectionTitle}>Default Duration</div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                New frames will use this duration by default.
              </p>
              <div className={styles.fieldRow}>
                <input
                  type="number"
                  value={animation.defaultDuration}
                  onChange={handleDefaultDurationChange}
                  min={1}
                  style={{ width: '80px' }}
                />
                <span>frames</span>
              </div>
            </div>

            <div className={styles.section}>
              <div className={styles.sectionTitle}>Property Schema</div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                Define custom properties for all frames in this animation.
              </p>
              <SchemaEditor 
                animationId={animation.id} 
                schema={propertySchema}
              />
            </div>

            <div className={styles.section}>
              <div className={styles.sectionTitle}>Animation Metadata</div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                Add custom JSON metadata for this animation.
              </p>
              <MetadataEditor
                metadata={animation.metadata}
                onSave={(metadata) => updateAnimationMetadata(animation.id, metadata)}
              />
            </div>
          </div>
        )}
      </aside>
    </>
  );
}

export default AnimationEditor;
