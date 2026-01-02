import { useState } from 'react';
import { useSpriteStore } from '../../store/spriteStore';
import OriginSelector from './OriginSelector';
import PropertyValueEditor from './PropertyValueEditor';
import SchemaEditor from './SchemaEditor';
import MetadataEditor from './MetadataEditor';
import type { AnimationFrame, OriginPoint, PropertySchema, PropertyValue } from '../../types';
import styles from '../../styles/AnimationsTab.module.css';

interface FrameEditorProps {
  animationId: string;
  frames: AnimationFrame[];
  schema: PropertySchema[];
}

type EditorTab = 'properties' | 'metadata';

function FrameEditor({ animationId, frames, schema }: FrameEditorProps) {
  const { updateFrame, updateFrames, setFramesPropertyValues, updateFrameMetadata } = useSpriteStore();
  const [copiedValues, setCopiedValues] = useState<Record<string, PropertyValue> | null>(null);
  const [schemaCollapsed, setSchemaCollapsed] = useState(true);
  const [activeTab, setActiveTab] = useState<EditorTab>('properties');

  const isMultiSelect = frames.length > 1;
  const singleFrame = frames.length === 1 ? frames[0] : null;
  const frameIds = frames.map(f => f.id);

  const handleOriginChange = (origin: OriginPoint) => {
    if (isMultiSelect) {
      updateFrames(animationId, frameIds, { origin });
    } else if (singleFrame) {
      updateFrame(animationId, singleFrame.id, { origin });
    }
  };

  const handleDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const duration = Math.max(1, parseInt(e.target.value) || 1);
    if (isMultiSelect) {
      updateFrames(animationId, frameIds, { duration });
    } else if (singleFrame) {
      updateFrame(animationId, singleFrame.id, { duration });
    }
  };

  const handleCopyValues = () => {
    if (singleFrame) {
      setCopiedValues(singleFrame.propertyValues || {});
    }
  };

  const handlePasteValues = () => {
    if (copiedValues && frames.length > 0) {
      setFramesPropertyValues(animationId, frameIds, copiedValues);
    }
  };

  const handleMetadataSave = (metadata: Record<string, unknown>) => {
    if (singleFrame) {
      updateFrameMetadata(animationId, singleFrame.id, metadata);
    }
  };

  // Get frame source info
  const getSourceInfo = (frame: AnimationFrame) => {
    const { sprites } = useSpriteStore.getState();
    if (frame.spriteId) {
      const sprite = sprites.find(s => s.id === frame.spriteId);
      return sprite ? sprite.name : 'Unknown Sprite';
    } else if (frame.manualRegion) {
      const r = frame.manualRegion;
      return `Region (${r.x}, ${r.y}, ${r.width}×${r.height})`;
    }
    return 'Manual Region';
  };

  // Check if all selected frames have the same value
  const getMixedValue = <T,>(getter: (f: AnimationFrame) => T): T | 'mixed' => {
    if (frames.length === 0) return 'mixed';
    const first = getter(frames[0]);
    for (let i = 1; i < frames.length; i++) {
      if (JSON.stringify(getter(frames[i])) !== JSON.stringify(first)) {
        return 'mixed';
      }
    }
    return first;
  };

  const durationValue = getMixedValue(f => f.duration);
  const originValue = getMixedValue(f => f.origin);

  return (
    <div className={styles.panelContent}>
      <div className={styles.editorTabs}>
        <button
          className={`${styles.editorTab} ${activeTab === 'properties' ? styles.active : ''}`}
          onClick={() => setActiveTab('properties')}
        >
          Properties
        </button>
        <button
          className={`${styles.editorTab} ${activeTab === 'metadata' ? styles.active : ''}`}
          onClick={() => setActiveTab('metadata')}
        >
          Metadata
        </button>
      </div>

      {activeTab === 'properties' && (
        <>
          {isMultiSelect ? (
            <div className={styles.section}>
              <div className={styles.sectionTitle}>Multi-Selection</div>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Editing {frames.length} frames. Changes apply to all selected.
              </div>
            </div>
          ) : singleFrame && (
            <div className={styles.section}>
              <div className={styles.sectionTitle}>Frame Source</div>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                {getSourceInfo(singleFrame)}
              </div>
            </div>
          )}

          <div className={styles.section}>
            <div className={styles.sectionTitle}>Duration</div>
            <div className={styles.field}>
              <div className={styles.fieldRow}>
                <input
                  type="number"
                  value={durationValue === 'mixed' ? '' : durationValue}
                  onChange={handleDurationChange}
                  min={1}
                  placeholder={durationValue === 'mixed' ? 'Mixed' : undefined}
                  style={{ width: '80px' }}
                />
                <span>frames</span>
              </div>
            </div>
          </div>

          <div className={styles.section}>
            <div className={styles.sectionTitle}>Origin Point</div>
            <OriginSelector
              value={originValue === 'mixed' ? { preset: 'center', custom: null } : originValue}
              onChange={handleOriginChange}
              showMixedHint={originValue === 'mixed'}
            />
          </div>

          <div className={styles.section}>
            <div className={styles.sectionTitle}>
              Property Schema
              <span className={styles.sectionHint}>(Animation-wide)</span>
            </div>
            <SchemaEditor 
              animationId={animationId} 
              schema={schema} 
              collapsed={schemaCollapsed}
              onToggleCollapse={() => setSchemaCollapsed(!schemaCollapsed)}
            />
          </div>

          {schema.length > 0 && (
            <div className={styles.section}>
              <div className={styles.sectionTitle}>
                Custom Properties
                <div className={styles.copyPasteButtons}>
                  {singleFrame && (
                    <button
                      className={styles.copyPasteBtn}
                      onClick={handleCopyValues}
                      title="Copy property values from this frame"
                    >
                      Copy
                    </button>
                  )}
                  {copiedValues && (
                    <button
                      className={styles.copyPasteBtn}
                      onClick={handlePasteValues}
                      title="Paste property values to selected frame(s)"
                    >
                      Paste
                    </button>
                  )}
                </div>
              </div>
              <PropertyValueEditor
                animationId={animationId}
                frameIds={frameIds}
                schema={schema}
                frames={frames}
              />
            </div>
          )}
        </>
      )}

      {activeTab === 'metadata' && (
        <div className={styles.section}>
          {isMultiSelect ? (
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', padding: '20px 0', textAlign: 'center' }}>
              Select a single frame to edit its metadata
            </div>
          ) : singleFrame ? (
            <>
              <div className={styles.sectionTitle}>Frame Metadata</div>
              <MetadataEditor
                metadata={singleFrame.metadata}
                onSave={handleMetadataSave}
              />
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default FrameEditor;
