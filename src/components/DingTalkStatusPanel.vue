<template>
  <n-card title="钉钉消息发送状态" embedded>
    <template #header-extra>
      <n-tag
        v-if="status"
        size="small"
        :bordered="false"
        :type="status.enabled ? 'success' : 'default'"
      >
        {{ status.enabled ? '已启用' : '未启用' }}
      </n-tag>
    </template>

    <n-empty v-if="!status" :description="emptyText" style="padding: 24px 0" />

    <div v-else>
      <n-alert v-if="!status.enabled" type="default" :bordered="false" class="disabled-alert">
        钉钉消息发送未启用，启用并发送消息后会更新下方状态。
      </n-alert>

      <div class="table-scroll">
        <n-table :single-line="false" size="small">
          <thead>
            <tr>
              <th>项目</th>
              <th>结果</th>
              <th>最近尝试</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.key">
              <td>{{ row.label }}</td>
              <td>
                <span class="health-cell">
                  <span class="health-dot" :class="row.status" />
                  {{ statusLabel(row.status) }}
                </span>
              </td>
              <td class="time-cell">{{ attemptTimeLabel(row.attemptedAt) }}</td>
              <td class="detail-cell">{{ statusDetail(row) }}</td>
            </tr>
          </tbody>
        </n-table>
      </div>

      <div class="panel-hint">
        展示最近一次实际获取 Token 和消息发送尝试的结果；读取本页不会触发获取 Token
        或发送消息。消息发送成功以消息中心确认送达为准，重启后端或修改钉钉配置后状态会重置为未尝试。
      </div>
    </div>
  </n-card>
</template>

<script setup lang="ts">
import dingtalkStatus from '@/store/dingtalk-status'
import {
  dingtalkStatusDetail,
  dingtalkStatusLabel,
  dingtalkStatusRows
} from '@/utils/DingTalkStatus'
import { useMessage } from 'naive-ui'
import { computed, onMounted } from 'vue'

const store = dingtalkStatus
const message = useMessage()

const status = computed(() => store.state.status)
const rows = computed(() => (status.value ? dingtalkStatusRows(status.value) : []))

const statusLabel = dingtalkStatusLabel
const statusDetail = dingtalkStatusDetail
const attemptTimeLabel = (value: string | null) =>
  value ? new Date(value).toLocaleString() : '—'

const emptyText = computed(() =>
  store.state.loading
    ? '正在获取钉钉消息发送状态…'
    : '暂时无法获取钉钉消息发送状态，重新打开本页可再次尝试。'
)

const errorText = (error: unknown) => {
  const response = (error as { response?: { status?: number; data?: { error?: string } } })
    ?.response
  if (response?.status === 401) return '登录已过期，请重新登录后再试。'
  if (response?.status === 403) return '没有权限查看钉钉消息发送状态。'
  if (response?.status === 503) return '后端未提供钉钉消息发送状态。'
  return response?.data?.error || '获取钉钉消息发送状态失败，请稍后重试。'
}

onMounted(async () => {
  try {
    await store.ensureLoaded()
  } catch (error) {
    message.error(errorText(error))
  }
  // The `dingtalk` sync counter drives later refreshes.
})
</script>

<style scoped>
.disabled-alert {
  margin-bottom: 12px;
}

.table-scroll {
  overflow-x: auto;
}

.health-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.health-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--text-color-3);
}

.health-dot.success {
  background: #18a058;
}

.health-dot.failed {
  background: #d03050;
}

.time-cell {
  white-space: nowrap;
}

.detail-cell {
  color: var(--text-color-2);
  min-width: 200px;
  overflow-wrap: anywhere;
}

.panel-hint {
  color: var(--text-color-3);
  font-size: 12px;
  line-height: 1.5;
  margin-top: 12px;
}
</style>
