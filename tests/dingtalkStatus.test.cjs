/* eslint-env node */
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { test } = require('node:test')
const vm = require('node:vm')
const ts = require('typescript')

const source = ts.transpileModule(
  readFileSync(`${__dirname}/../src/utils/DingTalkStatus.ts`, 'utf8'),
  {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }
).outputText

const status = {}
vm.runInNewContext(source, { exports: status })

const list = (value) => Array.from(value)

test('dingtalkStatusRows keeps token then message and copies attempt fields', () => {
  const rows = list(
    status.dingtalkStatusRows({
      enabled: true,
      token: { status: 'success', attempted_at: '2026-12-17T10:00:00Z' },
      message: {
        status: 'failed',
        attempted_at: '2026-12-17T10:00:01Z',
        error: 'delivery failed'
      }
    })
  )
  assert.equal(rows.map((row) => row.key).join(','), 'token,message')
  assert.equal(rows.map((row) => row.label).join(','), 'Token 获取,消息发送')
  assert.equal(rows[0].status, 'success')
  assert.equal(rows[0].error, '')
  assert.equal(rows[1].status, 'failed')
  assert.equal(rows[1].attemptedAt, '2026-12-17T10:00:01Z')
  assert.equal(rows[1].error, 'delivery failed')
})

test('dingtalkStatusLabel describes each attempt verdict', () => {
  assert.equal(status.dingtalkStatusLabel('success'), '成功')
  assert.equal(status.dingtalkStatusLabel('failed'), '失败')
  assert.equal(status.dingtalkStatusLabel('unknown'), '未尝试')
})

test('dingtalkStatusDetail prefers the recorded error and explains attempts', () => {
  const failed = {
    key: 'message',
    label: '消息发送',
    status: 'failed',
    attemptedAt: '2026-12-17T10:00:01Z',
    error: 'delivery failed'
  }
  assert.equal(status.dingtalkStatusDetail(failed), 'delivery failed')
  assert.equal(
    status.dingtalkStatusDetail({ ...failed, key: 'token', error: '' }),
    '最近一次尝试失败'
  )
  assert.match(
    status.dingtalkStatusDetail({ ...failed, key: 'token', status: 'success', error: '' }),
    /Token/
  )
  assert.match(
    status.dingtalkStatusDetail({ ...failed, status: 'success', error: '' }),
    /送达/
  )
  assert.equal(
    status.dingtalkStatusDetail({
      ...failed,
      status: 'unknown',
      attemptedAt: null,
      error: ''
    }),
    '尚未尝试'
  )
})
