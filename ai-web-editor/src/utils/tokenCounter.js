/**
 * Estimates token count for a string
 * GPT/Gemini tokenization is roughly 4 characters per token on average
 * This is an approximation for display purposes
 */

export function estimateTokens(text) {
  if (!text) return 0
  
  // Rough estimation: ~4 characters per token for English text
  // Code tends to be slightly more tokens due to special characters
  const charCount = text.length
  const wordCount = text.split(/\s+/).length
  
  // Use a weighted average of character and word-based estimation
  const charBasedEstimate = Math.ceil(charCount / 4)
  const wordBasedEstimate = Math.ceil(wordCount * 1.3)
  
  return Math.ceil((charBasedEstimate + wordBasedEstimate) / 2)
}

/**
 * Formats token count for display
 */
export function formatTokenCount(tokens) {
  if (tokens < 1000) return `~${tokens} tokens`
  return `~${(tokens / 1000).toFixed(1)}k tokens`
}

/**
 * Estimates cost based on token count (Gemini pricing approximation)
 */
export function estimateCost(inputTokens, outputTokens = 0) {
  // Gemini 1.5 Flash pricing (approximate): $0.075 per 1M input tokens
  const inputCost = (inputTokens / 1000000) * 0.075
  const outputCost = (outputTokens / 1000000) * 0.30
  return (inputCost + outputCost).toFixed(6)
}

/**
 * Creates a token breakdown for display
 */
export function createTokenBreakdown(components) {
  const breakdown = {}
  let total = 0
  
  for (const [name, text] of Object.entries(components)) {
    const tokens = estimateTokens(text)
    breakdown[name] = tokens
    total += tokens
  }
  
  breakdown.total = total
  return breakdown
}