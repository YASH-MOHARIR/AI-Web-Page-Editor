/**
 * Injects data-source attributes into HTML for tracking element positions
 */

export function injectSourceMapping(html) {
  const lines = html.split('\n')
  let result = []
  let elementIndex = 0
  
  for (let lineNum = 0; lineNum < lines.length; lineNum++) {
    let line = lines[lineNum]
    let newLine = ''
    let i = 0
    
    while (i < line.length) {
      // Look for opening tags (not closing tags, not comments, not doctype)
      if (line[i] === '<' && 
          line[i + 1] !== '/' && 
          line[i + 1] !== '!' &&
          line.slice(i, i + 6).toLowerCase() !== '<style' &&
          line.slice(i, i + 7).toLowerCase() !== '<script' &&
          line.slice(i, i + 5).toLowerCase() !== '<head' &&
          line.slice(i, i + 5).toLowerCase() !== '<meta' &&
          line.slice(i, i + 5).toLowerCase() !== '<link' &&
          line.slice(i, i + 6).toLowerCase() !== '<title') {
        
        // Find the tag name
        const tagMatch = line.slice(i).match(/^<([a-zA-Z][a-zA-Z0-9]*)/)
        
        if (tagMatch) {
          const tagName = tagMatch[1].toLowerCase()
          
          // Skip html, head, and other non-visual elements
          const skipTags = ['html', 'head', 'meta', 'link', 'title', 'script', 'style', 'br', 'hr']
          
          if (!skipTags.includes(tagName)) {
            // Find the end of the opening tag
            const tagEndIndex = line.indexOf('>', i)
            
            if (tagEndIndex !== -1) {
              const beforeClose = line.slice(i, tagEndIndex)
              const afterClose = line.slice(tagEndIndex)
              
              // Check if it's a self-closing tag
              const isSelfClosing = beforeClose.endsWith('/')
              
              // Inject our data attribute
              const dataAttr = ` data-source-line="${lineNum + 1}" data-source-index="${elementIndex}"`
              elementIndex++
              
              if (isSelfClosing) {
                newLine += beforeClose.slice(0, -1) + dataAttr + '/'
              } else {
                newLine += beforeClose + dataAttr
              }
              
              i = tagEndIndex
              continue
            }
          }
        }
      }
      
      newLine += line[i]
      i++
    }
    
    result.push(newLine)
  }
  
  return result.join('\n')
}

/**
 * Removes injected source mapping attributes from HTML
 */
export function removeSourceMapping(html) {
  return html
    .replace(/\s*data-source-line="\d+"/g, '')
    .replace(/\s*data-source-index="\d+"/g, '')
}

/**
 * Get the original line number from a DOM element
 */
export function getSourceLine(element) {
  const line = element.getAttribute('data-source-line')
  const index = element.getAttribute('data-source-index')
  
  return {
    line: line ? parseInt(line, 10) : null,
    index: index ? parseInt(index, 10) : null
  }
}