import { useMemo } from 'react'

function DiffViewer({ oldCode, newCode, onAccept, onReject, isLoading }) {
  // Simple line-by-line diff
  const diff = useMemo(() => {
    if (!oldCode || !newCode) return []
    
    const oldLines = oldCode.split('\n')
    const newLines = newCode.split('\n')
    const result = []
    
    const maxLength = Math.max(oldLines.length, newLines.length)
    
    for (let i = 0; i < maxLength; i++) {
      const oldLine = oldLines[i] || ''
      const newLine = newLines[i] || ''
      
      if (oldLine === newLine) {
        result.push({ type: 'unchanged', content: oldLine, lineNum: i + 1 })
      } else if (!oldLines[i]) {
        result.push({ type: 'added', content: newLine, lineNum: i + 1 })
      } else if (!newLines[i]) {
        result.push({ type: 'removed', content: oldLine, lineNum: i + 1 })
      } else {
        result.push({ type: 'removed', content: oldLine, lineNum: i + 1 })
        result.push({ type: 'added', content: newLine, lineNum: i + 1 })
      }
    }
    
    return result
  }, [oldCode, newCode])

  // Count changes
  const changeCount = useMemo(() => {
    return diff.filter(d => d.type !== 'unchanged').length
  }, [diff])

  if (isLoading) {
    return (
      <div className="diff-viewer">
        <div className="diff-loading">
          <div className="loading-spinner"></div>
          <p>🤖 Gemini is thinking...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="diff-viewer">
      <div className="diff-header">
        <span className="diff-title">📝 Proposed Changes</span>
        <span className="diff-stats">
          {changeCount} line{changeCount !== 1 ? 's' : ''} changed
        </span>
      </div>
      
      <div className="diff-content">
        {diff.map((line, index) => (
          <div 
            key={index} 
            className={`diff-line diff-${line.type}`}
          >
            <span className="diff-line-num">{line.lineNum}</span>
            <span className="diff-line-prefix">
              {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
            </span>
            <span className="diff-line-content">{line.content || ' '}</span>
          </div>
        ))}
      </div>
      
      <div className="diff-actions">
        <button className="btn-reject" onClick={onReject}>
          ✕ Reject
        </button>
        <button className="btn-accept" onClick={onAccept}>
          ✓ Accept Changes
        </button>
      </div>
    </div>
  )
}

export default DiffViewer