export function readingTimeFromHtml(html: string, wpm = 200) {
  return `${readingTimeMinutesFromHtml(html, wpm)} min read`
}

export function readingTimeMinutesFromHtml(html: string, wpm = 200) {
  if (!html) return 1
  const text = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return 1
  const words = text.split(' ').length
  return Math.max(1, Math.ceil(words / wpm))
}

export function readingTimeFromText(textInput: string, wpm = 200) {
  if (!textInput) return '1 min read'
  const text = textInput.replace(/\s+/g, ' ').trim()
  if (!text) return '1 min read'
  const words = text.split(' ').length
  const minutes = Math.max(1, Math.ceil(words / wpm))
  return `${minutes} min read`
}

export default readingTimeFromHtml
