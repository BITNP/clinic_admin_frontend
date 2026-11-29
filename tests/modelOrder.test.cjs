/* eslint-env node */
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { test } = require('node:test')
const vm = require('node:vm')
const ts = require('typescript')

const source = ts.transpileModule(
  readFileSync(`${__dirname}/../src/utils/ModelOrder.ts`, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }
).outputText

const order = {}
vm.runInNewContext(source, { exports: order })

// Arrays built inside the VM realm have a different prototype, so normalize
// them before strict comparison.
const list = (value) => Array.from(value)

test('moveModel moves a model up and down without mutating the input', () => {
  const ids = [3, 1, 2]
  assert.deepEqual(list(order.moveModel(ids, 1, -1)), [1, 3, 2])
  assert.deepEqual(list(order.moveModel(ids, 1, 1)), [3, 2, 1])
  assert.deepEqual(ids, [3, 1, 2])
})

test('moveModel ignores unknown ids and out-of-range moves', () => {
  assert.deepEqual(list(order.moveModel([3, 1], 3, -1)), [3, 1])
  assert.deepEqual(list(order.moveModel([3, 1], 1, 1)), [3, 1])
  assert.deepEqual(list(order.moveModel([3, 1], 99, 1)), [3, 1])
})

test('addModel appends missing ids and keeps order stable', () => {
  assert.deepEqual(list(order.addModel([3, 1], 2)), [3, 1, 2])
  assert.deepEqual(list(order.addModel([3, 1], 3)), [3, 1])
})

test('removeModel removes one entry and leaves the rest in order', () => {
  assert.deepEqual(list(order.removeModel([3, 1, 2], 1)), [3, 2])
  assert.deepEqual(list(order.removeModel([3, 1], 99)), [3, 1])
})
