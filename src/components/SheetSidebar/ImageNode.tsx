import type { ImageFileNode } from '../../types';
import styles from '../../styles/SheetSidebar.module.css';

interface ImageNodeProps {
  node: ImageFileNode;
  isActive: boolean;
  onSelect: (path: string) => void;
  onDetach: (path: string) => void;
}

function ImageNode({ node, isActive, onSelect, onDetach }: ImageNodeProps) {
  const handleClick = () => {
    onSelect(node.path);
  };

  const handleDetachClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (node.isAttached) {
      onDetach(node.path);
    }
  };

  // Get filename without extension for display
  const displayName = node.name.replace(/\.(png|webp|jpg|jpeg|gif)$/i, '');

  return (
    <div
      className={`${styles.imageRow} ${isActive ? styles.imageRowActive : ''}`}
      onClick={handleClick}
      title={node.path}
    >
      <div
        className={`${styles.attachmentIndicator} ${
          node.isAttached ? styles.attached : styles.unattached
        }`}
      />
      <span
        className={`${styles.imageName} ${
          !node.isAttached ? styles.imageNameUnattached : ''
        }`}
      >
        {displayName}
      </span>
      {node.isAttached && (
        <button
          className={styles.detachBtn}
          onClick={handleDetachClick}
          title="Detach (delete JSON)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}

export default ImageNode;

