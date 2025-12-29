import { useEffect, useRef } from 'react'
import { injectSourceMapping } from '../utils/sourceMapper'

function LivePreview({ code, isAIModeActive, onElementSelect, isFullscreen }) {
  const iframeRef = useRef(null)

  // Update iframe content when code changes
  useEffect(() => {
    const iframe = iframeRef.current
    if (!iframe) return

    const doc = iframe.contentDocument || iframe.contentWindow.document
    
    // Inject source mapping attributes for tracking
    const mappedCode = injectSourceMapping(code)
    
    doc.open()
    doc.write(mappedCode)
    doc.close()
  }, [code])

  // Inject AI mode scripts when mode changes
  useEffect(() => {
    const iframe = iframeRef.current
    if (!iframe) return

    const doc = iframe.contentDocument || iframe.contentWindow.document
    const win = iframe.contentWindow

    if (isAIModeActive) {
      // Inject highlight styles
      const styleId = 'ai-mode-styles'
      if (!doc.getElementById(styleId)) {
        const style = doc.createElement('style')
        style.id = styleId
        style.textContent = `
          * {
            cursor: crosshair !important;
          }
          .ai-hover-highlight {
            outline: 2px dashed #0e639c !important;
            outline-offset: 2px !important;
            cursor: crosshair !important;
            position: relative;
          }
          .ai-hover-highlight::after {
            content: attr(data-tag-name);
            position: absolute;
            top: -20px;
            left: 0;
            background: #0e639c;
            color: white;
            padding: 2px 6px;
            font-size: 10px;
            border-radius: 3px;
            font-family: monospace;
            z-index: 10000;
            pointer-events: none;
          }
          .ai-selected-highlight {
            outline: 3px solid #4caf50 !important;
            outline-offset: 2px !important;
          }
        `
        doc.head.appendChild(style)
      }

      // Track current hovered element
      let hoveredElement = null

      // Mouse over handler
      const handleMouseOver = (e) => {
        e.stopPropagation()
        if (hoveredElement && hoveredElement !== e.target) {
          hoveredElement.classList.remove('ai-hover-highlight')
          hoveredElement.removeAttribute('data-tag-name')
        }
        hoveredElement = e.target
        if (e.target !== doc.body && e.target !== doc.documentElement) {
          e.target.classList.add('ai-hover-highlight')
          e.target.setAttribute('data-tag-name', e.target.tagName.toLowerCase())
        }
      }

      // Mouse out handler
      const handleMouseOut = (e) => {
        e.stopPropagation()
        e.target.classList.remove('ai-hover-highlight')
        e.target.removeAttribute('data-tag-name')
      }

      // Click handler
      const handleClick = (e) => {
        e.preventDefault()
        e.stopPropagation()

        const target = e.target
        if (target === doc.body || target === doc.documentElement) return

        // Remove hover highlight
        target.classList.remove('ai-hover-highlight')
        target.removeAttribute('data-tag-name')

        // Get source location from data attributes
        const sourceLine = target.getAttribute('data-source-line')
        const sourceIndex = target.getAttribute('data-source-index')

        // Clean className (remove our injected classes)
        const cleanClassName = target.className
          .replace('ai-hover-highlight', '')
          .replace('ai-selected-highlight', '')
          .trim()

        // Get outerHTML but remove our data attributes for cleaner display
        let cleanOuterHTML = target.outerHTML
          .replace(/\s*data-source-line="\d+"/g, '')
          .replace(/\s*data-source-index="\d+"/g, '')
          .replace(/\s*data-tag-name="[^"]*"/g, '')
          .replace(/\s*class="ai-hover-highlight\s*"/g, '')
          .replace(/\s*ai-hover-highlight/g, '')

        // Gather element data
        const elementData = {
          tagName: target.tagName,
          className: cleanClassName,
          id: target.id,
          textContent: target.textContent?.slice(0, 100),
          outerHTML: cleanOuterHTML,
          innerHTML: target.innerHTML,
          computedStyles: getRelevantStyles(win, target),
          xpath: getXPath(target),
          rect: target.getBoundingClientRect(),
          sourceLine: sourceLine ? parseInt(sourceLine, 10) : null,
          sourceIndex: sourceIndex ? parseInt(sourceIndex, 10) : null
        }

        onElementSelect(elementData)
      }

      // Add event listeners
      doc.body.addEventListener('mouseover', handleMouseOver, true)
      doc.body.addEventListener('mouseout', handleMouseOut, true)
      doc.body.addEventListener('click', handleClick, true)

      // Store cleanup function
      win.__aiModeCleanup = () => {
        doc.body.removeEventListener('mouseover', handleMouseOver, true)
        doc.body.removeEventListener('mouseout', handleMouseOut, true)
        doc.body.removeEventListener('click', handleClick, true)
        const style = doc.getElementById(styleId)
        if (style) style.remove()
        // Remove any lingering highlights
        doc.querySelectorAll('.ai-hover-highlight, .ai-selected-highlight').forEach(el => {
          el.classList.remove('ai-hover-highlight', 'ai-selected-highlight')
          el.removeAttribute('data-tag-name')
        })
      }
    } else {
      // Cleanup when AI mode is disabled
      if (win.__aiModeCleanup) {
        win.__aiModeCleanup()
        delete win.__aiModeCleanup
      }
    }

    // Cleanup on unmount
    return () => {
      if (win && win.__aiModeCleanup) {
        win.__aiModeCleanup()
      }
    }
  }, [isAIModeActive, onElementSelect, code])

  return (
    <div className={`preview-container ${isAIModeActive ? 'ai-mode-active' : ''} ${isFullscreen ? 'fullscreen' : ''}`}>
      <iframe
        ref={iframeRef}
        title="Live Preview"
        className="preview-iframe"
        sandbox="allow-scripts allow-same-origin"
      />
      {isAIModeActive && (
        <div className="ai-mode-border-effect"></div>
      )}
    </div>
  )
}

// Helper: Get relevant computed styles
function getRelevantStyles(win, element) {
  const computed = win.getComputedStyle(element)
  const relevantProps = [
    'color', 'background-color', 'background',
    'font-size', 'font-weight', 'font-family',
    'padding', 'margin', 'border', 'border-radius',
    'width', 'height', 'display', 'flex-direction',
    'justify-content', 'align-items', 'gap',
    'position', 'top', 'left', 'right', 'bottom',
    'box-shadow', 'text-align'
  ]
  
  const styles = {}
  relevantProps.forEach(prop => {
    const value = computed.getPropertyValue(prop)
    if (value && value !== 'none' && value !== 'normal' && value !== 'auto') {
      styles[prop] = value
    }
  })
  return styles
}

// Helper: Get XPath of element
function getXPath(element) {
  if (!element) return ''
  if (element.id) return `//*[@id="${element.id}"]`
  
  if (element.tagName.toLowerCase() === 'body') return '/html/body'
  
  let path = ''
  let current = element
  
  while (current && current.nodeType === Node.ELEMENT_NODE && current.tagName.toLowerCase() !== 'body') {
    let index = 1
    let sibling = current.previousSibling
    
    while (sibling) {
      if (sibling.nodeType === Node.ELEMENT_NODE && sibling.tagName === current.tagName) {
        index++
      }
      sibling = sibling.previousSibling
    }
    
    const tagName = current.tagName.toLowerCase()
    const pathIndex = `[${index}]`
    path = `/${tagName}${pathIndex}${path}`
    current = current.parentNode
  }
  
  return '/html/body' + path
}

export default LivePreview