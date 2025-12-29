import { useState, useCallback } from 'react'
import { findElementInSource } from '../utils/htmlParser'

export function useAIMode(previewHTML, activeFile) {
  const [isAIModeActive, setIsAIModeActive] = useState(false)
  const [selectedElement, setSelectedElement] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [highlightLine, setHighlightLine] = useState(null)

  const toggleAIMode = useCallback(() => {
    setIsAIModeActive(prev => !prev)
    // Clear selection when toggling off
    if (isAIModeActive) {
      setSelectedElement(null)
      setIsModalOpen(false)
      setHighlightLine(null)
    }
  }, [isAIModeActive])

  const handleElementSelect = useCallback((elementData) => {
    // Try to find the element in source code
    let sourceLocation = null
    
    // First try using the injected data-source-line attribute
    if (elementData.sourceLine) {
      sourceLocation = {
        startLine: elementData.sourceLine,
        endLine: elementData.sourceLine + (elementData.outerHTML.split('\n').length - 1)
      }
    } else if (previewHTML) {
      // Fallback: search for the element in source
      sourceLocation = findElementInSource(previewHTML, elementData)
    }

    // Add source location to element data
    const enrichedElementData = {
      ...elementData,
      sourceLocation,
      activeFile: activeFile // Include which file is currently active
    }

    setSelectedElement(enrichedElementData)
    setIsModalOpen(true)
    
    // Highlight the line in the editor
    if (sourceLocation) {
      setHighlightLine({
        startLine: sourceLocation.startLine,
        endLine: sourceLocation.endLine
      })
    }
  }, [previewHTML, activeFile])

  const closeModal = useCallback(() => {
    setIsModalOpen(false)
    setSelectedElement(null)
    setHighlightLine(null)
  }, [])

  return {
    isAIModeActive,
    toggleAIMode,
    selectedElement,
    handleElementSelect,
    isModalOpen,
    closeModal,
    highlightLine
  }
}