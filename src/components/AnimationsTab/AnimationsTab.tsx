import { useSpriteStore } from '../../store/spriteStore';
import AnimationList from './AnimationList';
import AnimationEditor from './AnimationEditor';
import styles from '../../styles/AnimationsTab.module.css';

function AnimationsTab() {
  const { animations, selectedAnimationId, spriteSheet } = useSpriteStore();
  
  const selectedAnimation = animations.find(a => a.id === selectedAnimationId) || null;

  return (
    <div className={styles.container}>
      <AnimationList />

      {selectedAnimation ? (
        <AnimationEditor animation={selectedAnimation} />
      ) : (
        <div className={styles.editorArea}>
          <div className={styles.noSelection}>
            {!spriteSheet ? (
              <div style={{ textAlign: 'center' }}>
                <svg 
                  style={{ width: 64, height: 64, marginBottom: 16, stroke: 'var(--text-muted)', strokeWidth: 1.5, fill: 'none' }}
                  viewBox="0 0 24 24" 
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                  <polyline points="17,8 12,3 7,8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                <div style={{ marginBottom: 8 }}>No sprite sheet loaded</div>
                <div style={{ fontSize: 12 }}>
                  Import a PNG in the Sprites tab first
                </div>
              </div>
            ) : animations.length === 0 ? (
              <div style={{ textAlign: 'center' }}>
                <svg 
                  style={{ width: 64, height: 64, marginBottom: 16, stroke: 'var(--text-muted)', strokeWidth: 1.5, fill: 'none' }}
                  viewBox="0 0 24 24" 
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <polygon points="5,3 19,12 5,21" />
                </svg>
                <div style={{ marginBottom: 8 }}>No animations yet</div>
                <div style={{ fontSize: 12 }}>
                  Click the + button in the sidebar to create one
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <svg 
                  style={{ width: 64, height: 64, marginBottom: 16, stroke: 'var(--text-muted)', strokeWidth: 1.5, fill: 'none' }}
                  viewBox="0 0 24 24" 
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12,6 12,12 16,14" />
                </svg>
                <div style={{ marginBottom: 8 }}>Select an animation</div>
                <div style={{ fontSize: 12 }}>
                  Choose an animation from the sidebar to edit
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AnimationsTab;
