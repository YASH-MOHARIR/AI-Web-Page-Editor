import { useState, useRef, useCallback, useEffect } from 'react'
import Layout from './components/Layout'
import PromptModal from './components/PromptModal'
import Toast from './components/Toast'
import { useAIMode } from './hooks/useAIMode'
import { useFileSystem } from './hooks/useFileSystem'
import './App.scss'

function App() {
  const {
    files,
    activeFile,
    activeFileId,
    setActiveFileId,
    updateFileContent,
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
    addAIOverride,
    removeAIOverride,
    clearAllAIOverrides,
    getAIOverridesCount
  } = useFileSystem()

  const previewHTML = generatePreviewHTML()
  const folderTree = getFolderTree()
  
  const [toast, setToast] = useState(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [editHistory, setEditHistory] = useState([])
  const editorRef = useRef(null)
  const monacoRef = useRef(null)
  
  const {
    isAIModeActive,
    toggleAIMode,
    selectedElement,
    handleElementSelect,
    isModalOpen,
    closeModal,
    highlightLine
  } = useAIMode(previewHTML, activeFile)

  const handleEditorReady = (editor, monaco) => {
    editorRef.current = editor
    monacoRef.current = monaco
  }

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen(prev => !prev)
  }, [])

  /**
   * Handle AI edit submission with the new override system
   */
  const handlePromptSubmit = (prompt, elementData, result) => {
    if (!result) {
      closeModal()
      return
    }

    console.log('=== APPLYING EDIT ===')
    console.log('Result:', result)

    try {
      if (result.type === 'css-override') {
        const { className, css } = result
        
        // Find the HTML file
        const htmlFile = files.find(f => f.language === 'html' && !f.isSystemFile)
        
        if (htmlFile) {
          console.log('Found HTML file:', htmlFile.name)
          console.log('Original HTML length:', htmlFile.content.length)
          
          // Store original for undo
          const previousHTML = htmlFile.content
          
          // Add the class to the element
          const updatedHTML = addClassToElement(htmlFile.content, elementData, className)
          
          console.log('Updated HTML length:', updatedHTML.length)
          console.log('HTML changed:', previousHTML !== updatedHTML)
          
          if (previousHTML !== updatedHTML) {
            // Update HTML file with new class
            updateFileContent(htmlFile.id, updatedHTML)
            console.log('HTML file updated with new class')
          } else {
            console.warn('HTML was not modified - class may not have been added')
          }
          
          // Add CSS rule to override file
          addAIOverride(css)
          console.log('CSS added to overrides:', css)
          
          // Track for undo
          const editRecord = {
            type: 'css-override',
            className,
            css,
            elementData,
            previousHTML,
            timestamp: Date.now()
          }
          setEditHistory(prev => [...prev, editRecord])
          
          setToast({
            message: `Applied: "${prompt.slice(0, 25)}${prompt.length > 25 ? '...' : ''}" (${result.tokens} tokens)`,
            type: 'success',
            onUndo: () => undoEdit(editRecord)
          })
        } else {
          console.error('No HTML file found!')
        }
        
      } else if (result.type === 'html-edit') {
        const { html } = result
        
        const htmlFile = files.find(f => f.language === 'html' && !f.isSystemFile)
        if (htmlFile) {
          const previousContent = htmlFile.content
          const updatedHTML = replaceElementInHTML(htmlFile.content, elementData, html)
          updateFileContent(htmlFile.id, updatedHTML)
          
          const editRecord = {
            type: 'html-edit',
            previousHTML: previousContent,
            newHTML: updatedHTML,
            timestamp: Date.now()
          }
          setEditHistory(prev => [...prev, editRecord])
          
          setToast({
            message: `Applied: "${prompt.slice(0, 25)}${prompt.length > 25 ? '...' : ''}" (${result.tokens} tokens)`,
            type: 'success',
            onUndo: () => undoEdit(editRecord)
          })
        }
      }
    } catch (err) {
      console.error('Error applying changes:', err)
      setToast({
        message: 'Failed to apply changes: ' + err.message,
        type: 'error'
      })
    }
    
    closeModal()
  }

  /**
   * Undo an AI edit
   */
  const undoEdit = (editRecord) => {
    try {
      if (editRecord.type === 'css-override') {
        const htmlFile = files.find(f => f.language === 'html' && !f.isSystemFile)
        if (htmlFile && editRecord.previousHTML) {
          updateFileContent(htmlFile.id, editRecord.previousHTML)
        }
        
        removeAIOverride(editRecord.className)
        setEditHistory(prev => prev.filter(e => e.timestamp !== editRecord.timestamp))
        
        setToast({
          message: 'Changes reverted',
          type: 'info',
          duration: 2000
        })
      } else if (editRecord.type === 'html-edit') {
        const htmlFile = files.find(f => f.language === 'html' && !f.isSystemFile)
        if (htmlFile && editRecord.previousHTML) {
          updateFileContent(htmlFile.id, editRecord.previousHTML)
        }
        
        setEditHistory(prev => prev.filter(e => e.timestamp !== editRecord.timestamp))
        
        setToast({
          message: 'Changes reverted',
          type: 'info',
          duration: 2000
        })
      }
    } catch (err) {
      console.error('Error undoing edit:', err)
      setToast({
        message: 'Failed to undo: ' + err.message,
        type: 'error'
      })
    }
  }

  /**
   * Clear all AI edits
   */
  const handleClearAllEdits = () => {
    if (editHistory.length === 0 && getAIOverridesCount() === 0) {
      setToast({
        message: 'No AI edits to clear',
        type: 'info',
        duration: 2000
      })
      return
    }
    
    const htmlFile = files.find(f => f.language === 'html' && !f.isSystemFile)
    if (htmlFile) {
      let cleanHTML = htmlFile.content
      cleanHTML = cleanHTML.replace(/\s*ai-e-\d+-[a-z0-9]+/gi, '')
      cleanHTML = cleanHTML.replace(/\s*class="\s*"/g, '')
      cleanHTML = cleanHTML.replace(/\s*class='\s*'/g, '')
      updateFileContent(htmlFile.id, cleanHTML)
    }
    
    clearAllAIOverrides()
    setEditHistory([])
    
    setToast({
      message: 'All AI edits cleared',
      type: 'success',
      duration: 2000
    })
  }

  const handleToastClose = () => {
    setToast(null)
  }

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false)
      }
      
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isFullscreen])

  const overridesCount = getAIOverridesCount()

  return (
    <div className={`app ${isAIModeActive ? 'ai-mode-global' : ''} ${isFullscreen ? 'fullscreen-active' : ''}`}>
      {!isFullscreen && (
        <header className="app-header">
          <h1>AI Web Editor</h1>
          <div className="header-actions">
            {overridesCount > 0 && (
              <div className="edits-counter">
                <span className="edits-count">{overridesCount} AI edit{overridesCount !== 1 ? 's' : ''}</span>
                <button 
                  className="clear-edits-btn"
                  onClick={handleClearAllEdits}
                  title="Clear all AI edits"
                >
                  Clear
                </button>
              </div>
            )}
            
            <button 
              className={`ai-mode-btn ${isAIModeActive ? 'active' : ''}`}
              onClick={toggleAIMode}
            >
              {isAIModeActive ? '🟢 AI Mode ON' : '🤖 AI Builder Mode'}
            </button>
            <button 
              className="fullscreen-btn"
              onClick={handleToggleFullscreen}
              title="Toggle Fullscreen Preview"
            >
              ⛶
            </button>
          </div>
        </header>
      )}
      
      <Layout 
        files={files}
        activeFile={activeFile}
        activeFileId={activeFileId}
        onFileSelect={setActiveFileId}
        onFileContentChange={updateFileContent}
        onFileDelete={deleteFile}
        onFileRename={renameFile}
        onCreateFile={createNewFile}
        onCreateFolder={createNewFolder}
        onImportFiles={importFiles}
        onReset={resetToDefault}
        previewHTML={previewHTML}
        isAIModeActive={isAIModeActive}
        onToggleAIMode={toggleAIMode}
        onElementSelect={handleElementSelect}
        highlightLine={highlightLine}
        onEditorReady={handleEditorReady}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        expandedFolders={expandedFolders}
        onToggleFolder={toggleFolder}
        folderTree={folderTree}
      />

      <PromptModal
        isOpen={isModalOpen}
        onClose={closeModal}
        elementData={selectedElement}
        onSubmit={handlePromptSubmit}
        files={files}
      />

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type || 'success'}
          duration={toast.duration || 5000}
          onUndo={toast.onUndo}
          onClose={handleToastClose}
        />
      )}
    </div>
  )
}

/**
 * Add a class to an element in HTML string
 * This function finds the element in the HTML and adds the new class to it
 */
function addClassToElement(html, elementData, newClass) {
  const { tagName, className, id, outerHTML, textContent } = elementData
  const tag = tagName.toLowerCase()
  
  console.log('=== ADD CLASS TO ELEMENT ===')
  console.log('Tag:', tag)
  console.log('Existing classes:', className)
  console.log('ID:', id)
  console.log('New class to add:', newClass)
  console.log('OuterHTML preview:', outerHTML?.slice(0, 100))
  
  // Clean the outerHTML from any data attributes we added for tracking
  const cleanOuterHTML = outerHTML
    ?.replace(/\s*data-source-line="\d+"/g, '')
    ?.replace(/\s*data-source-index="\d+"/g, '')
    ?.replace(/\s*class="ai-hover-highlight\s*"/g, '')
    ?.replace(/\s*ai-hover-highlight/g, '')
    ?.trim()
  
  // STRATEGY 1: Match by ID (most reliable)
  if (id) {
    console.log('Trying Strategy 1: Match by ID')
    const idPattern = new RegExp(
      `(<${tag}\\s+[^>]*?id=["']${escapeRegex(id)}["'][^>]*?)(>)`,
      'gi'
    )
    
    if (idPattern.test(html)) {
      console.log('Found element by ID')
      idPattern.lastIndex = 0
      
      return html.replace(idPattern, (match, tagPart, closing) => {
        if (/class=["'][^"']*["']/.test(tagPart)) {
          // Has existing class - append to it
          return tagPart.replace(/class=["']([^"']*)["']/, (m, classes) => {
            return `class="${classes} ${newClass}"`
          }) + closing
        } else {
          // No class - add one
          return `${tagPart} class="${newClass}"${closing}`
        }
      })
    }
  }
  
  // STRATEGY 2: Match by class (if element has classes)
  if (className && className.trim()) {
    console.log('Trying Strategy 2: Match by class')
    const classes = className.split(' ').filter(c => c && !c.startsWith('ai-e-') && !c.startsWith('ai-hover'))
    
    if (classes.length > 0) {
      const primaryClass = classes[0]
      console.log('Primary class:', primaryClass)
      
      // Match the tag with this class
      const classPattern = new RegExp(
        `(<${tag}\\s+[^>]*?class=["'][^"']*?)(${escapeRegex(primaryClass)})([^"']*["'][^>]*?>)`,
        'gi'
      )
      
      if (classPattern.test(html)) {
        console.log('Found element by class')
        classPattern.lastIndex = 0
        
        return html.replace(classPattern, (match, before, cls, after) => {
          return `${before}${cls} ${newClass}${after}`
        })
      }
    }
  }
  
  // STRATEGY 3: Match by text content (for elements without id/class)
  if (textContent && textContent.trim()) {
    console.log('Trying Strategy 3: Match by text content')
    const shortText = textContent.trim().slice(0, 30)
    
    // Find opening tag followed by this text
    const textPattern = new RegExp(
      `(<${tag})(\\s[^>]*?>|>)(\\s*${escapeRegex(shortText)})`,
      'gi'
    )
    
    if (textPattern.test(html)) {
      console.log('Found element by text content')
      textPattern.lastIndex = 0
      
      return html.replace(textPattern, (match, tagStart, attributes, text) => {
        if (/class=["'][^"']*["']/.test(attributes)) {
          // Has existing class
          const newAttributes = attributes.replace(/class=["']([^"']*)["']/, (m, classes) => {
            return `class="${classes} ${newClass}"`
          })
          return `${tagStart}${newAttributes}${text}`
        } else if (attributes === '>') {
          // No attributes at all
          return `${tagStart} class="${newClass}">${text}`
        } else {
          // Has attributes but no class
          const newAttributes = attributes.replace(/>$/, ` class="${newClass}">`)
          return `${tagStart}${newAttributes}${text}`
        }
      })
    }
  }
  
  // STRATEGY 4: Match the exact opening tag from outerHTML
  if (cleanOuterHTML) {
    console.log('Trying Strategy 4: Match exact opening tag')
    
    // Extract opening tag from outerHTML
    const openingTagMatch = cleanOuterHTML.match(new RegExp(`^<${tag}[^>]*>`, 'i'))
    
    if (openingTagMatch) {
      const openingTag = openingTagMatch[0]
      console.log('Opening tag to find:', openingTag)
      
      // Try to find this exact tag in HTML
      const escapedTag = escapeRegex(openingTag)
      const exactPattern = new RegExp(escapedTag, 'gi')
      
      if (exactPattern.test(html)) {
        console.log('Found exact opening tag')
        exactPattern.lastIndex = 0
        
        return html.replace(exactPattern, (match) => {
          if (/class=["'][^"']*["']/.test(match)) {
            return match.replace(/class=["']([^"']*)["']/, (m, classes) => {
              return `class="${classes} ${newClass}"`
            })
          } else {
            // Add class before closing >
            return match.replace(/>$/, ` class="${newClass}">`)
          }
        })
      }
    }
  }
  
  // STRATEGY 5: Last resort - find first matching tag type
  console.log('Trying Strategy 5: First matching tag (last resort)')
  const firstTagPattern = new RegExp(`(<${tag})(\\s[^>]*>|>)`, 'i')
  
  if (firstTagPattern.test(html)) {
    console.log('Found first matching tag')
    
    return html.replace(firstTagPattern, (match, tagStart, rest) => {
      if (/class=["'][^"']*["']/.test(rest)) {
        const newRest = rest.replace(/class=["']([^"']*)["']/, (m, classes) => {
          return `class="${classes} ${newClass}"`
        })
        return `${tagStart}${newRest}`
      } else if (rest === '>') {
        return `${tagStart} class="${newClass}">`
      } else {
        return `${tagStart} class="${newClass}"${rest}`
      }
    })
  }
  
  console.error('FAILED: Could not find element to add class')
  return html
}

/**
 * Replace an element in HTML string
 */
function replaceElementInHTML(html, elementData, newElementHTML) {
  const { outerHTML } = elementData
  
  const cleanOuterHTML = outerHTML
    ?.replace(/\s*data-source-line="\d+"/g, '')
    ?.replace(/\s*data-source-index="\d+"/g, '')
    ?.replace(/\s*class="ai-hover-highlight\s*"/g, '')
    ?.replace(/\s*ai-hover-highlight/g, '')
    ?.trim()
  
  if (cleanOuterHTML && html.includes(cleanOuterHTML)) {
    return html.replace(cleanOuterHTML, newElementHTML)
  }
  
  if (outerHTML && html.includes(outerHTML)) {
    return html.replace(outerHTML, newElementHTML)
  }
  
  console.warn('Could not find element to replace')
  return html
}

/**
 * Escape special regex characters
 */
function escapeRegex(string) {
  if (!string) return ''
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export default App