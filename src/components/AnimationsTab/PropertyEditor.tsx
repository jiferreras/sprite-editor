import { useCallback, useState } from 'react';
import type { FrameProperty, PropertyType, PropertyValue, BoxValue, CircleValue, PixelPointValue, PercentPointValue } from '../../types';
import styles from '../../styles/AnimationsTab.module.css';

interface PropertyEditorProps {
  properties: FrameProperty[];
  onAdd: (property: Omit<FrameProperty, 'id'>) => void;
  onUpdate: (propertyId: string, updates: Partial<FrameProperty>) => void;
  onRemove: (propertyId: string) => void;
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

function getDefaultValue(type: PropertyType): PropertyValue {
  switch (type) {
    case 'pixel-point':
      return { x: 0, y: 0 };
    case 'percent-point':
      return { x: 0.5, y: 0.5 };
    case 'box':
      return { x: 0, y: 0, width: 16, height: 16 };
    case 'circle':
      return { x: 0, y: 0, radius: 8 };
    case 'integer':
      return 0;
    case 'float':
      return 0.0;
    case 'string':
      return '';
    case 'boolean':
      return false;
  }
}

interface PropertyItemProps {
  property: FrameProperty;
  onUpdate: (updates: Partial<FrameProperty>) => void;
  onRemove: () => void;
}

function PropertyItem({ property, onUpdate, onRemove }: PropertyItemProps) {
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({ name: e.target.value });
  };

  const handleValueChange = (key: string, val: string | number | boolean) => {
    if (property.type === 'integer') {
      onUpdate({ value: parseInt(val as string) || 0 });
    } else if (property.type === 'float') {
      onUpdate({ value: parseFloat(val as string) || 0 });
    } else if (property.type === 'string') {
      onUpdate({ value: val as string });
    } else if (property.type === 'boolean') {
      onUpdate({ value: val as boolean });
    } else if (typeof property.value === 'object' && property.value !== null) {
      const currentValue = property.value as { x: number; y: number; width?: number; height?: number; radius?: number };
      onUpdate({ 
        value: { ...currentValue, [key]: typeof val === 'string' ? parseFloat(val) || 0 : val } as PropertyValue
      });
    }
  };

  const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({ color: e.target.value });
  };

  const renderValueInputs = () => {
    const value = property.value;

    switch (property.type) {
      case 'pixel-point':
      case 'percent-point': {
        const pointValue = value as PixelPointValue | PercentPointValue;
        const step = property.type === 'percent-point' ? 0.1 : 1;
        return (
          <>
            <div className={styles.propertyFieldRow}>
              <label>X</label>
              <input
                type="number"
                value={pointValue.x}
                onChange={(e) => handleValueChange('x', e.target.value)}
                step={step}
              />
            </div>
            <div className={styles.propertyFieldRow}>
              <label>Y</label>
              <input
                type="number"
                value={pointValue.y}
                onChange={(e) => handleValueChange('y', e.target.value)}
                step={step}
              />
            </div>
          </>
        );
      }
      
      case 'box': {
        const boxValue = value as BoxValue;
        return (
          <>
            <div className={styles.propertyFieldRow}>
              <label>X</label>
              <input
                type="number"
                value={boxValue.x}
                onChange={(e) => handleValueChange('x', e.target.value)}
              />
              <label>Y</label>
              <input
                type="number"
                value={boxValue.y}
                onChange={(e) => handleValueChange('y', e.target.value)}
              />
            </div>
            <div className={styles.propertyFieldRow}>
              <label>W</label>
              <input
                type="number"
                value={boxValue.width}
                onChange={(e) => handleValueChange('width', e.target.value)}
                min={1}
              />
              <label>H</label>
              <input
                type="number"
                value={boxValue.height}
                onChange={(e) => handleValueChange('height', e.target.value)}
                min={1}
              />
            </div>
            <div className={styles.propertyColorRow}>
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
            <div className={styles.propertyFieldRow}>
              <label>X</label>
              <input
                type="number"
                value={circleValue.x}
                onChange={(e) => handleValueChange('x', e.target.value)}
              />
              <label>Y</label>
              <input
                type="number"
                value={circleValue.y}
                onChange={(e) => handleValueChange('y', e.target.value)}
              />
            </div>
            <div className={styles.propertyFieldRow}>
              <label>R</label>
              <input
                type="number"
                value={circleValue.radius}
                onChange={(e) => handleValueChange('radius', e.target.value)}
                min={1}
              />
            </div>
            <div className={styles.propertyColorRow}>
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
          <div className={styles.propertyFieldRow}>
            <label>Val</label>
            <input
              type="number"
              value={value as number}
              onChange={(e) => handleValueChange('', e.target.value)}
              step={1}
            />
          </div>
        );
      
      case 'float':
        return (
          <div className={styles.propertyFieldRow}>
            <label>Val</label>
            <input
              type="number"
              value={value as number}
              onChange={(e) => handleValueChange('', e.target.value)}
              step={0.1}
            />
          </div>
        );
      
      case 'string':
        return (
          <div className={styles.propertyFieldRow}>
            <label>Val</label>
            <input
              type="text"
              value={value as string}
              onChange={(e) => handleValueChange('', e.target.value)}
            />
          </div>
        );
      
      case 'boolean':
        return (
          <div className={styles.propertyFieldRow}>
            <label>
              <input
                type="checkbox"
                checked={value as boolean}
                onChange={(e) => handleValueChange('', e.target.checked)}
              />
              {value ? 'true' : 'false'}
            </label>
          </div>
        );
    }
  };

  return (
    <div className={styles.propertyItem}>
      <div className={styles.propertyHeader}>
        <input
          type="text"
          className={styles.propertyName}
          value={property.name}
          onChange={handleNameChange}
          placeholder="Property name"
        />
        <span className={styles.propertyType}>
          {PROPERTY_TYPE_LABELS[property.type]}
        </span>
        <button
          className={styles.propertyDeleteBtn}
          onClick={onRemove}
          title="Delete property"
        >
          ✕
        </button>
      </div>
      <div className={styles.propertyFields}>
        {renderValueInputs()}
      </div>
    </div>
  );
}

function PropertyEditor({ properties, onAdd, onUpdate, onRemove }: PropertyEditorProps) {
  const [showAddDropdown, setShowAddDropdown] = useState(false);

  const handleAddProperty = useCallback((type: PropertyType) => {
    onAdd({
      name: `New ${PROPERTY_TYPE_LABELS[type]}`,
      type,
      value: getDefaultValue(type),
      color: type === 'box' ? '#00ff88' : type === 'circle' ? '#00ccff' : undefined,
    });
    setShowAddDropdown(false);
  }, [onAdd]);

  return (
    <div>
      <div className={styles.propertyList}>
        {properties.map((property) => (
          <PropertyItem
            key={property.id}
            property={property}
            onUpdate={(updates) => onUpdate(property.id, updates)}
            onRemove={() => onRemove(property.id)}
          />
        ))}
      </div>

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
    </div>
  );
}

export default PropertyEditor;

