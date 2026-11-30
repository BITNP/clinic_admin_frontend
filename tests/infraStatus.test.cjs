/* eslint-env node */
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { test } = require('node:test')
const vm = require('node:vm')
const ts = require('typescript')

const source = ts.transpileModule(readFileSync(`${__dirname}/../src/utils/InfraStatus.ts`, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText

const infra = {}
vm.runInNewContext(source, { exports: infra })

// Arrays built inside the VM realm have a different prototype, so normalize
// them before strict comparison.
const list = (value) => Array.from(value)

const snapshot = {
  postgres: { status: 'down', in_use: false },
  sqlite: { status: 'up', in_use: true },
  redis: { status: 'up', in_use: true },
  rustfs: { status: 'not_configured', in_use: false },
  database_ready: true
}

const row = (overrides) => ({
  key: 'postgres',
  label: 'PostgreSQL',
  role: '主数据库',
  database: true,
  status: 'up',
  inUse: true,
  ...overrides
})

test('infraRows keeps a stable component order and copies the snapshot', () => {
  const rows = list(infra.infraRows(snapshot))
  assert.equal(rows.map((item) => item.key).join(','), 'postgres,sqlite,redis,rustfs')
  assert.equal(rows.map((item) => item.label).join(','), 'PostgreSQL,SQLite,Redis,RustFS')
  assert.equal(rows[0].status, 'down')
  assert.equal(rows[0].inUse, false)
  assert.equal(rows[1].status, 'up')
  assert.equal(rows[1].inUse, true)
  assert.equal(rows[3].status, 'not_configured')
})

test('statusLabel and statusDetail describe each connectivity verdict', () => {
  assert.equal(infra.statusLabel('up'), '正常')
  assert.equal(infra.statusLabel('down'), '异常')
  assert.equal(infra.statusLabel('not_configured'), '未配置')
  assert.equal(infra.statusDetail('up'), '连接正常')
  assert.ok(infra.statusDetail('down').includes('连接失败'))
  assert.equal(infra.statusDetail('not_configured'), '未配置该项检查')
})

test('usageLabel separates selection from connectivity for databases', () => {
  assert.equal(infra.usageLabel(row({ status: 'up', inUse: true })), '使用中')
  assert.equal(infra.usageLabel(row({ status: 'up', inUse: false })), '备用')
  assert.equal(infra.usageLabel(row({ status: 'down', inUse: false })), '备用')
  // A component with no check configured is not a standby, it is absent.
  assert.equal(infra.usageLabel(row({ status: 'not_configured', inUse: false })), '未配置')
})

test('usageLabel marks Redis and RustFS as configured rather than selected', () => {
  const redis = row({ key: 'redis', database: false, status: 'up', inUse: true })
  const rustfs = row({ key: 'rustfs', database: false, status: 'up', inUse: false })
  assert.equal(infra.usageLabel(redis), '已配置')
  assert.equal(infra.usageLabel(rustfs), '未启用')
  assert.equal(infra.usageLabel(row({ key: 'rustfs', database: false, status: 'not_configured', inUse: false })), '未配置')
})

test('usageTagType maps the selected database to success and the rest to neutral', () => {
  assert.equal(infra.usageTagType(row({ status: 'up', inUse: true })), 'success')
  assert.equal(infra.usageTagType(row({ status: 'up', inUse: false })), 'info')
  assert.equal(infra.usageTagType(row({ status: 'not_configured', inUse: false })), 'default')
})

test('databaseReadyLabel reports readiness without implying write success', () => {
  assert.equal(infra.databaseReadyLabel(true), '可用')
  assert.equal(infra.databaseReadyLabel(false), '不可用')
})
