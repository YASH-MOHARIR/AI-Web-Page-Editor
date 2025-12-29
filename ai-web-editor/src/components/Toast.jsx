import { useEffect, useState } from 'react'

function Toast({ message, type = 'success', duration = 5000, onUndo, onClose }) {
  const [isVisible, setIsVisible] = useState(true)
  const [progress, setProgress] = useState(100)

  useEffect(() => {
    if (!isVisible) return

    const startTime = Date.now()
    const endTime = startTime + duration

    const updateProgress = () => {
      const now = Date.now()
      const remaining = Math.max(0, endTime - now)
      const newProgress = (remaining / duration) * 100
      
      setProgress(newProgress)

      if (remaining > 0) {
        requestAnimationFrame(updateProgress)
      } else {
        handleClose()
      }
    }

    const animationFrame = requestAnimationFrame(updateProgress)

    return () => cancelAnimationFrame(animationFrame)
  }, [duration, isVisible])

  const handleClose = () => {
    setIsVisible(false)
    if (onClose) onClose()
  }

  const handleUndo = () => {
    if (onUndo) onUndo()
    handleClose()
  }

  if (!isVisible) return null

  return (
    <div className={`toast toast-${type}`}>
      <div className="toast-content">
        <span className="toast-icon">
          {type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}
        </span>
        <span className="toast-message">{message}</span>
        
        {onUndo && (
          <button className="toast-undo-btn" onClick={handleUndo}>
            Undo
          </button>
        )}
        
        <button className="toast-close-btn" onClick={handleClose}>
          ×
        </button>
      </div>
      
      <div className="toast-progress-bar">
        <div 
          className="toast-progress" 
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}

export default Toast