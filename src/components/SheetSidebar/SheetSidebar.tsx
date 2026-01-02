import { useCallback } from 'react';
import { useSpriteStore } from '../../store/spriteStore';
import { isProjectModeSupported } from '../../utils/project';
import FolderNode from './FolderNode';
import styles from '../../styles/SheetSidebar.module.css';

function SheetSidebar() {
  const {
    directoryHandle,
    projectManifest,
    fileTree,
    activeImagePath,
    sidebarCollapsed,
    isLoadingSheet,
    sheetLoadError,
    isDirty,
    openProject,
    refreshProject,
    selectSheet,
    detachSheet,
    toggleSidebar,
    toggleFolder,
  } = useSpriteStore();

  const isSupported = isProjectModeSupported();
  const hasProject = directoryHandle !== null;

  const handleOpenProject = useCallback(async () => {
    await openProject();
  }, [openProject]);

  const handleRefresh = useCallback(async () => {
    await refreshProject();
  }, [refreshProject]);

  const handleSelectSheet = useCallback(async (path: string) => {
    await selectSheet(path);
  }, [selectSheet]);

  const handleDetachSheet = useCallback(async (path: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to detach "${path}"?\n\nThis will delete the associated JSON file with all sprite and animation data.`
    );
    if (confirmed) {
      await detachSheet(path);
    }
  }, [detachSheet]);

  const expandedFolders = projectManifest?.settings.expandedFolders || [];

  // Not supported - don't render
  if (!isSupported) {
    return null;
  }

  return (
    <div className={`${styles.sidebar} ${sidebarCollapsed ? styles.sidebarCollapsed : ''}`}>
      {/* Header */}
      <div className={styles.sidebarHeader}>
        <div className={styles.sidebarTitle}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
            <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          <span>Sheets</span>
        </div>
        <div className={styles.headerActions}>
          {hasProject && (
            <button
              className={styles.iconBtn}
              onClick={handleRefresh}
              title="Refresh (rescan folder)"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M23 4v6h-6M1 20v-6h6" />
                <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
              </svg>
            </button>
          )}
          <button
            className={styles.iconBtn}
            onClick={toggleSidebar}
            title={sidebarCollapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {sidebarCollapsed ? (
                <path d="M13 17l5-5-5-5M6 17l5-5-5-5" />
              ) : (
                <path d="M11 17l-5-5 5-5M18 17l-5-5 5-5" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Collapsed state toggle */}
      <div className={styles.collapsedToggle}>
        <button
          className={styles.iconBtn}
          onClick={toggleSidebar}
          title="Expand sidebar (Ctrl+B)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M13 17l5-5-5-5M6 17l5-5-5-5" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className={styles.sidebarContent}>
        {/* Error banner */}
        {sheetLoadError && (
          <div className={styles.errorBanner}>
            <svg className={styles.errorIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4M12 16h.01" />
            </svg>
            <span>{sheetLoadError}</span>
          </div>
        )}

        {/* Loading state */}
        {isLoadingSheet && (
          <div className={styles.loadingOverlay}>
            <div className={styles.spinner} />
          </div>
        )}

        {/* No project open */}
        {!hasProject && (
          <div className={styles.emptyState}>
            <svg className={styles.emptyIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            </svg>
            <p className={styles.emptyText}>
              Open a project folder to manage multiple sprite sheets
            </p>
            <button className={styles.openProjectBtn} onClick={handleOpenProject}>
              Open Project
            </button>
          </div>
        )}

        {/* Project file tree */}
        {hasProject && fileTree && (
          <FolderNode
            node={fileTree}
            expandedFolders={expandedFolders}
            activeImagePath={activeImagePath}
            onToggleFolder={toggleFolder}
            onSelectSheet={handleSelectSheet}
            onDetachSheet={handleDetachSheet}
          />
        )}

        {/* Project open but no images found */}
        {hasProject && fileTree && fileTree.children.length === 0 && (
          <div className={styles.emptyState}>
            <p className={styles.emptyText}>
              No images found in this folder.
              <br />
              Add PNG, WebP, JPG, or GIF files.
            </p>
            <button className={styles.iconBtn} onClick={handleRefresh} title="Refresh">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M23 4v6h-6M1 20v-6h6" />
                <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* Footer - shows dirty indicator */}
      {hasProject && activeImagePath && (
        <div className={styles.sidebarFooter}>
          {isDirty && (
            <div style={{ fontSize: 11, color: 'var(--accent-warning)', marginBottom: 4 }}>
              Unsaved changes
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default SheetSidebar;

