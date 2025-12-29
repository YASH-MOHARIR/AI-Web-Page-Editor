import { useState, useRef, useEffect } from 'react'

function FloatingControl({ 
  isAIModeActive, 
  onToggleAIMode, 
  isFullscreen, 
  onToggleFullscreen 
}) {
  const [position, setPosition] = useState({ x: 20, y: 20 })
  const [isDragging, setIsDragging] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const dragRef = useRef(null)
  const offsetRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDragging) return
      
      setPosition({
        x: e.clientX - offsetRef.current.x,
        y: e.clientY - offsetRef.current.y
      })
    }

    const handleMouseUp = () => {
      setIsDragging(false)
    }

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging])

  const handleMouseDown = (e) => {
    if (e.target.closest('.floating-btn')) return // Don't drag when clicking buttons
    
    setIsDragging(true)
    const rect = dragRef.current.getBoundingClientRect()
    offsetRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    }
  }

  return (
    <div
      ref={dragRef}
      className={`floating-control ${isExpanded ? 'expanded' : ''} ${isDragging ? 'dragging' : ''}`}
      style={{
        left: position.x,
        top: position.y
      }}
      onMouseDown={handleMouseDown}
    >
      <div className="floating-handle" title="Drag to move">
        ⋮⋮
      </div>

      <button
        className={`floating-btn ai-toggle ${isAIModeActive ? 'active' : ''}`}
        onClick={onToggleAIMode}
        title={isAIModeActive ? 'Disable AI Mode' : 'Enable AI Mode'}
      >
        {isAIModeActive ? '🟢' : '🤖'}
      </button>

      <button
        className={`floating-btn fullscreen-toggle`}
        onClick={onToggleFullscreen}
        title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Preview'}
      >
        {isFullscreen ? '⊙' : '⛶'}
      </button>

      <button
        className="floating-btn expand-toggle"
        onClick={() => setIsExpanded(!isExpanded)}
        title={isExpanded ? 'Collapse' : 'Expand'}
      >
        {isExpanded ? '◂' : '▸'}
      </button>

      {isExpanded && (
        <div className="floating-expanded-content">
          <div className="floating-status">
            <span className={`status-dot ${isAIModeActive ? 'active' : ''}`}></span>
            <span>{isAIModeActive ? 'AI Mode ON' : 'AI Mode OFF'}</span>
          </div>
          <p className="floating-hint">
            {isAIModeActive 
              ? 'Click any element in preview to edit' 
              : 'Enable AI Mode to start editing'}
          </p>
        </div>
      )}
    </div>
  )
}

export default FloatingControl