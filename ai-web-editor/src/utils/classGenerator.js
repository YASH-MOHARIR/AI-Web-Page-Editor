/**
 * Generates unique class names for AI edits
 */

let editCounter = 0

// Load counter from localStorage if available
if (typeof window !== 'undefined') {
  const stored = localStorage.getItem('ai_edit_counter')
  if (stored) {
    editCounter = parseInt(stored, 10) || 0
  }
}

/**
 * Generates a unique class name for an AI edit
 */
export function generateEditClass() {
  editCounter++
  
  // Save to localStorage for persistence
  if (typeof window !== 'undefined') {
    localStorage.setItem('ai_edit_counter', editCounter.toString())
  }
  
  // Format: ai-e-{counter}-{timestamp}
  const timestamp = Date.now().toString(36).slice(-4)
  return `ai-e-${editCounter}-${timestamp}`
}

/**
 * Checks if a class name is an AI-generated edit class
 */
export function isAIEditClass(className) {
  return className && className.startsWith('ai-e-')
}

/**
 * Extracts all AI edit classes from an element's class list
 */
export function getAIEditClasses(classString) {
  if (!classString) return []
  return classString.split(' ').filter(cls => isAIEditClass(cls))
}

/**
 * Removes AI edit classes from a class string
 */
export function removeAIEditClasses(classString) {
  if (!classString) return ''
  return classString
    .split(' ')
    .filter(cls => !isAIEditClass(cls))
    .join(' ')
    .trim()
}

/**
 * Resets the edit counter (useful for testing or cleanup)
 */
export function resetEditCounter() {
  editCounter = 0
  if (typeof window !== 'undefined') {
    localStorage.setItem('ai_edit_counter', '0')
  }
}