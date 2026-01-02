import { useCallback, useState } from 'react';
import { useSpriteStore, getDefaultValueForType } from '../../store/spriteStore';
import type { PropertySchema, PropertyType, PropertyValue, BoxValue, CircleValue, PixelPointValue } from '../../types';
import styles from '../../styles/AnimationsTab.module.css';

interface SchemaEditorProps {
  animationId: string;
  schema: PropertySchema[];
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  'pixel-point': 'Pixel Point',
  'percent-point': 'Percent Point',
  'box': 'Box',
  'circle': 'Circle',
  'integer': 'Integer',
  'float': 'Float',
  'string': 'String',
  'boolean': 'Boolean',
};

interface SchemaItemProps {
  property: PropertySchema;
  onUpdate: (updates: Partial<PropertySchema>) => void;
  onRemove: () => void;
}

function SchemaItem({ property, onUpdate, onRemove }: SchemaItemProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({ name: e.target.value });
  };

  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newType = e.target.value as PropertyType;
    const colorMap: Partial<Record<PropertyType, string>> = {
      'box': '#00ff88',
      'circle': '#00ccff',
      'pixel-point': '#ffaa00',
      'percent-point': '#ff66cc',
    };
    onUpdate({ 
      type: newType, 
      defaultValue: getDefaultValueForType(newType),
      color: colorMap[newType],
    });
  };

  const handleDefaultValueChange = (key: string, val: string | number | boolean) => {
    if (property.type === 'integer') {
      onUpdate({ defaultValue: parseInt(val as string) || 0 });
    } else if (property.type === 'float') {
      onUpdate({ defaultValue: parseFloat(val as string) || 0 });
    } else if (property.type === 'string') {
      onUpdate({ defaultValue: val as string });
    } else if (property.type === 'boolean') {
      onUpdate({ defaultValue: val as boolean });
    } else if (typeof property.defaultValue === 'object' && property.defaultValue !== null) {
      const currentValue = property.defaultValue as unknown as Record<string, number>;
      onUpdate({ 
        defaultValue: { ...currentValue, [key]: typeof val === 'string' ? parseFloat(val) || 0 : val } as unknown as PropertyValue
      });
    }
  };

  const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({ color: e.target.value });
  };

  const renderDefaultValueInputs = () => {
    const value = property.defaultValue;

    switch (property.type) {
      case 'pixel-point':
      case 'percent-point': {
        const pointValue = value as PixelPointValue;
        const step = property.type === 'percent-point' ? 0.1 : 1;
        const defaultColor = property.type === 'pixel-point' ? '#ffaa00' : '#ff66cc';
        return (
          <>
            <div className={styles.schemaDefaultRow}>
              <span className={styles.schemaDefaultLabel}>Default:</span>
              <label>X</label>
              <input
                type="number"
                value={pointValue.x}
                onChange={(e) => handleDefaultValueChange('x', e.target.value)}
                step={step}
                style={{ width: '50px' }}
              />
              <label>Y</label>
              <input
                type="number"
                value={pointValue.y}
                onChange={(e) => handleDefaultValueChange('y', e.target.value)}
                step={step}
                style={{ width: '50px' }}
              />
            </div>
            <div className={styles.schemaDefaultRow}>
              <label>Color</label>
              <input
                type="color"
                value={property.color || defaultColor}
                onChange={handleColorChange}
              />
            </div>
          </>
        );
      }
      
      case 'box': {
        const boxValue = value as BoxValue;
        return (
          <>
            <div className={styles.schemaDefaultRow}>
              <span className={styles.schemaDefaultLabel}>Default:</span>
              <label>X</label>
              <input
                type="number"
                value={boxValue.x}
                onChange={(e) => handleDefaultValueChange('x', e.target.value)}
                style={{ width: '40px' }}
              />
              <label>Y</label>
              <input
                type="number"
                value={boxValue.y}
                onChange={(e) => handleDefaultValueChange('y', e.target.value)}
                style={{ width: '40px' }}
              />
              <label>W</label>
              <input
                type="number"
                value={boxValue.width}
                onChange={(e) => handleDefaultValueChange('width', e.target.value)}
                min={1}
                style={{ width: '40px' }}
              />
              <label>H</label>
              <input
                type="number"
                value={boxValue.height}
                onChange={(e) => handleDefaultValueChange('height', e.target.value)}
                min={1}
                style={{ width: '40px' }}
              />
            </div>
            <div className={styles.schemaDefaultRow}>
              <label>Color</label>
              <input
                type="color"
                value={property.color || '#00ff88'}
                onChange={handleColorChange}
              />
            </div>
          </>
        );
      }
      
      case 'circle': {
        const circleValue = value as CircleValue;
        return (
          <>
            <div className={styles.schemaDefaultRow}>
              <span className={styles.schemaDefaultLabel}>Default:</span>
              <label>X</label>
              <input
                type="number"
                value={circleValue.x}
                onChange={(e) => handleDefaultValueChange('x', e.target.value)}
                style={{ width: '50px' }}
              />
              <label>Y</label>
              <input
                type="number"
                value={circleValue.y}
                onChange={(e) => handleDefaultValueChange('y', e.target.value)}
                style={{ width: '50px' }}
              />
              <label>R</label>
              <input
                type="number"
                value={circleValue.radius}
                onChange={(e) => handleDefaultValueChange('radius', e.target.value)}
                min={1}
                style={{ width: '50px' }}
              />
            </div>
            <div className={styles.schemaDefaultRow}>
              <label>Color</label>
              <input
                type="color"
                value={property.color || '#00ccff'}
                onChange={handleColorChange}
              />
            </div>
          </>
        );
      }
      
      case 'integer':
        return (
          <div className={styles.schemaDefaultRow}>
            <span className={styles.schemaDefaultLabel}>Default:</span>
            <input
              type="number"
              value={value as number}
              onChange={(e) => handleDefaultValueChange('', e.target.value)}
              step={1}
              style={{ width: '80px' }}
            />
          </div>
        );
      
      case 'float':
        return (
          <div className={styles.schemaDefaultRow}>
            <span className={styles.schemaDefaultLabel}>Default:</span>
            <input
              type="number"
              value={value as number}
              onChange={(e) => handleDefaultValueChange('', e.target.value)}
              step={0.1}
              style={{ width: '80px' }}
            />
          </div>
        );
      
      case 'string':
        return (
          <div className={styles.schemaDefaultRow}>
            <span className={styles.schemaDefaultLabel}>Default:</span>
            <input
              type="text"
              value={value as string}
              onChange={(e) => handleDefaultValueChange('', e.target.value)}
              style={{ flex: 1 }}
            />
          </div>
        );

      case 'boolean':
        return (
          <div className={styles.schemaDefaultRow}>
            <span className={styles.schemaDefaultLabel}>Default:</span>
            <label className={styles.booleanLabel}>
              <input
                type="checkbox"
                checked={value as boolean}
                onChange={(e) => handleDefaultValueChange('', e.target.checked)}
              />
              {value ? 'true' : 'false'}
            </label>
          </div>
        );
    }
  };

  return (
    <div className={styles.schemaItem}>
      <div className={styles.schemaHeader}>
        <button
          className={styles.collapseBtn}
          onClick={() => setIsCollapsed(!isCollapsed)}
          title={isCollapsed ? 'Expand' : 'Collapse'}
        >
          {isCollapsed ? '▶' : '▼'}
        </button>
        <input
          type="text"
          className={styles.schemaName}
          value={property.name}
          onChange={handleNameChange}
          placeholder="Property name"
        />
        <select 
          value={property.type} 
          onChange={handleTypeChange}
          className={styles.schemaTypeSelect}
        >
          {(Object.keys(PROPERTY_TYPE_LABELS) as PropertyType[]).map((type) => (
            <option key={type} value={type}>
              {PROPERTY_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
        <button
          className={styles.schemaDeleteBtn}
          onClick={onRemove}
          title="Delete property"
        >
          ✕
        </button>
      </div>
      {!isCollapsed && (
        <div className={styles.schemaDefaults}>
          {renderDefaultValueInputs()}
        </div>
      )}
    </div>
  );
}

interface CopySchemaModalProps {
  sourceAnimationId: string;
  onClose: () => void;
}

function CopySchemaModal({ sourceAnimationId, onClose }: CopySchemaModalProps) {
  const { animations, copySchemaToAnimations } = useSpriteStore();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const otherAnimations = animations.filter(a => a.id !== sourceAnimationId);

  const toggleAnimation = (id: string) => {
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const handleCopy = () => {
    if (selectedIds.size > 0) {
      copySchemaToAnimations(sourceAnimationId, Array.from(selectedIds));
      onClose();
    }
  };

  return (
    <>
      <div className={styles.modalOverlay} onClick={onClose} />
      <div className={styles.copySchemaModal}>
        <div className={styles.modalTitle}>Copy Schema To...</div>
        
        {otherAnimations.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>
            No other animations to copy to.
          </p>
        ) : (
          <div className={styles.copySchemaList}>
            {otherAnimations.map(anim => (
              <label key={anim.id} className={styles.copySchemaOption}>
                <input
                  type="checkbox"
                  checked={selectedIds.has(anim.id)}
                  onChange={() => toggleAnimation(anim.id)}
                />
                <span>{anim.name}</span>
                <span className={styles.copySchemaWarning}>
                  (will replace existing schema)
                </span>
              </label>
            ))}
          </div>
        )}
        
        <div className={styles.modalActions}>
          <button onClick={onClose}>Cancel</button>
          <button 
            className="primary" 
            onClick={handleCopy}
            disabled={selectedIds.size === 0}
          >
            Copy Schema
          </button>
        </div>
      </div>
    </>
  );
}

function SchemaEditor({ animationId, schema, collapsed, onToggleCollapse }: SchemaEditorProps) {
  const { addSchemaProperty, updateSchemaProperty, removeSchemaProperty } = useSpriteStore();
  const [showAddDropdown, setShowAddDropdown] = useState(false);
  const [showCopyModal, setShowCopyModal] = useState(false);

  const handleAddProperty = useCallback((type: PropertyType) => {
    addSchemaProperty(animationId, {
      name: `New ${PROPERTY_TYPE_LABELS[type]}`,
      type,
      defaultValue: getDefaultValueForType(type),
      color: type === 'box' ? '#00ff88' : type === 'circle' ? '#00ccff' : undefined,
    });
    setShowAddDropdown(false);
  }, [animationId, addSchemaProperty]);

  return (
    <div>
      {onToggleCollapse && (
        <button
          className={styles.sectionCollapseBtn}
          onClick={onToggleCollapse}
        >
          {collapsed ? '▶ Show Schema' : '▼ Hide Schema'}
        </button>
      )}
      
      {!collapsed && (
        <>
          <div className={styles.schemaList}>
            {schema.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '12px', textAlign: 'center', padding: '12px' }}>
                No custom properties defined.
              </p>
            ) : (
              schema.map((property) => (
                <SchemaItem
                  key={property.id}
                  property={property}
                  onUpdate={(updates) => updateSchemaProperty(animationId, property.id, updates)}
                  onRemove={() => removeSchemaProperty(animationId, property.id)}
                />
              ))
            )}
          </div>

          <div className={styles.schemaActions}>
            {!showAddDropdown ? (
              <button
                className={styles.addPropertyBtn}
                onClick={() => setShowAddDropdown(true)}
              >
                + Add Property
              </button>
            ) : (
              <div className={styles.addPropertyDropdown}>
                <div className={styles.propertyTypeGrid}>
                  {(Object.keys(PROPERTY_TYPE_LABELS) as PropertyType[]).map((type) => (
                    <button
                      key={type}
                      className={styles.propertyTypeBtn}
                      onClick={() => handleAddProperty(type)}
                    >
                      {PROPERTY_TYPE_LABELS[type]}
                    </button>
                  ))}
                </div>
                <button
                  style={{ marginTop: '8px', width: '100%' }}
                  onClick={() => setShowAddDropdown(false)}
                >
                  Cancel
                </button>
              </div>
            )}

            {schema.length > 0 && (
              <button
                className={styles.copySchemaBtn}
                onClick={() => setShowCopyModal(true)}
              >
                Copy Schema...
              </button>
            )}
          </div>
        </>
      )}

      {showCopyModal && (
        <CopySchemaModal
          sourceAnimationId={animationId}
          onClose={() => setShowCopyModal(false)}
        />
      )}
    </div>
  );
}

export default SchemaEditor;
