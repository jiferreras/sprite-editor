import { useState, useEffect, useCallback, useRef } from 'react';
import styles from '../../styles/AnimationsTab.module.css';

interface MetadataEditorProps {
  metadata: Record<string, unknown> | undefined;
  onSave: (metadata: Record<string, unknown>) => void;
  placeholder?: string;
}

// Simple syntax highlighting with spans
function highlightJson(json: string): string {
  // Escape HTML
  const escaped = json
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  
  // Apply syntax highlighting
  return escaped
    // Strings (keys and values)
    .replace(/"([^"\\]*(\\.[^"\\]*)*)"/g, (match) => {
      return `<span class="${styles.jsonString}">${match}</span>`;
    })
    // Numbers
    .replace(/\b(-?\d+\.?\d*)\b/g, `<span class="${styles.jsonNumber}">$1</span>`)
    // Booleans and null
    .replace(/\b(true|false|null)\b/g, `<span class="${styles.jsonBoolean}">$1</span>`);
}

function MetadataEditor({ metadata, onSave, placeholder = '{\n  \n}' }: MetadataEditorProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);

  // Initialize from metadata prop using microtask to avoid sync setState in effect
  useEffect(() => {
    const jsonText = metadata && Object.keys(metadata).length > 0
      ? JSON.stringify(metadata, null, 2)
      : '';
    queueMicrotask(() => {
      setText(jsonText);
      setError(null);
      setIsDirty(false);
    });
  }, [metadata]);

  // Validate JSON on change
  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setText(value);
    setIsDirty(true);

    if (value.trim() === '') {
      setError(null);
      return;
    }

    try {
      JSON.parse(value);
      setError(null);
    } catch (err) {
      if (err instanceof SyntaxError) {
        setError(err.message);
      }
    }
  }, []);

  // Sync scroll between textarea and highlight overlay
  const handleScroll = useCallback(() => {
    if (textareaRef.current && highlightRef.current) {
      highlightRef.current.scrollTop = textareaRef.current.scrollTop;
      highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  }, []);

  // Handle save
  const handleSave = useCallback(() => {
    if (text.trim() === '') {
      onSave({});
      setIsDirty(false);
      return;
    }

    try {
      const parsed = JSON.parse(text);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        setError('Metadata must be a JSON object');
        return;
      }
      onSave(parsed);
      setIsDirty(false);
    } catch (err) {
      if (err instanceof SyntaxError) {
        setError(err.message);
      }
    }
  }, [text, onSave]);

  // Format JSON
  const handleFormat = useCallback(() => {
    if (text.trim() === '') return;
    
    try {
      const parsed = JSON.parse(text);
      setText(JSON.stringify(parsed, null, 2));
      setError(null);
    } catch {
      // Don't format if invalid
    }
  }, [text]);

  // Clear
  const handleClear = useCallback(() => {
    setText('');
    setError(null);
    setIsDirty(true);
  }, []);

  const isValid = error === null;
  const isEmpty = text.trim() === '';

  return (
    <div className={styles.metadataEditor}>
      <div className={styles.metadataEditorContainer}>
        <pre
          ref={highlightRef}
          className={styles.metadataHighlight}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ 
            __html: highlightJson(text || placeholder) + '\n' 
          }}
        />
        <textarea
          ref={textareaRef}
          className={styles.metadataTextarea}
          value={text}
          onChange={handleChange}
          onScroll={handleScroll}
          placeholder={placeholder}
          spellCheck={false}
        />
      </div>
      
      {error && (
        <div className={styles.metadataError}>
          {error}
        </div>
      )}
      
      <div className={styles.metadataActions}>
        <button
          className={styles.metadataBtn}
          onClick={handleFormat}
          disabled={!isValid || isEmpty}
          title="Format JSON"
        >
          Format
        </button>
        <button
          className={styles.metadataBtn}
          onClick={handleClear}
          disabled={isEmpty}
          title="Clear"
        >
          Clear
        </button>
        <button
          className={`${styles.metadataBtn} ${styles.primary}`}
          onClick={handleSave}
          disabled={!isValid || !isDirty}
          title="Save metadata"
        >
          Save
        </button>
      </div>
    </div>
  );
}

export default MetadataEditor;

