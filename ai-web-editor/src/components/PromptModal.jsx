import { useState } from 'react'
import { generateOverrideEdit, generateHTMLEdit, analyzeEditType, hasApiKey, setApiKey, getApiKey } from '../services/geminiService'
import { generateEditClass } from '../utils/classGenerator'
import { estimateTokens, formatTokenCount } from '../utils/tokenCounter'

function PromptModal({ isOpen, onClose, elementData, onSubmit, files = [] }) {
  const [prompt, setPrompt] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showFullHTML, setShowFullHTML] = useState(false)
  const [showApiKeyInput, setShowApiKeyInput] = useState(!hasApiKey())
  const [apiKeyInput, setApiKeyInput] = useState(getApiKey())
  const [tokenInfo, setTokenInfo] = useState(null)

  if (!isOpen || !elementData) return null

  const handleSaveApiKey = () => {
    if (apiKeyInput.trim()) {
      setApiKey(apiKeyInput.trim())
      setShowApiKeyInput(false)
      setError(null)
    }
  }

  // Estimate tokens before sending
  const estimateRequestTokens = () => {
    const editType = analyzeEditType(prompt)
    
    if (editType === 'css') {
      // CSS override mode - minimal tokens
      const systemPromptEstimate = 350 // Base system prompt
      const elementInfo = `${elementData.tagName} ${elementData.className || ''} ${elementData.id || ''}`
      const stylesEstimate = estimateTokens(JSON.stringify(elementData.computedStyles || {}))
      const promptTokens = estimateTokens(prompt)
      
      return {
        type: 'css',
        breakdown: {
          'System prompt': systemPromptEstimate,
          'Element info': estimateTokens(elementInfo),
          'Current styles': Math.min(stylesEstimate, 200), // Capped
          'Your prompt': promptTokens
        },
        total: systemPromptEstimate + estimateTokens(elementInfo) + Math.min(stylesEstimate, 200) + promptTokens
      }
    } else {
      // HTML edit mode
      const systemPromptEstimate = 250
      const elementHTML = estimateTokens(elementData.outerHTML || '')
      const promptTokens = estimateTokens(prompt)
      
      return {
        type: 'html',
        breakdown: {
          'System prompt': systemPromptEstimate,
          'Element HTML': elementHTML,
          'Your prompt': promptTokens
        },
        total: systemPromptEstimate + elementHTML + promptTokens
      }
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!prompt.trim()) return

    if (!hasApiKey()) {
      setShowApiKeyInput(true)
      return
    }

    setIsLoading(true)
    setError(null)
    
    // Calculate and display token estimate
    const tokenEstimate = estimateRequestTokens()
    setTokenInfo({
      ...tokenEstimate,
      status: 'sending'
    })

    try {
      const editType = analyzeEditType(prompt)
      let result

      if (editType === 'css') {
        // Generate unique class name
        const editClassName = generateEditClass()
        
        // Call the lightweight override API
        const response = await generateOverrideEdit(prompt, elementData, editClassName)
        
        // Update token info with actual values
        setTokenInfo(prev => ({
          ...prev,
          actual: {
            input: response.inputTokens,
            output: response.outputTokens,
            total: response.totalTokens
          },
          status: 'complete'
        }))

        result = {
          type: 'css-override',
          className: editClassName,
          css: response.css,
          tokens: response.totalTokens
        }
      } else {
        // HTML edit
        const response = await generateHTMLEdit(prompt, elementData)
        
        setTokenInfo(prev => ({
          ...prev,
          actual: {
            input: response.inputTokens,
            output: response.outputTokens,
            total: response.totalTokens
          },
          status: 'complete'
        }))

        result = {
          type: 'html-edit',
          html: response.html,
          tokens: response.totalTokens
        }
      }

      onSubmit(prompt, elementData, result)
      resetState()
    } catch (err) {
      setError(err.message)
      setTokenInfo(prev => ({ ...prev, status: 'error' }))
      if (err.message.includes('API key')) {
        setShowApiKeyInput(true)
      }
    } finally {
      setIsLoading(false)
    }
  }

  const resetState = () => {
    setPrompt('')
    setError(null)
    setIsLoading(false)
    setTokenInfo(null)
  }

  const handleClose = () => {
    resetState()
    onClose()
  }

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && !isLoading) {
      handleClose()
    }
  }

  const formatHTML = (html) => {
    if (!html) return ''
    const lines = html.split('\n')
    if (!showFullHTML && lines.length > 5) {
      return lines.slice(0, 5).join('\n') + '\n...'
    }
    return html
  }

  const formatStyles = (styles) => {
    if (!styles) return null
    const entries = Object.entries(styles)
    if (entries.length === 0) return null
    return entries
  }

  // Get edit type preview
  const editTypePreview = prompt.trim() ? analyzeEditType(prompt) : null

  // Loading state with token info
  if (isLoading) {
    return (
      <div className="modal-backdrop">
        <div className="modal-container modal-loading">
          <div className="loading-content">
            <div className="loading-spinner"></div>
            <h3>🤖 Gemini is thinking...</h3>
            <p className="loading-prompt">"{prompt}"</p>
            
            {/* Token Information */}
            {tokenInfo && (
              <div className="token-info-panel">
                <div className="token-info-header">
                  <span className="token-badge">{tokenInfo.type === 'css' ? '🎨 CSS Override' : '📄 HTML Edit'}</span>
                </div>
                
                <div className="token-breakdown">
                  <div className="token-breakdown-title">📊 Token Usage (Estimated)</div>
                  {Object.entries(tokenInfo.breakdown).map(([key, value]) => (
                    <div key={key} className="token-row">
                      <span className="token-label">{key}</span>
                      <span className="token-value">{formatTokenCount(value)}</span>
                    </div>
                  ))}
                  <div className="token-row token-total">
                    <span className="token-label">Total</span>
                    <span className="token-value">{formatTokenCount(tokenInfo.total)}</span>
                  </div>
                </div>

                <div className="token-savings">
                  {tokenInfo.type === 'css' && (
                    <span className="savings-badge">💰 ~90% fewer tokens than full-context mode</span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="modal-backdrop" onClick={handleBackdropClick}>
      <div className="modal-container modal-large">
        <div className="modal-header">
          <h3>✨ AI Edit</h3>
          <button className="modal-close" onClick={handleClose} type="button">×</button>
        </div>

        {/* API Key Input */}
        {showApiKeyInput && (
          <div className="api-key-section">
            <div className="api-key-header">
              <span className="api-key-icon">🔑</span>
              <span>Gemini API Key Required</span>
            </div>
            <p className="api-key-description">
              Get your free API key from{' '}
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">
                Google AI Studio
              </a>
            </p>
            <div className="api-key-input-group">
              <input
                type="password"
                className="api-key-input"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="Enter your Gemini API key"
              />
              <button 
                className="btn-primary" 
                onClick={handleSaveApiKey}
                disabled={!apiKeyInput.trim()}
              >
                Save
              </button>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="error-message">
            <span className="error-icon">⚠️</span>
            <span>{error}</span>
          </div>
        )}
        
        {/* Element Basic Info */}
        <div className="modal-element-info">
          <span className="element-tag">&lt;{elementData.tagName.toLowerCase()}&gt;</span>
          {elementData.className && (
            <span className="element-class">.{elementData.className.split(' ')[0]}</span>
          )}
          {elementData.id && (
            <span className="element-id">#{elementData.id}</span>
          )}
          {elementData.sourceLocation && (
            <span className="element-line">Line {elementData.sourceLocation.startLine}</span>
          )}
        </div>

        {/* Source Code Preview */}
        <div className="modal-section">
          <div className="modal-section-header">
            <span className="modal-section-title">📄 Element HTML</span>
            {elementData.outerHTML && elementData.outerHTML.split('\n').length > 5 && (
              <button 
                className="toggle-btn"
                onClick={() => setShowFullHTML(!showFullHTML)}
                type="button"
              >
                {showFullHTML ? 'Show Less' : 'Show More'}
              </button>
            )}
          </div>
          <pre className="code-preview">
            <code>{formatHTML(elementData.outerHTML)}</code>
          </pre>
        </div>

        {/* Computed Styles */}
        {formatStyles(elementData.computedStyles) && (
          <div className="modal-section">
            <div className="modal-section-header">
              <span className="modal-section-title">🎨 Current Styles</span>
            </div>
            <div className="styles-grid">
              {formatStyles(elementData.computedStyles).slice(0, 8).map(([prop, value]) => (
                <div key={prop} className="style-item">
                  <span className="style-prop">{prop}:</span>
                  <span className="style-value">{value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Prompt Input */}
        <form onSubmit={handleSubmit}>
          <div className="modal-section">
            <div className="modal-section-header">
              <span className="modal-section-title">💬 What would you like to change?</span>
              {editTypePreview && (
                <span className={`edit-type-badge ${editTypePreview}`}>
                  {editTypePreview === 'css' ? '🎨 Style Change' : '📄 HTML Change'}
                </span>
              )}
            </div>
            <textarea
              className="prompt-input"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe your changes in natural language...&#10;&#10;Style changes (efficient - CSS override):&#10;• Make this red&#10;• Add hover effect with scale&#10;• Add pulse animation&#10;&#10;Content changes (HTML edit):&#10;• Change text to 'Hello'&#10;• Add a new button"
              rows={4}
              autoFocus
            />
          </div>

          {/* Token Estimate Preview */}
          {prompt.trim() && (
            <div className="token-estimate-preview">
              <span className="estimate-label">Estimated tokens:</span>
              <span className="estimate-value">{formatTokenCount(estimateRequestTokens().total)}</span>
              {editTypePreview === 'css' && (
                <span className="estimate-badge">⚡ Optimized</span>
              )}
            </div>
          )}
          
          <div className="modal-actions">
            <button 
              type="button" 
              className="btn-secondary" 
              onClick={handleClose}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-primary"
              disabled={!prompt.trim()}
            >
              ✨ Apply Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default PromptModal