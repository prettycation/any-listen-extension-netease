// Chinese source strings also serve as fallback keys for unsupported locales.
let translate
export function setTranslator(fn) {
  translate = fn
}

export function t(key, values = {}) {
  if (translate) return translate(key, values)
  return key.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? _)
}
