// Any Listen selects the translation catalog. Standalone tests can use the source keys.
let translate
export function setTranslator(fn) {
  translate = fn
}

export function t(key, values = {}) {
  if (translate) return translate(key, values)
  return key.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? _)
}
