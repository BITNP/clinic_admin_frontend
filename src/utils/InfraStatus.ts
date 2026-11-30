import type API from '@/store/api'

// The order the backend collector reports and the panel displays.
export type InfraComponentKey = 'postgres' | 'sqlite' | 'redis' | 'rustfs'

export interface InfraRow {
  key: InfraComponentKey
  label: string
  // What the component is used for; shown as a static hint, not a verdict.
  role: string
  // Database components fail over between each other, so `in_use` means selected.
  database: boolean
  status: API.InfraComponentStatus
  inUse: boolean
}

const COMPONENTS: Array<Pick<InfraRow, 'key' | 'label' | 'role' | 'database'>> = [
  { key: 'postgres', label: 'PostgreSQL', role: '主数据库', database: true },
  { key: 'sqlite', label: 'SQLite', role: '故障转移备用库', database: true },
  { key: 'redis', label: 'Redis', role: '会话与缓存', database: false },
  { key: 'rustfs', label: 'RustFS', role: '照片存储桶', database: false }
]

export const infraRows = (status: API.Infrastructure): InfraRow[] =>
  COMPONENTS.map((component) => ({
    ...component,
    status: status[component.key].status,
    inUse: status[component.key].in_use
  }))

export const statusLabel = (status: API.InfraComponentStatus): string => {
  switch (status) {
    case 'up':
      return '正常'
    case 'down':
      return '异常'
    default:
      return '未配置'
  }
}

export const statusDetail = (status: API.InfraComponentStatus): string => {
  switch (status) {
    case 'up':
      return '连接正常'
    case 'down':
      return '连接失败或超时（含鉴权失败）'
    default:
      return '未配置该项检查'
  }
}

export const usageLabel = (row: InfraRow): string => {
  if (row.status === 'not_configured') return '未配置'
  if (row.database) return row.inUse ? '使用中' : '备用'
  return row.inUse ? '已配置' : '未启用'
}

export const usageTagType = (row: InfraRow): 'success' | 'info' | 'default' => {
  switch (usageLabel(row)) {
    case '使用中':
      return 'success'
    case '备用':
      return 'info'
    default:
      return 'default'
  }
}

export const databaseReadyLabel = (ready: boolean): string => (ready ? '可用' : '不可用')
