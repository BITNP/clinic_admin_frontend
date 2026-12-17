import type API from '@/store/api'

export interface DingTalkStatusRow {
  key: 'token' | 'message'
  label: string
  status: API.DingTalkAttemptStatus
  attemptedAt: string | null
  error: string
}

export const dingtalkStatusRows = (status: API.DingTalkStatus): DingTalkStatusRow[] => [
  {
    key: 'token',
    label: 'Token 获取',
    status: status.token.status,
    attemptedAt: status.token.attempted_at,
    error: status.token.error ?? ''
  },
  {
    key: 'message',
    label: '消息发送',
    status: status.message.status,
    attemptedAt: status.message.attempted_at,
    error: status.message.error ?? ''
  }
]

export const dingtalkStatusLabel = (status: API.DingTalkAttemptStatus): string => {
  switch (status) {
    case 'success':
      return '成功'
    case 'failed':
      return '失败'
    default:
      return '未尝试'
  }
}

export const dingtalkStatusDetail = (row: DingTalkStatusRow): string => {
  if (row.error) return row.error
  switch (row.status) {
    case 'success':
      return row.key === 'token' ? '最近一次获取 Token 成功' : '最近一次消息已确认送达'
    case 'failed':
      return '最近一次尝试失败'
    default:
      return '尚未尝试'
  }
}
