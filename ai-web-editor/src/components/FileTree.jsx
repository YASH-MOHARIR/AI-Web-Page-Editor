import { useState } from 'react'

function FileTree({ 
  files,
  activeFileId, 
  onFileSelect, 
  onFileDelete, 
  onFileRename,
  onCreateFile,
  onCreateFolder,
  onImportFiles,
  onReset,
  expandedFolders,
  onToggleFolder,
  folderTree
}) {
  const [isCreating, setIsCreating] = useState(false)
  const [createType, setCreateType] = useState('file') // 'file' or 'folder'
  const [newItemName, setNewItemName] = useState('')
  const [createInFolder, setCreateInFolder] = useState('')
  const [renamingId, setRenamingId] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [contextMenu, setContextMenu] = useState(null)

  const getFileIcon = (file) => {
    if (file.type === 'folder') return '📁'
    switch (file.language) {
      case 'html': return '🌐'
      case 'css': return '🎨'
      case 'javascript': return '⚡'
      case 'json': return '📋'
      default: return '📄'
    }
  }

  const handleCreateSubmit = (e) => {
    e.preventDefault()
    if (newItemName.trim()) {
      if (createType === 'folder') {
        onCreateFolder(newItemName.trim(), createInFolder)
      } else {
        onCreateFile(newItemName.trim(), createInFolder)
      }
      setNewItemName('')
      setIsCreating(false)
      setCreateInFolder('')
    }
  }

  const handleRenameSubmit = (e, fileId) => {
    e.preventDefault()
    if (renameValue.trim()) {
      onFileRename(fileId, renameValue.trim())
      setRenamingId(null)
      setRenameValue('')
    }
  }

  const startRename = (file) => {
    setRenamingId(file.id)
    setRenameValue(file.name)
  }

  const handleContextMenu = (e, item) => {
    e.preventDefault()
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      item
    })
  }

  const closeContextMenu = () => {
    setContextMenu(null)
  }

  const handleFileUpload = (e) => {
    const fileList = Array.from(e.target.files)
    if (fileList.length > 0) {
      onImportFiles(fileList)
    }
    e.target.value = ''
  }

  const handleFolderUpload = (e) => {
    const fileList = Array.from(e.target.files)
    if (fileList.length > 0) {
      onImportFiles(fileList)
    }
    e.target.value = ''
  }

  const startCreate = (type, folderPath = '') => {
    setCreateType(type)
    setCreateInFolder(folderPath)
    setIsCreating(true)
    closeContextMenu()
  }

  // Render a tree node (file or folder)
  const renderTreeNode = (node, depth = 0) => {
    if (node.type === 'folder') {
      const isExpanded = expandedFolders.has(node.path)
      
      return (
        <div key={node.path} className="tree-node">
          <div 
            className={`tree-item folder-item`}
            style={{ paddingLeft: `${12 + depth * 16}px` }}
            onClick={() => onToggleFolder(node.path)}
            onContextMenu={(e) => handleContextMenu(e, node)}
          >
            <span className="tree-expand-icon">
              {isExpanded ? '▼' : '▶'}
            </span>
            <span className="file-icon">{getFileIcon(node)}</span>
            <span className="file-name">{node.name}</span>
          </div>
          
          {isExpanded && node.children && (
            <div className="tree-children">
              {node.children.map(child => renderTreeNode(child, depth + 1))}
            </div>
          )}
        </div>
      )
    }

    // File node
    return (
      <div key={node.id} className="tree-node">
        {renamingId === node.id ? (
          <form 
            onSubmit={(e) => handleRenameSubmit(e, node.id)} 
            className="rename-form"
            style={{ paddingLeft: `${12 + depth * 16}px` }}
          >
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onBlur={() => setRenamingId(null)}
              autoFocus
              className="rename-input"
            />
          </form>
        ) : (
          <div 
            className={`tree-item file-item ${activeFileId === node.id ? 'active' : ''}`}
            style={{ paddingLeft: `${28 + depth * 16}px` }}
            onClick={() => onFileSelect(node.id)}
            onDoubleClick={() => startRename(node)}
            onContextMenu={(e) => handleContextMenu(e, node)}
          >
            <span className="file-icon">{getFileIcon(node)}</span>
            <span className="file-name">{node.name}</span>
            <button 
              className="file-delete-btn"
              onClick={(e) => {
                e.stopPropagation()
                onFileDelete(node.id)
              }}
              title="Delete file"
            >
              ×
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="file-tree" onClick={closeContextMenu}>
      <div className="file-tree-header">
        <span className="file-tree-title">📁 Explorer</span>
        <div className="file-tree-actions">
          <button 
            className="file-tree-btn" 
            onClick={() => startCreate('file')}
            title="New File"
          >
            +
          </button>
          <button 
            className="file-tree-btn" 
            onClick={() => startCreate('folder')}
            title="New Folder"
          >
            📁+
          </button>
        </div>
      </div>

      <div className="file-tree-content">
        {/* Render tree structure */}
        {folderTree && folderTree.children && folderTree.children.map(node => renderTreeNode(node, 0))}
        
        {/* Create New Item Form */}
        {isCreating && (
          <form onSubmit={handleCreateSubmit} className="new-file-form">
            <div className="new-file-type">
              {createType === 'folder' ? '📁 New Folder' : '📄 New File'}
              {createInFolder && <span className="create-in-path"> in /{createInFolder}</span>}
            </div>
            <input
              type="text"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder={createType === 'folder' ? 'folder-name' : 'filename.html'}
              autoFocus
              className="new-file-input"
            />
            <div className="new-file-actions">
              <button type="submit" className="new-file-btn-save">Create</button>
              <button 
                type="button" 
                className="new-file-btn-cancel"
                onClick={() => {
                  setIsCreating(false)
                  setNewItemName('')
                  setCreateInFolder('')
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Upload Section */}
      <div className="file-tree-upload">
        <label className="upload-btn">
          📄 Upload Files
          <input
            type="file"
            multiple
            accept=".html,.htm,.css,.js,.json,.png,.jpg,.jpeg,.gif,.svg,.webp"
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />
        </label>
        <label className="upload-btn">
          📁 Upload Folder
          <input
            type="file"
            webkitdirectory=""
            directory=""
            multiple
            onChange={handleFolderUpload}
            style={{ display: 'none' }}
          />
        </label>
        <button className="reset-btn" onClick={onReset}>
          🔄 Reset
        </button>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div 
          className="context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          {contextMenu.item.type === 'folder' && (
            <>
              <button onClick={() => startCreate('file', contextMenu.item.path)}>
                📄 New File Here
              </button>
              <button onClick={() => startCreate('folder', contextMenu.item.path)}>
                📁 New Folder Here
              </button>
              <div className="context-menu-divider" />
            </>
          )}
          <button onClick={() => { startRename(contextMenu.item); closeContextMenu(); }}>
            ✏️ Rename
          </button>
          {contextMenu.item.type !== 'folder' && (
            <button onClick={() => { onFileDelete(contextMenu.item.id); closeContextMenu(); }}>
              🗑️ Delete
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default FileTree