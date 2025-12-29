/**
 * Analyzes CSS to find rules that apply to a specific element
 */

export function findCSSRulesForElement(elementData, cssContent, fileName) {
  const rules = []
  const { tagName, className, id } = elementData
  
  // Parse CSS content to find matching rules
  const cssRuleRegex = /([^{]+)\{([^}]+)\}/g
  let match
  
  while ((match = cssRuleRegex.exec(cssContent)) !== null) {
    const selector = match[1].trim()
    const properties = match[2].trim()
    
    // Check if selector matches our element
    if (selectorMatchesElement(selector, tagName, className, id)) {
      rules.push({
        selector,
        properties,
        fileName,
        fullRule: match[0],
        startIndex: match.index,
        endIndex: match.index + match[0].length
      })
    }
  }
  
  return rules
}

function selectorMatchesElement(selector, tagName, className, id) {
  const tag = tagName.toLowerCase()
  const classes = className ? className.split(' ').filter(c => c) : []
  
  // Split compound selectors
  const selectors = selector.split(',').map(s => s.trim())
  
  for (const sel of selectors) {
    // Remove pseudo-classes and pseudo-elements for matching
    const cleanSelector = sel.replace(/:[^,{]+/g, '').trim()
    
    // Check tag selector
    if (cleanSelector === tag) return true
    
    // Check ID selector
    if (id && cleanSelector === `#${id}`) return true
    if (id && cleanSelector.includes(`#${id}`)) return true
    
    // Check class selectors
    for (const cls of classes) {
      if (cleanSelector === `.${cls}`) return true
      if (cleanSelector.includes(`.${cls}`)) return true
    }
    
    // Check tag + class combination
    for (const cls of classes) {
      if (cleanSelector === `${tag}.${cls}`) return true
    }
    
    // Check descendant selectors (simplified)
    if (cleanSelector.endsWith(` ${tag}`)) return true
    if (cleanSelector.endsWith(` .${classes[0]}`)) return true
  }
  
  return false
}

/**
 * Extracts inline styles from an element
 */
export function extractInlineStyles(outerHTML) {
  const styleMatch = outerHTML.match(/style=["']([^"']+)["']/)
  return styleMatch ? styleMatch[1] : null
}

/**
 * Determines if an edit should modify CSS or HTML
 */
export function analyzeEditType(prompt) {
  const cssKeywords = [
    'color', 'background', 'font', 'size', 'padding', 'margin',
    'border', 'shadow', 'radius', 'width', 'height', 'display',
    'flex', 'grid', 'position', 'animation', 'transition', 'transform',
    'scale', 'rotate', 'opacity', 'hover', 'style', 'css',
    'gradient', 'align', 'justify', 'gap', 'spacing'
  ]
  
  const htmlKeywords = [
    'text', 'content', 'add element', 'remove element', 'change tag',
    'add button', 'add link', 'add image', 'add div', 'add section',
    'wrap', 'unwrap', 'move', 'copy', 'duplicate'
  ]
  
  const lowerPrompt = prompt.toLowerCase()
  
  let cssScore = 0
  let htmlScore = 0
  
  cssKeywords.forEach(keyword => {
    if (lowerPrompt.includes(keyword)) cssScore++
  })
  
  htmlKeywords.forEach(keyword => {
    if (lowerPrompt.includes(keyword)) htmlScore++
  })
  
  // Default to CSS for styling-related prompts
  if (cssScore > htmlScore) return 'css'
  if (htmlScore > cssScore) return 'html'
  
  // If ambiguous, check for common patterns
  if (lowerPrompt.includes('make') && (lowerPrompt.includes('bigger') || lowerPrompt.includes('smaller'))) return 'css'
  if (lowerPrompt.includes('change') && lowerPrompt.includes('color')) return 'css'
  if (lowerPrompt.includes('add') && lowerPrompt.includes('animation')) return 'css'
  
  return 'both' // Edit both if unclear
}

/**
 * Builds context about all CSS affecting an element
 */
export function buildCSSContext(elementData, files) {
  const cssFiles = files.filter(f => f.language === 'css')
  const allRules = []
  
  cssFiles.forEach(file => {
    const rules = findCSSRulesForElement(elementData, file.content, file.name)
    allRules.push(...rules)
  })
  
  // Also check for inline styles
  const inlineStyles = extractInlineStyles(elementData.outerHTML)
  
  // Check for <style> tags in HTML files
  const htmlFiles = files.filter(f => f.language === 'html')
  htmlFiles.forEach(file => {
    const styleTagRegex = /<style[^>]*>([\s\S]*?)<\/style>/gi
    let match
    while ((match = styleTagRegex.exec(file.content)) !== null) {
      const rules = findCSSRulesForElement(elementData, match[1], `${file.name} (embedded)`)
      allRules.push(...rules)
    }
  })
  
  return {
    matchingRules: allRules,
    inlineStyles,
    cssFiles: cssFiles.map(f => ({ name: f.name, content: f.content }))
  }
}