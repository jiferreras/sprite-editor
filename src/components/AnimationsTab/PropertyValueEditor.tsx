import { useSpriteStore } from '../../store/spriteStore';
import type { PropertySchema, PropertyValue, BoxValue, CircleValue, PixelPointValue, AnimationFrame } from '../../types';
import styles from '../../styles/AnimationsTab.module.css';

interface PropertyValueEditorProps {
    animationId: string;
    frameIds: string[];
    schema: PropertySchema[];
    frames: AnimationFrame[];
}

interface ValueItemProps {
    schema: PropertySchema;
    value: PropertyValue;
    isMixed: boolean;
    onUpdate: (value: PropertyValue) => void;
}

function ValueItem({ schema, value, isMixed, onUpdate }: ValueItemProps) {
    const handleValueChange = (key: string, val: string | number | boolean) => {
        if (schema.type === 'integer') {
            onUpdate(parseInt(val as string) || 0);
        } else if (schema.type === 'float') {
            onUpdate(parseFloat(val as string) || 0);
        } else if (schema.type === 'string') {
            onUpdate(val as string);
        } else if (typeof value === 'object' && value !== null) {
            const currentValue = value as unknown as Record<string, number | boolean>;
            const newValue = typeof val === 'string' ? parseFloat(val) || 0 : val;
            onUpdate({ ...currentValue, [key]: newValue } as unknown as PropertyValue);
        }
    };

    // Check if this type supports enabled/disabled
    const supportsEnabled = ['pixel-point', 'percent-point', 'box', 'circle'].includes(schema.type);
    const isEnabled = supportsEnabled && typeof value === 'object' && value !== null
        ? (value as { enabled?: boolean }).enabled !== false
        : true;

    const renderValueInputs = () => {
        switch (schema.type) {
            case 'pixel-point':
            case 'percent-point': {
                const pointValue = value as PixelPointValue;
                const step = schema.type === 'percent-point' ? 0.1 : 1;
                return (
                    <div className={styles.valueInputRow}>
                        <label>X</label>
                        <input
                            type="number"
                            value={pointValue.x}
                            onChange={(e) => handleValueChange('x', e.target.value)}
                            step={step}
                            placeholder={isMixed ? 'Mixed' : undefined}
                        />
                        <label>Y</label>
                        <input
                            type="number"
                            value={pointValue.y}
                            onChange={(e) => handleValueChange('y', e.target.value)}
                            step={step}
                            placeholder={isMixed ? 'Mixed' : undefined}
                        />
                    </div>
                );
            }

            case 'box': {
                const boxValue = value as BoxValue;
                return (
                    <div className={styles.valueInputRow}>
                        <div>
                            <label>X</label>
                            <input
                                type="number"
                                value={boxValue.x}
                                onChange={(e) => handleValueChange('x', e.target.value)}
                                style={{ width: '45px' }}
                                placeholder={isMixed ? 'M' : undefined}
                            />
                            <label>Y</label>
                            <input
                                type="number"
                                value={boxValue.y}
                                onChange={(e) => handleValueChange('y', e.target.value)}
                                style={{ width: '45px' }}
                                placeholder={isMixed ? 'M' : undefined}
                            />
                        </div>
                        <div>
                            <label>W</label>
                            <input
                                type="number"
                                value={boxValue.width}
                                onChange={(e) => handleValueChange('width', e.target.value)}
                                min={1}
                                style={{ width: '45px' }}
                                placeholder={isMixed ? 'M' : undefined}
                            />
                            <label>H</label>
                            <input
                                type="number"
                                value={boxValue.height}
                                onChange={(e) => handleValueChange('height', e.target.value)}
                                min={1}
                                style={{ width: '45px' }}
                                placeholder={isMixed ? 'M' : undefined}
                            />
                        </div>
                    </div>
                );
            }

            case 'circle': {
                const circleValue = value as CircleValue;
                return (
                    <div className={styles.valueInputRow}>
                        <label>X</label>
                        <input
                            type="number"
                            value={circleValue.x}
                            onChange={(e) => handleValueChange('x', e.target.value)}
                            style={{ width: '50px' }}
                            placeholder={isMixed ? 'M' : undefined}
                        />
                        <label>Y</label>
                        <input
                            type="number"
                            value={circleValue.y}
                            onChange={(e) => handleValueChange('y', e.target.value)}
                            style={{ width: '50px' }}
                            placeholder={isMixed ? 'M' : undefined}
                        />
                        <label>R</label>
                        <input
                            type="number"
                            value={circleValue.radius}
                            onChange={(e) => handleValueChange('radius', e.target.value)}
                            min={1}
                            style={{ width: '50px' }}
                            placeholder={isMixed ? 'M' : undefined}
                        />
                    </div>
                );
            }

            case 'integer':
                return (
                    <div className={styles.valueInputRow}>
                        <input
                            type="number"
                            value={isMixed ? '' : (value as number)}
                            onChange={(e) => handleValueChange('', e.target.value)}
                            step={1}
                            style={{ width: '100px' }}
                            placeholder={isMixed ? 'Mixed' : undefined}
                        />
                    </div>
                );

            case 'float':
                return (
                    <div className={styles.valueInputRow}>
                        <input
                            type="number"
                            value={isMixed ? '' : (value as number)}
                            onChange={(e) => handleValueChange('', e.target.value)}
                            step={0.1}
                            style={{ width: '100px' }}
                            placeholder={isMixed ? 'Mixed' : undefined}
                        />
                    </div>
                );

            case 'string':
                return (
                    <div className={styles.valueInputRow}>
                        <input
                            type="text"
                            value={isMixed ? '' : (value as string)}
                            onChange={(e) => handleValueChange('', e.target.value)}
                            style={{ flex: 1 }}
                            placeholder={isMixed ? 'Mixed values' : undefined}
                        />
                    </div>
                );

            case 'boolean':
                return (
                    <div className={styles.valueInputRow}>
                        <label className={styles.booleanLabel}>
                            <input
                                type="checkbox"
                                checked={isMixed ? false : (value as boolean)}
                                onChange={(e) => onUpdate(e.target.checked)}
                            />
                            {isMixed ? 'Mixed' : (value ? 'true' : 'false')}
                        </label>
                    </div>
                );
        }
    };

    return (
        <div className={`${styles.valueItem} ${!isEnabled ? styles.valueItemDisabled : ''}`}>
            <div className={styles.valueName}>
                {supportsEnabled && (
                    <label className={styles.enabledToggle} title={isEnabled ? 'Enabled' : 'Disabled'}>
                        <input
                            type="checkbox"
                            checked={isEnabled}
                            onChange={(e) => handleValueChange('enabled', e.target.checked)}
                        />
                    </label>
                )}
                {schema.name}
                {schema.color && (
                    <span
                        className={styles.valueColorIndicator}
                        style={{ backgroundColor: schema.color }}
                    />
                )}
                {isMixed && (
                    <span className={styles.mixedIndicator}>mixed</span>
                )}
            </div>
            {renderValueInputs()}
        </div>
    );
}

function PropertyValueEditor({ animationId, frameIds, schema, frames }: PropertyValueEditorProps) {
    const { updateFramePropertyValue, updateFramesPropertyValue } = useSpriteStore();

    if (schema.length === 0) {
        return (
            <p style={{ color: 'var(--text-muted)', fontSize: '12px', textAlign: 'center', padding: '12px' }}>
                No custom properties defined for this animation.
            </p>
        );
    }

    // Get property value for display - use first frame's value, check if mixed
    const getPropertyInfo = (propId: string, defaultValue: PropertyValue): { value: PropertyValue; isMixed: boolean } => {
        if (frames.length === 0) {
            return { value: defaultValue, isMixed: false };
        }

        const firstValue = frames[0].propertyValues?.[propId] ?? defaultValue;

        if (frames.length === 1) {
            return { value: firstValue, isMixed: false };
        }

        // Check if all frames have the same value
        const isMixed = frames.some(f => {
            const val = f.propertyValues?.[propId] ?? defaultValue;
            return JSON.stringify(val) !== JSON.stringify(firstValue);
        });

        return { value: firstValue, isMixed };
    };

    const handleUpdate = (propId: string, value: PropertyValue) => {
        if (frameIds.length === 1) {
            updateFramePropertyValue(animationId, frameIds[0], propId, value);
        } else {
            updateFramesPropertyValue(animationId, frameIds, propId, value);
        }
    };

    return (
        <div className={styles.valueList}>
            {schema.map((prop) => {
                const { value, isMixed } = getPropertyInfo(prop.id, prop.defaultValue);
                return (
                    <ValueItem
                        key={prop.id}
                        schema={prop}
                        value={value}
                        isMixed={isMixed}
                        onUpdate={(newValue) => handleUpdate(prop.id, newValue)}
                    />
                );
            })}
        </div>
    );
}

export default PropertyValueEditor;
