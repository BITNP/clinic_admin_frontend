<template>
  <n-card title="数据库与基础设施状态" embedded>
    <template #header-extra>
      <n-space :size="8" align="center">
        <span class="updated-cell">{{ updatedLabel }}</span>
        <n-button size="small" :loading="store.state.loading" @click="refresh">刷新</n-button>
      </n-space>
    </template>

    <n-empty v-if="!status" :description="emptyText" style="padding: 24px 0" />

    <div v-else>
      <n-space align="center" :size="8" class="ready-row">
        <span class="ready-label">数据库可用</span>
        <n-tag size="small" :bordered="false" :type="dbReady ? 'success' : 'error'">
          {{ databaseReadyLabel(dbReady) }}
        </n-tag>
        <span class="ready-hint">当前选中的数据库能响应探活，且复制管理器允许继续操作</span>
      </n-space>

      <div class="table-scroll">
        <n-table :single-line="false" size="small">
          <thead>
            <tr>
              <th>组件</th>
              <th>连接状态</th>
              <th>当前选择</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.key">
              <td>{{ row.label }}</td>
              <td>
                <n-tooltip trigger="hover">
                  <template #trigger>
                    <span class="health-cell">
                      <span class="health-dot" :class="row.status" />
                      {{ statusLabel(row.status) }}
                    </span>
                  </template>
                  {{ statusDetail(row.status) }}
                </n-tooltip>
              </td>
              <td>
                <n-tag size="small" :bordered="false" :type="usageTagType(row)">
                  {{ usageLabel(row) }}
                </n-tag>
              </td>
              <td class="role-cell">{{ row.role }}</td>
            </tr>
          </tbody>
        </n-table>
      </div>

      <div class="panel-hint">
        四项依赖每次刷新并发探测，超时或鉴权失败按异常处理；检测只读，不会触发数据库切换或故障转移。
      </div>
    </div>
  </n-card>
</template>

<script setup lang="ts">
import infra from '@/store/infra'
import {
  databaseReadyLabel,
  infraRows,
  statusDetail,
  statusLabel,
  usageLabel,
  usageTagType
} from '@/utils/InfraStatus'
import { useMessage } from 'naive-ui'
import { computed, onBeforeUnmount, onMounted } from 'vue'

const POLL_INTERVAL_MS = 20000

const store = infra
const message = useMessage()

const status = computed(() => store.state.status)
const rows = computed(() => (status.value ? infraRows(status.value) : []))
const dbReady = computed(() => status.value?.database_ready ?? false)

const updatedLabel = computed(() =>
  store.state.updatedAt ? `最近刷新 ${store.state.updatedAt.toLocaleTimeString()}` : ''
)

const emptyText = computed(() =>
  store.state.loading
    ? '正在获取基础设施状态…'
    : '暂时无法获取基础设施状态，请点击刷新重试。'
)

const errorText = (error: unknown) => {
  const response = (error as { response?: { status?: number; data?: { error?: string } } })
    ?.response
  if (response?.status === 401) return '登录已过期，请重新登录后再试。'
  if (response?.status === 403) return '没有权限查看基础设施状态。'
  if (response?.status === 503) return '后端未配置基础设施状态采集器。'
  return response?.data?.error || '获取基础设施状态失败，请稍后重试。'
}

const refresh = async () => {
  try {
    await store.refresh()
  } catch (error) {
    message.error(errorText(error))
  }
}

let pollTimer: ReturnType<typeof setInterval> | undefined

onMounted(async () => {
  try {
    await store.ensureLoaded()
  } catch (error) {
    message.error(errorText(error))
  }
  // A failed poll keeps the last snapshot and stays silent; the endpoint itself
  // reports outages as status "down", so a rejected request is transient.
  pollTimer = setInterval(() => {
    store.refresh().catch(() => undefined)
  }, POLL_INTERVAL_MS)
})

onBeforeUnmount(() => {
  if (pollTimer) clearInterval(pollTimer)
})
</script>

<style scoped>
.updated-cell {
  color: var(--text-color-3);
  font-size: 12px;
  white-space: nowrap;
}

.ready-row {
  margin-bottom: 12px;
}

.ready-label {
  color: var(--color-heading);
  font-weight: 600;
}

.ready-hint {
  color: var(--text-color-3);
  font-size: 12px;
  line-height: 1.5;
}

.table-scroll {
  overflow-x: auto;
}

.health-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: default;
}

.health-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--text-color-3);
}

.health-dot.up {
  background: #18a058;
}

.health-dot.down {
  background: #d03050;
}

.role-cell {
  color: var(--text-color-2);
  white-space: nowrap;
}

.panel-hint {
  color: var(--text-color-3);
  font-size: 12px;
  line-height: 1.5;
  margin-top: 12px;
}
</style>
