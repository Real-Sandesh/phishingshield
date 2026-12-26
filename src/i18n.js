import messages from './messages.json'
export const languageKey = 'phishingshield.language'
let language = 'en'
export function setLanguage(code) {
  language = code === 'ne' ? 'ne' : 'en'
  return language
}
try {
  const saved = localStorage.getItem(languageKey)
  if (saved && saved !== setLanguage(saved)) localStorage.removeItem(languageKey)
} catch {
  /* default to English */
}
export function getLanguage() {
  return language
}

export function tr(text) {
  if (language === 'en' || typeof text !== 'string') return text
  const translation = Object.hasOwn(messages, text)
    ? messages[text]
    : messages[text[0]?.toUpperCase() + text.slice(1)]
  if (typeof translation === 'string') return translation
  return text
    .replace(/^Removed (\d+) records?\.$/, '$1 रेकर्ड मेटियो।')
    .replace(/^(\d+) min$/, '$1 मिनेट')
    .replace(/^(\d+) questions$/, '$1 प्रश्न')
    .replace(/^Question (\d+) of (\d+)$/, 'प्रश्न $1 / $2')
}
