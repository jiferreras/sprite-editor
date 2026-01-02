import { useCallback } from 'react';
import { useSpriteStore } from '../../store/spriteStore';
import styles from '../../styles/AnimationsTab.module.css';

function AnimationList() {
  const {
    animations,
    selectedAnimationId,
    addAnimation,
    removeAnimation,
    setSelectedAnimationId,
  } = useSpriteStore();

  const handleAddAnimation = useCallback(() => {
    addAnimation();
  }, [addAnimation]);

  const handleDeleteAnimation = useCallback((e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    removeAnimation(id);
  }, [removeAnimation]);

  return (
    <aside className={styles.sidebar}>
      <div className={styles.sidebarHeader}>
        <span className={styles.sidebarTitle}>Animations</span>
        <button
          className={styles.addBtn}
          onClick={handleAddAnimation}
          title="New Animation"
        >
          +
        </button>
      </div>

      <div className={styles.animationList}>
        {animations.length === 0 ? (
          <div className={styles.emptyList}>
            <svg className={styles.emptyIcon} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <polygon points="5,3 19,12 5,21" />
            </svg>
            <div style={{ marginBottom: '8px' }}>No animations yet</div>
            <div style={{ fontSize: '12px' }}>
              Click + to create your first animation
            </div>
          </div>
        ) : (
          animations.map((animation) => (
            <div
              key={animation.id}
              className={`${styles.animationItem} ${selectedAnimationId === animation.id ? styles.selected : ''}`}
              onClick={() => setSelectedAnimationId(animation.id)}
            >
              <div className={styles.animationName}>{animation.name}</div>
              <span className={styles.animationMeta}>
                {animation.frames.length}f
              </span>
              <button
                className={styles.deleteBtn}
                onClick={(e) => handleDeleteAnimation(e, animation.id)}
                title="Delete animation"
              >
                ✕
              </button>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}

export default AnimationList;

