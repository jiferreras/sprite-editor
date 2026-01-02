import { useCallback } from 'react';
import type { OriginPoint, OriginPreset } from '../../types';
import styles from '../../styles/AnimationsTab.module.css';

interface OriginSelectorProps {
  value: OriginPoint;
  onChange: (origin: OriginPoint) => void;
  compact?: boolean;
  showMixedHint?: boolean;
}

const PRESETS: OriginPreset[] = [
  'top-left', 'top', 'top-right',
  'center-left', 'center', 'center-right',
  'bottom-left', 'bottom', 'bottom-right',
];

const PRESET_LABELS: Record<OriginPreset, string> = {
  'top-left': 'TL',
  'top': 'T',
  'top-right': 'TR',
  'center-left': 'L',
  'center': 'C',
  'center-right': 'R',
  'bottom-left': 'BL',
  'bottom': 'B',
  'bottom-right': 'BR',
};

export function getOriginCoordinates(origin: OriginPoint): { x: number; y: number } {
  if (origin.custom) {
    return origin.custom;
  }
  
  const presetMap: Record<OriginPreset, { x: number; y: number }> = {
    'top-left': { x: 0, y: 0 },
    'top': { x: 0.5, y: 0 },
    'top-right': { x: 1, y: 0 },
    'center-left': { x: 0, y: 0.5 },
    'center': { x: 0.5, y: 0.5 },
    'center-right': { x: 1, y: 0.5 },
    'bottom-left': { x: 0, y: 1 },
    'bottom': { x: 0.5, y: 1 },
    'bottom-right': { x: 1, y: 1 },
  };
  
  return origin.preset ? presetMap[origin.preset] : { x: 0.5, y: 0.5 };
}

function OriginSelector({ value, onChange, compact, showMixedHint }: OriginSelectorProps) {
  const isCustom = value.custom !== null;
  
  const handlePresetClick = useCallback((preset: OriginPreset) => {
    onChange({ preset, custom: null });
  }, [onChange]);
  
  const handleCustomToggle = useCallback(() => {
    if (isCustom) {
      onChange({ preset: 'center', custom: null });
    } else {
      const coords = getOriginCoordinates(value);
      onChange({ preset: null, custom: coords });
    }
  }, [isCustom, value, onChange]);
  
  const handleCustomChange = useCallback((axis: 'x' | 'y', val: string) => {
    const num = Math.max(0, Math.min(1, parseFloat(val) || 0));
    onChange({
      preset: null,
      custom: {
        x: axis === 'x' ? num : (value.custom?.x ?? 0.5),
        y: axis === 'y' ? num : (value.custom?.y ?? 0.5),
      },
    });
  }, [value, onChange]);

  return (
    <div className={styles.originSelector}>
      {showMixedHint && (
        <div className={styles.mixedHint}>
          Values differ — selecting will apply to all
        </div>
      )}
      <div className={styles.originGrid}>
        {PRESETS.map((preset) => (
          <button
            key={preset}
            className={`${styles.originPoint} ${!isCustom && value.preset === preset ? styles.selected : ''}`}
            onClick={() => handlePresetClick(preset)}
            title={PRESET_LABELS[preset]}
            type="button"
          />
        ))}
      </div>
      
      <div className={styles.originCustom}>
        <label>
          <input
            type="checkbox"
            checked={isCustom}
            onChange={handleCustomToggle}
          />
          {' '}Custom
        </label>
      </div>
      
      {isCustom && (
        <div className={styles.originCustomInputs}>
          <div className={styles.fieldRow}>
            <span>X:</span>
            <input
              type="number"
              value={value.custom?.x ?? 0.5}
              onChange={(e) => handleCustomChange('x', e.target.value)}
              step={0.1}
              min={0}
              max={1}
            />
          </div>
          <div className={styles.fieldRow}>
            <span>Y:</span>
            <input
              type="number"
              value={value.custom?.y ?? 0.5}
              onChange={(e) => handleCustomChange('y', e.target.value)}
              step={0.1}
              min={0}
              max={1}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default OriginSelector;

