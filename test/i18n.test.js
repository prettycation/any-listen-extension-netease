import test from 'node:test'
import assert from 'node:assert/strict'
import en from '../i18n/en-us.json' with { type: 'json' }
import zh from '../i18n/zh-cn.json' with { type: 'json' }
import { setTranslator, t } from '../src/i18n.js'
import { discovery } from '../src/discovery.js'

test('labels follow host language changes and fall back to Chinese', () => {
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
  assert.equal(discovery.sorts[0].name, '历史日推')
  assert.equal(t('{action}《{name}》吗？', { action: '喜欢', name: 'A' }), '喜欢《A》吗？')
  setTranslator(key => en[key])
  assert.equal(discovery.sorts[0].name, 'Past daily picks')
  setTranslator(undefined)
})
