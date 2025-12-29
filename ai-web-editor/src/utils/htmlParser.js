/**
 * Simple HTML parser that tracks line and column numbers for each element.
 * Returns a mapping of element paths to their source locations.
 */

export function parseHTMLWithLocations(html) {
  const locations = new Map()
  const lines = html.split('\n')
  
  // Regex to match opening tags
  const tagRegex = /<([a-zA-Z][a-zA-Z0-9]*)([\s\S]*?)>/g
  
  let lineNumber = 1
  let columnNumber = 1
  let currentIndex = 0
  let elementIndex = 0
  
  // Track element stack for building paths
  const elementStack = []
  const siblingCounts = [{}]
  
  for (let i = 0; i < html.length; i++) {
    // Track line and column
    if (html[i] === '\n') {
      lineNumber++
      columnNumber = 1
    } else {
      columnNumber++
    }
    
    // Check for opening tag
    if (html[i] === '<' && html[i + 1] !== '/' && html[i + 1] !== '!') {
      const remaining = html.slice(i)
      const match = remaining.match(/^<([a-zA-Z][a-zA-Z0-9]*)/)
      
      if (match) {
        const tagName = match[1].toLowerCase()
        
        // Skip self-closing and void elements for stack purposes
        const voidElements = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']
        
        // Find the end of this tag
        const tagEndMatch = remaining.match(/^<[^>]+>/)
        const fullTag = tagEndMatch ? tagEndMatch[0] : ''
        const isSelfClosing = fullTag.endsWith('/>') || voidElements.includes(tagName)
        
        // Count siblings of same type
        const currentLevel = siblingCounts[siblingCounts.length - 1]
        currentLevel[tagName] = (currentLevel[tagName] || 0) + 1
        const siblingIndex = currentLevel[tagName]
        
        // Build path
        const pathParts = elementStack.map(e => e.path)
        const currentPath = `${tagName}[${siblingIndex}]`
        pathParts.push(currentPath)
        const fullPath = '/' + pathParts.join('/')
        
        // Store location
        locations.set(fullPath, {
          tagName,
          line: lineNumber,
          column: columnNumber - 1,
          index: i,
          elementIndex: elementIndex++,
          path: fullPath
        })
        
        if (!isSelfClosing) {
          elementStack.push({ tagName, path: currentPath })
          siblingCounts.push({})
        }
      }
    }
    
    // Check for closing tag
    if (html[i] === '<' && html[i + 1] === '/') {
      const remaining = html.slice(i)
      const match = remaining.match(/^<\/([a-zA-Z][a-zA-Z0-9]*)>/)
      
      if (match) {
        const tagName = match[1].toLowerCase()
        
        // Pop from stack if matching
        if (elementStack.length > 0 && elementStack[elementStack.length - 1].tagName === tagName) {
          elementStack.pop()
          siblingCounts.pop()
        }
      }
    }
  }
  
  return locations
}

/**
 * Find the source location for a given element based on its characteristics
 */
export function findElementInSource(html, elementData) {
  const { tagName, className, id, outerHTML } = elementData
  const lines = html.split('\n')
  const searchTag = tagName.toLowerCase()
  
  // Strategy 1: Search by ID (most reliable)
  if (id) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (line.includes(`id="${id}"`) || line.includes(`id='${id}'`)) {
        const tagStart = findTagStart(lines, i, searchTag)
        if (tagStart !== null) {
          return {
            startLine: tagStart.line,
            startColumn: tagStart.column,
            endLine: findTagEnd(lines, tagStart.line, searchTag),
            content: extractElementContent(lines, tagStart.line, searchTag)
          }
        }
      }
    }
  }
  
  // Strategy 2: Search by class
  if (className) {
    const primaryClass = className.split(' ')[0]
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (line.includes(`class="`) && line.includes(primaryClass)) {
        const tagStart = findTagStart(lines, i, searchTag)
        if (tagStart !== null) {
          return {
            startLine: tagStart.line,
            startColumn: tagStart.column,
            endLine: findTagEnd(lines, tagStart.line, searchTag),
            content: extractElementContent(lines, tagStart.line, searchTag)
          }
        }
      }
    }
  }
  
  // Strategy 3: Search by tag and content pattern
  const outerHTMLStart = outerHTML.slice(0, 50)
  for (let i = 0; i < lines.length; i++) {
    const combinedLines = lines.slice(i, i + 3).join('\n')
    if (combinedLines.includes(`<${searchTag}`) && 
        (outerHTML.length < 100 ? combinedLines.includes(outerHTML.slice(1, 30)) : true)) {
      return {
        startLine: i + 1,
        startColumn: lines[i].indexOf(`<${searchTag}`) + 1,
        endLine: findTagEnd(lines, i + 1, searchTag),
        content: extractElementContent(lines, i + 1, searchTag)
      }
    }
  }
  
  return null
}

function findTagStart(lines, lineIndex, tagName) {
  // Check current line and lines before for the opening tag
  for (let i = lineIndex; i >= Math.max(0, lineIndex - 2); i--) {
    const col = lines[i].indexOf(`<${tagName}`)
    if (col !== -1) {
      return { line: i + 1, column: col + 1 }
    }
  }
  return null
}

function findTagEnd(lines, startLine, tagName) {
  const closingTag = `</${tagName}>`
  let depth = 1
  
  for (let i = startLine - 1; i < lines.length; i++) {
    const line = lines[i]
    
    // Count opening tags (skip if on first line before our start position)
    const openMatches = line.match(new RegExp(`<${tagName}[\\s>]`, 'gi')) || []
    const closeMatches = line.match(new RegExp(`</${tagName}>`, 'gi')) || []
    
    if (i === startLine - 1) {
      depth = 1 + openMatches.length - 1 - closeMatches.length
    } else {
      depth += openMatches.length - closeMatches.length
    }
    
    if (depth <= 0 || line.includes(closingTag)) {
      return i + 1
    }
  }
  
  return startLine
}

function extractElementContent(lines, startLine, tagName) {
  const endLine = findTagEnd(lines, startLine, tagName)
  return lines.slice(startLine - 1, endLine).join('\n')
}