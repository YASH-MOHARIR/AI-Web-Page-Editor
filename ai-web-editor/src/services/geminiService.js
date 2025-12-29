const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent'

let apiKey = localStorage.getItem('gemini_api_key') || ''

export function setApiKey(key) {
  apiKey = key
  localStorage.setItem('gemini_api_key', key)
}

export function getApiKey() {
  return apiKey
}

export function hasApiKey() {
  return apiKey && apiKey.length > 0
}

export async function generateOverrideEdit(prompt, elementData, editClassName) {
  if (!apiKey) {
    throw new Error('API key not set. Please set your Gemini API key.')
  }

  console.log('=== GENERATING OVERRIDE EDIT ===')
  console.log('Prompt:', prompt)
  console.log('Element:', elementData.tagName, elementData.className)
  console.log('Class to generate:', editClassName)

  const systemPrompt = `You are a CSS expert. Generate CSS for the class .${editClassName} that will be applied to the following element.

ELEMENT INFO:
- Tag: <${elementData.tagName.toLowerCase()}>
- Current classes: ${elementData.className || 'none'}
- ID: ${elementData.id || 'none'}

CURRENT COMPUTED STYLES (for reference):
${formatComputedStyles(elementData.computedStyles)}

USER REQUEST: "${prompt}"

RULES:
1. Return ONLY valid CSS for the class .${editClassName}
2. Use !important on properties to ensure override
3. For hover effects, use .${editClassName}:hover
4. For animations, include @keyframes with a unique name like ${editClassName}-anim
5. Keep the response minimal - only the CSS needed
6. Do NOT include any explanation, just CSS code

RESPONSE FORMAT (no markdown, no backticks):
.${editClassName} {
  property: value !important;
}`;

  console.log('System prompt tokens (approx):', Math.ceil(systemPrompt.length / 4))

  const requestBody = {
    contents: [
      {
        parts: [{ text: systemPrompt }]
      }
    ],
    generationConfig: {
      temperature: 0.2,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 1024,
    }
  }

  const inputTokens = estimateTokensSimple(systemPrompt)

  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      const errorData = await response.json()
      console.error('API Error:', errorData)
      throw new Error(errorData.error?.message || `API error: ${response.status}`)
    }

    const data = await response.json()
    console.log('API Response:', data)
    
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text
    
    if (!generatedText) {
      console.error('No generated text in response:', data)
      throw new Error('No response generated from Gemini')
    }

    console.log('Generated CSS (raw):', generatedText)

    // Clean up the response
    let css = generatedText
      .replace(/^```css\n?/i, '')
      .replace(/^```\n?/i, '')
      .replace(/\n?```$/i, '')
      .trim()

    console.log('Generated CSS (cleaned):', css)

    const outputTokens = estimateTokensSimple(css)

    return {
      css,
      className: editClassName,
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens
    }
  } catch (error) {
    console.error('Gemini API Error:', error)
    throw error
  }
}

/**
 * Generate edit for HTML structure changes (when CSS override isn't enough)
 */
export async function generateHTMLEdit(prompt, elementData, surroundingHTML) {
  if (!apiKey) {
    throw new Error('API key not set. Please set your Gemini API key.')
  }

  const systemPrompt = `You are an HTML expert. Modify the following HTML element based on the user's request.

ELEMENT TO MODIFY:
${elementData.outerHTML}

CONTEXT (surrounding HTML):
${surroundingHTML || 'Not provided'}

USER REQUEST: "${prompt}"

RULES:
1. Return ONLY the modified HTML element
2. Keep changes minimal and focused
3. Preserve existing classes and attributes unless specifically asked to change them
4. Do NOT include any explanation, just the HTML

Return only the modified HTML element, no markdown or backticks.`;

  const requestBody = {
    contents: [
      {
        parts: [{ text: systemPrompt }]
      }
    ],
    generationConfig: {
      temperature: 0.2,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 2048,
    }
  }

  const inputTokens = estimateTokensSimple(systemPrompt)

  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error?.message || `API error: ${response.status}`)
    }

    const data = await response.json()
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text
    
    if (!generatedText) {
      throw new Error('No response generated from Gemini')
    }

    let html = generatedText
      .replace(/^```html\n?/i, '')
      .replace(/^```\n?/i, '')
      .replace(/\n?```$/i, '')
      .trim()

    const outputTokens = estimateTokensSimple(html)

    return {
      html,
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens
    }
  } catch (error) {
    console.error('Gemini API Error:', error)
    throw error
  }
}

/**
 * Determines if edit requires HTML changes or just CSS
 */
export function analyzeEditType(prompt) {
  const lowerPrompt = prompt.toLowerCase()
  
  // Keywords that require HTML changes
  const htmlKeywords = [
    'add text', 'change text', 'remove text', 'edit text',
    'add button', 'add link', 'add image', 'add element',
    'remove element', 'delete element', 'remove this',
    'change content', 'add icon', 'add paragraph',
    'wrap', 'unwrap', 'move', 'duplicate', 'copy',
    'add class', 'remove class', 'add id'
  ]
  
  for (const keyword of htmlKeywords) {
    if (lowerPrompt.includes(keyword)) {
      return 'html'
    }
  }
  
  // Default to CSS for styling changes
  return 'css'
}

/**
 * Format computed styles for compact display
 */
function formatComputedStyles(styles) {
  if (!styles) return 'None'
  
  const importantProps = [
    'color', 'background-color', 'font-size', 'font-weight',
    'padding', 'margin', 'border', 'border-radius',
    'width', 'height', 'display'
  ]
  
  const relevant = {}
  for (const prop of importantProps) {
    if (styles[prop]) {
      relevant[prop] = styles[prop]
    }
  }
  
  return Object.entries(relevant)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n')
}

/**
 * Simple token estimation
 */
function estimateTokensSimple(text) {
  if (!text) return 0
  return Math.ceil(text.length / 4)
}

// Keep old functions for backward compatibility but mark as deprecated
export async function generateEdit(prompt, elementData, fullCode, cssContext = null, files = []) {
  console.warn('generateEdit is deprecated. Use generateOverrideEdit instead.')
  // Fallback to override method
  const { generateEditClass } = await import('../utils/classGenerator')
  const className = generateEditClass()
  return generateOverrideEdit(prompt, elementData, className)
}

export async function generateSimpleEdit(prompt, elementData, fullCode) {
  console.warn('generateSimpleEdit is deprecated. Use generateOverrideEdit instead.')
  const { generateEditClass } = await import('../utils/classGenerator')
  const className = generateEditClass()
  return generateOverrideEdit(prompt, elementData, className)
}