import type { FolderNode as FolderNodeType, ImageFileNode } from '../../types';
import ImageNode from './ImageNode';
import styles from '../../styles/SheetSidebar.module.css';

interface FolderNodeProps {
  node: FolderNodeType;
  expandedFolders: string[];
  activeImagePath: string | null;
  onToggleFolder: (path: string) => void;
  onSelectSheet: (path: string) => void;
  onDetachSheet: (path: string) => void;
  depth?: number;
}

function FolderNode({
  node,
  expandedFolders,
  activeImagePath,
  onToggleFolder,
  onSelectSheet,
  onDetachSheet,
  depth = 0,
}: FolderNodeProps) {
  const isExpanded = expandedFolders.includes(node.path) || node.path === '';
  const isRoot = node.path === '';

  const handleFolderClick = () => {
    if (!isRoot) {
      onToggleFolder(node.path);
    }
  };

  return (
    <div className={styles.treeNode}>
      {/* Folder header (not shown for root) */}
      {!isRoot && (
        <div
          className={styles.folderRow}
          onClick={handleFolderClick}
          style={{ paddingLeft: 12 + depth * 12 }}
        >
          <svg
            className={`${styles.folderIcon} ${isExpanded ? styles.folderIconExpanded : ''}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M9 18l6-6-6-6" />
          </svg>
          <span className={styles.folderName}>{node.name}</span>
        </div>
      )}

      {/* Children */}
      {isExpanded && (
        <div className={!isRoot ? styles.folderChildren : undefined}>
          {node.children.map((child) => {
            if (child.type === 'folder') {
              return (
                <FolderNode
                  key={child.path}
                  node={child}
                  expandedFolders={expandedFolders}
                  activeImagePath={activeImagePath}
                  onToggleFolder={onToggleFolder}
                  onSelectSheet={onSelectSheet}
                  onDetachSheet={onDetachSheet}
                  depth={isRoot ? 0 : depth + 1}
                />
              );
            } else {
              return (
                <div
                  key={child.path}
                  style={{ paddingLeft: isRoot ? 0 : (depth + 1) * 12 }}
                >
                  <ImageNode
                    node={child as ImageFileNode}
                    isActive={activeImagePath === child.path}
                    onSelect={onSelectSheet}
                    onDetach={onDetachSheet}
                  />
                </div>
              );
            }
          })}
        </div>
      )}
    </div>
  );
}

export default FolderNode;

