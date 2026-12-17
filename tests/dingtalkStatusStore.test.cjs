/* eslint-env node */
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { test } = require('node:test')
const vm = require('node:vm')
const ts = require('typescript')

const source = ts.transpileModule(
  readFileSync(`${__dirname}/../src/store/dingtalk-status.ts`, 'utf8'),
  {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }
).outputText

function setup() {
  const requests = []
  const exports = {}
  vm.runInNewContext(source, {
    exports,
    require(name) {
      if (name === 'vue') return require('vue')
      if (name === '@/utils/Api')
        return {
          default: {
            get(url) {
              return new Promise((resolve, reject) => {
                requests.push({ method: 'GET', url, resolve, reject })
              })
            },
            post(url) {
              return new Promise((resolve, reject) => {
                requests.push({ method: 'POST', url, resolve, reject })
              })
            }
          }
        }
      throw new Error(`Unexpected import: ${name}`)
    }
  })
  return { store: exports.default, requests }
}

const settle = () => new Promise((resolve) => setImmediate(resolve))

test('dingtalk status store loads and replaces the snapshot after token test', async () => {
  const { store, requests } = setup()
  const load = store.ensureLoaded()
  await settle()
  assert.equal(requests[0].method, 'GET')
  assert.equal(requests[0].url, '/api/admin/dingtalk/status')
  requests[0].resolve({
    data: {
      enabled: true,
      token: { status: 'unknown', attempted_at: null },
      message: { status: 'unknown', attempted_at: null }
    }
  })
  await load
  assert.equal(store.isLoaded(), true)

  const updated = {
    enabled: true,
    token: {
      status: 'failed',
      attempted_at: '2026-12-17T10:00:00Z',
      error: 'invalid credentials'
    },
    message: { status: 'unknown', attempted_at: null }
  }
  const testToken = store.testToken()
  await settle()
  assert.equal(requests[1].method, 'POST')
  assert.equal(requests[1].url, '/api/admin/dingtalk/status/token')
  requests[1].resolve({ data: updated })

  const result = await testToken
  assert.deepEqual(JSON.parse(JSON.stringify(result)), updated)
  assert.deepEqual(JSON.parse(JSON.stringify(store.state.status)), updated)
})
