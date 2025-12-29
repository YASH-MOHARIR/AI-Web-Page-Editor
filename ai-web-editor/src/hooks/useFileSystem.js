import { useState, useCallback, useEffect } from 'react'

// AI Overrides CSS file - always loaded last to override other styles
const AI_OVERRIDES_FILE = {
  id: '__ai-overrides.css',
  name: '__ai-overrides.css',
  path: '__ai-overrides.css',
  type: 'file',
  language: 'css',
  isSystemFile: false,
  content: `/* AI Web Editor - Auto-generated Overrides */
/* This file contains AI-generated style overrides */
/* Do not edit manually - changes may be overwritten */

`
}

const defaultHTMLFile = {
  id: 'index.html',
  name: 'index.html',
  path: 'index.html',
  type: 'file',
  language: 'html',
  content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Page</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="card">
    <h1>Welcome to AI Web Editor</h1>
    <p>Click any element in AI Builder Mode to edit it with natural language.</p>
    <button class="btn">Get Started</button>
  </div>
  <script src="script.js"></script>
</body>
</html>`
}

const defaultCSSFile = {
  id: 'style.css',
  name: 'style.css',
  path: 'style.css',
  type: 'file',
  language: 'css',
  content: `body {
  font-family: Arial, sans-serif;
  padding: 40px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 0;
}

.card {
  background: white;
  padding: 40px;
  border-radius: 16px;
  box-shadow: 0 10px 40px rgba(0,0,0,0.2);
  text-align: center;
  max-width: 400px;
}

h1 {
  color: #333;
  margin-bottom: 16px;
}

p {
  color: #666;
  line-height: 1.6;
}

.btn {
  margin-top: 20px;
  padding: 12px 24px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 16px;
  transition: all 0.3s ease;
}

.btn:hover {
  background: #5a6fd6;
  transform: scale(1.05);
}`
}

const defaultJSFile = {
  id: 'script.js',
  name: 'script.js',
  path: 'script.js',
  type: 'file',
  language: 'javascript',
  content: `// Add interactivity here
document.querySelector('.btn').addEventListener('click', () => {
  alert('Hello from AI Web Editor!');
});`
}

export function useFileSystem() {
  const [files, setFiles] = useState([defaultHTMLFile, defaultCSSFile, defaultJSFile, { ...AI_OVERRIDES_FILE }])
  const [activeFileId, setActiveFileId] = useState('index.html')
  const [expandedFolders, setExpandedFolders] = useState(new Set(['']))
  const [imageAssets, setImageAssets] = useState(new Map())

  const activeFile = files.find(f => f.id === activeFileId) || files[0]

  // Ensure AI overrides file exists
  useEffect(() => {
    setFiles(prev => {
      const hasOverrides = prev.some(f => f.id === AI_OVERRIDES_FILE.id)
      if (!hasOverrides) {
        return [...prev, { ...AI_OVERRIDES_FILE }]
      }
      return prev
    })
  }, [])

  const updateFileContent = useCallback((fileId, newContent) => {
    setFiles(prev => prev.map(file => 
      file.id === fileId ? { ...file, content: newContent } : file
    ))
  }, [])

  /**
   * Add CSS rule to the AI overrides file
   */
  const addAIOverride = useCallback((cssRule) => {
    setFiles(prev => prev.map(file => {
      if (file.id === AI_OVERRIDES_FILE.id) {
        return {
          ...file,
          content: file.content + cssRule + '\n\n'
        }
      }
      return file
    }))
  }, [])

  /**
   * Remove a specific AI override by class name
   */
  const removeAIOverride = useCallback((className) => {
    setFiles(prev => prev.map(file => {
      if (file.id === AI_OVERRIDES_FILE.id) {
        // Remove all rules containing this class
        const regex = new RegExp(`\\.${className}[^{]*\\{[^}]*\\}\\s*`, 'g')
        const newContent = file.content.replace(regex, '')
        // Also remove any keyframes for this class
        const keyframesRegex = new RegExp(`@keyframes\\s+${className}[^{]*\\{[^}]*\\{[^}]*\\}[^}]*\\}\\s*`, 'g')
        return {
          ...file,
          content: newContent.replace(keyframesRegex, '')
        }
      }
      return file
    }))
  }, [])

  /**
   * Clear all AI overrides
   */
  const clearAllAIOverrides = useCallback(() => {
    setFiles(prev => prev.map(file => {
      if (file.id === AI_OVERRIDES_FILE.id) {
        return { ...AI_OVERRIDES_FILE }
      }
      return file
    }))
  }, [])

  /**
   * Get the AI overrides file content
   */
  const getAIOverridesContent = useCallback(() => {
    const overridesFile = files.find(f => f.id === AI_OVERRIDES_FILE.id)
    return overridesFile?.content || ''
  }, [files])

  /**
   * Count number of AI overrides
   */
  const getAIOverridesCount = useCallback(() => {
    const content = getAIOverridesContent()
    const matches = content.match(/\.ai-e-\d+/g)
    return matches ? new Set(matches).size : 0
  }, [getAIOverridesContent])

  const addFile = useCallback((file) => {
    setFiles(prev => {
      const exists = prev.some(f => f.id === file.id)
      if (exists) {
        return prev.map(f => f.id === file.id ? { ...f, content: file.content } : f)
      }
      return [...prev, file]
    })
  }, [])

  const deleteFile = useCallback((fileId) => {
    // Don't allow deleting system files
    if (fileId === AI_OVERRIDES_FILE.id) {
      console.warn('Cannot delete AI overrides file')
      return
    }
    
    setFiles(prev => {
      const newFiles = prev.filter(f => f.id !== fileId)
      if (fileId === activeFileId && newFiles.length > 0) {
        const nonSystemFile = newFiles.find(f => !f.isSystemFile)
        setActiveFileId(nonSystemFile?.id || newFiles[0].id)
      }
      return newFiles
    })
  }, [activeFileId])

  const renameFile = useCallback((fileId, newName) => {
    // Don't allow renaming system files
    if (fileId === AI_OVERRIDES_FILE.id) {
      console.warn('Cannot rename AI overrides file')
      return
    }
    
    setFiles(prev => prev.map(file => {
      if (file.id === fileId) {
        const extension = newName.split('.').pop().toLowerCase()
        let language = 'plaintext'
        if (extension === 'html' || extension === 'htm') language = 'html'
        else if (extension === 'css') language = 'css'
        else if (extension === 'js') language = 'javascript'
        else if (extension === 'json') language = 'json'
        
        const pathParts = file.path.split('/')
        pathParts[pathParts.length - 1] = newName
        const newPath = pathParts.join('/')
        
        return { ...file, id: newPath, name: newName, path: newPath, language }
      }
      return file
    }))
    if (fileId === activeFileId) {
      setActiveFileId(newName)
    }
  }, [activeFileId])

  const toggleFolder = useCallback((folderPath) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev)
      if (newSet.has(folderPath)) {
        newSet.delete(folderPath)
      } else {
        newSet.add(folderPath)
      }
      return newSet
    })
  }, [])

  const importFiles = useCallback(async (fileList) => {
    const newFiles = []
    const newImages = new Map(imageAssets)
    const foldersToExpand = new Set(expandedFolders)
    
    for (const file of fileList) {
      const path = file.webkitRelativePath || file.name
      const extension = file.name.split('.').pop().toLowerCase()
      
      const imageExtensions = ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico', 'bmp']
      if (imageExtensions.includes(extension)) {
        const base64 = await readFileAsBase64(file)
        const mimeType = getMimeType(extension)
        newImages.set(path, `data:${mimeType};base64,${base64}`)
        continue
      }
      
      const textExtensions = ['html', 'htm', 'css', 'js', 'json', 'txt', 'md', 'xml', 'svg']
      if (!textExtensions.includes(extension)) continue
      
      const content = await readFileContent(file)
      let language = 'plaintext'
      if (extension === 'html' || extension === 'htm') language = 'html'
      else if (extension === 'css') language = 'css'
      else if (extension === 'js') language = 'javascript'
      else if (extension === 'json') language = 'json'

      newFiles.push({
        id: path,
        name: file.name,
        path: path,
        type: 'file',
        language,
        content
      })
      
      const pathParts = path.split('/')
      let currentPath = ''
      for (let i = 0; i < pathParts.length - 1; i++) {
        currentPath = currentPath ? `${currentPath}/${pathParts[i]}` : pathParts[i]
        foldersToExpand.add(currentPath)
      }
    }

    setImageAssets(newImages)
    setExpandedFolders(foldersToExpand)
    
    setFiles(prev => {
      const fileMap = new Map(prev.map(f => [f.id, f]))
      newFiles.forEach(f => fileMap.set(f.id, f))
      // Ensure AI overrides file is always present
      if (!fileMap.has(AI_OVERRIDES_FILE.id)) {
        fileMap.set(AI_OVERRIDES_FILE.id, { ...AI_OVERRIDES_FILE })
      }
      return Array.from(fileMap.values())
    })

    const htmlFile = newFiles.find(f => f.language === 'html')
    if (htmlFile) {
      setActiveFileId(htmlFile.id)
    } else if (newFiles.length > 0) {
      setActiveFileId(newFiles[0].id)
    }
  }, [imageAssets, expandedFolders])

  const generatePreviewHTML = useCallback(() => {
    const htmlFile = files.find(f => f.language === 'html' && !f.isSystemFile)
    if (!htmlFile) return '<html><body><p>No HTML file found</p></body></html>'

    let html = htmlFile.content

    // Replace image src with base64 data URLs
    imageAssets.forEach((dataUrl, imagePath) => {
      const fileName = imagePath.split('/').pop()
      const patterns = [
        new RegExp(`src=["']${escapeRegex(imagePath)}["']`, 'gi'),
        new RegExp(`src=["']${escapeRegex(fileName)}["']`, 'gi'),
        new RegExp(`src=["']\\./.*?${escapeRegex(fileName)}["']`, 'gi'),
        new RegExp(`url\\(["']?${escapeRegex(imagePath)}["']?\\)`, 'gi'),
        new RegExp(`url\\(["']?${escapeRegex(fileName)}["']?\\)`, 'gi'),
      ]
      
      patterns.forEach(pattern => {
        if (pattern.test(html)) {
          html = html.replace(pattern, (match) => {
            if (match.startsWith('src=')) {
              return `src="${dataUrl}"`
            } else {
              return `url("${dataUrl}")`
            }
          })
        }
      })
    })

    // Find and inline CSS files (excluding AI overrides for now)
    const cssFiles = files.filter(f => f.language === 'css' && f.id !== AI_OVERRIDES_FILE.id)
    cssFiles.forEach(cssFile => {
      let cssContent = cssFile.content
      
      imageAssets.forEach((dataUrl, imagePath) => {
        const fileName = imagePath.split('/').pop()
        cssContent = cssContent.replace(
          new RegExp(`url\\(["']?.*?${escapeRegex(fileName)}["']?\\)`, 'gi'),
          `url("${dataUrl}")`
        )
      })
      
      const linkRegex = new RegExp(`<link[^>]*href=["']${escapeRegex(cssFile.name)}["'][^>]*>`, 'gi')
      if (linkRegex.test(html)) {
        html = html.replace(linkRegex, `<style>\n${cssContent}\n</style>`)
      } else {
        html = html.replace('</head>', `<style>\n${cssContent}\n</style>\n</head>`)
      }
    })

    // Add AI overrides CSS LAST (so it overrides everything)
    const aiOverridesFile = files.find(f => f.id === AI_OVERRIDES_FILE.id)
    if (aiOverridesFile && aiOverridesFile.content.trim()) {
      html = html.replace('</head>', `<style id="ai-overrides">\n${aiOverridesFile.content}\n</style>\n</head>`)
    }

    // Find and inline JS files
    const jsFiles = files.filter(f => f.language === 'javascript')
    jsFiles.forEach(jsFile => {
      const scriptRegex = new RegExp(`<script[^>]*src=["']${escapeRegex(jsFile.name)}["'][^>]*>\\s*</script>`, 'gi')
      if (scriptRegex.test(html)) {
        html = html.replace(scriptRegex, `<script>\n${jsFile.content}\n</script>`)
      } else {
        html = html.replace('</body>', `<script>\n${jsFile.content}\n</script>\n</body>`)
      }
    })

    return html
  }, [files, imageAssets])

  const createNewFile = useCallback((fileName, folderPath = '') => {
    const extension = fileName.split('.').pop().toLowerCase()
    let language = 'plaintext'
    let content = ''
    
    if (extension === 'html' || extension === 'htm') {
      language = 'html'
      content = '<!DOCTYPE html>\n<html>\n<head>\n  <title></title>\n</head>\n<body>\n  \n</body>\n</html>'
    } else if (extension === 'css') {
      language = 'css'
      content = '/* Add your styles here */\n'
    } else if (extension === 'js') {
      language = 'javascript'
      content = '// Add your JavaScript here\n'
    }

    const path = folderPath ? `${folderPath}/${fileName}` : fileName

    const newFile = {
      id: path,
      name: fileName,
      path: path,
      type: 'file',
      language,
      content
    }

    addFile(newFile)
    setActiveFileId(path)
  }, [addFile])

  const createNewFolder = useCallback((folderName, parentPath = '') => {
    const path = parentPath ? `${parentPath}/${folderName}` : folderName
    setExpandedFolders(prev => new Set([...prev, path]))
  }, [])

  const resetToDefault = useCallback(() => {
    setFiles([defaultHTMLFile, defaultCSSFile, defaultJSFile, { ...AI_OVERRIDES_FILE }])
    setActiveFileId('index.html')
    setImageAssets(new Map())
    setExpandedFolders(new Set(['']))
  }, [])

  const getFolderTree = useCallback(() => {
    const tree = { name: 'root', type: 'folder', path: '', children: [] }
    
    // Filter out system files from the tree display
    const visibleFiles = files.filter(f => !f.isSystemFile)
    
    visibleFiles.forEach(file => {
      const parts = file.path.split('/')
      let current = tree
      
      for (let i = 0; i < parts.length - 1; i++) {
        const folderName = parts[i]
        const folderPath = parts.slice(0, i + 1).join('/')
        
        let folder = current.children.find(c => c.name === folderName && c.type === 'folder')
        if (!folder) {
          folder = { name: folderName, type: 'folder', path: folderPath, children: [] }
          current.children.push(folder)
        }
        current = folder
      }
      
      current.children.push({
        ...file,
        name: parts[parts.length - 1]
      })
    })
    
    const sortTree = (node) => {
      if (node.children) {
        node.children.sort((a, b) => {
          if (a.type === 'folder' && b.type !== 'folder') return -1
          if (a.type !== 'folder' && b.type === 'folder') return 1
          return a.name.localeCompare(b.name)
        })
        node.children.forEach(sortTree)
      }
    }
    sortTree(tree)
    
    return tree
  }, [files])

  return {
    files,
    activeFile,
    activeFileId,
    setActiveFileId,
    updateFileContent,
    addFile,
    deleteFile,
    renameFile,
    importFiles,
    generatePreviewHTML,
    createNewFile,
    createNewFolder,
    resetToDefault,
    expandedFolders,
    toggleFolder,
    getFolderTree,
    imageAssets,
    // AI Override specific functions
    addAIOverride,
    removeAIOverride,
    clearAllAIOverrides,
    getAIOverridesContent,
    getAIOverridesCount
  }
}

// Helper functions
function readFileContent(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => resolve(e.target.result)
    reader.onerror = (e) => reject(e)
    reader.readAsText(file)
  })
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const base64 = e.target.result.split(',')[1]
      resolve(base64)
    }
    reader.onerror = (e) => reject(e)
    reader.readAsDataURL(file)
  })
}

function getMimeType(extension) {
  const mimeTypes = {
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'gif': 'image/gif',
    'svg': 'image/svg+xml',
    'webp': 'image/webp',
    'ico': 'image/x-icon',
    'bmp': 'image/bmp'
  }
  return mimeTypes[extension] || 'application/octet-stream'
}

function escapeRegex(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}