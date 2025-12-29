import CodeEditor from './CodeEditor'
import LivePreview from './LivePreview'
import FileTree from './FileTree'
import FloatingControl from './FloatingControl'

function Layout({ 
  files,
  activeFile,
  activeFileId,
  onFileSelect,
  onFileContentChange,
  onFileDelete,
  onFileRename,
  onCreateFile,
  onCreateFolder,
  onImportFiles,
  onReset,
  previewHTML,
  isAIModeActive, 
  onToggleAIMode,
  onElementSelect, 
  highlightLine, 
  onEditorReady,
  isFullscreen,
  onToggleFullscreen,
  expandedFolders,
  onToggleFolder,
  folderTree
}) {
  return (
    <div className={`layout ${isFullscreen ? 'fullscreen-mode' : ''}`}>
      {/* File Tree Sidebar - Hidden in fullscreen */}
      {!isFullscreen && (
        <>
          <div className="panel file-panel">
            <FileTree
              files={files}
              activeFileId={activeFileId}
              onFileSelect={onFileSelect}
              onFileDelete={onFileDelete}
              onFileRename={onFileRename}
              onCreateFile={onCreateFile}
              onCreateFolder={onCreateFolder}
              onImportFiles={onImportFiles}
              onReset={onReset}
              expandedFolders={expandedFolders}
              onToggleFolder={onToggleFolder}
              folderTree={folderTree}
            />
          </div>
          <div className="divider" />
        </>
      )}

      {/* Code Editor - Hidden in fullscreen */}
      {!isFullscreen && (
        <>
          <div className="panel editor-panel">
            <div className="panel-header">
              <span className="panel-title">
                {activeFile ? `📝 ${activeFile.name}` : '📄 Code'}
              </span>
              {highlightLine && highlightLine.startLine && (
                <span className="line-indicator">Line {highlightLine.startLine}</span>
              )}
            </div>
            <div className="panel-content">
              <CodeEditor 
                code={activeFile?.content || ''} 
                language={activeFile?.language || 'html'}
                onChange={(newContent) => onFileContentChange(activeFileId, newContent)}
                highlightLine={highlightLine}
                onEditorReady={onEditorReady}
              />
            </div>
          </div>
          <div className="divider" />
        </>
      )}

      {/* Live Preview - Full width in fullscreen */}
      <div className={`panel preview-panel ${isFullscreen ? 'fullscreen' : ''}`}>
        {!isFullscreen && (
          <div className="panel-header">
            <span className="panel-title">👁️ Preview</span>
            {isAIModeActive && (
              <span className="ai-mode-indicator">Click any element to edit</span>
            )}
          </div>
        )}
        <div className="panel-content">
          <LivePreview 
            code={previewHTML} 
            isAIModeActive={isAIModeActive}
            onElementSelect={onElementSelect}
            isFullscreen={isFullscreen}
          />
        </div>
      </div>

      {/* Floating Control - Always visible */}
      <FloatingControl
        isAIModeActive={isAIModeActive}
        onToggleAIMode={onToggleAIMode}
        isFullscreen={isFullscreen}
        onToggleFullscreen={onToggleFullscreen}
      />
    </div>
  )
}

export default Layout